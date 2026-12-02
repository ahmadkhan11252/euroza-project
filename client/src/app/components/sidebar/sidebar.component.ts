import { Component, inject } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { IconComponent } from "../icon/icon.component";

@Component({
  selector: "app-sidebar",
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    <aside class="sidebar">
      <a class="brand" [routerLink]="auth.admin() ? '/admin' : '/dashboard'" [attr.aria-label]="auth.admin() ? 'Euroza office' : 'Euroza dashboard'">
        <img class="logo" src="logo.jpg" alt="">
      </a>
      <nav class="side-nav" [attr.aria-label]="auth.admin() ? 'Office' : 'Case'">
        @if (auth.admin()) {
          <a class="side-link" routerLink="/admin" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="dashboard" />Dashboard</a>
          <a class="side-link" routerLink="/admin/files" routerLinkActive="is-active"><app-icon name="applications" />Files</a>
        } @else {
          <a class="side-link" routerLink="/dashboard" routerLinkActive="is-active"><app-icon name="dashboard" />Dashboard</a>
          <a class="side-link" routerLink="/applications" routerLinkActive="is-active"><app-icon name="applications" />My Applications</a>
          <a class="side-link" routerLink="/documents" routerLinkActive="is-active"><app-icon name="documents" />Documents</a>
          <a class="side-link" routerLink="/appointments" routerLinkActive="is-active"><app-icon name="calendar" />Appointments</a>
          <a class="side-link" routerLink="/messages" routerLinkActive="is-active"><app-icon name="messages" />Messages</a>
          <a class="side-link" routerLink="/profile" routerLinkActive="is-active"><app-icon name="profile" />Profile</a>
        }
      </nav>
      <div class="help">
        @if (auth.admin()) {
          <p>Appointment requests and applications are on the dashboard. Open a file to change the status a customer sees.</p>
        } @else {
          <p>Questions about this file can go straight to your consultant.</p>
          <a class="btn" routerLink="/messages">Message consultant</a>
        }
        <button class="logout" type="button" (click)="logout()">Log out</button>
      </div>
    </aside>
  `
})
export class SidebarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    void this.router.navigate(["/login"]);
  }
}
