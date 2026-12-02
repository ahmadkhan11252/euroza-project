import { Component, inject, signal } from "@angular/core";
import { DashboardService } from "../../core/dashboard.service";
import { UpdateView } from "../../core/models";

@Component({
  selector: "app-messages-page",
  standalone: true,
  styles: [`
    .inbox { background: var(--color-card); border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; }
    .inbox-head { padding: 22px 24px 18px; }
    .kicker { margin: 0; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-accent-text); }
    h2 { margin: 4px 0 0; font-size: 22px; line-height: 1.2; color: var(--color-heading); letter-spacing: -0.02em; }
    .lead { margin: 8px 0 0; max-width: 62ch; color: var(--color-muted); font-size: 14px; line-height: 1.5; }
    .channels { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; gap: 1px; background: var(--color-border); border-top: 1px solid var(--color-border); }
    .channels li { background: var(--color-card); padding: 14px 20px 16px; min-width: 0; }
    .channels span, .channels a { display: block; }
    .channels span:first-child { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #98a2b3; }
    .channels a, .channels .value { margin-top: 4px; color: var(--color-text); font-size: 14px; font-weight: 650; text-decoration: none; overflow-wrap: anywhere; }
    .channels a:hover { color: var(--color-primary); }
    .thread { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-border); }
    .thread li { display: flex; justify-content: space-between; gap: 16px; padding: 16px 24px; border-bottom: 1px solid var(--color-border); }
    .thread li:last-child { border-bottom: 0; }
    .thread li.unread { background: var(--color-info-bg); }
    .thread strong { display: block; color: var(--color-heading); font-size: 15px; }
    .thread time { display: block; margin-top: 2px; color: #98a2b3; font-size: 12px; font-weight: 650; }
    .thread p { margin: 6px 0 0; color: var(--color-muted); font-size: 14px; line-height: 1.5; }
    .read { height: 34px; border: 1px solid var(--color-border); background: var(--color-card); border-radius: 8px; padding: 0 12px; color: var(--color-heading); font-weight: 700; font-size: 13px; cursor: pointer; flex: none; }
    .empty { padding: 28px 24px 32px; border-top: 1px solid var(--color-border); }
    .empty strong { display: block; color: var(--color-heading); font-size: 15px; }
    .empty p { margin: 6px 0 0; color: var(--color-muted); font-size: 14px; line-height: 1.5; }
    .form-error, .skeleton { margin: 0 24px 24px; }
    @media (max-width: 900px) {
      .channels { grid-template-columns: 1fr 1fr; }
      .thread li { flex-direction: column; }
      .inbox-head, .channels li, .thread li, .empty { padding-left: 16px; padding-right: 16px; }
    }
  `],
  template: `
    <article class="inbox">
      <header class="inbox-head">
        <p class="kicker">Messages</p>
        <h2>Notes from your consultant</h2>
        <p class="lead">These notes are about your file. They do not reserve a visa or a job.</p>
      </header>
      <ul class="channels">
        <li><span>Email</span><a href="mailto:info.eurozaglobal@gmail.com">info.eurozaglobal&#64;gmail.com</a></li>
        <li><span>Phone</span><a href="tel:+393280496165">+39 328 049 6165</a></li>
        <li><span>Office</span><span class="value">Via Vicolo Moia, Iseo BS, Italy</span></li>
        <li><span>TikTok</span><a href="https://www.tiktok.com/@euroza1" target="_blank" rel="noopener noreferrer">&#64;euroza1</a></li>
      </ul>
      @if (loading()) {
        <div class="skeleton skeleton-block"></div>
      } @else if (error()) {
        <p class="form-error">{{ error() }}</p>
      } @else if (items().length === 0) {
        <div class="empty">
          <strong>No notes yet</strong>
          <p>When your consultant writes about this file, the note appears here.</p>
        </div>
      } @else {
        <ul class="thread">
          @for (item of items(); track item.id) {
            <li [class.unread]="!item.read">
              <div>
                <strong>{{ item.title }}</strong>
                <time [attr.datetime]="item.createdAt">{{ when(item.createdAt) }}</time>
                <p>{{ item.message }}</p>
              </div>
              @if (!item.read) { <button class="read" type="button" (click)="mark(item)">Mark read</button> }
            </li>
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

  when(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
}
