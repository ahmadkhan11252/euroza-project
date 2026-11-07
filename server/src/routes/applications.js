import { Router } from "express";
import mongoose from "mongoose";
import { Application } from "../models/Application.js";
import { DocumentFile } from "../models/Document.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { applicationTitle, stepsFor, STATUS_LABELS } from "../constants.js";
import { presentDocument } from "./dashboard.js";

const router = Router();

router.use(requireAuth, loadUser);

router.get("/", async (req, res) => {
  const applications = await Application.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({
    applications: applications.map((application) => ({
      id: application._id,
      title: applicationTitle(application),
      visaType: application.visaType,
      country: application.country,
      programName: application.programName,
      currentStep: application.currentStep,
      status: application.status,
      statusLabel: STATUS_LABELS[application.status] || application.status,
      nextStepText: application.nextStepText,
      steps: stepsFor(application.currentStep),
      createdAt: application.createdAt
    }))
  });
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That application was not found." });
  const application = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!application) return res.status(404).json({ error: "That application was not found." });
  const documents = await DocumentFile.find({ application: application._id }).sort({ _id: 1 });
  res.json({
    application: {
      id: application._id,
      title: applicationTitle(application),
      visaType: application.visaType,
      country: application.country,
      programName: application.programName,
      currentStep: application.currentStep,
      status: application.status,
      statusLabel: STATUS_LABELS[application.status] || application.status,
      nextStepText: application.nextStepText,
      steps: stepsFor(application.currentStep),
      createdAt: application.createdAt,
      documents: documents.map(presentDocument)
    }
  });
});

export default router;
