import { Component, inject, signal } from "@angular/core";
import { AppointmentCardComponent } from "../../components/appointment-card/appointment-card.component";
import { DashboardService } from "../../core/dashboard.service";
import { AppointmentView } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-appointments-page",
  standalone: true,
  imports: [AppointmentCardComponent, RevealDirective],
  template: `
    <div class="reveal-contents" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
    @if (loading()) {
      <article class="card"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="card error-card"><p class="form-error">{{ error() }}</p></article>
    } @else if (items().length === 0) {
      <article class="card"><p class="label">Appointments</p><h2>Nothing booked</h2></article>
    } @else {
      @for (item of items(); track item.id) {
        <app-appointment-card [appointment]="item" />
      }
    }
    </div>
  `
})
export class AppointmentsPage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly items = signal<AppointmentView[]>([]);

  constructor() {
    this.api.appointments().subscribe({
      next: (response) => {
        this.items.set(response.appointments);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not load appointments.");
      }
    });
  }
}
