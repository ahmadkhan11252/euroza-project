import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { BottomNavComponent } from "../components/bottom-nav/bottom-nav.component";
import { SidebarComponent } from "../components/sidebar/sidebar.component";
import { TopbarComponent } from "../components/topbar/topbar.component";

@Component({
  selector: "app-shell",
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, BottomNavComponent],
  template: `
    <div class="shell">
      <app-sidebar />
      <div class="main">
        <div class="content">
          <app-topbar />
          <div class="outlet">
            <router-outlet />
          </div>
        </div>
      </div>
      <app-bottom-nav />
    </div>
  `
})
export class ShellComponent {}
