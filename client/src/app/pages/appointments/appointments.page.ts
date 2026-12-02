import { Component, inject, signal } from "@angular/core";
import { AppointmentCardComponent } from "../../components/appointment-card/appointment-card.component";
import { DashboardService } from "../../core/dashboard.service";
import { AppointmentView } from "../../core/models";

@Component({
  selector: "app-appointments-page",
  standalone: true,
  imports: [AppointmentCardComponent],
  styles: [`
    .meetings { background: var(--color-card); border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; }
    .meetings-head { padding: 22px 24px 18px; }
    .kicker { margin: 0; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-accent-text); }
    h2 { margin: 4px 0 0; font-size: 22px; line-height: 1.2; color: var(--color-heading); letter-spacing: -0.02em; }
    .lead { margin: 8px 0 0; max-width: 62ch; color: var(--color-muted); font-size: 14px; line-height: 1.5; }
    .empty { padding: 28px 24px 32px; border-top: 1px solid var(--color-border); }
    .empty strong { display: block; color: var(--color-heading); font-size: 15px; }
    .empty p { margin: 6px 0 0; color: var(--color-muted); font-size: 14px; line-height: 1.5; }
    .form-error, .skeleton { margin: 0 24px 24px; }
    @media (max-width: 800px) {
      .meetings-head, .empty { padding-left: 16px; padding-right: 16px; }
    }
  `],
  template: `
    <article class="meetings">
      <header class="meetings-head">
        <p class="kicker">Appointments</p>
        <h2>Meetings with Euroza</h2>
        <p class="lead">Euroza sets the time. Once a meeting is booked, you can ask for a new one from this page.</p>
      </header>
      @if (loading()) {
        <div class="skeleton skeleton-block"></div>
      } @else if (error()) {
        <p class="form-error">{{ error() }}</p>
      } @else if (items().length === 0) {
        <div class="empty">
          <strong>No meeting booked</strong>
          <p>When the team arranges a time, the date and consultant appear here.</p>
        </div>
      } @else {
        @for (item of items(); track item.id) {
          <app-appointment-card [appointment]="item" />
        }
      }
    </article>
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
