import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Application } from "../models/Application.js";
import { DocumentFile } from "../models/Document.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { findRoute } from "../catalogue.js";
import { applicationTitle, stepsFor, STATUS_LABELS } from "../constants.js";
import { presentDocument } from "./dashboard.js";

const router = Router();

router.use(requireAuth, loadUser);

function presentApplication(application, documents) {
  return {
    id: application._id,
    title: applicationTitle(application),
    visaType: application.visaType,
    country: application.country,
    countryId: application.countryId || "",
    routeId: application.routeId || "",
    routeLabel: application.routeLabel || "",
    programName: application.programName,
    currentStep: application.currentStep,
    status: application.status,
    statusLabel: STATUS_LABELS[application.status] || application.status,
    nextStepText: application.nextStepText,
    steps: stepsFor(application.currentStep),
    createdAt: application.createdAt,
    documents: documents ? documents.map(presentDocument) : undefined
  };
}

const startSchema = z.object({
  countryId: z.string().trim().min(1, "Choose a country."),
  routeId: z.string().trim().min(1, "Choose a visa.")
});

router.get("/", async (req, res) => {
  const applications = await Application.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ applications: applications.map((application) => presentApplication(application)) });
});

router.post("/", validate(startSchema), async (req, res) => {
  if (req.user.role !== "applicant") {
    return res.status(403).json({ error: "Only an applicant can start a file." });
  }
  const match = findRoute(req.body.countryId, req.body.routeId);
  if (!match) return res.status(400).json({ error: "That country or visa is not on the Euroza list." });

  const existing = await Application.findOne({
    user: req.user._id,
    countryId: match.country.id,
    routeId: match.route.id
  });
  if (existing) return res.json({ application: presentApplication(existing), created: false });

  const application = await Application.create({
    user: req.user._id,
    visaType: match.route.visaType,
    country: match.country.name,
    countryId: match.country.id,
    routeId: match.route.id,
    routeLabel: match.route.title,
    programName: match.route.programName,
    currentStep: 1,
    status: "started",
    nextStepText: "Email info.eurozaglobal@gmail.com or call +39 328 049 6165 and quote this file. Euroza does not decide the visa."
  });
  await DocumentFile.create({
    application: application._id,
    name: "Passport copy",
    status: "missing"
  });
  res.status(201).json({ application: presentApplication(application), created: true });
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That application was not found." });
  const application = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!application) return res.status(404).json({ error: "That application was not found." });
  const documents = await DocumentFile.find({ application: application._id }).sort({ _id: 1 });
  res.json({ application: presentApplication(application, documents) });
});

export default router;
