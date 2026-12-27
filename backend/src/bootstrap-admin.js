import "./environment.js";
import mongoose from "mongoose";
import { User } from "./models.js";
import { hashPassword, passwordIsValid } from "./auth.js";

async function bootstrap() {
  const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGODB_URI) throw new Error("MONGODB_URI is required");
  if (!ADMIN_NAME?.trim() || ADMIN_NAME.trim().length > 120) throw new Error("ADMIN_NAME is required and must be at most 120 characters");
  if (!ADMIN_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL) || ADMIN_EMAIL.length > 254) throw new Error("ADMIN_EMAIL must be a valid email address");
  if (!passwordIsValid(ADMIN_PASSWORD)) throw new Error("ADMIN_PASSWORD must be 10 to 128 characters");
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  const locks = mongoose.connection.collection("bootstrapLocks");
  try {
    await locks.insertOne({ _id: "first-admin", createdAt: new Date() });
  } catch (error) {
    if (error.code === 11000) throw new Error("First-admin bootstrap has already been run or is currently running");
    throw error;
  }
  try {
    if (await User.exists({ role: "admin" })) throw new Error("An admin already exists; bootstrap is one-time only");
    await User.create({
      name: ADMIN_NAME.trim(),
      email: ADMIN_EMAIL.toLowerCase().trim(),
      passwordHash: await hashPassword(ADMIN_PASSWORD),
      role: "admin",
      tokenVersion: 0
    });
    console.log("Created the first WHCODE admin account.");
  } catch (error) {
    if (!(await User.exists({ role: "admin" }).catch(() => false))) {
      await locks.deleteOne({ _id: "first-admin" }).catch(() => {});
    }
    throw error;
  }
}

bootstrap()
  .catch((error) => {
    console.error(`Admin bootstrap failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
