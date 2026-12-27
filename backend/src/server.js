import "./environment.js";
import app from "./app.js";
import mongoose from "mongoose";
import { existsSync } from "node:fs";

const port = Number(process.env.PORT) || 4000;

async function start() {
  if (process.env.NODE_ENV === "production" && !existsSync(new URL("../../frontend/dist/index.html", import.meta.url))) {
    console.error("Startup failed: run npm run build --prefix frontend from the repository root");
    process.exitCode = 1;
    return;
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Startup failed: MONGODB_URI is required");
    process.exitCode = 1;
    return;
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error("Startup failed: JWT_SECRET must contain at least 32 characters");
    process.exitCode = 1;
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    app.listen(port, () => console.log(`WHCODE API listening on port ${port}`));
  } catch (error) {
    console.error(`Startup failed: could not connect to MongoDB (${error.name})`);
    process.exitCode = 1;
  }
}

start();
