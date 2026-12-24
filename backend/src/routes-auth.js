import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { User, Branch } from "./models.js";
import { asyncRoute, fail } from "./errors.js";
import { checkPassword, clearAuthCookie, hashPassword, passwordIsValid, publicUser, requireAuth, requireRole, setAuthCookie } from "./auth.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many login attempts; try again later" } }
});

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function login(req, res, role) {
  const { email, password } = req.body || {};
  if (!validEmail(email) || typeof password !== "string") fail(400, "VALIDATION_ERROR", "A valid email and password are required");
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
  if (!user || user.role !== role || !(await checkPassword(password, user.passwordHash))) {
    fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  }
  setAuthCookie(res, user);
  res.json({ data: { user: publicUser(user) } });
}

async function validateStudentEnrollment(branchId, currentSemester) {
  if (!branchId || !/^[a-f\d]{24}$/i.test(String(branchId))) fail(400, "VALIDATION_ERROR", "A valid branchId is required");
  if (!Number.isInteger(currentSemester) || currentSemester < 1 || currentSemester > 8) fail(400, "VALIDATION_ERROR", "currentSemester must be an integer from 1 to 8");
  if (!(await Branch.exists({ _id: branchId }))) fail(400, "INVALID_BRANCH", "branchId does not identify an existing branch");
}

router.post("/register", asyncRoute(async (req, res) => {
  const input = req.body || {};
  if (Object.prototype.hasOwnProperty.call(input, "role")) fail(400, "VALIDATION_ERROR", "Public registration does not accept a role");
  const unknown = Object.keys(input).filter((key) => !["name", "email", "password"].includes(key));
  if (unknown.length) fail(400, "VALIDATION_ERROR", "Registration only accepts name, email, and password", { fields: unknown });
  const { name, email, password } = input;
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 120) fail(400, "VALIDATION_ERROR", "name is required and must be at most 120 characters");
  if (!validEmail(email)) fail(400, "VALIDATION_ERROR", "A valid email is required");
  if (!passwordIsValid(password)) fail(400, "VALIDATION_ERROR", "password must be 10 to 128 characters");
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash: await hashPassword(password),
    role: "student"
  });
  setAuthCookie(res, user);
  res.status(201).json({ data: { user: publicUser(user) } });
}));

router.post("/login", loginLimiter, asyncRoute((req, res) => login(req, res, "student")));
router.post("/admin/login", loginLimiter, asyncRoute((req, res) => login(req, res, "admin")));

router.post("/logout", requireAuth, asyncRoute(async (req, res) => {
  req.user.tokenVersion += 1;
  await req.user.save();
  clearAuthCookie(res);
  res.json({ data: { success: true } });
}));

router.get("/me", requireAuth, (req, res) => res.json({ data: { user: publicUser(req.user) } }));

router.patch("/me", requireAuth, asyncRoute(async (req, res) => {
  const allowed = ["name", "email", "password", "school", "profile"];
  const unknown = Object.keys(req.body || {}).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(400, "VALIDATION_ERROR", "Unsupported profile fields", { fields: unknown });
  const user = req.user;
  let passwordChanged = false;
  if (req.body.name !== undefined) {
    if (typeof req.body.name !== "string" || !req.body.name.trim() || req.body.name.trim().length > 120) fail(400, "VALIDATION_ERROR", "name must be 1 to 120 characters");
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
    passwordChanged = true;
  }
  if (req.body.school !== undefined) {
    if (typeof req.body.school !== "string" || req.body.school.length > 160) fail(400, "VALIDATION_ERROR", "school must be at most 160 characters");
    user.school = req.body.school.trim();
  }
  if (req.body.profile !== undefined) {
    if (!req.body.profile || typeof req.body.profile !== "object" || Array.isArray(req.body.profile)) fail(400, "VALIDATION_ERROR", "profile must be an object");
    user.profile = req.body.profile;
  }
  await user.save();
  if (passwordChanged) setAuthCookie(res, user);
  res.json({ data: { user: publicUser(user) } });
}));

export const studentAdminGuard = [requireAuth, requireRole("admin")];
export { validateStudentEnrollment };
export default router;
