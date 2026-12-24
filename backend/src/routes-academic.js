import { Router } from "express";
import mongoose from "mongoose";
import {
  academicEntities, academicOrder, Branch, Course, Resource, Semester, Subject, Unit, Topic, University, User
} from "./models.js";
import { asyncRoute, fail } from "./errors.js";
import { requireAuth, requireRole } from "./auth.js";

const router = Router();
const hierarchy = [
  ["universities", University, null],
  ["courses", Course, "universityId"],
  ["branches", Branch, "courseId"],
  ["semesters", Semester, "branchId"],
  ["subjects", Subject, "semesterId"],
  ["units", Unit, "subjectId"],
  ["topics", Topic, "unitId"]
];
function objectId(value, label) {
  if (!mongoose.isValidObjectId(value)) fail(400, "INVALID_ID", `${label} must be a valid identifier`);
  return new mongoose.Types.ObjectId(value);
}

export function itemJson(entity, doc) {
  const item = { id: String(doc._id), name: doc.name };
  if (entity === "units" || entity === "topics") {
    item.title = doc.title || doc.name;
    if (doc.order != null) item.order = doc.order;
  }
  if (doc.code != null) item.code = doc.code;
  if (entity === "subjects" && doc.credits != null) item.credits = doc.credits;
  const parentField = {
    courses: "universityId",
    branches: "courseId",
    semesters: "branchId",
    subjects: "semesterId",
    units: "subjectId",
    topics: "unitId"
  }[entity];
  if (parentField && doc.parentId != null) item[parentField] = String(doc.parentId);
  if (entity === "semesters") {
    item.number = doc.number;
    if (doc.academicYear != null) item.academicYear = doc.academicYear;
  }
  return item;
}

function validateEntity(entity) {
  if (!academicEntities[entity]) fail(404, "NOT_FOUND", "Academic entity was not found");
  return academicEntities[entity];
}

async function validateInput(entity, input, partial = false) {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail(400, "VALIDATION_ERROR", "A JSON object is required");
  const parentField = {
    courses: "universityId",
    branches: "courseId",
    semesters: "branchId",
    subjects: "semesterId",
    units: "subjectId",
    topics: "unitId"
  }[entity];
  const allowed = ["name", "code", "parentId"];
  if (parentField) allowed.push(parentField);
  if (entity === "semesters") allowed.push("number", "academicYear");
  if (entity === "subjects") allowed.push("credits");
  if (entity === "units" || entity === "topics") allowed.push("title", "order");
  const unknown = Object.keys(input).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(400, "VALIDATION_ERROR", "Unsupported academic fields", { fields: unknown });
  const name = input.name ?? input.title ??
    (entity === "semesters" && Number.isInteger(input.number) ? `Semester ${input.number}` : undefined);
  if (!partial || input.name !== undefined || input.title !== undefined || (entity === "semesters" && input.number !== undefined)) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 160) fail(400, "VALIDATION_ERROR", "A name or title is required and must be at most 160 characters");
  }
  if (input.code !== undefined && (typeof input.code !== "string" || input.code.length > 80)) fail(400, "VALIDATION_ERROR", "code must be a string of at most 80 characters");
  if (entity === "universities") {
    if (input.parentId !== undefined) fail(400, "VALIDATION_ERROR", "Universities cannot have a parentId");
  } else if (!partial || input.parentId !== undefined || (parentField && input[parentField] !== undefined)) {
    const parentId = input[parentField] ?? input.parentId;
    const id = objectId(parentId, parentField || "parentId");
    const Parent = academicEntities[entity].parent;
    if (!(await Parent.exists({ _id: id }))) fail(400, "INVALID_PARENT", "parentId does not identify a valid parent in this hierarchy");
  }
  if (entity === "semesters") {
    if ((!partial || input.number !== undefined) && (!Number.isInteger(input.number) || input.number < 1 || input.number > 8)) fail(400, "VALIDATION_ERROR", "number must be an integer from 1 to 8");
    if (input.academicYear !== undefined && (typeof input.academicYear !== "string" || input.academicYear.length > 40)) fail(400, "VALIDATION_ERROR", "academicYear must be at most 40 characters");
  } else if (input.number !== undefined || input.academicYear !== undefined) {
    fail(400, "VALIDATION_ERROR", "number and academicYear are only valid for semesters");
  }
  if (entity === "subjects" && input.credits !== undefined && (!Number.isInteger(input.credits) || input.credits < 1 || input.credits > 60)) {
    fail(400, "VALIDATION_ERROR", "credits must be an integer from 1 to 60");
  }
  if ((entity === "units" || entity === "topics") && input.order !== undefined && (!Number.isInteger(input.order) || input.order < 1 || input.order > 10000)) {
    fail(400, "VALIDATION_ERROR", "order must be a positive integer");
  }
}

function academicDocumentInput(entity, input) {
  const document = { ...input };
  const parentField = {
    courses: "universityId",
    branches: "courseId",
    semesters: "branchId",
    subjects: "semesterId",
    units: "subjectId",
    topics: "unitId"
  }[entity];
  if (parentField) {
    if (input[parentField] !== undefined || input.parentId !== undefined) {
      document.parentId = input[parentField] ?? input.parentId;
    } else {
      delete document.parentId;
    }
    delete document[parentField];
  }
  if (entity === "units" || entity === "topics") {
    if (input.title !== undefined || input.name !== undefined) {
      document.name = input.title ?? input.name;
    } else {
      delete document.name;
    }
  }
  if (entity === "semesters" && !input.name && input.number !== undefined) {
    document.name = `Semester ${input.number}`;
  }
  return document;
}

for (const [entity, Model, queryKey] of hierarchy) {
  router.get(`/${entity}`, asyncRoute(async (req, res) => {
    const filter = {};
    if (queryKey) {
      if (!req.query[queryKey]) fail(400, "VALIDATION_ERROR", `${queryKey} is required`);
      filter.parentId = objectId(req.query[queryKey], queryKey);
    }
    const items = await Model.find(filter).sort({ name: 1 });
    res.json({ data: items.map((item) => itemJson(entity, item)) });
  }));
}

router.get("/me/path", requireAuth, requireRole("student"), asyncRoute(async (req, res) => {
  if (!req.user.branchId || !req.user.currentSemester) fail(404, "ACADEMIC_PATH_NOT_FOUND", "Student academic path is not configured");
  const branch = await Branch.findById(req.user.branchId);
  if (!branch) fail(404, "ACADEMIC_PATH_NOT_FOUND", "Student branch no longer exists");
  const course = await Course.findById(branch.parentId);
  const university = course ? await University.findById(course.parentId) : null;
  const semester = await Semester.findOne({ parentId: branch._id, number: req.user.currentSemester });
  if (!course || !university || !semester) fail(404, "ACADEMIC_PATH_NOT_FOUND", "Academic path records are incomplete");
  const basic = (doc) => ({ id: String(doc._id), name: doc.name, ...(doc.code != null ? { code: doc.code } : {}) });
  res.json({ data: {
    university: basic(university),
    course: basic(course),
    branch: basic(branch),
    semester: { ...basic(semester), number: semester.number, ...(semester.academicYear != null ? { academicYear: semester.academicYear } : {}) }
  } });
}));

export const adminAcademicRouter = Router();
adminAcademicRouter.use(requireAuth, requireRole("admin"));
adminAcademicRouter.param("entity", (req, _res, next, entity) => {
  try { validateEntity(entity); next(); } catch (error) { next(error); }
});
adminAcademicRouter.get("/:entity", asyncRoute(async (req, res) => {
  const { model: Model } = validateEntity(req.params.entity);
  const docs = await Model.find({}).sort({ name: 1 });
  res.json({ data: docs.map((doc) => itemJson(req.params.entity, doc)) });
}));
adminAcademicRouter.get("/:entity/:id", asyncRoute(async (req, res) => {
  const { model: Model } = validateEntity(req.params.entity);
  const id = objectId(req.params.id, "id");
  const doc = await Model.findById(id);
  if (!doc) fail(404, "NOT_FOUND", "Academic record was not found");
  res.json({ data: itemJson(req.params.entity, doc) });
}));
adminAcademicRouter.post("/:entity", asyncRoute(async (req, res) => {
  const { model: Model } = validateEntity(req.params.entity);
  await validateInput(req.params.entity, req.body);
  const doc = await Model.create(academicDocumentInput(req.params.entity, req.body));
  res.status(201).json({ data: itemJson(req.params.entity, doc) });
}));
adminAcademicRouter.patch("/:entity/:id", asyncRoute(async (req, res) => {
  const { model: Model } = validateEntity(req.params.entity);
  const id = objectId(req.params.id, "id");
  await validateInput(req.params.entity, req.body, true);
  const doc = await Model.findByIdAndUpdate(id, academicDocumentInput(req.params.entity, req.body), { new: true, runValidators: true });
  if (!doc) fail(404, "NOT_FOUND", "Academic record was not found");
  res.json({ data: itemJson(req.params.entity, doc) });
}));

const childEntity = Object.fromEntries(academicOrder.slice(0, -1).map((entity, index) => [entity, academicOrder[index + 1]]));
const ResourceRefs = {
  subjects: { subjectId: Subject },
  units: { unitId: Unit },
  topics: { topicId: Topic }
};
adminAcademicRouter.delete("/:entity/:id", asyncRoute(async (req, res) => {
  const entity = req.params.entity;
  const { model: Model } = validateEntity(entity);
  const id = objectId(req.params.id, "id");
  const doc = await Model.findById(id);
  if (!doc) fail(404, "NOT_FOUND", "Academic record was not found");
  const childName = childEntity[entity];
  if (childName) {
    const Child = academicEntities[childName].model;
    if (await Child.exists({ parentId: id })) fail(409, "DEPENDENCY_EXISTS", `Cannot delete: ${childName} still depend on this record`);
  }
  if (entity === "branches" && await User.exists({ branchId: id })) {
    fail(409, "DEPENDENCY_EXISTS", "Cannot delete: student accounts still depend on this branch");
  }
  const refs = ResourceRefs[entity];
  if (refs) {
    const [field] = Object.keys(refs);
    if (await Resource.exists({ [field]: id })) fail(409, "DEPENDENCY_EXISTS", "Cannot delete: learning resources still depend on this record");
  }
  await Model.deleteOne({ _id: id });
  res.json({ data: { id: String(id), deleted: true } });
}));

export default router;
