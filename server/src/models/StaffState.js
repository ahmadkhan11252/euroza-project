import mongoose from "mongoose";

const staffStateSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} }
});

export const StaffState = mongoose.model("StaffState", staffStateSchema);
