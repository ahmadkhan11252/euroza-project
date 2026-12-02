import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";

export interface CustomerStepFile {
  slot: "passport" | "photo" | "extra";
  name: string;
}

export interface CustomerStepView {
  n: number;
  label: string;
  state: "locked" | "open" | "done";
  data: (Record<string, string | number | boolean> & { files?: CustomerStepFile[] }) | null;
}

export interface CustomerStepsView {
  applicationId: string;
  title: string;
  country: string;
  completedThrough: number;
  openStep: number | null;
  handedToTeam: boolean;
  steps: CustomerStepView[];
}

@Injectable({ providedIn: "root" })
export class CustomerStepsService {
  private readonly http = inject(HttpClient);

  load(applicationId: string) {
    return this.http.get<CustomerStepsView>(`/api/customer-steps/${applicationId}`);
  }

  save(applicationId: string, step: number, body: FormData | Record<string, string | boolean>) {
    return this.http.post<CustomerStepsView>(`/api/customer-steps/${applicationId}/${step}`, body);
  }
}
