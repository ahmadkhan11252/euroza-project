import mongoose from "mongoose";

const fileSchema = new mongoose.Schema({
  slot: { type: String, enum: ["passport", "photo", "extra"], required: true },
  originalName: { type: String, required: true },
  storedName: { type: String, required: true }
}, { _id: false });

const stepSchema = new mongoose.Schema({
  n: { type: Number, min: 1, max: 5, required: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  files: { type: [fileSchema], default: [] },
  completedAt: { type: Date, required: true }
}, { _id: false });

const customerStepSchema = new mongoose.Schema({
  application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  steps: { type: [stepSchema], default: [] }
}, { timestamps: true });

export const CustomerStep = mongoose.model("CustomerStep", customerStepSchema);
