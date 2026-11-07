import { Component, inject, signal } from "@angular/core";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { filter } from "rxjs";
import { BottomNavComponent } from "../components/bottom-nav/bottom-nav.component";
import { SidebarComponent } from "../components/sidebar/sidebar.component";
import { TopbarComponent } from "../components/topbar/topbar.component";

@Component({
  selector: "app-shell",
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, BottomNavComponent],
  template: `
    <div class="shell" [class.shell-focus]="focused()">
      @if (!focused()) {
        <app-sidebar />
      }
      <div class="main">
        <div class="content">
          @if (!focused()) {
            <app-topbar />
          }
          <div class="outlet">
            <router-outlet />
          </div>
        </div>
      </div>
      @if (!focused()) {
        <app-bottom-nav />
      }
    </div>
  `
})
export class ShellComponent {
  private readonly router = inject(Router);
  readonly focused = signal(this.isCountry(this.router.url));

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.focused.set(this.isCountry(event.urlAfterRedirects));
    });
  }

  private isCountry(url: string): boolean {
    return /^\/dashboard\/[^/?#]+/.test(url.split("?")[0]);
  }
}
