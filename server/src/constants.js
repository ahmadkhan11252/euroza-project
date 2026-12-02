export const STEP_LABELS = [
  "Consultation",
  "Documents",
  "Application",
  "Embassy review",
  "Decision"
];

export const VISA_LABELS = {
  student: "Student Visa",
  work_permit: "Work Permit",
  job_seeker: "Job Seeker Visa",
  visit: "Visit Visa"
};

export const STATUS_LABELS = {
  started: "Started",
  in_progress: "In progress",
  submitted: "Submitted",
  decided: "Decided"
};

export const DOCUMENT_STATUS_LABELS = {
  missing: "Missing",
  under_review: "Under review",
  verified: "Verified",
  invalid: "Invalid",
  incomplete: "Incomplete"
};

export function applicationTitle(application) {
  if (application.routeLabel) return `${application.routeLabel} — ${application.country}`;
  const visa = VISA_LABELS[application.visaType] || "Visa";
  const program = application.programName ? ` (${application.programName})` : "";
  return `${visa} — ${application.country}${program}`;
}

export function stepsFor(currentStep) {
  return STEP_LABELS.map((label, index) => {
    const n = index + 1;
    let state = "upcoming";
    if (n < currentStep) state = "complete";
    if (n === currentStep) state = "current";
    return { n, label, state };
  });
}

export function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "there";
}

export function publicUser(user) {
  const consultant = user.assignedConsultant;
  const consultantName = consultant && typeof consultant === "object" ? consultant.name : null;
  return {
    id: user._id,
    name: user.name,
    firstName: firstName(user.name),
    email: user.email,
    role: user.role,
    assignedConsultant: consultantName,
    createdAt: user.createdAt
  };
}
