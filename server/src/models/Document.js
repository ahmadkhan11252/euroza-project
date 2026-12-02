import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  name: { type: String, required: true, trim: true },
  status: { type: String, enum: ["missing", "under_review", "verified", "invalid", "incomplete"], required: true },
  fileUrl: { type: String, default: "" },
  storedName: { type: String, default: "" },
  uploadedAt: { type: Date, default: null }
});

export const DocumentFile = mongoose.model("Document", documentSchema);
