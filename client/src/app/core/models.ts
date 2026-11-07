export interface PublicUser {
  id: string;
  name: string;
  firstName: string;
  email: string;
  role: "applicant" | "consultant" | "admin";
  assignedConsultant: string | null;
  createdAt: string;
}

export interface StepView {
  n: number;
  label: string;
  state: "complete" | "current" | "upcoming";
}

export interface CountryRoute {
  id: string;
  title: string;
  summary: string;
  group: "work" | "study" | "other";
}

export interface CountryOffer {
  id: string;
  name: string;
  flag: string;
  capital: string;
  image: string;
  imageAlt: string;
  summary: string;
  routes: CountryRoute[];
}

export interface ApplicationView {
  id: string;
  title: string;
  visaType: string;
  country: string;
  countryId?: string;
  routeId?: string;
  routeLabel?: string;
  programName: string;
  currentStep: number;
  status: string;
  statusLabel: string;
  nextStepText: string;
  steps: StepView[];
  createdAt?: string;
  documents?: DocumentView[];
}

export interface DocumentView {
  id: string;
  name: string;
  status: "missing" | "under_review" | "verified";
  statusLabel: string;
  fileUrl: string;
  uploadedAt: string | null;
}

export interface DocumentSummary {
  uploaded: number;
  total: number;
  items: DocumentView[];
}

export interface AppointmentView {
  id: string;
  title: string;
  dateTime: string;
  consultantName: string;
  status: string;
}

export interface UpdateView {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface DashboardPayload {
  user: { firstName: string };
  currentApplication: ApplicationView | null;
  nextAppointment: AppointmentView | null;
  documents: DocumentSummary;
  updates: UpdateView[];
}

export function toneFor(status: string): "success" | "warning" | "danger" | "info" {
  if (status === "verified" || status === "decided") return "success";
  if (status === "under_review" || status === "submitted") return "warning";
  if (status === "missing") return "danger";
  return "info";
}

export function formatWhen(value: string | Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date(value));
}
