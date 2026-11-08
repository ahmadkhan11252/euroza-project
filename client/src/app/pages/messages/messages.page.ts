import { Component, inject, signal } from "@angular/core";
import { DashboardService } from "../../core/dashboard.service";
import { UpdateView } from "../../core/models";
import { RevealDirective } from "../../motion/reveal.directive";

@Component({
  selector: "app-messages-page",
  standalone: true,
  imports: [RevealDirective],
  template: `
    <article class="card">
      <p class="label">Messages</p>
      <h2>Updates from your consultant</h2>
      <p class="muted">Writing here does not book a visa or a job. Ask the team by email at info.eurozaglobal&#64;gmail.com, by phone on +39 328 049 6165, or at the office in Via Vicolo Moia, Iseo BS, Italy. TikTok: tiktok.com/@euroza1.</p>
      @if (loading()) {
        <div class="skeleton skeleton-block"></div>
      } @else if (error()) {
        <p class="form-error">{{ error() }}</p>
      } @else {
        <ul class="update-list" appReveal="fade" [revealStagger]="true" [revealOnLoad]="true">
          @for (item of items(); track item.id) {
            <li>
              <strong>{{ item.title }}</strong>
              <p>{{ item.message }}</p>
              @if (!item.read) { <button class="btn btn-ghost" type="button" (click)="mark(item)">Mark as read</button> }
            </li>
          } @empty {
            <li><p>No messages yet.</p></li>
          }
        </ul>
      }
    </article>
  `
})
export class MessagesPage {
  private readonly api = inject(DashboardService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly items = signal<UpdateView[]>([]);

  constructor() { this.load(); }

  load(): void {
    this.api.updates().subscribe({
      next: (response) => {
        this.items.set(response.updates);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "Could not load messages.");
      }
    });
  }

  mark(item: UpdateView): void {
    this.api.markRead(item.id).subscribe({
      next: () => this.items.update((list) => list.map((entry) => entry.id === item.id ? { ...entry, read: true } : entry))
    });
  }
}
