import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { AppointmentView, ApplicationView, CountryOffer, DashboardPayload, DocumentSummary, DocumentView, PublicUser, UpdateView } from "./models";

@Injectable({ providedIn: "root" })
export class DashboardService {
  private readonly http = inject(HttpClient);

  login(email: string, password: string) {
    return this.http.post<{ token: string; user: PublicUser }>("/api/auth/login", { email, password });
  }

  register(name: string, email: string, password: string) {
    return this.http.post<{ token: string; user: PublicUser }>("/api/auth/register", { name, email, password });
  }

  me() {
    return this.http.get<{ user: PublicUser }>("/api/auth/me");
  }

  dashboard() {
    return this.http.get<DashboardPayload>("/api/dashboard");
  }

  applications() {
    return this.http.get<{ applications: ApplicationView[] }>("/api/applications");
  }

  countries() {
    return this.http.get<{ countries: CountryOffer[] }>("/api/countries");
  }

  startApplication(countryId: string, routeId: string) {
    return this.http.post<{ application: ApplicationView; created: boolean }>("/api/applications", { countryId, routeId });
  }

  application(id: string) {
    return this.http.get<{ application: ApplicationView }>(`/api/applications/${id}`);
  }

  documents() {
    return this.http.get<DocumentSummary>("/api/documents");
  }

  upload(id: string, file: File) {
    const body = new FormData();
    body.append("file", file);
    return this.http.post<{ document: DocumentView }>(`/api/documents/${id}/upload`, body);
  }

  appointments() {
    return this.http.get<{ appointments: AppointmentView[] }>("/api/appointments");
  }

  reschedule(id: string, dateTime: string) {
    return this.http.patch<{ appointment: AppointmentView }>(`/api/appointments/${id}/reschedule`, { dateTime });
  }

  updates() {
    return this.http.get<{ updates: UpdateView[] }>("/api/updates");
  }

  markRead(id: string) {
    return this.http.patch<{ update: UpdateView }>(`/api/updates/${id}/read`, {});
  }
}
