import { Component, input } from "@angular/core";
import { UpdateView } from "../../core/models";

@Component({
  selector: "app-updates-card",
  standalone: true,
  template: `
    <article class="card">
      <p class="label">Recent updates</p>
      <ul class="update-list">
        @for (item of updates(); track item.id) {
          <li>
            <strong>{{ item.title }}</strong>
            <p>{{ item.message }}</p>
          </li>
        } @empty {
          <li><p>No updates yet.</p></li>
        }
      </ul>
    </article>
  `
})
export class UpdatesCardComponent {
  readonly updates = input.required<UpdateView[]>();
}
