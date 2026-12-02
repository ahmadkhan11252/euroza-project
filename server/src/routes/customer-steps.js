import fs from "fs";
import path from "path";
import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { z } from "zod";
import { Application } from "../models/Application.js";
import { CustomerStep } from "../models/CustomerStep.js";
import { requireAuth, loadUser } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { applicationTitle } from "../constants.js";
import { syncStepDocuments } from "../sync-documents.js";

const LABELS = ["Consultation", "Documents", "Application", "Embassy review", "Decision"];
const router = Router();
const uploadRoot = path.resolve(process.cwd(), "uploads", "customer-steps");
fs.mkdirSync(uploadRoot, { recursive: true });

const allowed = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/pjpeg", "image/png"]);
const allowedExt = new Set([".pdf", ".jpg", ".jpeg", ".png"]);

const storage = multer.diskStorage({
  destination: uploadRoot,
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safe = allowedExt.has(ext) ? ext : "";
    cb(null, `cs-${Date.now()}-${Math.random().toString(16).slice(2)}${safe}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!allowed.has(file.mimetype) && !allowedExt.has(ext)) {
      const error = new Error("Upload a PDF, JPG, or PNG.");
      error.status = 400;
      cb(error);
      return;
    }
    cb(null, true);
  }
});

const day = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a real date.");

const optionalText = (max) => z.string().trim().max(max).optional().default("");

const stepOne = z.object({
  title: z.enum(["Mr", "Mrs", "Ms", "Miss", "Dr", "Eng"], { message: "Choose a title." }),
  firstName: z.string().trim().min(1, "Enter your first name.").max(40),
  middleName: optionalText(40),
  surname: z.string().trim().min(1, "Enter your surname.").max(40),
  email: z.string().trim().email("Enter a valid email.").max(120),
  phoneCode: z.string().trim().regex(/^\+\d{1,4}$/, "Choose a country code."),
  phone: z.string().trim().min(6, "Enter a phone number.").max(20),
  dateOfBirth: day,
  placeOfBirth: optionalText(80),
  countryOfBirth: optionalText(80),
  nationality: z.string().trim().min(2, "Choose your nationality.").max(80),
  sex: z.enum(["Male", "Female"], { message: "Choose a sex." }),
  civilStatus: z.enum(["", "Single", "Married", "Divorced", "Widowed", "Separated"]).optional().default(""),
  countryOfResidence: optionalText(80),
  passportNumber: z.string().trim().min(5, "Enter the passport number.").max(20),
  passportIssue: optionalText(10),
  passportExpiry: day,
  issuedBy: optionalText(80)
});

const stepThree = z.object({
  education: z.string().trim().min(2, "Enter your education.").max(200),
  work: z.string().trim().min(2, "Enter your current or last work.").max(200),
  yearsExperience: z.coerce.number().int().min(0, "Years of experience cannot be negative.").max(60),
  intendedStart: day,
  statement: z.string().trim().min(20, "Write at least a short note about this application.").max(2000)
});

const stepFour = z.object({
  travelledBefore: z.enum(["yes", "no"], { message: "Say whether you have travelled before." }),
  previousRefusal: z.enum(["yes", "no"], { message: "Say whether a visa was refused before." }),
  refusalDetail: z.string().trim().max(500).optional().default(""),
  embassyCity: z.string().trim().min(2, "Enter the city of the embassy you can reach.").max(80),
  contactBy: z.enum(["phone", "email", "whatsapp"], { message: "Choose how Euroza should contact you." }),
  preferredTime: z.string().trim().min(2, "Enter a time the team can reach you.").max(80)
});

const stepFive = z.object({
  confirm: z.boolean().refine((value) => value === true, { message: "Confirm that the five steps are complete." })
});

router.use(requireAuth, loadUser);

function phoneOk(value) {
  return String(value || "").replace(/\D/g, "").length >= 6;
}

function pastDate(value, label) {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.getTime() > Date.now()) {
    return `${label} must be a past date.`;
  }
  return "";
}

function futureDate(value, label) {
  const parsed = new Date(`${value}T00:00:00Z`);
  const today = new Date();
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (Number.isNaN(parsed.getTime()) || parsed.getTime() < start) {
    return `${label} must be today or later.`;
  }
  return "";
}

function safeOriginalName(name) {
  const base = path.basename(String(name || "file")).replace(/[^\w.\- ]+/g, "").trim();
  return (base || "file").slice(0, 120);
}

function removeStored(name) {
  const base = path.basename(String(name || ""));
  if (!base.startsWith("cs-")) return;
  fs.unlink(path.join(uploadRoot, base), () => {});
}

function publicStep(row) {
  if (!row) return null;
  return {
    ...row.data,
    files: (row.files || []).map((file) => ({ slot: file.slot, name: file.originalName }))
  };
}

function present(application, record) {
  const saved = new Map((record?.steps || []).map((step) => [step.n, step]));
  let completedThrough = 0;
  for (let n = 1; n <= 5; n += 1) {
    if (!saved.has(n)) break;
    completedThrough = n;
  }
  const openStep = completedThrough < 5 ? completedThrough + 1 : null;
  return {
    applicationId: application._id,
    title: applicationTitle(application),
    country: application.country,
    completedThrough,
    openStep,
    handedToTeam: completedThrough === 5,
    steps: LABELS.map((label, index) => {
      const n = index + 1;
      const row = saved.get(n);
      let state = "locked";
      if (n <= completedThrough) state = "done";
      else if (n === openStep) state = "open";
      return { n, label, state, data: publicStep(row) };
    })
  };
}

async function ownedApplication(id, userId) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Application.findOne({ _id: id, user: userId });
}

async function progressFor(application) {
  return CustomerStep.findOne({ application: application._id, user: application.user });
}

function completedThrough(record) {
  const saved = new Set((record?.steps || []).map((step) => step.n));
  let count = 0;
  for (let n = 1; n <= 5; n += 1) {
    if (!saved.has(n)) break;
    count = n;
  }
  return count;
}

async function remember(application, n, data, files) {
  const now = new Date();
  let record = await progressFor(application);
  if (!record) {
    record = new CustomerStep({ application: application._id, user: application.user, steps: [] });
  }
  const previous = record.steps.find((step) => step.n === n);
  const nextFiles = files || previous?.files || [];
  record.steps = record.steps.filter((step) => step.n !== n);
  record.steps.push({ n, data, files: nextFiles, completedAt: now });
  record.steps.sort((a, b) => a.n - b.n);
  await record.save();
  const done = completedThrough(record);
  if (done >= 5) {
    application.currentStep = 5;
    application.status = "submitted";
    application.nextStepText = "Euroza has your information. The team will contact you. Euroza does not decide the visa.";
  } else if (done >= application.currentStep) {
    application.currentStep = done + 1;
    application.status = "in_progress";
    application.nextStepText = `Complete step ${done + 1}, ${LABELS[done]}.`;
  }
  await application.save();
  await syncStepDocuments(application._id);
  return present(application, record);
}

function guardStep(record, n, res) {
  const done = completedThrough(record);
  if (n > done + 1) {
    res.status(400).json({ error: `Complete step ${done + 1} before step ${n}.` });
    return false;
  }
  return true;
}

router.get("/:applicationId", async (req, res) => {
  const application = await ownedApplication(req.params.applicationId, req.user._id);
  if (!application) return res.status(404).json({ error: "That application was not found." });
  const record = await progressFor(application);
  res.json(present(application, record));
});

router.post("/:applicationId/1", (req, res, next) => {
  upload.single("passport")(req, res, (error) => {
    if (error) {
      const message = error.code === "LIMIT_FILE_SIZE" ? "That file is too large. The limit is 5 MB." : error.message;
      return res.status(400).json({ error: message });
    }
    next();
  });
}, async (req, res) => {
  const application = await ownedApplication(req.params.applicationId, req.user._id);
  if (!application) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(404).json({ error: "That application was not found." });
  }
  if (req.user.role !== "applicant") {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(403).json({ error: "Only the customer can complete these steps." });
  }
  const parsed = stepOne.safeParse(req.body);
  if (!parsed.success) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: parsed.error.issues[0]?.message || "Check the form and try again." });
  }
  const body = parsed.data;
  const record = await progressFor(application);
  if (!guardStep(record, 1, res)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return;
  }
  if (!phoneOk(body.phone)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: "Enter a phone number we can read." });
  }
  const birth = pastDate(body.dateOfBirth, "Date of birth");
  if (birth) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: birth });
  }
  if (body.passportIssue) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.passportIssue) || pastDate(body.passportIssue, "Passport date of issue")) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: "Passport date of issue must be today or earlier." });
    }
  }
  const expiry = futureDate(body.passportExpiry, "Passport date of expiry");
  if (expiry) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: expiry });
  }
  const previous = record?.steps?.find((step) => step.n === 1);
  const kept = (previous?.files || []).find((file) => file.slot === "passport");
  if (!req.file && !kept) {
    return res.status(400).json({ error: "Upload the passport copy." });
  }
  let files = previous?.files || [];
  if (req.file) {
    if (kept) removeStored(kept.storedName);
    files = [{ slot: "passport", originalName: safeOriginalName(req.file.originalname), storedName: req.file.filename }];
  }
  const view = await remember(application, 1, body, files);
  res.json(view);
});

router.post("/:applicationId/2", (req, res, next) => {
  upload.fields([
    { name: "photo", maxCount: 1 },
    { name: "extra", maxCount: 1 }
  ])(req, res, (error) => {
    if (error) {
      const message = error.code === "LIMIT_FILE_SIZE" ? "That file is too large. The limit is 5 MB." : error.message;
      return res.status(400).json({ error: message });
    }
    next();
  });
}, async (req, res) => {
  const application = await ownedApplication(req.params.applicationId, req.user._id);
  const incoming = req.files || {};
  const fresh = ["photo", "extra"].flatMap((slot) => incoming[slot] || []);
  if (!application) {
    fresh.forEach((file) => fs.unlink(file.path, () => {}));
    return res.status(404).json({ error: "That application was not found." });
  }
  if (req.user.role !== "applicant") {
    fresh.forEach((file) => fs.unlink(file.path, () => {}));
    return res.status(403).json({ error: "Only the customer can complete these steps." });
  }
  const record = await progressFor(application);
  if (!guardStep(record, 2, res)) {
    fresh.forEach((file) => fs.unlink(file.path, () => {}));
    return;
  }
  const previous = record?.steps?.find((step) => step.n === 2);
  const kept = new Map((previous?.files || []).map((file) => [file.slot, file]));
  if (!incoming.photo?.length && !kept.has("photo")) {
    fresh.forEach((file) => fs.unlink(file.path, () => {}));
    return res.status(400).json({ error: "Upload a photograph." });
  }
  const files = ["photo", "extra"].map((slot) => {
    const next = incoming[slot]?.[0];
    if (!next) return kept.get(slot) || null;
    const old = kept.get(slot);
    if (old) removeStored(old.storedName);
    return { slot, originalName: safeOriginalName(next.originalname), storedName: next.filename };
  }).filter(Boolean);
  const view = await remember(application, 2, {}, files);
  res.json(view);
});

router.post("/:applicationId/3", validate(stepThree), async (req, res) => {
  const application = await ownedApplication(req.params.applicationId, req.user._id);
  if (!application) return res.status(404).json({ error: "That application was not found." });
  if (req.user.role !== "applicant") return res.status(403).json({ error: "Only the customer can complete these steps." });
  const record = await progressFor(application);
  if (!guardStep(record, 3, res)) return;
  const start = futureDate(req.body.intendedStart, "Intended start");
  if (start) return res.status(400).json({ error: start });
  const view = await remember(application, 3, req.body, []);
  res.json(view);
});

router.post("/:applicationId/4", validate(stepFour), async (req, res) => {
  const application = await ownedApplication(req.params.applicationId, req.user._id);
  if (!application) return res.status(404).json({ error: "That application was not found." });
  if (req.user.role !== "applicant") return res.status(403).json({ error: "Only the customer can complete these steps." });
  const record = await progressFor(application);
  if (!guardStep(record, 4, res)) return;
  if (req.body.previousRefusal === "yes" && req.body.refusalDetail.length < 2) {
    return res.status(400).json({ error: "Add a short note about the refusal." });
  }
  const view = await remember(application, 4, req.body, []);
  res.json(view);
});

router.post("/:applicationId/5", validate(stepFive), async (req, res) => {
  const application = await ownedApplication(req.params.applicationId, req.user._id);
  if (!application) return res.status(404).json({ error: "That application was not found." });
  if (req.user.role !== "applicant") return res.status(403).json({ error: "Only the customer can complete these steps." });
  const record = await progressFor(application);
  if (!guardStep(record, 5, res)) return;
  const view = await remember(application, 5, { confirm: true }, []);
  res.json(view);
});

export default router;
