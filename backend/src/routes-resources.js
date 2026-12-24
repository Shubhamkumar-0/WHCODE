import { Router } from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import mongoose from "mongoose";
import { Branch, Course, Resource, Semester, Subject, Topic, University, Unit } from "./models.js";
import { asyncRoute, fail } from "./errors.js";
import { requireAuth, requireRole } from "./auth.js";

const root = path.dirname(fileURLToPath(import.meta.url));
export const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || path.join(root, "..", "uploads"));
const maxFileSize = 10 * 1024 * 1024;
const allowedTypes = ["note", "pdf", "important-question", "previous-year-question", "exam-prep"];
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(uploadDirectory, { recursive: true }, (error) => callback(error, uploadDirectory));
    },
    filename: (_req, _file, callback) => callback(null, `${crypto.randomUUID()}.pdf`)
  }),
  limits: { fileSize: maxFileSize, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      return callback(Object.assign(new Error("Only PDF uploads are allowed"), { status: 400, code: "INVALID_FILE_TYPE" }));
    }
    callback(null, true);
  }
});

function oid(value, field) {
  if (!mongoose.isValidObjectId(value)) fail(400, "INVALID_ID", `${field} must be a valid identifier`);
  return new mongoose.Types.ObjectId(value);
}
export function metadata(doc) {
  const refId = (value) => value?._id ? String(value._id) : value ? String(value) : null;
  return {
    id: String(doc._id),
    type: doc.type,
    title: doc.title,
    body: doc.body ?? null,
    subjectId: refId(doc.subjectId),
    unitId: refId(doc.unitId),
    topicId: refId(doc.topicId),
    fileName: doc.originalName || null,
    createdAt: doc.createdAt?.toISOString?.() || null,
    ...(doc.subjectId?.name ? { subjectName: doc.subjectId.name } : {}),
    ...(doc.unitId?.name ? { unitTitle: doc.unitId.name } : {}),
    ...(doc.topicId?.name ? { topicTitle: doc.topicId.name } : {})
  };
}
function populated(query) {
  return query.populate("subjectId", "name").populate("unitId", "name").populate("topicId", "name");
}
async function validateResource(input, { hasFile = false, partial = false } = {}) {
  const allowed = ["title", "type", "subjectId", "unitId", "topicId", "body"];
  const unknown = Object.keys(input || {}).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(400, "VALIDATION_ERROR", "Unsupported resource fields", { fields: unknown });
  if (!partial || input.title !== undefined) {
    if (typeof input.title !== "string" || !input.title.trim() || input.title.trim().length > 240) fail(400, "VALIDATION_ERROR", "title is required and must be at most 240 characters");
  }
  if (!partial || input.type !== undefined) {
    if (!allowedTypes.includes(input.type)) fail(400, "VALIDATION_ERROR", `type must be one of ${allowedTypes.join(", ")}`);
  }
  if (!partial || input.subjectId !== undefined) {
    const subjectId = oid(input.subjectId, "subjectId");
    if (!(await Subject.exists({ _id: subjectId }))) fail(400, "INVALID_REFERENCE", "subjectId does not identify an existing subject");
  }
  if (input.unitId !== undefined) {
    const unitId = oid(input.unitId, "unitId");
    const subjectId = input.subjectId ? oid(input.subjectId, "subjectId") : null;
    const unit = await Unit.findById(unitId);
    if (!unit || (subjectId && !unit.parentId.equals(subjectId))) fail(400, "INVALID_REFERENCE", "unitId must identify a unit belonging to subjectId");
  }
  if (input.topicId !== undefined) {
    const topicId = oid(input.topicId, "topicId");
    const topic = await Topic.findById(topicId);
    if (!topic) fail(400, "INVALID_REFERENCE", "topicId does not identify an existing topic");
    const topicUnit = await Unit.findById(topic.parentId);
    if (input.unitId && !topic.parentId.equals(input.unitId)) fail(400, "INVALID_REFERENCE", "topicId must identify a topic belonging to unitId");
    if (input.subjectId && topicUnit && !topicUnit.parentId.equals(input.subjectId)) fail(400, "INVALID_REFERENCE", "topicId must belong to subjectId");
  }
  const kind = input.type;
  if ((!partial || kind !== undefined) && kind === "note" && !hasFile) {
    const body = input.body;
    if (typeof body !== "string" || !body.trim()) fail(400, "VALIDATION_ERROR", "Text notes require a non-empty body");
  }
  if ((!partial || kind !== undefined) && kind !== "note" && kind !== undefined && kind !== "pdf" && input.body != null && typeof input.body !== "string") {
    fail(400, "VALIDATION_ERROR", "body must be text");
  }
  if (input.body !== undefined && typeof input.body !== "string") fail(400, "VALIDATION_ERROR", "body must be text");
}
async function verifyPdf(file) {
  if (!file) return;
  const handle = await fs.promises.open(file.path, "r");
  let valid = false;
  try {
    const buffer = Buffer.alloc(5);
    const { bytesRead } = await handle.read(buffer, 0, 5, 0);
    valid = bytesRead === 5 && buffer.toString("ascii") === "%PDF-";
  } finally {
    await handle.close();
  }
  if (!valid) {
    await fs.promises.unlink(file.path).catch(() => {});
    fail(400, "INVALID_PDF", "Uploaded file does not have a valid PDF signature");
  }
}
function filePath(storageName) {
  if (!storageName || path.basename(storageName) !== storageName || !/^[a-f\d-]+\.pdf$/i.test(storageName)) return null;
  return path.join(uploadDirectory, storageName);
}
async function removeFile(storageName) {
  const target = filePath(storageName);
  if (target) await fs.promises.unlink(target).catch((error) => { if (error.code !== "ENOENT") console.error(error); });
}

export const adminResourceRouter = Router();
adminResourceRouter.use(requireAuth, requireRole("admin"));
adminResourceRouter.post("/", upload.single("file"), asyncRoute(async (req, res) => {
  const input = req.body || {};
  try {
    await validateResource(input, { hasFile: Boolean(req.file) });
    await verifyPdf(req.file);
    const type = input.type;
    if (req.file && type !== "pdf") fail(400, "VALIDATION_ERROR", "File uploads are only supported for pdf resources");
    if (type === "pdf" && !req.file) fail(400, "FILE_REQUIRED", "PDF resources require a PDF file upload in field 'file'");
    if (type === "note" && req.file) fail(400, "VALIDATION_ERROR", "Text notes must use body and cannot include a file");
    const resource = await Resource.create({
      title: input.title.trim(), type, subjectId: input.subjectId,
      ...(input.unitId ? { unitId: input.unitId } : {}),
      ...(input.topicId ? { topicId: input.topicId } : {}),
      ...(type === "note" || (input.body && type !== "pdf") ? { body: input.body } : {}),
      ...(req.file ? { storageName: path.basename(req.file.filename), originalName: path.basename(req.file.originalname).slice(0, 240), mimeType: "application/pdf", size: req.file.size } : {})
    });
    await resource.populate(["subjectId", "unitId", "topicId"]);
    res.status(201).json({ data: metadata(resource) });
  } catch (error) {
    if (req.file) await removeFile(path.basename(req.file.filename));
    throw error;
  }
}));

adminResourceRouter.patch("/:id", upload.single("file"), asyncRoute(async (req, res) => {
  const resource = await Resource.findById(req.params.id).select("+storageName");
  if (!resource) {
    if (req.file) await removeFile(path.basename(req.file.filename));
    fail(404, "NOT_FOUND", "Resource was not found");
  }
  const input = req.body || {};
  try {
    const validationInput = { ...input, subjectId: input.subjectId ?? resource.subjectId };
    if (input.unitId !== undefined) validationInput.unitId = input.unitId;
    else if (resource.unitId) validationInput.unitId = resource.unitId;
    if (input.topicId !== undefined) validationInput.topicId = input.topicId;
    else if (resource.topicId) validationInput.topicId = resource.topicId;
    await validateResource(validationInput, { hasFile: Boolean(req.file), partial: true });
    await verifyPdf(req.file);
    if (input.title !== undefined) resource.title = input.title.trim();
    if (input.type !== undefined) resource.type = input.type;
    if (input.subjectId !== undefined) resource.subjectId = input.subjectId;
    if (input.unitId !== undefined) resource.unitId = input.unitId;
    if (input.topicId !== undefined) resource.topicId = input.topicId;
    if (input.body !== undefined) resource.body = input.body;
    if (req.file && resource.type !== "pdf") fail(400, "VALIDATION_ERROR", "File uploads are only supported for pdf resources");
    if (resource.type === "pdf" && !req.file && !resource.storageName) fail(400, "FILE_REQUIRED", "PDF resources require a PDF file upload in field 'file'");
    if (resource.type === "note" && (!resource.body || !resource.body.trim())) fail(400, "VALIDATION_ERROR", "Text notes require a non-empty body");
    if (resource.type === "note" && req.file) fail(400, "VALIDATION_ERROR", "Text notes must use body and cannot include a file");
    const oldStorageName = resource.storageName;
    if (req.file) {
      resource.storageName = path.basename(req.file.filename);
      resource.originalName = path.basename(req.file.originalname).slice(0, 240);
      resource.mimeType = "application/pdf";
      resource.size = req.file.size;
    } else if (input.type && input.type !== "pdf") {
      resource.storageName = undefined;
      resource.originalName = undefined;
      resource.mimeType = undefined;
      resource.size = undefined;
    }
    await resource.save();
    if (oldStorageName && oldStorageName !== resource.storageName) await removeFile(oldStorageName);
    await resource.populate(["subjectId", "unitId", "topicId"]);
    res.json({ data: metadata(resource) });
  } catch (error) {
    if (req.file) await removeFile(path.basename(req.file.filename));
    throw error;
  }
}));
adminResourceRouter.delete("/:id", asyncRoute(async (req, res) => {
  const resource = await Resource.findById(req.params.id).select("+storageName");
  if (!resource) fail(404, "NOT_FOUND", "Resource was not found");
  const oldStorageName = resource.storageName;
  await Resource.deleteOne({ _id: resource._id });
  await removeFile(oldStorageName);
  res.json({ data: { id: String(resource._id), deleted: true } });
}));

export const resourceRouter = Router();
resourceRouter.get("/", requireAuth, asyncRoute(async (req, res) => {
  const filter = {};
  for (const field of ["subjectId", "unitId", "topicId"]) {
    if (req.query[field] !== undefined) filter[field] = oid(req.query[field], field);
  }
  if (req.query.type !== undefined) {
    if (!allowedTypes.includes(req.query.type)) fail(400, "VALIDATION_ERROR", `type must be one of ${allowedTypes.join(", ")}`);
    filter.type = req.query.type;
  }
  if (req.query.limit !== undefined) {
    const limit = Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) fail(400, "VALIDATION_ERROR", "limit must be an integer from 1 to 100");
    req.resourceLimit = limit;
  }
  if (req.user.role === "student") {
    if (!req.user.branchId || !req.user.currentSemester) fail(403, "ACADEMIC_SCOPE_MISSING", "Student academic assignment is required to access resources");
    const semesters = await Semester.find({ parentId: req.user.branchId }).select("_id");
    const subjects = semesters.length ? await Subject.find({ parentId: { $in: semesters.map((semester) => semester._id) } }).select("_id") : [];
    const allowedSubjectIds = subjects.map((subject) => String(subject._id));
    const requestedSubjectId = filter.subjectId;
    filter.subjectId = requestedSubjectId
      ? (allowedSubjectIds.includes(String(requestedSubjectId)) ? requestedSubjectId : { $in: [] })
      : { $in: subjects.map((subject) => subject._id) };
  } else if (req.user.role !== "admin") {
    fail(403, "FORBIDDEN", "You do not have permission to access resources");
  }
  let resourceQuery = populated(Resource.find(filter).select("+storageName").sort({ createdAt: -1 }));
  if (req.resourceLimit) resourceQuery = resourceQuery.limit(req.resourceLimit);
  const resources = await resourceQuery;
  res.json({ data: resources.map(metadata) });
}));
resourceRouter.get("/:id/file", requireAuth, asyncRoute(async (req, res) => {
  const resource = await Resource.findById(req.params.id).select("+storageName");
  if (!resource || resource.type !== "pdf" || !resource.storageName) fail(404, "NOT_FOUND", "PDF resource was not found");
  if (req.user.role === "student") {
    if (!req.user.branchId || !req.user.currentSemester) fail(403, "ACADEMIC_SCOPE_MISSING", "Student academic assignment is required to access resources");
    const subject = await Subject.findById(resource.subjectId).select("parentId");
    const inScope = subject && await Semester.exists({
      _id: subject.parentId,
      parentId: req.user.branchId
    });
    if (!inScope) fail(404, "NOT_FOUND", "PDF resource was not found");
  } else if (req.user.role !== "admin") {
    fail(403, "FORBIDDEN", "You do not have permission to access resources");
  }
  const target = filePath(resource.storageName);
  if (!target) fail(404, "NOT_FOUND", "PDF resource was not found");
  try { await fs.promises.access(target, fs.constants.R_OK); } catch { fail(404, "FILE_NOT_FOUND", "Stored PDF is unavailable"); }
  res.type("application/pdf");
  res.set("Content-Disposition", `attachment; filename="${String(resource._id)}.pdf"`);
  res.set("X-Content-Type-Options", "nosniff");
  res.sendFile(target);
}));

export default resourceRouter;
