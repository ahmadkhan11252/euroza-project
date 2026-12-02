import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { forkJoin } from "rxjs";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView, CountryOffer, countryCode } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-dashboard-page",
  standalone: true,
  imports: [RouterLink, RevealDirective],
  template: `
    @if (loading()) {
      <div class="country-board" aria-hidden="true">
        @for (item of [1, 2, 3, 4, 5, 6]; track item) {
          <div class="skeleton skeleton-block"></div>
        }
      </div>
    } @else if (error()) {
      <article class="card error-card">
        <h2>The countries did not load</h2>
        <p class="muted">{{ error() }}</p>
        <button class="btn" type="button" (click)="load()">Try again</button>
      </article>
    } @else {
      <section appReveal="fade" [revealOnLoad]="true">
        <p class="label">Countries</p>
        <h2 class="desk-title">Where do you want to go?</h2>
        <p class="muted">Open a country to see the visas Euroza can explain. A file you start stays on your account. Euroza does not decide the visa.</p>
      </section>
      <div class="country-board" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
        @for (country of countries(); track country.id) {
          <a class="country-tile" [routerLink]="['/dashboard', country.id]">
            <img [src]="country.image" [alt]="country.imageAlt">
            <b class="code">{{ code(country.id) }}</b>
            <span>
              <strong>{{ country.name }}</strong>
              <small>{{ country.summary }}</small>
              @if (count(country.id)) {
                <em>{{ count(country.id) === 1 ? "1 file open" : count(country.id) + " files open" }}</em>
              }
            </span>
          </a>
        }
      </div>
    }
  `
})
export class DashboardPage {
  private readonly api = inject(DashboardService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly countries = signal<CountryOffer[]>([]);
  readonly applications = signal<ApplicationView[]>([]);
  readonly code = countryCode;

  constructor() {
    if (this.auth.admin()) {
      void this.router.navigate(["/admin"]);
      return;
    }
    this.load();
  }

  count(countryId: string): number {
    return this.applications().filter((item) => item.countryId === countryId).length;
  }

  load(): void {
    this.loading.set(true);
    this.error.set("");
    forkJoin({
      countries: this.api.countries(),
      applications: this.api.applications()
    }).subscribe({
      next: (response) => {
        this.countries.set(response.countries.countries);
        this.applications.set(response.applications.applications);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Check your connection and try again.");
      }
    });
  }
}
