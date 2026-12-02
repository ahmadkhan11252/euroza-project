import { Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { ApplicationView, toneFor } from "../../core/models";

@Component({
  selector: "app-application-card",
  standalone: true,
  imports: [RouterLink],
  template: `
    <article class="card application-card">
      <div class="card-head">
        <div>
          <p class="label">Current application</p>
          <h2>{{ application().title }}</h2>
        </div>
        <span class="chip" [attr.data-tone]="tone()">{{ application().statusLabel }}</span>
      </div>
      <p class="step-now">Step {{ application().currentStep }} of 5 · {{ currentLabel() }}</p>
      <ol class="steps" aria-label="Application progress">
        @for (step of application().steps; track step.n) {
          <li [attr.data-state]="step.state">
            <span class="bar"></span>
            <span class="step-no">{{ step.n }}</span>
            <span class="step-label">{{ step.label }}</span>
          </li>
        }
      </ol>
      <p class="next">Next step: {{ application().nextStepText }}</p>
      @if (finished()) {
        <a class="btn" [routerLink]="['/applications', application().id, 'steps']">View submitted steps</a>
      } @else {
        <a class="btn" [routerLink]="['/applications', application().id, 'steps']">Continue application</a>
      }
      <p class="fine">This is your file with Euroza. Euroza does not decide the visa.</p>
    </article>
  `
})
export class ApplicationCardComponent {
  readonly application = input.required<ApplicationView>();
  readonly currentLabel = computed(() => this.application().steps.find((step) => step.state === "current")?.label ?? "Application");
  readonly tone = computed(() => toneFor(this.application().status));
  readonly finished = computed(() => this.application().status === "submitted" || this.application().status === "decided");
}
