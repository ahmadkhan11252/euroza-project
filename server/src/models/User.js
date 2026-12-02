import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["applicant", "consultant", "admin"], default: "applicant" },
    assignedConsultant: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    phone: { type: String, default: "" },
    passwordSalt: { type: String, default: "" },
    verifiedAt: { type: Date },
    verifyHash: { type: String },
    verifyExpires: { type: Date },
    resetHash: { type: String },
    resetExpires: { type: Date }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

userSchema.index({ verifyHash: 1 }, { unique: true, sparse: true });
userSchema.index({ resetHash: 1 }, { unique: true, sparse: true });

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  }
});

export const User = mongoose.model("User", userSchema);
