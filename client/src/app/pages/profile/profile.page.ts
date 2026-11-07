import { Component, inject, signal } from "@angular/core";
import { DashboardService } from "../../core/dashboard.service";
import { PublicUser } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-profile-page",
  standalone: true,
  imports: [RevealDirective],
  template: `
    <article class="card" appReveal="fade" [revealOnLoad]="true">
      <p class="label">Profile</p>
      @if (loading()) {
        <div class="skeleton skeleton-title"></div>
      } @else if (user()) {
        <h2>{{ user()!.name }}</h2>
        <p class="muted">{{ user()!.email }}</p>
        <p class="muted">Role: {{ user()!.role }}</p>
        <p class="muted">Consultant: {{ user()!.assignedConsultant || "Not assigned yet" }}</p>
      } @else {
        <p class="form-error">{{ error() }}</p>
      }
    </article>
  `
})
export class ProfilePage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly user = signal<PublicUser | null>(null);

  constructor() {
    this.api.me().subscribe({
      next: (response) => {
        this.user.set(response.user);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not load your profile.");
      }
    });
  }
}
