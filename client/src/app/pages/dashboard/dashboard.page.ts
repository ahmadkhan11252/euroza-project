import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { DashboardService } from "../../core/dashboard.service";
import { DashboardPayload } from "../../core/models";
import { ApplicationCardComponent } from "../../components/application-card/application-card.component";
import { AppointmentCardComponent } from "../../components/appointment-card/appointment-card.component";
import { DocumentsCardComponent } from "../../components/documents-card/documents-card.component";
import { UpdatesCardComponent } from "../../components/updates-card/updates-card.component";

@Component({
  selector: "app-dashboard-page",
  standalone: true,
  imports: [ApplicationCardComponent, AppointmentCardComponent, DocumentsCardComponent, UpdatesCardComponent],
  template: `
    @if (loading()) {
      <section class="grid-2" aria-hidden="true">
        <article class="card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-block"></div></article>
        <article class="card"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line"></div></article>
      </section>
      <section class="grid-2">
        <article class="card"><div class="skeleton skeleton-block"></div></article>
        <article class="card"><div class="skeleton skeleton-block"></div></article>
      </section>
    } @else if (error()) {
      <article class="card error-card">
        <h2>The dashboard did not load</h2>
        <p class="muted">{{ error() }}</p>
        <button class="btn" type="button" (click)="load()">Try again</button>
      </article>
    } @else if (data()) {
      <section class="grid-2">
        @if (data()!.currentApplication) {
          <app-application-card [application]="data()!.currentApplication!" />
        } @else {
          <article class="card">
            <p class="label">Current application</p>
            <h2>No application on file yet</h2>
            <p class="muted">When a visa file is opened for this account, the steps will show here.</p>
          </article>
        }
        @if (data()!.nextAppointment) {
          <app-appointment-card [appointment]="data()!.nextAppointment!" />
        } @else {
          <article class="card">
            <p class="label">Next appointment</p>
            <h2>Nothing booked</h2>
            <p class="muted">Your consultant will add the next session here.</p>
          </article>
        }
      </section>
      <section class="grid-2 grid-fill">
        <app-documents-card [summary]="data()!.documents" />
        <app-updates-card [updates]="data()!.updates" />
      </section>
    }
  `
})
export class DashboardPage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly data = signal<DashboardPayload | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set("");
    this.api.dashboard().subscribe({
      next: (payload) => {
        this.data.set(payload);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Check your connection and try again.");
      }
    });
  }
}
