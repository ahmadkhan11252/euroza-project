import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDatabase, disconnectDatabase } from "./db.js";
import { User } from "./models/User.js";
import { Application } from "./models/Application.js";
import { DocumentFile } from "./models/Document.js";
import { Appointment } from "./models/Appointment.js";
import { Update } from "./models/Update.js";

export const APPLICANT_EMAIL = "amina.rahman@euroza.example";
export const CONSULTANT_EMAIL = "giulia.rossi@euroza.example";

function seedPassword() {
  const value = process.env.SEED_PASSWORD || "";
  if (value.length < 8) {
    throw new Error("Set SEED_PASSWORD in the environment before seeding.");
  }
  return value;
}

export async function seed() {
  const passwordHash = await bcrypt.hash(seedPassword(), 10);

  const consultant = await User.findOneAndUpdate(
    { email: CONSULTANT_EMAIL },
    {
      name: "Giulia Rossi",
      email: CONSULTANT_EMAIL,
      passwordHash,
      role: "consultant",
      assignedConsultant: null
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const applicant = await User.findOneAndUpdate(
    { email: APPLICANT_EMAIL },
    {
      name: "Amina Rahman",
      email: APPLICANT_EMAIL,
      passwordHash,
      role: "applicant",
      assignedConsultant: consultant._id
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const previous = await Application.find({ user: applicant._id }).select("_id");
  const previousIds = previous.map((item) => item._id);
  await DocumentFile.deleteMany({ application: { $in: previousIds } });
  await Appointment.deleteMany({ application: { $in: previousIds } });
  await Application.deleteMany({ user: applicant._id });
  await Update.deleteMany({ user: applicant._id });

  const application = await Application.create({
    user: applicant._id,
    visaType: "student",
    country: "Italy",
    countryId: "italy",
    routeId: "study",
    routeLabel: "Student visa",
    programName: "",
    currentStep: 3,
    status: "in_progress",
    nextStepText: "Upload the bank statement and passport photos, then confirm the interview preparation session."
  });

  await DocumentFile.insertMany([
    { application: application._id, name: "Passport copy", status: "verified", fileUrl: "", uploadedAt: new Date("2026-10-02T09:00:00.000Z") },
    { application: application._id, name: "Academic transcripts", status: "verified", fileUrl: "", uploadedAt: new Date("2026-10-09T09:00:00.000Z") },
    { application: application._id, name: "Language certificate", status: "under_review", fileUrl: "", uploadedAt: new Date("2026-10-28T09:00:00.000Z") },
    { application: application._id, name: "Bank statement", status: "missing", fileUrl: "", uploadedAt: null },
    { application: application._id, name: "Passport photos", status: "missing", fileUrl: "", uploadedAt: null }
  ]);

  await Appointment.create({
    application: application._id,
    title: "Interview preparation",
    dateTime: new Date("2026-11-12T05:30:00.000Z"),
    consultant: consultant._id,
    status: "scheduled"
  });

  await Update.insertMany([
    {
      user: applicant._id,
      title: "Language certificate is under review",
      message: "Giulia Rossi has the language certificate and is checking it against the Italy student visa file.",
      read: false,
      createdAt: new Date("2026-11-04T08:00:00.000Z")
    },
    {
      user: applicant._id,
      title: "Interview preparation is booked",
      message: "The session with Giulia Rossi is on 12 November 2026 at 10:30.",
      read: false,
      createdAt: new Date("2026-11-05T08:00:00.000Z")
    },
    {
      user: applicant._id,
      title: "Two documents are still missing",
      message: "The bank statement and passport photos have not been uploaded.",
      read: false,
      createdAt: new Date("2026-11-06T08:00:00.000Z")
    }
  ]);

  return { applicant: applicant.email, consultant: consultant.email };
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith("seed.js");

if (isDirectRun) {
  try {
    await connectDatabase();
    const result = await seed();
    console.log(`Seeded ${result.applicant} and ${result.consultant}.`);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
