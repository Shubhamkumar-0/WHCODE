import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import mongoose from "mongoose";
import request from "supertest";

test("local MongoDB production session, enrollment and private PDF lifecycle", {
  skip: process.env.WHCODE_TEST_MONGO !== "1"
}, async (t) => {
  const uploads = await mkdtemp(join(tmpdir(), "whcode-"));
  process.env.UPLOAD_DIR = uploads;
  process.env.JWT_SECRET = randomUUID();
  process.env.NODE_ENV = "production";
  const db = "whcode_test_" + randomUUID().replaceAll("-", "");
  t.after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === db) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await rm(uploads, { recursive: true, force: true });
  });
  const { default: app } = await import("../src/app.js");
  const { User } = await import("../src/models.js");
  const { hashPassword } = await import("../src/auth.js");
  await mongoose.connect("mongodb://127.0.0.1:27017/" + db, { serverSelectionTimeoutMS: 3000 });
  const api = request(app);
  const password = randomUUID();
  const email = "student@example.invalid";
  const cookie = response => response.headers["set-cookie"][0].split(";")[0];
  const registered = await api.post("/api/auth/register").send({ name: "Student", email, password }).expect(201);
  const id = registered.body.data.user.id;
  for (const flag of ["HttpOnly", "SameSite=Lax", "Secure", "Max-Age=28800"]) {
    assert.ok(registered.headers["set-cookie"][0].includes(flag));
  }
  const first = cookie(registered);
  await api.get("/api/auth/me").set("Cookie", first).expect(200);
  await api.get("/api/admin/students").set("Cookie", first).expect(403);
  await api.post("/api/auth/logout").set("Cookie", first).expect(200);
  await api.get("/api/auth/me").set("Cookie", first).expect(401);
  const student = cookie(await api.post("/api/auth/login").send({ email, password }).expect(200));
  const adminEmail = "admin@example.invalid";
  await User.create({ name: "Admin", email: adminEmail, passwordHash: await hashPassword(password), role: "admin" });
  const admin = cookie(await api.post("/api/auth/admin/login").send({ email: adminEmail, password }).expect(200));
  const ids = {};
  let parentId;
  for (const [entity, field] of Object.entries({
    universities: null, courses: "universityId", branches: "courseId", semesters: "branchId",
    subjects: "semesterId", units: "subjectId", topics: "unitId"
  })) {
    const path = "/api/admin/academic/" + entity;
    const input = { name: entity, parentId };
    if (entity === "semesters") input.number = 1;
    const created = await api.post(path).set("Cookie", admin).send(input).expect(201);
    await api.get(path).set("Cookie", admin).expect(200);
    const list = await api.get("/api/academic/" + entity).query(field ? { [field]: parentId } : {}).expect(200);
    parentId = ids[entity] = created.body.data.id;
    assert.equal(list.body.data[0].id, parentId);
  }
  await api.patch("/api/admin/students/" + id).set("Cookie", admin)
    .send({ branchId: ids.branches, currentSemester: 1, studentId: "S1" }).expect(200);
  await api.get("/api/academic/me/path").set("Cookie", student).expect(200);
  const upload = bytes => api.post("/api/admin/resources").set("Cookie", admin)
    .field("type", "pdf").field("title", "Notes").field("subjectId", ids.subjects)
    .attach("file", bytes, "notes.pdf");
  await upload(Buffer.from("invalid")).expect(400);
  const bytes = Buffer.from("%PDF-1.4\n%%EOF");
  const pdf = (await upload(bytes).expect(201)).body.data;
  const path = "/api/resources/" + pdf.id + "/file";
  await api.get(path).expect(401);
  const list = await api.get("/api/resources?limit=5").set("Cookie", student).expect(200);
  assert.equal(list.body.data[0].id, pdf.id);
  const file = await api.get(path).set("Cookie", student).expect(200).expect("Content-Type", /application\/pdf/);
  assert.deepEqual(file.body, bytes);
  await api.delete("/api/admin/resources/" + pdf.id).set("Cookie", admin).expect(200);
  await api.get(path).set("Cookie", student).expect(404);
});
