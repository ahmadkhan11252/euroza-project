import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
  {
    kind: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: "" },
    topic: { type: String, default: "" },
    country: { type: String, default: "" },
    roleLabel: { type: String, default: "" },
    message: { type: String, default: "" },
    officeWhen: { type: String, default: "" }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Lead = mongoose.model("Lead", leadSchema);
