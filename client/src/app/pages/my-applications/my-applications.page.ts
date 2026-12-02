import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView } from "../../core/models";

@Component({
  selector: "app-my-applications-page",
  standalone: true,
  imports: [RouterLink],
  styles: [`
    :host { display: block; color: #1c2434; }
    .sheet { background: #fff; border: 1px solid #e7ebf3; border-radius: 18px; padding: 22px 22px 8px; }
    .top { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 28px; color: #1e2a78; letter-spacing: -0.03em; }
    .muted { margin: 6px 0 0; color: #98a2b3; }
    .new { display: inline-flex; align-items: center; gap: 6px; background: #c4a15a; color: #1c2434; text-decoration: none; font-weight: 750; border-radius: 10px; padding: 10px 14px; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 12px; letter-spacing: 0.06em; color: #98a2b3; font-weight: 700; padding: 12px 10px; border-bottom: 1px solid #eef1f6; }
    td { padding: 16px 10px; border-bottom: 1px solid #f2f4f7; vertical-align: middle; }
    .job { display: grid; }
    .job strong { font-size: 15px; }
    .job span { color: #98a2b3; font-size: 13px; }
    .id { color: #1d4ed8; font-weight: 750; }
    .pill { display: inline-flex; align-items: center; border-radius: 999px; padding: 4px 10px; font-size: 13px; font-weight: 700; background: #f2f4f7; color: #667085; }
    .pill[data-tone="progress"] { background: #fff4e5; color: #b54708; }
    .pill[data-tone="decided"] { background: #e8f7ee; color: #067647; }
    .view { border: 1px solid #e4e7ec; background: #fff; border-radius: 10px; padding: 8px 14px; text-decoration: none; color: #344054; font-weight: 700; }
    .err { color: #b42318; }
    @media (max-width: 800px) {
      .top { flex-direction: column; }
      table { display: block; overflow-x: auto; }
    }
  `],
  template: `
    <article class="sheet">
      <div class="top">
        <div>
          <h2>My Applications</h2>
          <p class="muted">Track the status of each file. Euroza does not decide the visa.</p>
        </div>
        <a class="new" routerLink="/dashboard">+ New Application</a>
      </div>
      @if (loading()) {
        <div class="skeleton skeleton-block"></div>
      } @else if (error()) {
        <p class="err">{{ error() }}</p>
      } @else if (!items().length) {
        <p class="muted">No application has been opened yet.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>JOB / COUNTRY</th>
              <th>DATE</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (item of items(); track item.id) {
              <tr>
                <td class="id">#{{ shortId(item.id) }}</td>
                <td>
                  <span class="job">
                    <strong>{{ item.routeLabel || item.title }}</strong>
                    <span>{{ item.country }}</span>
                  </span>
                </td>
                <td>{{ when(item.createdAt) }}</td>
                <td><span class="pill" [attr.data-tone]="tone(item.status)">{{ label(item.status) }}</span></td>
                <td><a class="view" [routerLink]="['/applications', item.id]">View</a></td>
              </tr>
            }
          </tbody>
        </table>
      }
    </article>
  `
})
export class MyApplicationsPage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly items = signal<ApplicationView[]>([]);

  constructor() {
    this.api.applications().subscribe({
      next: (response) => {
        this.items.set(response.applications);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not load applications.");
      }
    });
  }

  shortId(id: string): string {
    return id.slice(-6).toUpperCase();
  }

  when(value?: string): string {
    if (!value) return "—";
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
  }

  label(status: string): string {
    if (status === "in_progress") return "In progress";
    if (status === "decided") return "Decided";
    return "Under review";
  }

  tone(status: string): string {
    if (status === "in_progress") return "progress";
    if (status === "decided") return "decided";
    return "review";
  }
}
