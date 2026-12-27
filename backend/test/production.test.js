import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import request from "supertest";

process.env.NODE_ENV = "production";
process.env.RENDER = "true";
process.env.CORS_ORIGINS = "";
const { default: app } = await import("../src/app.js");

test("Render HTTPS requests support same-origin cookies and reject foreign origins", async () => {
  const headers = { Host: "learn.example", "X-Forwarded-Proto": "https", Origin: "https://learn.example" };
  await request(app).post("/api/auth/login").set(headers).send({})
    .expect("Access-Control-Allow-Credentials", "true").expect(400);
  await request(app).post("/api/auth/login").set({ ...headers, Origin: "https://other.example" })
    .expect(403).expect(({ body }) => assert.equal(body.error.code, "CORS_ORIGIN_DENIED"));
});

test("missing API routes stay JSON even for navigation", async () => {
  for (const path of ["/api", "/api/missing"]) {
    await request(app).get(path).accept("html").expect(404).expect("Content-Type", /json/)
      .expect(({ body }) => assert.equal(body.error.code, "NOT_FOUND"));
  }
});

const built = existsSync(new URL("../../frontend/dist/index.html", import.meta.url));
test("production serves the same app on refresh and real Vite assets", { skip: !built }, async () => {
  const home = await request(app).get("/").expect(200).expect("Content-Type", /html/);
  await request(app).get("/learn/semester/1").accept("html").expect(200, home.text);
  const script = home.text.match(/src="(\/assets\/[^"]+\.js)"/);
  assert.ok(script);
  await request(app).get(script[1]).expect(200).expect("Content-Type", /javascript/);
  await request(app).get("/assets/missing.js").expect(404);
  await request(app).post("/learn").expect(404);
});
