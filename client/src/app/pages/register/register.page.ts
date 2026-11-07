import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { DashboardService } from "../../core/dashboard.service";

@Component({
  selector: "app-register-page",
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="login-page">
      <form class="card login-card" (ngSubmit)="submit()">
        <div>
          <p class="label">Account</p>
          <h1>Create an account</h1>
        </div>
        <p class="muted">This opens an applicant file. A consultant is assigned when the team starts a case.</p>
        <label class="field">Full name
          <input name="name" [(ngModel)]="name" required>
        </label>
        <label class="field">Email
          <input type="email" name="email" [(ngModel)]="email" autocomplete="email" required>
        </label>
        <label class="field">Password
          <input type="password" name="password" [(ngModel)]="password" autocomplete="new-password" required>
        </label>
        @if (error()) { <p class="form-error">{{ error() }}</p> }
        <button class="btn btn-block" type="submit" [disabled]="busy()">Create account</button>
        <a class="text-link" routerLink="/login">Already registered? Log in</a>
      </form>
    </main>
  `
})
export class RegisterPage {
  private readonly api = inject(DashboardService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  name = "";
  email = "";
  password = "";
  readonly busy = signal(false);
  readonly error = signal("");

  submit(): void {
    this.busy.set(true);
    this.error.set("");
    this.api.register(this.name, this.email, this.password).subscribe({
      next: (response) => {
        this.auth.setSession(response.token, response.user);
        void this.router.navigate(["/dashboard"]);
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(error.error?.error || "Could not create the account.");
      }
    });
  }
}
