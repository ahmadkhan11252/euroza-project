import { Component, inject, input, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DashboardService } from "../../core/dashboard.service";
import { AppointmentView, formatWhen } from "../../core/models";

@Component({
  selector: "app-appointment-card",
  standalone: true,
  imports: [FormsModule],
  styles: [`
    :host { display: block; border-top: 1px solid var(--color-border); }
    .row { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; padding: 16px 24px; }
    strong { display: block; color: var(--color-heading); font-size: 15px; }
    time, .who { display: block; margin-top: 2px; color: var(--color-muted); font-size: 14px; }
    time { color: #98a2b3; font-size: 12px; font-weight: 650; }
    .side { display: flex; align-items: center; gap: 10px; flex: none; }
    .state { font-size: 12px; font-weight: 700; color: var(--color-heading); background: var(--color-page); border-radius: 999px; padding: 4px 10px; }
    .change, .save { height: 34px; border-radius: 8px; padding: 0 12px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .change { border: 1px solid var(--color-border); background: var(--color-card); color: var(--color-heading); }
    .save { border: 0; background: var(--color-primary); color: var(--color-on-primary); }
    .save:disabled { opacity: 0.6; cursor: default; }
    form { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; padding: 0 24px 16px; }
    label { display: grid; gap: 4px; color: var(--color-muted); font-size: 12px; font-weight: 700; }
    input { height: 38px; border: 1px solid var(--color-border); border-radius: 8px; padding: 0 10px; color: var(--color-text); }
    .fine { margin: 0; padding: 0 24px 16px; color: var(--color-muted); font-size: 13px; }
    @media (max-width: 800px) {
      .row { flex-direction: column; padding-left: 16px; padding-right: 16px; }
    }
  `],
  template: `
    <article>
      <div class="row">
        <div>
          <strong>{{ view().title }}</strong>
          <time [attr.datetime]="view().dateTime">{{ when() }}</time>
          <span class="who">{{ view().consultantName }}</span>
        </div>
        <div class="side">
          <span class="state">{{ stateLabel() }}</span>
          @if (!editing()) {
            <button class="change" type="button" (click)="editing.set(true)">Reschedule</button>
          }
        </div>
      </div>
      @if (editing()) {
        <form (ngSubmit)="save()">
          <label>New date and time
            <input type="datetime-local" name="when" [(ngModel)]="dateTime" required>
          </label>
          <button class="save" type="submit" [disabled]="busy()">{{ busy() ? "Saving…" : "Save time" }}</button>
          <button class="change" type="button" (click)="editing.set(false)">Cancel</button>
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

  stateLabel(): string {
    const status = this.view().status;
    if (status === "rescheduled") return "Rescheduled";
    if (status === "scheduled") return "Scheduled";
    return status ? status.charAt(0).toUpperCase() + status.slice(1) : "Scheduled";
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
