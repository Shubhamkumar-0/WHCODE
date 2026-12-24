import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRouter from "./routes-auth.js";
import academicRouter, { adminAcademicRouter } from "./routes-academic.js";
import studentRouter from "./routes-students.js";
import resourceRouter, { adminResourceRouter } from "./routes-resources.js";
import { errorHandler } from "./errors.js";

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error("Origin is not permitted");
    error.status = 403;
    error.code = "CORS_ORIGIN_DENIED";
    callback(error);
  }
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ data: { status: "ok", database: mongoose.connection.readyState === 1 ? "ready" : "not-ready" } }));
app.get("/api/health/ready", (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) return next(Object.assign(new Error("Database is not ready"), { status: 503, code: "DATABASE_NOT_READY" }));
  res.json({ data: { status: "ready" } });
});
app.use("/api/auth", authRouter);
app.use("/api/academic", academicRouter);
app.use("/api/admin/academic", adminAcademicRouter);
app.use("/api/admin/students", studentRouter);
app.use("/api/resources", resourceRouter);
app.use("/api/admin/resources", adminResourceRouter);
app.use("/api", (_req, _res, next) => next(Object.assign(new Error("API endpoint was not found"), { status: 404, code: "NOT_FOUND" })));
app.use((error, _req, res, next) => {
  if (error?.status === 503) return res.status(503).json({ error: { code: error.code, message: error.message } });
  if (error?.status === 403 && error?.code === "CORS_ORIGIN_DENIED") return res.status(403).json({ error: { code: error.code, message: error.message } });
  next(error);
});
app.use(errorHandler);

export default app;
