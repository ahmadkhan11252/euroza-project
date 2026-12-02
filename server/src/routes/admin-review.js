import fs from "fs";
import path from "path";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { User } from "../models/User.js";
import { Application } from "../models/Application.js";
import { CustomerStep } from "../models/CustomerStep.js";
import { DocumentFile } from "../models/Document.js";
import { Appointment } from "../models/Appointment.js";
import { Update } from "../models/Update.js";
import { Lead } from "../models/Lead.js";
import { listLeads } from "../../../lib/leads.js";
import { sendAppointmentTimeEmail } from "../../../lib/mail.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { applicationTitle, STATUS_LABELS, DOCUMENT_STATUS_LABELS } from "../constants.js";
import { resolveStoredFile, syncStepDocuments } from "../sync-documents.js";

const router = Router();
const uploadRoot = path.resolve(process.cwd(), "uploads");
const stepRoot = path.join(uploadRoot, "customer-steps");

const applicationStatus = z.enum(["started", "in_progress", "submitted", "decided"]);
const documentStatus = z.enum(["verified", "invalid", "incomplete"]);

const NEXT = {
  started: "The file is open. Complete step 1, Consultation.",
  in_progress: "Euroza is working through this file.",
  submitted: "Euroza has your information. The team will contact you. Euroza does not decide the visa.",
  decided: "Euroza has recorded a decision on this file. The team will contact you. Euroza does not decide the visa."
};

router.use(requireAuth, loadUser);
router.use((req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Only an admin can open this area." });
  next();
});

function accountOf(user) {
  return {
    id: user._id,
    name: user.name,
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    verifiedAt: user.verifiedAt || null,
    createdAt: user.createdAt
  };
}

function applicationOf(application) {
  return {
    id: application._id,
    title: applicationTitle(application),
    country: application.country,
    visaType: application.visaType,
    routeLabel: application.routeLabel || "",
    programName: application.programName || "",
    currentStep: application.currentStep,
    status: application.status,
    statusLabel: STATUS_LABELS[application.status] || application.status,
    nextStepText: application.nextStepText,
    createdAt: application.createdAt
  };
}

function customerStatus(status) {
  if (status === "in_progress") return "In progress";
  if (status === "decided") return "Decided";
  if (!status) return "";
  return "Under review";
}

function leadLabel(kind) {
  if (kind === "appointment") return "Appointment";
  if (kind === "account") return "New account";
  return "Question";
}

function messageLine(message, label) {
  const match = String(message || "").match(new RegExp("^" + label + ":\\s*(.+)$", "m"));
  return match ? match[1].trim() : "";
}

function wallClock(date, time) {
  const day = String(date || "").slice(0, 10);
  const clock = String(time || "").slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(clock)) return "";
  return day + "T" + clock;
}

function replaceLine(message, label, value) {
  const pattern = new RegExp("^" + label + ":.*$", "m");
  const line = label + ": " + value;
  if (pattern.test(message)) return String(message).replace(pattern, line);
  return (message ? String(message).replace(/\s*$/, "") + "\n" : "") + line;
}

router.get("/overview", async (_req, res) => {
  const [customers, applicationCount, requestCount, bookedCount, openFiles, leadCount, appointmentLeads, storedLeads, booked, applications, accounts] = await Promise.all([
    User.countDocuments({ role: "applicant" }),
    Application.countDocuments(),
    Lead.countDocuments({ kind: "appointment" }),
    Appointment.countDocuments(),
    Application.countDocuments({ status: { $ne: "decided" } }),
    Lead.countDocuments(),
    Lead.find({ kind: "appointment" }).sort({ createdAt: -1 }).limit(40).lean(),
    listLeads(),
    Appointment.find().sort({ dateTime: 1 }).limit(40).populate({
      path: "application",
      select: "user country",
      populate: { path: "user", select: "name email phone" }
    }).lean(),
    Application.find().sort({ createdAt: -1 }).limit(40).populate("user", "name email").lean(),
    User.find().select("email").lean()
  ]);
  const byEmail = new Map(accounts.map((item) => [String(item.email || "").toLowerCase(), String(item._id)]));
  const schedules = [
    ...appointmentLeads.map((lead) => {
      const date = messageLine(lead.message, "Preferred date");
      const time = messageLine(lead.message, "Preferred time").replace(/ \(sender's local time\)$/, "");
      const whenLocal = wallClock(lead.officeWhen, String(lead.officeWhen || "").slice(11)) || wallClock(date, time);
      return {
        id: String(lead._id),
        source: "request",
        userId: byEmail.get(String(lead.email || "").toLowerCase()) || "",
        name: lead.name,
        email: lead.email,
        phone: lead.phone || "",
        country: lead.country || "",
        when: whenLocal || [date, time].filter(Boolean).join(" · ") || "Time not stated",
        whenLocal,
        adjusted: Boolean(lead.officeWhen),
        kind: "Request",
        createdAt: lead.createdAt
      };
    }),
    ...booked.filter((item) => item.application?.user).map((item) => ({
      id: String(item._id),
      source: "booked",
      userId: String(item.application.user._id),
      name: item.application.user.name,
      email: item.application.user.email,
      phone: item.application.user.phone || "",
      country: item.application.country || "",
      when: item.dateTime,
      whenLocal: "",
      adjusted: item.status === "rescheduled",
      kind: item.status === "completed" ? "Completed" : item.status === "rescheduled" ? "Rescheduled" : "Booked",
      createdAt: item.dateTime
    }))
  ];
  res.json({
    counts: {
      customers,
      applications: applicationCount,
      schedules: requestCount + bookedCount,
      openFiles,
      leads: leadCount
    },
    leads: storedLeads.slice(0, 40).map((lead) => ({
      id: String(lead.id),
      userId: byEmail.get(String(lead.email || "").toLowerCase()) || "",
      name: lead.name,
      email: lead.email,
      phone: lead.phone || "",
      topic: lead.topic || "",
      country: lead.country || "",
      kind: leadLabel(lead.kind),
      message: String(lead.message || "").replace(/\s+/g, " ").trim().slice(0, 220),
      createdAt: lead.createdAt
    })),
    schedules,
    applications: applications.map((item) => ({
      id: String(item._id),
      userId: item.user ? String(item.user._id) : "",
      name: item.user?.name || "Unknown",
      email: item.user?.email || "",
      title: applicationTitle(item),
      country: item.country,
      step: item.currentStep,
      status: item.status,
      statusLabel: customerStatus(item.status),
      createdAt: item.createdAt
    }))
  });
});

const scheduleTime = z.object({
  source: z.enum(["request", "booked"]),
  dateTime: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a valid date and time.")
});

function readableWhen(whenLocal) {
  const match = String(whenLocal).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return whenLocal;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5])));
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

async function mailNewTime(to, name, whenLocal) {
  try {
    await sendAppointmentTimeEmail({ to, name, whenLabel: readableWhen(whenLocal) });
    return true;
  } catch (error) {
    console.error("Appointment time email failed.");
    return false;
  }
}

router.patch("/schedules/:id", async (req, res) => {
  const parsed = scheduleTime.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || "Choose a valid date and time." });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That appointment was not found." });
  const whenLocal = parsed.data.dateTime;
  if (parsed.data.source === "request") {
    const lead = await Lead.findOne({ _id: req.params.id, kind: "appointment" });
    if (!lead) return res.status(404).json({ error: "That appointment was not found." });
    const [day, clock] = whenLocal.split("T");
    lead.officeWhen = whenLocal;
    lead.message = replaceLine(replaceLine(lead.message, "Preferred date", day), "Preferred time", clock);
    await lead.save();
    const emailed = await mailNewTime(lead.email, lead.name, whenLocal);
    return res.json({
      emailed,
      schedule: {
        id: String(lead._id),
        source: "request",
        when: whenLocal,
        whenLocal,
        adjusted: true,
        kind: "Request"
      }
    });
  }
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ error: "That appointment was not found." });
  appointment.dateTime = new Date(whenLocal);
  if (Number.isNaN(appointment.dateTime.getTime())) return res.status(400).json({ error: "Choose a valid date and time." });
  if (appointment.status !== "completed") appointment.status = "rescheduled";
  await appointment.save();
  await appointment.populate({ path: "application", select: "user", populate: { path: "user", select: "name email" } });
  const person = appointment.application?.user;
  const emailed = person?.email ? await mailNewTime(person.email, person.name, whenLocal) : false;
  res.json({
    emailed,
    schedule: {
      id: String(appointment._id),
      source: "booked",
      when: appointment.dateTime,
      whenLocal: "",
      adjusted: appointment.status === "rescheduled",
      kind: appointment.status === "completed" ? "Completed" : "Rescheduled"
    }
  });
});

router.get("/users", async (_req, res) => {
  const [users, applications] = await Promise.all([
    User.find().select("name firstName lastName email phone role verifiedAt createdAt").sort({ createdAt: -1 }),
    Application.find().select("user status createdAt").sort({ createdAt: -1 }).lean()
  ]);
  const summary = new Map();
  for (const item of applications) {
    const key = String(item.user);
    const current = summary.get(key);
    if (current) current.files += 1;
    else summary.set(key, { files: 1, status: item.status });
  }
  res.json({
    users: users.map((user) => {
      const extra = summary.get(String(user._id)) || { files: 0, status: "" };
      return { ...accountOf(user), files: extra.files, latestStatus: extra.status };
    })
  });
});

router.get("/users/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That user was not found." });
  const user = await User.findById(req.params.id).select("name firstName lastName email phone role verifiedAt createdAt");
  if (!user) return res.status(404).json({ error: "That user was not found." });
  const applications = await Application.find({ user: user._id }).sort({ createdAt: -1 });
  const ids = applications.map((item) => item._id);
  for (const id of ids) await syncStepDocuments(id);
  const [steps, documents, appointments, updates] = await Promise.all([
    CustomerStep.find({ user: user._id }),
    DocumentFile.find({ application: { $in: ids } }).sort({ _id: 1 }),
    Appointment.find({ application: { $in: ids } }).sort({ dateTime: 1 }),
    Update.find({ user: user._id }).sort({ createdAt: -1 })
  ]);
  res.json({
    user: accountOf(user),
    applications: applications.map(applicationOf),
    steps: steps.map((record) => ({
      id: record._id,
      applicationId: record.application,
      steps: (record.steps || []).map((step) => ({
        n: step.n,
        completedAt: step.completedAt,
        data: step.data || {},
        files: (step.files || []).map((file) => ({
          slot: file.slot,
          name: file.originalName,
          url: `/api/admin-review/steps/${record._id}/files/${encodeURIComponent(file.storedName)}`
        }))
      }))
    })),
    documents: documents.map((file) => ({
      id: file._id,
      applicationId: file.application,
      name: file.name,
      status: file.status,
      statusLabel: DOCUMENT_STATUS_LABELS[file.status] || file.status,
      uploadedAt: file.uploadedAt,
      url: file.storedName ? `/api/admin-review/documents/${file._id}/file` : ""
    })),
    appointments: appointments.map((item) => ({
      id: item._id,
      applicationId: item.application,
      title: item.title,
      dateTime: item.dateTime,
      status: item.status
    })),
    updates: updates.map((item) => ({
      id: item._id,
      title: item.title,
      message: item.message,
      read: item.read,
      createdAt: item.createdAt
    }))
  });
});

router.patch("/applications/:id/status", async (req, res) => {
  const parsed = applicationStatus.safeParse(req.body?.status);
  if (!parsed.success) return res.status(400).json({ error: "Choose a status." });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That application was not found." });
  const application = await Application.findById(req.params.id);
  if (!application) return res.status(404).json({ error: "That application was not found." });
  application.status = parsed.data;
  application.nextStepText = NEXT[parsed.data];
  await application.save();
  res.json({ application: applicationOf(application) });
});

router.patch("/documents/:id/status", async (req, res) => {
  const parsed = documentStatus.safeParse(req.body?.status);
  if (!parsed.success) return res.status(400).json({ error: "Choose a document status." });
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That document was not found." });
  const document = await DocumentFile.findById(req.params.id);
  if (!document) return res.status(404).json({ error: "That document was not found." });
  if (!document.storedName) return res.status(400).json({ error: "The applicant has not uploaded this document." });
  document.status = parsed.data;
  await document.save();
  res.json({
    document: {
      id: document._id,
      status: document.status,
      statusLabel: DOCUMENT_STATUS_LABELS[document.status] || document.status
    }
  });
});

router.get("/documents/:id/file", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That document was not found." });
  const document = await DocumentFile.findById(req.params.id).lean();
  const filePath = resolveStoredFile(document?.storedName);
  if (!filePath) return res.status(404).json({ error: "No file has been uploaded yet." });
  res.download(filePath, path.basename(document.name || filePath));
});

router.get("/steps/:id/files/:name", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That file was not found." });
  const storedName = path.basename(decodeURIComponent(req.params.name || ""));
  if (!storedName.startsWith("cs-")) return res.status(404).json({ error: "That file was not found." });
  const record = await CustomerStep.findById(req.params.id).lean();
  const file = (record?.steps || []).flatMap((step) => step.files || []).find((item) => item.storedName === storedName);
  if (!file) return res.status(404).json({ error: "That file was not found." });
  const filePath = path.join(stepRoot, storedName);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "That file was not found." });
  res.download(filePath, file.originalName || storedName);
});

export default router;
