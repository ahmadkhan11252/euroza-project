import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView, toneFor } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-applications-page",
  standalone: true,
  imports: [RouterLink, RevealDirective],
  template: `
    <section class="stack" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
      <article class="card">
        <p class="label">My applications</p>
        <h2>Visa files on this account</h2>
        <p class="muted">Each file is the record Euroza keeps. It is not a visa decision.</p>
      </article>
      @if (loading()) {
        <article class="card"><div class="skeleton skeleton-title"></div></article>
      } @else if (error()) {
        <article class="card error-card"><p class="form-error">{{ error() }}</p><button class="btn" type="button" (click)="load()">Try again</button></article>
      } @else if (items().length === 0) {
        <article class="card"><p class="muted">No application has been opened yet.</p></article>
      } @else {
        @for (item of items(); track item.id) {
          <article class="card">
            <div class="card-head">
              <h2>{{ item.title }}</h2>
              <span class="chip" [attr.data-tone]="tone(item.status)">{{ item.statusLabel }}</span>
            </div>
            <p class="muted">Step {{ item.currentStep }} of 5. {{ item.nextStepText }}</p>
            <a class="btn" [routerLink]="item.status === 'submitted' || item.status === 'decided' ? ['/applications', item.id] : ['/applications', item.id, 'steps']">{{ item.status === 'submitted' || item.status === 'decided' ? 'View application' : 'Continue application' }}</a>
          </article>
        }
      }
    </section>
  `
})
export class ApplicationsPage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly items = signal<ApplicationView[]>([]);
  readonly tone = toneFor;

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set("");
    this.api.applications().subscribe({
      next: (response) => {
        this.items.set(response.applications);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not load applications.");
      }
    });
  }
}
