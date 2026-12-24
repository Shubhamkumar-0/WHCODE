import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { publicUser } from "../src/auth.js";
import { itemJson } from "../src/routes-academic.js";
import { metadata as resourceMetadata } from "../src/routes-resources.js";

process.env.CORS_ORIGINS = "https://frontend.example";
const { default: app } = await import("../src/app.js");

test("health reports process state and disconnected database", async () => {
  const response = await request(app).get("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { data: { status: "ok", database: "not-ready" } });
});

test("readiness refuses traffic before MongoDB is connected", async () => {
  const response = await request(app).get("/api/health/ready");
  assert.equal(response.status, 503);
  assert.deepEqual(response.body, { error: { code: "DATABASE_NOT_READY", message: "Database is not ready" } });
});

test("unknown API routes use the common error envelope", async () => {
  const response = await request(app).get("/api/not-a-route");
  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, "NOT_FOUND");
  assert.equal(typeof response.body.error.message, "string");
});

test("malformed JSON receives a client error envelope", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .set("Content-Type", "application/json")
    .send("{");
  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: { code: "INVALID_JSON", message: "Request body must contain valid JSON" } });
});

test("public registration rejects fields beyond name, email, and password", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Student",
      email: "student@example.test",
      password: "A-valid-password-123",
      studentId: "NO-LONGER-REQUIRED"
    });
  assert.equal(response.status, 400);
  assert.deepEqual(response.body.error.details, { fields: ["studentId"] });
});

test("credentialed CORS accepts only an exact configured origin", async () => {
  const allowed = await request(app).get("/api/health").set("Origin", "https://frontend.example");
  assert.equal(allowed.headers["access-control-allow-origin"], "https://frontend.example");
  assert.equal(allowed.headers["access-control-allow-credentials"], "true");

  const denied = await request(app).get("/api/health").set("Origin", "https://frontend.example.attacker.invalid");
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, "CORS_ORIGIN_DENIED");
});

test("authenticated user serialization uses frontend-safe string IDs and excludes hashes", () => {
  const user = publicUser({
    _id: "65f000000000000000000001",
    name: "Student",
    email: "student@example.test",
    role: "student",
    studentId: "S-42",
    branchId: "65f000000000000000000002",
    currentSemester: 3,
    passwordHash: "must-not-appear"
  });
  assert.deepEqual(user, {
    id: "65f000000000000000000001",
    name: "Student",
    email: "student@example.test",
    role: "student",
    studentId: "S-42",
    branchId: "65f000000000000000000002",
    currentSemester: 3
  });
});

test("academic item serialization uses explicit hierarchy ID names", () => {
  assert.deepEqual(itemJson("branches", {
    _id: "65f000000000000000000003",
    name: "Computing",
    code: "CSE",
    parentId: "65f000000000000000000002"
  }), {
    id: "65f000000000000000000003",
    name: "Computing",
    code: "CSE",
    courseId: "65f000000000000000000002"
  });
  assert.deepEqual(itemJson("semesters", {
    _id: "65f000000000000000000004",
    name: "Semester 3",
    parentId: "65f000000000000000000003",
    number: 3,
    academicYear: "2026-27"
  }), {
    id: "65f000000000000000000004",
    name: "Semester 3",
    branchId: "65f000000000000000000003",
    number: 3,
    academicYear: "2026-27"
  });
  assert.deepEqual(itemJson("subjects", {
    _id: "65f000000000000000000009",
    name: "Programming",
    code: "CS101",
    credits: 4,
    parentId: "65f000000000000000000004"
  }), {
    id: "65f000000000000000000009",
    name: "Programming",
    code: "CS101",
    credits: 4,
    semesterId: "65f000000000000000000004"
  });
  assert.deepEqual(itemJson("units", {
    _id: "65f000000000000000000010",
    name: "Unit 1",
    title: "Unit 1",
    order: 1,
    parentId: "65f000000000000000000009"
  }), {
    id: "65f000000000000000000010",
    name: "Unit 1",
    title: "Unit 1",
    order: 1,
    subjectId: "65f000000000000000000009"
  });
});

test("resource serialization includes dashboard fields and populated display names", () => {
  const payload = resourceMetadata({
    _id: "65f000000000000000000005",
    type: "pdf",
    title: "Unit guide",
    body: null,
    subjectId: { _id: "65f000000000000000000006", name: "Math" },
    unitId: { _id: "65f000000000000000000007", name: "Algebra" },
    topicId: { _id: "65f000000000000000000008", name: "Matrices" },
    storageName: "generated-random.pdf",
    originalName: "Unit guide.pdf",
    createdAt: new Date("2026-12-24T00:00:00.000Z")
  });
  assert.deepEqual(payload, {
    id: "65f000000000000000000005",
    type: "pdf",
    title: "Unit guide",
    body: null,
    subjectId: "65f000000000000000000006",
    unitId: "65f000000000000000000007",
    topicId: "65f000000000000000000008",
    fileName: "Unit guide.pdf",
    createdAt: "2026-12-24T00:00:00.000Z",
    subjectName: "Math",
    unitTitle: "Algebra",
    topicTitle: "Matrices"
  });
});
