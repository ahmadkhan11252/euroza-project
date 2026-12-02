import fs from "fs";
import path from "path";
import { CustomerStep } from "./models/CustomerStep.js";
import { DocumentFile } from "./models/Document.js";

const NAMES = {
  passport: "Passport copy",
  photo: "Photograph",
  extra: "Other document"
};

const uploadRoot = path.resolve(process.cwd(), "uploads");

export function resolveStoredFile(storedName) {
  const base = path.basename(String(storedName || ""));
  if (!base) return "";
  const candidates = [path.join(uploadRoot, base), path.join(uploadRoot, "customer-steps", base)];
  return candidates.find((file) => fs.existsSync(file)) || "";
}

export async function syncStepDocuments(applicationId) {
  const record = await CustomerStep.findOne({ application: applicationId });
  if (!record) return;
  for (const step of record.steps || []) {
    for (const file of step.files || []) {
      const name = NAMES[file.slot];
      if (!name || !file.storedName) continue;
      let document = await DocumentFile.findOne({ application: applicationId, name });
      if (!document) document = new DocumentFile({ application: applicationId, name, status: "missing" });
      const replaced = Boolean(document.storedName) && document.storedName !== file.storedName;
      const first = !document.storedName;
      document.storedName = file.storedName;
      if (first || replaced || !document.uploadedAt) document.uploadedAt = new Date();
      if (first || replaced || document.status === "missing" || document.status === "invalid" || document.status === "incomplete") {
        document.status = "under_review";
      }
      await document.save();
      const url = `/api/documents/${document._id}/file`;
      if (document.fileUrl !== url) {
        document.fileUrl = url;
        await document.save();
      }
    }
  }
}
