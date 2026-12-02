import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { DashboardService } from "../../core/dashboard.service";

@Component({
  selector: "app-login-page",
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="login-page">
      <form class="card login-card" (ngSubmit)="submit()">
        <div class="brand" aria-hidden="true">
          <img class="logo" src="logo.jpg" alt="Euroza Global Consultants">
        </div>
        <div>
          <p class="label">Account</p>
          <h1>Log in</h1>
        </div>
        <p class="muted">Sign in to see your visa file, documents, and the next appointment. Euroza does not decide the visa.</p>
        <label class="field">Email
          <input type="email" name="email" [(ngModel)]="email" autocomplete="username" required>
        </label>
        <label class="field">Password
          <input type="password" name="password" [(ngModel)]="password" autocomplete="current-password" required>
        </label>
        @if (error()) { <p class="form-error">{{ error() }}</p> }
        <button class="btn btn-block" type="submit" [disabled]="busy()">{{ busy() ? "Signing in…" : "Log in" }}</button>
        <a class="btn btn-ghost btn-block" href="/home.html">Back to home page</a>
        <a class="text-link" routerLink="/register">Create an account</a>
      </form>
    </main>
  `
})
export class LoginPage {
  private readonly api = inject(DashboardService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  email = "";
  password = "";
  readonly busy = signal(false);
  readonly error = signal("");

  submit(): void {
    this.busy.set(true);
    this.error.set("");
    this.api.login(this.email, this.password).subscribe({
      next: (response) => {
        this.auth.setSession(response.token, response.user);
        void this.router.navigate([response.user.role === "admin" ? "/admin" : "/dashboard"]);
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        const body = error.error;
        const nested = body && typeof body.error === "object" ? body.error.message : "";
        this.error.set((body && typeof body.error === "string" && body.error) || (typeof nested === "string" && nested) || "Could not sign in.");
      }
    });
  }
}
