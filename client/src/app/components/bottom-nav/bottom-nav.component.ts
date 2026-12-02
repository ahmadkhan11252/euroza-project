import { Component, inject } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { IconComponent } from "../icon/icon.component";

@Component({
  selector: "app-bottom-nav",
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    @if (auth.admin()) {
      <nav class="bottom-nav" aria-label="Office">
        <a routerLink="/admin" routerLinkActive="is-active" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="home" [size]="18" />Desk</a>
        <a routerLink="/admin/files" routerLinkActive="is-active"><app-icon name="applications" [size]="18" />Files</a>
      </nav>
    } @else {
      <nav class="bottom-nav" aria-label="Case">
        <a routerLink="/dashboard" routerLinkActive="is-active"><app-icon name="home" [size]="18" />Home</a>
        <a routerLink="/applications" routerLinkActive="is-active"><app-icon name="applications" [size]="18" />Apply</a>
        <a routerLink="/documents" routerLinkActive="is-active"><app-icon name="documents" [size]="18" />Docs</a>
        <a routerLink="/messages" routerLinkActive="is-active"><app-icon name="messages" [size]="18" />Chat</a>
      </nav>
    }
  `
})
export class BottomNavComponent {
  readonly auth = inject(AuthService);
}
