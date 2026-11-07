import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { forkJoin } from "rxjs";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView, CountryOffer } from "../../core/models";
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
        <p class="muted">Open a country to see the visas Euroza can explain. Starting a file is your record with the team. Euroza does not decide the visa.</p>
      </section>
      <div class="country-board" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
        @for (country of countries(); track country.id) {
          <a class="country-tile" [routerLink]="['/dashboard', country.id]">
            <img [src]="country.image" [alt]="country.imageAlt">
            <span>
              <strong>{{ country.flag }} {{ country.name }}</strong>
              <small>{{ country.summary }}</small>
              @if (count(country.id)) {
                <em>{{ count(country.id) }} started</em>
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
  readonly loading = signal(true);
  readonly error = signal("");
  readonly countries = signal<CountryOffer[]>([]);
  readonly applications = signal<ApplicationView[]>([]);

  constructor() {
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
