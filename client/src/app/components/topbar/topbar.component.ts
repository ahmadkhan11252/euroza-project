import { Component, inject, signal } from "@angular/core";
import { NavigationEnd, Router, RouterLink } from "@angular/router";
import { filter } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { DashboardService } from "../../core/dashboard.service";
import { UpdateView } from "../../core/models";
import { IconComponent } from "../icon/icon.component";

@Component({
  selector: "app-topbar",
  standalone: true,
  imports: [RouterLink, IconComponent],
  template: `
    <header class="topbar">
      <a class="brand topbar-brand" [routerLink]="auth.admin() ? '/admin' : '/dashboard'" [attr.aria-label]="auth.admin() ? 'Euroza office' : 'Euroza dashboard'">
        <img class="logo" src="logo.jpg" alt="">
      </a>
      <div class="topbar-copy">
        <h1>{{ auth.admin() ? "Welcome back, Euroza" : "Welcome back, " + firstName() }}</h1>
        <p>{{ line() }}</p>
      </div>
      <div class="bell-wrap">
        <button class="bell" type="button" aria-label="Notifications" [attr.aria-expanded]="open()" (click)="toggle()">
          <app-icon name="bell" />
          @if (unread() > 0) { <span class="bell-count">{{ unread() }}</span> }
        </button>
        @if (open()) {
          <div class="notice-panel" role="region" aria-label="Recent updates">
            @for (item of updates(); track item.id) {
              <p><strong>{{ item.title }}</strong>{{ item.message }}</p>
            } @empty {
              <p>No updates yet.</p>
            }
          </div>
        }
      </div>
    </header>
  `
})
export class TopbarComponent {
  readonly auth = inject(AuthService);
  private readonly api = inject(DashboardService);
  private readonly router = inject(Router);

  readonly firstName = signal(this.auth.user()?.firstName || "there");
  readonly line = signal(this.lineFor(this.router.url));
  readonly updates = signal<UpdateView[]>([]);
  readonly unread = signal(0);
  readonly open = signal(false);

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.line.set(this.lineFor(event.urlAfterRedirects));
    });
    this.api.me().subscribe({
      next: (response) => {
        this.auth.user.set(response.user);
        this.firstName.set(response.user.firstName);
      }
    });
    this.loadUpdates();
  }

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.updates().filter((item) => !item.read).forEach((item) => {
        this.api.markRead(item.id).subscribe();
      });
      this.unread.set(0);
    }
  }

  private lineFor(url: string): string {
    const path = url.split("?")[0];
    if (path.startsWith("/profile")) return "Your Euroza account.";
    if (path.startsWith("/applications")) return "Each file, and the step it is on.";
    if (path.startsWith("/documents")) return "The papers on your file.";
    if (path.startsWith("/appointments")) return "Meetings arranged with Euroza.";
    if (path.startsWith("/messages")) return "Notes between you and your consultant.";
    if (path.startsWith("/admin/files")) return "Open a person and update the status they see.";
    if (path.startsWith("/admin")) return "Appointment requests and applications across every account.";
    return "Choose a country, then start the visa you want.";
  }

  private loadUpdates(): void {
    this.api.updates().subscribe({
      next: (response) => {
        this.updates.set(response.updates.slice(0, 5));
        this.unread.set(response.updates.filter((item) => !item.read).length);
      }
    });
  }
}
