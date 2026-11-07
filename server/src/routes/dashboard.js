import { Router } from "express";
import { Application } from "../models/Application.js";
import { DocumentFile } from "../models/Document.js";
import { Appointment } from "../models/Appointment.js";
import { Update } from "../models/Update.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { applicationTitle, firstName, stepsFor, STATUS_LABELS, DOCUMENT_STATUS_LABELS } from "../constants.js";

const router = Router();

router.use(requireAuth, loadUser);

router.get("/", async (req, res) => {
  if (req.user.role !== "applicant") {
    return res.status(403).json({ error: "The client dashboard is for applicant accounts." });
  }

  const application = await Application.findOne({ user: req.user._id }).sort({ createdAt: -1 });
  let currentApplication = null;
  let documents = { uploaded: 0, total: 0, items: [] };
  let nextAppointment = null;

  if (application) {
    const files = await DocumentFile.find({ application: application._id }).sort({ _id: 1 });
    const uploaded = files.filter((file) => file.status !== "missing").length;
    documents = {
      uploaded,
      total: files.length,
      items: files.map(presentDocument)
    };
    currentApplication = {
      id: application._id,
      visaType: application.visaType,
      country: application.country,
      programName: application.programName,
      title: applicationTitle(application),
      currentStep: application.currentStep,
      status: application.status,
      statusLabel: STATUS_LABELS[application.status] || application.status,
      nextStepText: application.nextStepText,
      steps: stepsFor(application.currentStep)
    };
    const appointment = await Appointment.findOne({
      application: application._id,
      status: { $in: ["scheduled", "rescheduled"] },
      dateTime: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
    }).sort({ dateTime: 1 }).populate("consultant", "name");
    if (appointment) nextAppointment = presentAppointment(appointment);
  }

  const updates = await Update.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5);

  res.json({
    user: { firstName: firstName(req.user.name) },
    currentApplication,
    nextAppointment,
    documents,
    updates: updates.map(presentUpdate)
  });
});

export function presentDocument(file) {
  return {
    id: file._id,
    name: file.name,
    status: file.status,
    statusLabel: DOCUMENT_STATUS_LABELS[file.status] || file.status,
    fileUrl: file.fileUrl || "",
    uploadedAt: file.uploadedAt
  };
}

export function presentAppointment(appointment) {
  return {
    id: appointment._id,
    title: appointment.title,
    dateTime: appointment.dateTime,
    consultantName: appointment.consultant?.name || "Your consultant",
    status: appointment.status
  };
}

export function presentUpdate(update) {
  return {
    id: update._id,
    title: update.title,
    message: update.message,
    createdAt: update.createdAt,
    read: update.read
  };
}

export default router;
