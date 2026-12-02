import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AdminOverview, AdminReviewService, AdminSchedule } from "../../core/admin-review.service";

@Component({
  selector: "app-admin-desk-page",
  standalone: true,
  imports: [RouterLink],
  styles: [`
    :host { display: block; color: #172b63; }
    .kicker { margin: 0; font-size: 11px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #8b680e; }
    h2 { margin: 4px 0 0; font-size: 28px; letter-spacing: -.03em; }
    .intro { margin: 8px 0 0; color: #445068; max-width: 640px; }
    .counts { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin: 18px 0; }
    .note { margin: 6px 0 0; color: #445068; font-size: 14px; line-height: 1.45; }
    .count { background: #fff; border: 1px solid #e6eef8; border-radius: 16px; padding: 14px 16px; }
    .count b { display: block; font-size: 28px; letter-spacing: -.03em; }
    .count span { color: #667085; font-size: 13px; }
    .board { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
    .panel { background: #fff; border: 1px solid #e6eef8; border-radius: 18px; padding: 16px; box-shadow: 0 10px 28px #172b630c; }
    .panel h3 { margin: 4px 0 12px; font-size: 20px; }
    .row { display: grid; gap: 2px; padding: 12px; border: 1px solid #eef2f7; border-radius: 12px; text-decoration: none; color: inherit; margin-top: 8px; }
    a.row:hover { border-color: #d9e3f2; background: #f7f9fc; }
    .row strong { font-size: 15px; }
    .row small { color: #667085; }
    .meta { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .pill { display: inline-flex; border-radius: 999px; padding: 3px 8px; font-size: 11px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; background: #f2f4f7; color: #667085; }
    .pill.review { background: #fff6d4; color: #8b680e; }
    .pill.progress { background: #e8f0fe; color: #1d4ed8; }
    .pill.decided { background: #e7f6ee; color: #0c6b4c; }
    .when { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; margin-top: 10px; }
    .when label { display: grid; gap: 4px; color: #667085; font-size: 12px; font-weight: 700; }
    .when input { height: 36px; border: 1px solid #d5deee; border-radius: 8px; padding: 0 10px; color: #172b63; font: inherit; background: #fff; }
    .when button { height: 36px; border-radius: 8px; padding: 0 12px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .when .save { border: 0; background: #172b63; color: #fff; }
    .when .save:disabled { opacity: .6; cursor: default; }
    .when .ghost { border: 1px solid #d5deee; background: #fff; color: #172b63; }
    .saved { margin: 6px 0 0; color: #0c6b4c; font-size: 13px; }
    .saved.warn { color: #b42318; }
    .name-link { color: inherit; text-decoration: none; }
    .name-link:hover { text-decoration: underline; }
    .muted { color: #667085; margin: 0; }
    .err { margin: 0; color: #b42318; background: #fef3f2; border-radius: 12px; padding: 10px 12px; }
    @media (max-width: 900px) {
      .counts, .board { grid-template-columns: 1fr; }
    }
  `],
  template: `
    @if (loading()) {
      <article class="panel"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <p class="err">{{ error() }}</p>
    } @else if (desk()) {
      @if (desk(); as current) {
      <p class="kicker">Office</p>
      <h2>Dashboard</h2>
      <p class="intro">Leads from the contact page, appointment requests, and applications. Open a row when that person has an account.</p>
      <div class="counts">
        <article class="count"><b>{{ current.counts.leads }}</b><span>Leads</span></article>
        <article class="count"><b>{{ current.counts.schedules }}</b><span>Schedules</span></article>
        <article class="count"><b>{{ current.counts.applications }}</b><span>Applications</span></article>
        <article class="count"><b>{{ current.counts.openFiles }}</b><span>Open files</span></article>
        <article class="count"><b>{{ current.counts.customers }}</b><span>Customers</span></article>
      </div>
      <div class="board">
        <section class="panel">
          <p class="kicker">Scheduling</p>
          <h3>Appointments</h3>
          @for (item of current.schedules; track item.id) {
            <article class="row">
              <strong>
                @if (item.userId) {
                  <a class="name-link" [routerLink]="['/admin/files']" [queryParams]="{ user: item.userId }">{{ item.name }}</a>
                } @else {
                  {{ item.name }}
                }
              </strong>
              <small>{{ item.email }}@if (item.phone) { · {{ item.phone }} }</small>
              <span class="meta">
                <span class="pill">{{ item.kind }}</span>
                <span class="pill review">{{ shownWhen(item.when) }}</span>
                @if (item.adjusted) { <span class="pill decided">Time set</span> }
                @if (item.country) { <span class="pill">{{ item.country }}</span> }
                @if (!item.userId) { <span class="pill">No account yet</span> }
              </span>
              @if (editingId() === item.id) {
                <form class="when" novalidate (submit)="saveTime(item, $event)">
                  <label>Date
                    <input type="date" name="day" [value]="dayFor(item)">
                  </label>
                  <label>Time
                    <input type="time" name="clock" [value]="clockFor(item)">
                  </label>
                  <button class="save" type="submit" [disabled]="savingId() === item.id">{{ savingId() === item.id ? "Saving…" : "Save time" }}</button>
                  <button class="ghost" type="button" (click)="editingId.set('')">Cancel</button>
                </form>
              } @else {
                <div class="when">
                  <button class="ghost" type="button" (click)="startEdit(item)">Change time</button>
                </div>
              }
              @if (noticeId() === item.id && notice()) { <p class="saved" [class.warn]="!noticeOk()">{{ notice() }}</p> }
            </article>
          } @empty {
            <p class="muted">No one has asked for an appointment yet.</p>
          }
        </section>
        <section class="panel">
          <p class="kicker">Files</p>
          <h3>Applications</h3>
          @for (item of current.applications; track item.id) {
            <a class="row" [routerLink]="item.userId ? ['/admin/files'] : null" [queryParams]="item.userId ? { user: item.userId } : null">
              <strong>{{ item.name }}</strong>
              <small>{{ item.title }}</small>
              <span class="meta">
                <span class="pill" [class]="statusClass(item.status)">{{ item.statusLabel }}</span>
                <span class="pill">Step {{ item.step }} of 5</span>
              </span>
            </a>
          } @empty {
            <p class="muted">No applications yet.</p>
          }
        </section>
      </div>
      <section class="panel" style="margin-top:16px">
        <p class="kicker">Contact page</p>
        <h3>Leads</h3>
        @for (item of current.leads; track item.id) {
          @if (item.userId) {
            <a class="row" [routerLink]="['/admin/files']" [queryParams]="{ user: item.userId }">
              <strong>{{ item.name }}</strong>
              <small>{{ item.email }}@if (item.phone) { · {{ item.phone }} }</small>
              <p class="note">{{ item.message }}</p>
              <span class="meta">
                <span class="pill review">{{ item.kind }}</span>
                @if (item.topic) { <span class="pill">{{ item.topic }}</span> }
                @if (item.country) { <span class="pill">{{ item.country }}</span> }
                <span class="pill">{{ shownWhen(item.createdAt) }}</span>
              </span>
            </a>
          } @else {
            <article class="row">
              <strong>{{ item.name }}</strong>
              <small>{{ item.email }}@if (item.phone) { · {{ item.phone }} }</small>
              <p class="note">{{ item.message }}</p>
              <span class="meta">
                <span class="pill review">{{ item.kind }}</span>
                @if (item.topic) { <span class="pill">{{ item.topic }}</span> }
                @if (item.country) { <span class="pill">{{ item.country }}</span> }
                <span class="pill">{{ shownWhen(item.createdAt) }}</span>
              </span>
            </article>
          }
        } @empty {
          <p class="muted">No leads yet.</p>
        }
      </section>
      }
    }
  `
})
export class AdminDeskPage {
  private readonly api = inject(AdminReviewService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly desk = signal<AdminOverview | null>(null);
  readonly editingId = signal("");
  readonly savingId = signal("");
  readonly noticeId = signal("");
  readonly notice = signal("");
  readonly noticeOk = signal(true);
  private readonly drafts = signal<Record<string, string>>({});

  constructor() {
    this.api.overview().subscribe({
      next: (desk) => {
        this.desk.set(desk);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "The office dashboard could not be opened.");
      }
    });
  }

  startEdit(item: AdminSchedule): void {
    this.notice.set("");
    this.noticeOk.set(true);
    this.remember(item.id, item.whenLocal || this.toLocalInput(item.when));
    this.editingId.set(item.id);
  }

  draftFor(item: AdminSchedule): string {
    return this.drafts()[item.id] ?? item.whenLocal ?? "";
  }

  dayFor(item: AdminSchedule): string {
    const value = this.draftFor(item);
    return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";
  }

  clockFor(item: AdminSchedule): string {
    const value = this.draftFor(item);
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) ? value.slice(11, 16) : "";
  }

  remember(id: string, value: string): void {
    this.drafts.update((current) => ({ ...current, [id]: value }));
  }

  saveTime(item: AdminSchedule, event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const day = String(data.get("day") || "");
    const clock = String(data.get("clock") || "").slice(0, 5);
    const dateTime = day + "T" + clock;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dateTime)) {
      this.noticeId.set(item.id);
      this.noticeOk.set(false);
      this.notice.set("Choose a date and a time.");
      return;
    }
    this.savingId.set(item.id);
    this.notice.set("");
    this.api.setScheduleTime(item.id, item.source, dateTime).subscribe({
      next: (response) => {
        const desk = this.desk();
        if (desk) {
          this.desk.set({
            ...desk,
            schedules: desk.schedules.map((row) => row.id === item.id ? { ...row, ...response.schedule } : row)
          });
        }
        this.savingId.set("");
        this.editingId.set("");
        this.noticeId.set(item.id);
        this.noticeOk.set(response.emailed);
        this.notice.set(response.emailed
          ? "The new time is saved, and Euroza emailed " + item.email + "."
          : "The new time is saved, but the email did not go out.");
      },
      error: (error: HttpErrorResponse) => {
        this.savingId.set("");
        this.noticeId.set(item.id);
        this.noticeOk.set(false);
        this.notice.set(error.error?.error || "Could not save that time.");
      }
    });
  }

  private toLocalInput(value: string): string {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) && value.length === 16) return value;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (part: number) => String(part).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  shownWhen(value: string): string {
    if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return value;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
  }

  statusClass(status: string): string {
    if (status === "in_progress") return "pill progress";
    if (status === "decided") return "pill decided";
    return "pill review";
  }
}
