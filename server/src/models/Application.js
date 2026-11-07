import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    visaType: { type: String, enum: ["student", "work_permit", "job_seeker", "visit"], required: true },
    country: { type: String, required: true, trim: true },
    countryId: { type: String, default: "", trim: true },
    routeId: { type: String, default: "", trim: true },
    routeLabel: { type: String, default: "", trim: true },
    programName: { type: String, default: "", trim: true },
    currentStep: { type: Number, min: 1, max: 5, required: true },
    status: { type: String, enum: ["started", "in_progress", "submitted", "decided"], required: true },
    nextStepText: { type: String, required: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Application = mongoose.model("Application", applicationSchema);
