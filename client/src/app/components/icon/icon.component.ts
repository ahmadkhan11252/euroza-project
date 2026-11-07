import { Component, input } from "@angular/core";

@Component({
  selector: "app-icon",
  standalone: true,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" [attr.width]="size()" [attr.height]="size()" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      @switch (name()) {
        @case ("dashboard") { <rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/> }
        @case ("applications") { <path d="M8 7h8M8 12h8M8 17h5"/><rect x="4" y="3" width="16" height="18" rx="2"/> }
        @case ("documents") { <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/> }
        @case ("calendar") { <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/> }
        @case ("messages") { <path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 1 1 18 0z"/> }
        @case ("profile") { <circle cx="12" cy="8" r="3"/><path d="M5 19a7 7 0 0 1 14 0"/> }
        @case ("bell") { <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2H4.5z"/><path d="M10 19a2 2 0 0 0 4 0"/> }
        @case ("home") { <path d="M4 11.5 12 4l8 7.5"/><path d="M7 10.5V20h10v-9.5"/> }
      }
    </svg>
  `
})
export class IconComponent {
  readonly name = input.required<string>();
  readonly size = input(20);
}
