import { Component, inject, signal } from "@angular/core";
import { DashboardService } from "../../core/dashboard.service";
import { PublicUser } from "../../core/models";

@Component({
  selector: "app-profile-page",
  standalone: true,
  styles: [`
    .account { background: var(--color-card); border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; }
    .account-head { display: flex; align-items: center; gap: 16px; padding: 22px 24px; }
    .avatar {
      width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; flex: none;
      background: var(--color-navy); color: var(--color-accent); font-weight: 700; letter-spacing: 0.04em;
    }
    .kicker { margin: 0; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-accent-text); }
    h2 { margin: 2px 0 0; font-size: 22px; line-height: 1.2; color: var(--color-heading); letter-spacing: -0.02em; }
    .email { margin: 4px 0 0; color: var(--color-muted); font-size: 14px; }
    dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; gap: 1px; background: var(--color-border); border-top: 1px solid var(--color-border); }
    dl div { background: var(--color-card); padding: 14px 24px 16px; min-width: 0; }
    dt { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #98a2b3; }
    dd { margin: 4px 0 0; color: var(--color-text); font-size: 15px; font-weight: 650; }
    .note { margin: 0; padding: 14px 24px 18px; color: var(--color-muted); font-size: 13px; line-height: 1.5; border-top: 1px solid var(--color-border); }
    .form-error { margin: 0; padding: 22px 24px; }
    @media (max-width: 800px) {
      dl { grid-template-columns: 1fr; }
      .account-head, dl div, .note { padding-left: 16px; padding-right: 16px; }
    }
  `],
  template: `
    @if (loading()) {
      <article class="account"><div class="skeleton skeleton-title" style="margin: 24px"></div></article>
    } @else if (user()) {
      <article class="account">
        <header class="account-head">
          <span class="avatar" aria-hidden="true">{{ initials(user()!) }}</span>
          <div>
            <p class="kicker">Account</p>
            <h2>{{ user()!.name }}</h2>
            <p class="email">{{ user()!.email }}</p>
          </div>
        </header>
        <dl>
          <div><dt>Account type</dt><dd>{{ accountType(user()!.role) }}</dd></div>
          <div><dt>Consultant</dt><dd>{{ user()!.assignedConsultant || "Awaiting assignment" }}</dd></div>
          <div><dt>Member since</dt><dd>{{ memberSince(user()!.createdAt) }}</dd></div>
        </dl>
        <p class="note">This account holds your Euroza files. A consultant is named once a file is in progress.</p>
      </article>
    } @else {
      <article class="account"><p class="form-error">{{ error() }}</p></article>
    }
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

  initials(person: PublicUser): string {
    const parts = person.name.trim().split(/\s+/).filter(Boolean);
    const letters = parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase());
    return letters.join("") || "E";
  }

  accountType(role: PublicUser["role"]): string {
    if (role === "admin") return "Administrator";
    if (role === "consultant") return "Consultant";
    return "Customer";
  }

  memberSince(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
}
