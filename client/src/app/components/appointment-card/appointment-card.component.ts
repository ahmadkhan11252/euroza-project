import { Component, inject, input, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DashboardService } from "../../core/dashboard.service";
import { AppointmentView, formatWhen } from "../../core/models";

@Component({
  selector: "app-appointment-card",
  standalone: true,
  imports: [FormsModule],
  template: `
    <article class="card appointment-card">
      <p class="label">Next appointment</p>
      <h2>{{ view().title }}</h2>
      <p class="muted">{{ when() }}</p>
      <p class="muted">{{ view().consultantName }}</p>
      @if (!editing()) {
        <button class="btn btn-ghost" type="button" (click)="editing.set(true)">Reschedule</button>
      } @else {
        <form class="reschedule" (ngSubmit)="save()">
          <label class="field">New date and time
            <input type="datetime-local" name="when" [(ngModel)]="dateTime" required>
          </label>
          <button class="btn" type="submit" [disabled]="busy()">Save</button>
        </form>
      }
      @if (message()) { <p class="fine">{{ message() }}</p> }
    </article>
  `
})
export class AppointmentCardComponent {
  private readonly api = inject(DashboardService);
  readonly appointment = input.required<AppointmentView>();
  readonly current = signal<AppointmentView | null>(null);
  readonly editing = signal(false);
  readonly busy = signal(false);
  readonly message = signal("");
  dateTime = "";

  view(): AppointmentView {
    return this.current() ?? this.appointment();
  }

  when(): string {
    return formatWhen(this.view().dateTime);
  }

  save(): void {
    if (!this.dateTime) return;
    this.busy.set(true);
    this.message.set("");
    this.api.reschedule(this.view().id, new Date(this.dateTime).toISOString()).subscribe({
      next: (response) => {
        this.current.set(response.appointment);
        this.busy.set(false);
        this.editing.set(false);
        this.message.set("The new time is saved.");
      },
      error: (error) => {
        this.busy.set(false);
        this.message.set(error.error?.error || "Could not reschedule that appointment.");
      }
    });
  }
}
