import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "./models.js";
import { fail } from "./errors.js";

const cookieName = "whcode_token";
const lifetimeSeconds = 60 * 60 * 8;

export function publicUser(user) {
  const result = {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role
  };
  if (user.studentId != null) result.studentId = user.studentId;
  if (user.branchId != null) result.branchId = String(user.branchId._id || user.branchId);
  if (user.currentSemester != null) result.currentSemester = user.currentSemester;
  return result;
}

export function setAuthCookie(res, user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) fail(500, "SERVER_CONFIGURATION", "JWT_SECRET must contain at least 32 characters");
  const token = jwt.sign({ sub: String(user._id), ver: user.tokenVersion }, secret, { expiresIn: lifetimeSeconds });
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: lifetimeSeconds * 1000,
    path: "/"
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(cookieName, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
}

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[cookieName];
    if (!token) fail(401, "UNAUTHENTICATED", "Authentication is required");
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload?.sub || !Number.isInteger(payload.ver)) fail(401, "INVALID_TOKEN", "Authentication token is invalid");
    const user = await User.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.ver) fail(401, "INVALID_TOKEN", "Authentication token is no longer valid");
    req.user = user;
    next();
  } catch (error) {
    if (error?.name === "JsonWebTokenError" || error?.name === "TokenExpiredError") {
      return next(Object.assign(new Error("Authentication token is invalid or expired"), { status: 401, code: "INVALID_TOKEN" }));
    }
    next(error);
  }
}

export function requireRole(role) {
  return (req, _res, next) => {
    if (!req.user) return next(Object.assign(new Error("Authentication is required"), { status: 401, code: "UNAUTHENTICATED" }));
    if (req.user.role !== role) return next(Object.assign(new Error("You do not have permission to perform this action"), { status: 403, code: "FORBIDDEN" }));
    next();
  };
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function passwordIsValid(password) {
  return typeof password === "string" && password.length >= 10 && password.length <= 128;
}

export async function checkPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export const authCookieName = cookieName;
