import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { forkJoin } from "rxjs";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView, CountryOffer, CountryRoute, toneFor } from "../../core/models";

@Component({
  selector: "app-country-desk",
  standalone: true,
  imports: [RouterLink],
  template: `
    <a class="text-link" routerLink="/dashboard">All countries</a>
    @if (loading()) {
      <article class="card"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="card error-card">
        <p class="form-error">{{ error() }}</p>
        <a class="btn" routerLink="/dashboard">Back to countries</a>
      </article>
    } @else if (country()) {
      <article class="country-hero">
        <img [src]="country()!.image" [alt]="country()!.imageAlt">
        <div>
          <p class="label">{{ country()!.capital }}</p>
          <h2>{{ country()!.flag }} {{ country()!.name }}</h2>
          <p>{{ country()!.summary }}</p>
        </div>
      </article>
      <section class="stack">
        <p class="muted">Choose the visa you want to start. A student visa, where it is listed, is the second route. Euroza does not decide the visa.</p>
        @for (item of country()!.routes; track item.id) {
          @if (item.group === "study") {
            <p class="label">Second priority</p>
          }
          <article class="card route-choice">
            <div>
              <h2>{{ item.title }}</h2>
              <p class="muted">{{ item.summary }}</p>
              @if (opened(item); as file) {
                <p class="fine">{{ file.statusLabel }}. This file is already on your account.</p>
              }
            </div>
            @if (opened(item); as file) {
              <a class="btn" [routerLink]="['/applications', file.id]">Open application</a>
            } @else {
              <button class="btn" type="button" [disabled]="busy() === item.id" (click)="start(item)">
                {{ busy() === item.id ? "Starting…" : "Start application" }}
              </button>
            }
          </article>
        }
        @if (note()) { <p class="fine">{{ note() }}</p> }
      </section>
    }
  `
})
export class CountryDeskPage {
  private readonly api = inject(DashboardService);
  private readonly route = inject(ActivatedRoute);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly note = signal("");
  readonly busy = signal("");
  readonly country = signal<CountryOffer | null>(null);
  readonly applications = signal<ApplicationView[]>([]);
  readonly tone = toneFor;

  constructor() {
    this.load();
  }

  opened(item: CountryRoute): ApplicationView | undefined {
    const place = this.country();
    if (!place) return undefined;
    return this.applications().find((file) => file.countryId === place.id && file.routeId === item.id);
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get("countryId") || "";
    this.loading.set(true);
    this.error.set("");
    forkJoin({
      countries: this.api.countries(),
      applications: this.api.applications()
    }).subscribe({
      next: (response) => {
        const place = response.countries.countries.find((item) => item.id === id) || null;
        this.country.set(place);
        this.applications.set(response.applications.applications);
        this.loading.set(false);
        if (!place) this.error.set("That country is not on the Euroza list.");
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not open this country.");
      }
    });
  }

  start(item: CountryRoute): void {
    const place = this.country();
    if (!place) return;
    this.busy.set(item.id);
    this.note.set("");
    this.api.startApplication(place.id, item.id).subscribe({
      next: (response) => {
        this.busy.set("");
        this.applications.update((list) => {
          const rest = list.filter((file) => file.id !== response.application.id);
          return [response.application, ...rest];
        });
        this.note.set(response.created
          ? "The file is open. Email info.eurozaglobal@gmail.com or call +39 328 049 6165 when you want the team to look at it."
          : "You already started this visa.");
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set("");
        this.note.set(error.error?.error || "Could not start that application.");
      }
    });
  }
}
