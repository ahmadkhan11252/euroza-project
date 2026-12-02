import { Component, inject, signal } from "@angular/core";
import { DashboardService } from "../../core/dashboard.service";
import { DocumentSummary, DocumentView, toneFor } from "../../core/models";

@Component({
  selector: "app-documents-page",
  standalone: true,
  styles: [`
    .papers { background: var(--color-card); border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; }
    .papers-head { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; padding: 22px 24px 18px; }
    .kicker { margin: 0; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-accent-text); }
    h2 { margin: 4px 0 0; font-size: 22px; line-height: 1.2; color: var(--color-heading); letter-spacing: -0.02em; }
    .lead { margin: 8px 0 0; color: var(--color-muted); font-size: 14px; line-height: 1.5; }
    .count { color: var(--color-heading); font-size: 13px; white-space: nowrap; }
    .paper { padding: 16px 24px 18px; border-top: 1px solid var(--color-border); }
    .paper-top { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
    .paper-top strong { color: var(--color-heading); font-size: 15px; }
    .reason { margin: 8px 0 0; color: var(--color-muted); font-size: 13px; }
    form { display: flex; align-items: center; gap: 10px; margin-top: 12px; }
    .filebox { flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; border: 1px solid var(--color-border); border-radius: 10px; padding: 4px 6px 4px 14px; color: var(--color-muted); font-size: 14px; }
    .filebox span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pick, .save { height: 36px; border-radius: 8px; padding: 0 12px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .pick { border: 1px solid var(--color-border); background: var(--color-card); color: var(--color-heading); }
    .save { border: 0; background: var(--color-primary); color: var(--color-on-primary); flex: none; }
    .save:disabled { opacity: 0.6; cursor: default; }
    .note, .form-error, .empty { margin: 0; padding: 14px 24px 18px; color: var(--color-muted); font-size: 14px; border-top: 1px solid var(--color-border); }
    .form-error { color: var(--color-danger); }
    .skeleton { margin: 0 24px 24px; }
    @media (max-width: 800px) {
      .papers-head, .paper, .note, .form-error, .empty { padding-left: 16px; padding-right: 16px; }
      form { flex-direction: column; align-items: stretch; }
      .save { height: 40px; }
    }
  `],
  template: `
    <article class="papers">
      @if (loading()) {
        <div class="skeleton skeleton-block"></div>
      } @else if (error()) {
        <p class="form-error">{{ error() }}</p>
      } @else if (summary()) {
        <header class="papers-head">
          <div>
            <p class="kicker">Documents</p>
            <h2>Papers on your file</h2>
            <p class="lead">PDF, JPG, or PNG. 5 MB maximum.</p>
          </div>
          <strong class="count">{{ summary()!.uploaded }} of {{ summary()!.total }} on file</strong>
        </header>
        @for (item of summary()!.items; track item.id) {
          <section class="paper">
            <div class="paper-top">
              <strong>{{ item.name }}</strong>
              <span class="chip" [attr.data-tone]="tone(item.status)">{{ item.statusLabel }}</span>
            </div>
            @if (reason(item.status)) { <p class="reason">{{ reason(item.status) }}</p> }
            @if (canUpload(item.status)) {
              <form (ngSubmit)="send(item, $event)">
                <div class="filebox">
                  <span>{{ chosen()[item.id] || "No file chosen" }}</span>
                  <button class="pick" type="button" (click)="picker(item.id)?.click()">Choose file</button>
                </div>
                <input [id]="'file-' + item.id" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" hidden (change)="nameFile(item.id, $event)">
                <button class="save" type="submit" [disabled]="busyId() === item.id">{{ busyId() === item.id ? "Uploading…" : uploadLabel(item.status) }}</button>
              </form>
            }
          </section>
        } @empty {
          <p class="empty">No papers are listed on this file yet.</p>
        }
        @if (note()) { <p class="note">{{ note() }}</p> }
      }
    </article>
  `
})
export class DocumentsPage {
  private readonly api = inject(DashboardService);
  readonly tone = toneFor;
  readonly loading = signal(true);
  readonly error = signal("");
  readonly note = signal("");
  readonly busyId = signal("");
  readonly summary = signal<DocumentSummary | null>(null);
  readonly chosen = signal<Record<string, string>>({});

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

  canUpload(status: DocumentView["status"]): boolean {
    return status === "missing" || status === "invalid" || status === "incomplete";
  }

  uploadLabel(status: DocumentView["status"]): string {
    return status === "missing" ? "Upload" : "Upload again";
  }

  reason(status: DocumentView["status"]): string {
    if (status === "under_review") return "Euroza is reviewing this file.";
    if (status === "verified") return "Euroza accepted this file.";
    if (status === "invalid") return "Euroza marked this file invalid. Upload a replacement.";
    if (status === "incomplete") return "Euroza marked this file incomplete. Upload it again.";
    return "";
  }

  picker(id: string): HTMLInputElement | null {
    return document.getElementById(`file-${id}`) as HTMLInputElement | null;
  }

  nameFile(id: string, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.chosen.update((current) => ({ ...current, [id]: file?.name || "" }));
  }

  send(item: DocumentView, event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const input = form.querySelector<HTMLInputElement>("input[type=file]");
    const file = input?.files?.[0];
    if (!file) {
      this.note.set("Choose a PDF, JPG, or PNG first.");
      return;
    }
    this.busyId.set(item.id);
    this.note.set("");
    this.api.upload(item.id, file).subscribe({
      next: (response) => {
        this.busyId.set("");
        this.note.set(`${item.name} is with Euroza for review.`);
        this.chosen.update((current) => ({ ...current, [item.id]: "" }));
        form.reset();
        const current = this.summary();
        if (!current) return;
        const items = current.items.map((row) => row.id === response.document.id ? response.document : row);
        const uploaded = items.filter((row) => row.status !== "missing").length;
        this.summary.set({ uploaded, total: items.length, items });
      },
      error: (error) => {
        this.busyId.set("");
        this.note.set(error.error?.error || "That file was not accepted.");
      }
    });
  }
}
