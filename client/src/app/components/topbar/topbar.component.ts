import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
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
      <a class="brand topbar-brand" routerLink="/dashboard" aria-label="Euroza dashboard">
        <span class="brand-mark">E</span>
        <span class="brand-name">EUROZA<small>GLOBAL CONSULTANT</small></span>
      </a>
      <div class="topbar-copy">
        <h1>Welcome back, {{ firstName() }}</h1>
        <p>Here is where your visa application stands today.</p>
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
  private readonly auth = inject(AuthService);
  private readonly api = inject(DashboardService);

  readonly firstName = signal(this.auth.user()?.firstName || "there");
  readonly updates = signal<UpdateView[]>([]);
  readonly unread = signal(0);
  readonly open = signal(false);

  constructor() {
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

  private loadUpdates(): void {
    this.api.updates().subscribe({
      next: (response) => {
        this.updates.set(response.updates.slice(0, 5));
        this.unread.set(response.updates.filter((item) => !item.read).length);
      }
    });
  }
}
