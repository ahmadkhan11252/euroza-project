import { HttpErrorResponse } from "@angular/common/http";
import { Component, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { forkJoin, of, switchMap } from "rxjs";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView, CountryOffer, countryCode, toneFor } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-country-desk",
  standalone: true,
  imports: [RouterLink, RevealDirective],
  template: `
    <p class="back-row"><a class="btn btn-ghost" routerLink="/dashboard">Back</a></p>
    @if (loading()) {
      <article class="card"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="card error-card">
        <p class="form-error">{{ error() }}</p>
        <a class="btn" routerLink="/dashboard">Back</a>
      </article>
    } @else if (country()) {
      <article class="country-hero" appReveal="fade" [revealOnLoad]="true">
        <img [src]="country()!.image" [alt]="country()!.imageAlt">
        <div>
          <p class="label">{{ country()!.capital }}</p>
          <h2>{{ code(country()!.id) }} · {{ country()!.name }}</h2>
          <p>{{ country()!.summary }}</p>
        </div>
      </article>
      <section class="stack" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
        <div>
          <p class="label">Applications</p>
          <h2 class="desk-title">Your files for {{ country()!.name }}</h2>
          <p class="muted">Only this country is open. Euroza does not decide the visa.</p>
        </div>
        @if (files().length === 0) {
          <article class="card"><p class="muted">You have not started a file for {{ country()!.name }} yet. Choose a visa below.</p></article>
        } @else {
          @for (file of files(); track file.id) {
            <article class="card">
              <div class="card-head">
                <h2>{{ file.routeLabel || file.title }}</h2>
                <span class="chip" [attr.data-tone]="tone(file.status)">{{ file.statusLabel }}</span>
              </div>
              <p class="muted">Next step: {{ file.nextStepText }}</p>
              @if (file.documents?.length) {
                <div class="doc-list">
                  @for (doc of file.documents; track doc.id) {
                    <div class="doc-row">
                      <span>{{ doc.name }}</span>
                      <span class="chip" [attr.data-tone]="tone(doc.status)">{{ doc.statusLabel }}</span>
                    </div>
                  }
                </div>
              }
            </article>
          }
        }
      </section>
      @if (openRoutes().length) {
        <section class="stack" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
          <div>
            <p class="label">Start</p>
            <h2 class="desk-title">Visas you can open</h2>
          </div>
          @for (item of openRoutes(); track item.id) {
            @if (item.group === "study") {
              <p class="label">Second priority</p>
            }
            <article class="card route-choice">
              <div>
                <h2>{{ item.title }}</h2>
                <p class="muted">{{ item.summary }}</p>
              </div>
              <button class="btn" type="button" [disabled]="busy() === item.id" (click)="start(item)">
                {{ busy() === item.id ? "Starting…" : "Start application" }}
              </button>
            </article>
          }
          @if (note()) { <p class="fine">{{ note() }}</p> }
        </section>
      }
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
  readonly code = countryCode;
  readonly files = computed(() => {
    const id = this.country()?.id;
    if (!id) return [];
    return this.applications().filter((file) => file.countryId === id);
  });
  readonly openRoutes = computed(() => {
    const place = this.country();
    if (!place) return [];
    const taken = new Set(this.files().map((file) => file.routeId));
    return place.routes.filter((item) => !taken.has(item.id));
  });

  constructor() {
    this.load();
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get("countryId") || "";
    this.loading.set(true);
    this.error.set("");
    window.scrollTo(0, 0);
    this.api.countries().pipe(
      switchMap((response) => {
        const place = response.countries.find((item) => item.id === id) || null;
        this.country.set(place);
        if (!place) return of([] as { application: ApplicationView }[]);
        return this.api.applications().pipe(
          switchMap((list) => {
            const mine = list.applications.filter((file) => file.countryId === place.id);
            if (!mine.length) return of([] as { application: ApplicationView }[]);
            return forkJoin(mine.map((file) => this.api.application(file.id)));
          })
        );
      })
    ).subscribe({
      next: (details) => {
        if (!this.country()) this.error.set("That country is not on the Euroza list.");
        this.applications.set(details.map((item) => item.application));
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not open this country.");
      }
    });
  }

  start(item: { id: string }): void {
    const place = this.country();
    if (!place) return;
    this.busy.set(item.id);
    this.note.set("");
    this.api.startApplication(place.id, item.id).subscribe({
      next: () => {
        this.busy.set("");
        this.note.set("The file is open. Email info.eurozaglobal@gmail.com or call +39 328 049 6165 when you want the team to look at it.");
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set("");
        this.note.set(error.error?.error || "Could not start that application.");
      }
    });
  }
}
