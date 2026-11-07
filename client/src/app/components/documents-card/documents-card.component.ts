import { Component, input } from "@angular/core";
import { DocumentSummary, toneFor } from "../../core/models";

@Component({
  selector: "app-documents-card",
  standalone: true,
  template: `
    <article class="card">
      <div class="card-head">
        <p class="label">Documents</p>
        <strong class="count">{{ summary().uploaded }} of {{ summary().total }} uploaded</strong>
      </div>
      <div class="doc-list">
        @for (item of summary().items; track item.id) {
          <div class="doc-row">
            <span>{{ item.name }}</span>
            <span class="chip" [attr.data-tone]="tone(item.status)">{{ item.statusLabel }}</span>
          </div>
        } @empty {
          <p class="muted">No documents are on this file yet.</p>
        }
      </div>
    </article>
  `
})
export class DocumentsCardComponent {
  readonly summary = input.required<DocumentSummary>();
  readonly tone = toneFor;
}
