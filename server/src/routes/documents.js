import fs from "fs";
import path from "path";
import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { z } from "zod";
import { Application } from "../models/Application.js";
import { DocumentFile } from "../models/Document.js";
import { requireAuth, loadUser, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { presentDocument } from "./dashboard.js";
import { resolveStoredFile, syncStepDocuments } from "../sync-documents.js";

const router = Router();
const uploadRoot = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadRoot, { recursive: true });

const allowed = new Set(["application/pdf", "image/jpeg", "image/jpg", "image/pjpeg", "image/png"]);
const allowedExt = new Set([".pdf", ".jpg", ".jpeg", ".png"]);

const storage = multer.diskStorage({
  destination: uploadRoot,
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = [".pdf", ".jpg", ".jpeg", ".png"].includes(ext) ? ext : "";
    cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${safe}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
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

const statusSchema = z.object({
  status: z.enum(["verified", "invalid", "incomplete"], { message: "Choose a document status." })
});

router.use(requireAuth, loadUser);

async function ownedDocument(id, userId) {
  if (!mongoose.isValidObjectId(id)) return null;
  const document = await DocumentFile.findById(id);
  if (!document) return null;
  const application = await Application.findOne({ _id: document.application, user: userId }).select("_id");
  if (!application) return null;
  return document;
}

router.get("/", async (req, res) => {
  const applications = await Application.find({ user: req.user._id }).select("_id");
  for (const item of applications) await syncStepDocuments(item._id);
  const documents = await DocumentFile.find({ application: { $in: applications.map((item) => item._id) } }).sort({ _id: 1 });
  const uploaded = documents.filter((file) => file.status !== "missing").length;
  res.json({
    uploaded,
    total: documents.length,
    items: documents.map(presentDocument)
  });
});

router.post("/:id/upload", (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      const message = error.code === "LIMIT_FILE_SIZE" ? "That file is too large. The limit is 5 MB." : error.message;
      return res.status(400).json({ error: message });
    }
    next();
  });
}, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose a PDF, JPG, or PNG." });
  const document = await ownedDocument(req.params.id, req.user._id);
  if (!document) {
    fs.unlink(req.file.path, () => {});
    return res.status(404).json({ error: "That document was not found." });
  }
  if (document.status === "under_review" || document.status === "verified") {
    fs.unlink(req.file.path, () => {});
    return res.status(400).json({ error: "This document is already with Euroza. Upload again only if it is marked invalid or incomplete." });
  }
  const previousFile = resolveStoredFile(document.storedName);
  if (previousFile) fs.unlink(previousFile, () => {});
  document.fileUrl = `/api/documents/${document._id}/file`;
  document.storedName = req.file.filename;
  document.uploadedAt = new Date();
  document.status = "under_review";
  await document.save();
  res.json({ document: presentDocument(document) });
});

router.get("/:id/file", async (req, res) => {
  const document = await ownedDocument(req.params.id, req.user._id);
  if (!document) return res.status(404).json({ error: "That document was not found." });
  const record = await DocumentFile.findById(document._id).lean();
  const filePath = resolveStoredFile(record?.storedName);
  if (!filePath) return res.status(404).json({ error: "No file has been uploaded yet." });
  res.sendFile(filePath);
});

router.patch("/:id/status", requireRole("consultant", "admin"), validate(statusSchema), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "That document was not found." });
  const document = await DocumentFile.findById(req.params.id);
  if (!document) return res.status(404).json({ error: "That document was not found." });
  if (req.user.role === "consultant") {
    const application = await Application.findById(document.application).populate("user", "assignedConsultant");
    const assigned = application?.user?.assignedConsultant;
    if (!assigned || String(assigned) !== String(req.user._id)) {
      return res.status(403).json({ error: "That file belongs to another consultant." });
    }
  }
  if (!document.storedName) return res.status(400).json({ error: "The applicant has not uploaded this document." });
  document.status = req.body.status;
  await document.save();
  res.json({ document: presentDocument(document) });
});

export default router;
