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
      <a class="brand" routerLink="/dashboard" aria-label="Euroza dashboard">
        <span class="brand-mark">E</span>
        <span class="brand-name">EUROZA<small>GLOBAL CONSULTANT</small></span>
      </a>
      <nav class="side-nav" aria-label="Case">
        <a class="side-link" routerLink="/dashboard" routerLinkActive="is-active"><app-icon name="dashboard" />Dashboard</a>
        <a class="side-link" routerLink="/applications" routerLinkActive="is-active"><app-icon name="applications" />My Applications</a>
        <a class="side-link" routerLink="/documents" routerLinkActive="is-active"><app-icon name="documents" />Documents</a>
        <a class="side-link" routerLink="/appointments" routerLinkActive="is-active"><app-icon name="calendar" />Appointments</a>
        <a class="side-link" routerLink="/messages" routerLinkActive="is-active"><app-icon name="messages" />Messages</a>
        <a class="side-link" routerLink="/profile" routerLinkActive="is-active"><app-icon name="profile" />Profile</a>
      </nav>
      <div class="help">
        <p>Questions about your case? Your consultant is one message away.</p>
        <a class="btn" routerLink="/messages">Contact consultant</a>
        <button class="logout" type="button" (click)="logout()">Log out</button>
      </div>
    </aside>
  `
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    void this.router.navigate(["/login"]);
  }
}
