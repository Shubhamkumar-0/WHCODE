import mongoose from "mongoose";

const { Schema } = mongoose;
const options = { timestamps: true, versionKey: false };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["student", "admin"], required: true },
  studentId: { type: String, trim: true, maxlength: 80 },
  branchId: { type: Schema.Types.ObjectId, ref: "Branch" },
  currentSemester: { type: Number, min: 1, max: 8 },
  school: { type: String, trim: true, maxlength: 160 },
  profile: { type: Schema.Types.Mixed, default: {} },
  tokenVersion: { type: Number, default: 0 }
}, options);
userSchema.index({ studentId: 1 }, { unique: true, sparse: true });

const academicSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  title: { type: String, trim: true, maxlength: 160 },
  code: { type: String, trim: true, maxlength: 80 },
  parentId: { type: Schema.Types.ObjectId, required: true },
  number: { type: Number, min: 1, max: 8 },
  academicYear: { type: String, trim: true, maxlength: 40 },
  credits: { type: Number, min: 1, max: 60 },
  order: { type: Number, min: 1, max: 10000 }
}, options);
academicSchema.index({ parentId: 1, name: 1 });

const universitySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  code: { type: String, trim: true, maxlength: 80 }
}, options);
universitySchema.index({ name: 1 }, { unique: true });

const resourceSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 240 },
  type: { type: String, enum: ["note", "pdf", "important-question", "previous-year-question", "exam-prep"], required: true },
  subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
  unitId: { type: Schema.Types.ObjectId, ref: "Unit" },
  topicId: { type: Schema.Types.ObjectId, ref: "Topic" },
  body: { type: String, maxlength: 200000 },
  storageName: { type: String, select: false },
  originalName: { type: String, maxlength: 240 },
  mimeType: { type: String, enum: ["application/pdf"] },
  size: { type: Number }
}, options);

function model(name, schema) {
  return mongoose.models[name] || mongoose.model(name, schema);
}

export const User = model("User", userSchema);
export const University = model("University", universitySchema);
export const Course = model("Course", academicSchema);
export const Branch = model("Branch", academicSchema);
export const Semester = model("Semester", academicSchema);
export const Subject = model("Subject", academicSchema);
export const Unit = model("Unit", academicSchema);
export const Topic = model("Topic", academicSchema);
export const Resource = model("Resource", resourceSchema);

export const academicEntities = {
  universities: { model: University, parent: null },
  courses: { model: Course, parent: University },
  branches: { model: Branch, parent: Course },
  semesters: { model: Semester, parent: Branch },
  subjects: { model: Subject, parent: Semester },
  units: { model: Unit, parent: Subject },
  topics: { model: Topic, parent: Unit }
};

export const academicOrder = ["universities", "courses", "branches", "semesters", "subjects", "units", "topics"];
