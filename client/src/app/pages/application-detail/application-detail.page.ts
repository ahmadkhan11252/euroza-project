import { Component, inject, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { ApplicationCardComponent } from "../../components/application-card/application-card.component";
import { DocumentsCardComponent } from "../../components/documents-card/documents-card.component";
import { DashboardService } from "../../core/dashboard.service";
import { ApplicationView } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-application-detail-page",
  standalone: true,
  imports: [RouterLink, ApplicationCardComponent, DocumentsCardComponent, RevealDirective],
  template: `
    <div class="reveal-contents" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
    @if (loading()) {
      <article class="card"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="card error-card">
        <p class="form-error">{{ error() }}</p>
        <a class="btn" routerLink="/applications">Back to applications</a>
      </article>
    } @else if (application()) {
      <app-application-card [application]="application()!" />
      @if (application()!.documents) {
        <app-documents-card [summary]="summary()" />
      }
    }
    </div>
  `
})
export class ApplicationDetailPage {
  private readonly api = inject(DashboardService);
  private readonly route = inject(ActivatedRoute);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly application = signal<ApplicationView | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get("id") || "";
    this.api.application(id).subscribe({
      next: (response) => {
        this.application.set(response.application);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "That application was not found.");
      }
    });
  }

  summary() {
    const documents = this.application()?.documents || [];
    return {
      uploaded: documents.filter((item) => item.status !== "missing").length,
      total: documents.length,
      items: documents
    };
  }
}
