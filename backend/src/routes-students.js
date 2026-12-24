import { Router } from "express";
import { User } from "./models.js";
import { asyncRoute, fail } from "./errors.js";
import { hashPassword, passwordIsValid, publicUser } from "./auth.js";
import { studentAdminGuard, validateStudentEnrollment } from "./routes-auth.js";

const router = Router();
router.use(studentAdminGuard);

function studentJson(user) {
  return { ...publicUser(user), ...(user.school != null ? { school: user.school } : {}) };
}
function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function validateName(value) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 120) fail(400, "VALIDATION_ERROR", "name is required and must be at most 120 characters");
}

router.get("/", asyncRoute(async (_req, res) => {
  const users = await User.find({ role: "student" }).sort({ name: 1 });
  res.json({ data: users.map(studentJson) });
}));

router.post("/", asyncRoute(async (req, res) => {
  const { name, email, password, studentId, branchId, currentSemester, school } = req.body || {};
  if (Object.prototype.hasOwnProperty.call(req.body || {}, "role")) fail(400, "VALIDATION_ERROR", "Student administration cannot assign roles");
  validateName(name);
  if (!validEmail(email)) fail(400, "VALIDATION_ERROR", "A valid email is required");
  if (!passwordIsValid(password)) fail(400, "VALIDATION_ERROR", "password must be 10 to 128 characters");
  if (typeof studentId !== "string" || !studentId.trim() || studentId.trim().length > 80) fail(400, "VALIDATION_ERROR", "studentId is required and must be at most 80 characters");
  await validateStudentEnrollment(branchId, currentSemester);
  const user = await User.create({
    name: name.trim(), email: email.toLowerCase().trim(), passwordHash: await hashPassword(password),
    role: "student", studentId: studentId.trim(), branchId, currentSemester,
    school: typeof school === "string" ? school.trim().slice(0, 160) : undefined
  });
  res.status(201).json({ data: studentJson(user) });
}));

router.patch("/:id", asyncRoute(async (req, res) => {
  const allowed = ["name", "email", "password", "studentId", "branchId", "currentSemester", "school"];
  const unknown = Object.keys(req.body || {}).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(400, "VALIDATION_ERROR", "Unsupported student fields", { fields: unknown });
  const user = await User.findOne({ _id: req.params.id, role: "student" });
  if (!user) fail(404, "NOT_FOUND", "Student was not found");
  if (req.body.name !== undefined) {
    validateName(req.body.name);
    user.name = req.body.name.trim();
  }
  if (req.body.email !== undefined) {
    if (!validEmail(req.body.email)) fail(400, "VALIDATION_ERROR", "A valid email is required");
    user.email = req.body.email.toLowerCase().trim();
  }
  if (req.body.password !== undefined) {
    if (!passwordIsValid(req.body.password)) fail(400, "VALIDATION_ERROR", "password must be 10 to 128 characters");
    user.passwordHash = await hashPassword(req.body.password);
    user.tokenVersion += 1;
  }
  if (req.body.studentId !== undefined) {
    if (typeof req.body.studentId !== "string" || !req.body.studentId.trim() || req.body.studentId.trim().length > 80) fail(400, "VALIDATION_ERROR", "studentId is required and must be at most 80 characters");
    user.studentId = req.body.studentId.trim();
  }
  if (req.body.branchId !== undefined || req.body.currentSemester !== undefined) {
    await validateStudentEnrollment(req.body.branchId ?? user.branchId, req.body.currentSemester ?? user.currentSemester);
    if (req.body.branchId !== undefined) user.branchId = req.body.branchId;
    if (req.body.currentSemester !== undefined) user.currentSemester = req.body.currentSemester;
  }
  if (req.body.school !== undefined) {
    if (typeof req.body.school !== "string" || req.body.school.length > 160) fail(400, "VALIDATION_ERROR", "school must be at most 160 characters");
    user.school = req.body.school.trim();
  }
  await user.save();
  res.json({ data: studentJson(user) });
}));

router.delete("/:id", asyncRoute(async (req, res) => {
  const user = await User.findOneAndDelete({ _id: req.params.id, role: "student" });
  if (!user) fail(404, "NOT_FOUND", "Student was not found");
  res.json({ data: { id: String(user._id), deleted: true } });
}));

export default router;
