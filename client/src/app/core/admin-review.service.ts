import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";

export interface AdminAccount {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  verifiedAt: string | null;
  createdAt: string;
  files?: number;
  latestStatus?: string;
}

export interface AdminApplication {
  id: string;
  title: string;
  country: string;
  visaType: string;
  routeLabel: string;
  programName: string;
  currentStep: number;
  status: "started" | "in_progress" | "submitted" | "decided";
  statusLabel: string;
  nextStepText: string;
  createdAt: string;
}

export interface AdminStepFile {
  slot: string;
  name: string;
  url: string;
}

export interface AdminStep {
  n: number;
  completedAt: string;
  data: Record<string, string | number | boolean>;
  files: AdminStepFile[];
}

export interface AdminDocument {
  id: string;
  applicationId: string;
  name: string;
  status: "missing" | "under_review" | "verified" | "invalid" | "incomplete";
  statusLabel: string;
  uploadedAt: string | null;
  url: string;
}

export interface AdminUserFile {
  user: AdminAccount;
  applications: AdminApplication[];
  steps: { id: string; applicationId: string; steps: AdminStep[] }[];
  documents: AdminDocument[];
  appointments: { id: string; applicationId: string; title: string; dateTime: string; status: string }[];
  updates: { id: string; title: string; message: string; read: boolean; createdAt: string }[];
}

export interface AdminLead {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  country: string;
  kind: string;
  message: string;
  createdAt: string;
}

export interface AdminSchedule {
  id: string;
  source: "request" | "booked";
  userId: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  when: string;
  whenLocal: string;
  adjusted: boolean;
  kind: string;
  createdAt: string;
}

export interface AdminOverview {
  counts: { customers: number; applications: number; schedules: number; openFiles: number; leads: number };
  leads: AdminLead[];
  schedules: AdminSchedule[];
  applications: { id: string; userId: string; name: string; email: string; title: string; country: string; step: number; status: string; statusLabel: string; createdAt: string }[];
}

@Injectable({ providedIn: "root" })
export class AdminReviewService {
  private readonly http = inject(HttpClient);

  overview() {
    return this.http.get<AdminOverview>("/api/admin-review/overview");
  }

  users() {
    return this.http.get<{ users: AdminAccount[] }>("/api/admin-review/users");
  }

  user(id: string) {
    return this.http.get<AdminUserFile>(`/api/admin-review/users/${id}`);
  }

  applicationStatus(id: string, status: string) {
    return this.http.patch<{ application: AdminApplication }>(`/api/admin-review/applications/${id}/status`, { status });
  }

  setScheduleTime(id: string, source: "request" | "booked", dateTime: string) {
    return this.http.patch<{ emailed: boolean; schedule: Pick<AdminSchedule, "id" | "source" | "when" | "whenLocal" | "adjusted" | "kind"> }>(`/api/admin-review/schedules/${id}`, { source, dateTime });
  }

  documentStatus(id: string, status: string) {
    return this.http.patch<{ document: { id: string; status: string; statusLabel: string } }>(`/api/admin-review/documents/${id}/status`, { status });
  }

  download(url: string) {
    return this.http.get(url, { responseType: "blob" });
  }
}
