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
          <span class="brand-mark">E</span>
          <span class="brand-name">EUROZA<small>GLOBAL CONSULTANT</small></span>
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
        <p class="demo">Sample sign-in: amina.rahman&#64;euroza.example<br>Password: Euroza-demo-2026</p>
        <a class="text-link" routerLink="/register">Create an account</a>
      </form>
    </main>
  `
})
export class LoginPage {
  private readonly api = inject(DashboardService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  email = "amina.rahman@euroza.example";
  password = "";
  readonly busy = signal(false);
  readonly error = signal("");

  submit(): void {
    this.busy.set(true);
    this.error.set("");
    this.api.login(this.email, this.password).subscribe({
      next: (response) => {
        this.auth.setSession(response.token, response.user);
        void this.router.navigate(["/dashboard"]);
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(error.error?.error || "Could not sign in.");
      }
    });
  }
}
