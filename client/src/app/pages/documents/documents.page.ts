import { Component, inject, signal } from "@angular/core";
import { DocumentsCardComponent } from "../../components/documents-card/documents-card.component";
import { DashboardService } from "../../core/dashboard.service";
import { DocumentSummary, DocumentView } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-documents-page",
  standalone: true,
  imports: [DocumentsCardComponent, RevealDirective],
  template: `
    <div class="reveal-contents" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
    @if (loading()) {
      <article class="card"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="card error-card"><p class="form-error">{{ error() }}</p><button class="btn" type="button" (click)="load()">Try again</button></article>
    } @else if (summary()) {
      <app-documents-card [summary]="summary()!" />
      <article class="card">
        <p class="label">Upload</p>
        <h2>Add a PDF, JPG, or PNG</h2>
        <p class="muted">5 MB maximum. A new file moves that row to under review. Do not upload a passport scan you are not ready to share with the team.</p>
        <div class="stack">
          @for (item of summary()!.items; track item.id) {
            <form class="upload" (ngSubmit)="send(item, $event)">
              <strong>{{ item.name }}</strong>
              <input type="file" [name]="item.id" accept="application/pdf,image/jpeg,image/png" required>
              <button class="btn" type="submit" [disabled]="busyId() === item.id">Upload</button>
            </form>
          }
        </div>
        @if (note()) { <p class="fine">{{ note() }}</p> }
      </article>
    }
    </div>
  `
})
export class DocumentsPage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly note = signal("");
  readonly busyId = signal("");
  readonly summary = signal<DocumentSummary | null>(null);

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set("");
    this.api.documents().subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not load documents.");
      }
    });
  }

  send(item: DocumentView, event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const input = form.querySelector<HTMLInputElement>("input[type=file]");
    const file = input?.files?.[0];
    if (!file) return;
    this.busyId.set(item.id);
    this.note.set("");
    this.api.upload(item.id, file).subscribe({
      next: () => {
        this.busyId.set("");
        this.note.set(`${item.name} is now under review.`);
        this.load();
      },
      error: (error) => {
        this.busyId.set("");
        this.note.set(error.error?.error || "That file was not accepted.");
      }
    });
  }
}
