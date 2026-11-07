import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
  application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  title: { type: String, required: true, trim: true },
  dateTime: { type: Date, required: true },
  consultant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["scheduled", "rescheduled", "completed"], default: "scheduled" }
});

export const Appointment = mongoose.model("Appointment", appointmentSchema);
