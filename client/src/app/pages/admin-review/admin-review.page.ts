import { HttpErrorResponse } from "@angular/common/http";
import { Component, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { AdminAccount, AdminApplication, AdminReviewService, AdminStep, AdminUserFile } from "../../core/admin-review.service";

type DeskPane = "file" | "answers" | "documents" | "activity";

@Component({
  selector: "app-admin-review-page",
  standalone: true,
  imports: [FormsModule],
  styles: [`
    :host { display: block; color: #172b63; }
    .desk { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 18px; align-items: start; }
    .panel { background: #fff; border: 1px solid #e6eef8; border-radius: 18px; box-shadow: 0 10px 28px #172b630c; }
    .people { position: sticky; top: 16px; max-height: calc(100vh - 128px); display: flex; flex-direction: column; padding: 16px; }
    .kicker { margin: 0; font-size: 11px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #8b680e; }
    h2 { margin: 4px 0 0; font-size: 22px; font-weight: 750; }
    .find { display: grid; gap: 6px; margin: 14px 0 10px; font-size: 12px; font-weight: 700; color: #667085; }
    .find input, select { height: 42px; border: 1px solid #e4e7ec; border-radius: 12px; padding: 0 12px; background: #fff; color: #172b63; }
    .list { display: grid; gap: 6px; overflow: auto; margin: 0; padding: 0; }
    .person { display: grid; gap: 2px; width: 100%; text-align: left; border: 1px solid transparent; background: transparent; border-radius: 12px; padding: 10px 12px; cursor: pointer; }
    .person:hover { background: #f7f9fc; }
    .person[aria-current="true"] { background: #f4f7fb; border-color: #d9e3f2; }
    .person strong { font-size: 14px; }
    .person small { color: #667085; font-size: 12px; }
    .meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; }
    .work { display: grid; gap: 14px; min-width: 0; }
    .identity { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; padding: 18px 20px; }
    .identity h2 { font-size: 28px; letter-spacing: -.03em; }
    .identity p { margin: 6px 0 0; color: #445068; }
    .identity a { color: #1d3b83; font-weight: 700; }
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; }
    .tabs button { border: 1px solid #e6eef8; background: #fff; color: #172b63; border-radius: 999px; min-height: 40px; padding: 0 14px; font-weight: 750; cursor: pointer; }
    .tabs button[aria-selected="true"] { background: #10233f; color: #fff; border-color: #10233f; }
    .tabs em { font-style: normal; margin-left: 6px; color: #8b680e; }
    .tabs button[aria-selected="true"] em { color: #e2c47a; }
    .sheet { padding: 18px 20px; }
    .card { border: 1px solid #e6eef8; border-radius: 14px; padding: 14px; display: grid; gap: 10px; }
    .card + .card { margin-top: 12px; }
    .card h3 { margin: 0; font-size: 16px; }
    .rows { display: grid; gap: 8px; margin: 0; }
    .rows div { display: grid; grid-template-columns: minmax(120px, 180px) 1fr; gap: 12px; font-size: 14px; }
    .rows dt { color: #667085; }
    .rows dd { margin: 0; font-weight: 650; }
    .status { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    button.save { height: 42px; border: 0; border-radius: 999px; padding: 0 16px; background: #10233f; color: #fff; font-weight: 750; cursor: pointer; }
    button.save:disabled { opacity: .6; cursor: default; }
    button.link { border: 0; background: #f4f7fb; color: #1d3b83; font-weight: 750; cursor: pointer; border-radius: 999px; min-height: 36px; padding: 0 12px; }
    .pill { display: inline-flex; align-items: center; border-radius: 999px; padding: 3px 8px; font-size: 11px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; background: #f2f4f7; color: #667085; }
    .pill.review { background: #fff6d4; color: #8b680e; }
    .pill.progress { background: #e8f0fe; color: #1d4ed8; }
    .pill.decided { background: #e7f6ee; color: #0c6b4c; }
    .pill.wait { background: #fff4e5; color: #9a4d00; }
    .pill.reject { background: #fde8e8; color: #b42318; }
    .doc-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
    .doc-actions button { height: 34px; border-radius: 8px; padding: 0 12px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .doc-actions .verify { border: 0; background: #172b63; color: #fff; }
    .doc-actions .reject { border: 1px solid #e7b2b2; background: #fff; color: #b42318; }
    .doc-actions .link, .doc-actions button:disabled { opacity: 0.55; }
    .hint, .muted { color: #667085; margin: 0; }
    .ok { margin: 0; color: #0c6b4c; background: #e7f6ee; border-radius: 12px; padding: 10px 12px; }
    .err { margin: 0; color: #b42318; background: #fef3f2; border-radius: 12px; padding: 10px 12px; }
    .empty { padding: 28px 22px; }
    .empty h2 { font-size: 24px; }
    .activity { display: grid; gap: 12px; }
    .activity article { border-bottom: 1px solid #eef2f7; padding-bottom: 12px; }
    .activity article:last-child { border-bottom: 0; padding-bottom: 0; }
    .activity h3 { margin: 0 0 4px; font-size: 15px; }
    .activity p { margin: 0; color: #445068; }
    @media (max-width: 900px) {
      .desk { grid-template-columns: 1fr; }
      .people { position: static; max-height: 360px; }
      .rows div { grid-template-columns: 1fr; gap: 2px; }
    }
  `],
  template: `
    @if (loading()) {
      <article class="panel sheet"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="panel sheet"><p class="err">{{ error() }}</p></article>
    } @else {
      <div class="desk">
        <aside class="panel people">
          <p class="kicker">Office desk</p>
          <h2>People</h2>
          <label class="find">Find a person
            <input [ngModel]="query()" (ngModelChange)="query.set($event)" placeholder="Name or email" autocomplete="off">
          </label>
          <div class="list">
            @for (person of shown(); track person.id) {
              <button class="person" type="button" [attr.aria-current]="file()?.user?.id === person.id" (click)="open(person)">
                <strong>{{ person.name || person.email }}</strong>
                <small>{{ person.email }}</small>
                <span class="meta">
                  <span class="pill">{{ roleLabel(person.role) }}</span>
                  <span class="pill" [class]="statusClass(person.latestStatus || '')">{{ fileLine(person) }}</span>
                </span>
              </button>
            } @empty {
              <p class="muted">No one matches that search.</p>
            }
          </div>
        </aside>
        <section class="work">
          @if (note()) { <p class="err">{{ note() }}</p> }
          @if (saved()) { <p class="ok">{{ saved() }}</p> }
          @if (opening()) {
            <article class="panel sheet"><p class="muted">Opening the file.</p></article>
          } @else if (file()) {
            @if (file(); as current) {
            <article class="panel identity">
              <div>
                <p class="kicker">{{ roleLabel(current.user.role) }}</p>
                <h2>{{ current.user.name || current.user.email }}</h2>
                <p>
                  <a [href]="'mailto:' + current.user.email">{{ current.user.email }}</a>
                  @if (current.user.phone) { · <a [href]="'tel:' + current.user.phone">{{ current.user.phone }}</a> }
                </p>
              </div>
              <span class="pill" [class.decided]="current.user.verifiedAt" [class.wait]="!current.user.verifiedAt">{{ current.user.verifiedAt ? "Email verified" : "Email not verified" }}</span>
            </article>
            <nav class="tabs" aria-label="File sections">
              <button type="button" [attr.aria-selected]="pane() === 'file'" (click)="pane.set('file')">File</button>
              <button type="button" [attr.aria-selected]="pane() === 'answers'" (click)="pane.set('answers')">Answers <em>{{ answerCount(current) }}</em></button>
              <button type="button" [attr.aria-selected]="pane() === 'documents'" (click)="pane.set('documents')">Documents <em>{{ current.documents.length }}</em></button>
              <button type="button" [attr.aria-selected]="pane() === 'activity'" (click)="pane.set('activity')">Activity <em>{{ current.appointments.length + current.updates.length }}</em></button>
            </nav>
            @if (pane() === "file") {
              <article class="panel sheet">
                <p class="kicker">What the customer sees</p>
                <h2>File status</h2>
                @if (!current.applications.length) { <p class="muted">No application yet.</p> }
                @for (item of current.applications; track item.id) {
                  <div class="card">
                    <h3>{{ item.title }}</h3>
                    <p class="hint">Step {{ item.currentStep }} of 5. The customer currently sees {{ customerStatus(item.status) }}.</p>
                    <div class="status">
                      <select [ngModel]="draft()[item.id] || item.status" (ngModelChange)="setDraft(item.id, $event)" [attr.aria-label]="'Status for ' + item.title">
                        @for (choice of statuses; track choice.value) {
                          <option [value]="choice.value">{{ choice.label }}</option>
                        }
                      </select>
                      <button class="save" type="button" [disabled]="busy() === item.id" (click)="saveApplication(item)">{{ busy() === item.id ? "Saving" : "Update status" }}</button>
                    </div>
                  </div>
                }
              </article>
            }
            @if (pane() === "answers") {
              <article class="panel sheet">
                <p class="kicker">Saved steps</p>
                <h2>Information they entered</h2>
                @if (!answerCount(current)) { <p class="muted">No step has been saved.</p> }
                @for (group of current.steps; track group.id) {
                  @for (step of group.steps; track step.n) {
                    <div class="card">
                      <h3>Step {{ step.n }}. {{ stepName(step.n) }}</h3>
                      <p class="hint">{{ titleFor(current, group.applicationId) }}</p>
                      <dl class="rows">
                        @for (row of rows(step); track row.label) {
                          <div><dt>{{ row.label }}</dt><dd>{{ row.value }}</dd></div>
                        }
                      </dl>
                      @if (step.files.length) {
                        @for (file of step.files; track file.url) {
                          @if (paperFor(current, group.applicationId, file.slot); as doc) {
                            <div class="card">
                              <h3>{{ doc.name }}</h3>
                              <span class="pill" [class]="docClass(doc.status)">{{ doc.statusLabel }}</span>
                              <div class="doc-actions">
                                <button class="link" type="button" (click)="download(doc.url || file.url, file.name)">Open file</button>
                                <button class="verify" type="button" [disabled]="busy() === doc.id || doc.status === 'verified'" (click)="markDocument(doc, 'verified')">Verify</button>
                                <button class="reject" type="button" [disabled]="busy() === doc.id || doc.status === 'invalid'" (click)="markDocument(doc, 'invalid')">Invalid</button>
                                <button class="reject" type="button" [disabled]="busy() === doc.id || doc.status === 'incomplete'" (click)="markDocument(doc, 'incomplete')">Incomplete</button>
                              </div>
                            </div>
                          } @else {
                            <button class="link" type="button" (click)="download(file.url, file.name)">{{ file.name }}</button>
                          }
                        }
                      }
                    </div>
                  }
                }
              </article>
            }
            @if (pane() === "documents") {
              <article class="panel sheet">
                <p class="kicker">Papers on the file</p>
                <h2>Documents</h2>
                @if (!current.documents.length) { <p class="muted">No documents.</p> }
                @for (doc of current.documents; track doc.id) {
                  <div class="card">
                    <h3>{{ doc.name }}</h3>
                    <span class="pill" [class]="docClass(doc.status)">{{ doc.statusLabel }}</span>
                    @if (doc.url) {
                      <div class="doc-actions">
                        <button class="link" type="button" (click)="download(doc.url, doc.name)">Open file</button>
                        <button class="verify" type="button" [disabled]="busy() === doc.id || doc.status === 'verified'" (click)="markDocument(doc, 'verified')">Verify</button>
                        <button class="reject" type="button" [disabled]="busy() === doc.id || doc.status === 'invalid'" (click)="markDocument(doc, 'invalid')">Invalid</button>
                        <button class="reject" type="button" [disabled]="busy() === doc.id || doc.status === 'incomplete'" (click)="markDocument(doc, 'incomplete')">Incomplete</button>
                      </div>
                    } @else {
                      <p class="hint">Waiting for the applicant to upload this document.</p>
                    }
                  </div>
                }
              </article>
            }
            @if (pane() === "activity") {
              <article class="panel sheet">
                <p class="kicker">Office record</p>
                <h2>Activity</h2>
                @if (!current.appointments.length && !current.updates.length) { <p class="muted">No appointments or messages on this file.</p> }
                <div class="activity">
                  @for (item of current.appointments; track item.id) {
                    <article>
                      <h3>{{ item.title }}</h3>
                      <p>{{ item.status }} · {{ when(item.dateTime) }}</p>
                    </article>
                  }
                  @for (item of current.updates; track item.id) {
                    <article>
                      <h3>{{ item.title }}</h3>
                      <p>{{ item.message }}</p>
                      <p class="hint">{{ when(item.createdAt) }}</p>
                    </article>
                  }
                </div>
              </article>
            }
            }
          } @else {
            <article class="panel empty">
              <p class="kicker">Start here</p>
              <h2>Choose a person.</h2>
              <p class="muted">Their file opens on the right. Update the status the customer sees, then read the answers and documents only when you need them.</p>
            </article>
          }
        </section>
      </div>
    }
  `
})
export class AdminReviewPage {
  private readonly api = inject(AdminReviewService);
  private readonly route = inject(ActivatedRoute);
  private pendingUser = "";
  readonly loading = signal(true);
  readonly error = signal("");
  readonly note = signal("");
  readonly saved = signal("");
  readonly opening = signal(false);
  readonly busy = signal("");
  readonly query = signal("");
  readonly pane = signal<DeskPane>("file");
  readonly users = signal<AdminAccount[]>([]);
  readonly file = signal<AdminUserFile | null>(null);
  readonly draft = signal<Record<string, string>>({});
  readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.users()
      .filter((person) => !q || `${person.name} ${person.email} ${person.phone}`.toLowerCase().includes(q))
      .sort((a, b) => (b.files || 0) - (a.files || 0) || a.name.localeCompare(b.name));
  });
  readonly statuses = [
    { value: "submitted", label: "Under review" },
    { value: "in_progress", label: "In progress" },
    { value: "decided", label: "Decided" }
  ];

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      this.pendingUser = params.get("user") || "";
      this.openPending();
    });
    this.api.users().subscribe({
      next: (response) => {
        this.users.set(response.users);
        this.loading.set(false);
        this.openPending();
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "The admin list could not be opened.");
      }
    });
  }

  private openPending(): void {
    if (!this.pendingUser || this.file()?.user?.id === this.pendingUser) return;
    const person = this.users().find((item) => item.id === this.pendingUser);
    if (person) this.open(person);
  }

  open(person: AdminAccount): void {
    this.note.set("");
    this.saved.set("");
    this.opening.set(true);
    this.pane.set("file");
    this.api.user(person.id).subscribe({
      next: (file) => {
        this.file.set(file);
        const draft: Record<string, string> = {};
        file.applications.forEach((item) => { draft[item.id] = item.status === "started" ? "submitted" : item.status; });
        this.draft.set(draft);
        this.opening.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.opening.set(false);
        this.note.set(error.error?.error || "That file could not be opened.");
      }
    });
  }

  setDraft(id: string, status: string): void {
    this.draft.set({ ...this.draft(), [id]: status });
  }

  saveApplication(item: AdminApplication): void {
    const status = this.draft()[item.id] || item.status;
    this.busy.set(item.id);
    this.note.set("");
    this.api.applicationStatus(item.id, status).subscribe({
      next: (response) => {
        const current = this.file();
        if (!current) return;
        this.file.set({
          ...current,
          applications: current.applications.map((row) => row.id === item.id ? response.application : row)
        });
        this.users.set(this.users().map((person) => person.id === current.user.id ? { ...person, latestStatus: response.application.status, files: person.files || current.applications.length } : person));
        this.saved.set(`${item.title} now shows ${this.customerStatus(response.application.status)} to the customer.`);
        this.busy.set("");
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set("");
        this.note.set(error.error?.error || "The status could not be saved.");
      }
    });
  }

  markDocument(doc: AdminUserFile["documents"][number], status: "verified" | "invalid" | "incomplete"): void {
    if (doc.status === status) return;
    this.busy.set(doc.id);
    this.note.set("");
    this.api.documentStatus(doc.id, status).subscribe({
      next: (response) => {
        const current = this.file();
        if (!current) return;
        this.file.set({
          ...current,
          documents: current.documents.map((row) => row.id === doc.id ? { ...row, status: response.document.status as AdminUserFile["documents"][number]["status"], statusLabel: response.document.statusLabel } : row)
        });
        this.saved.set(`${doc.name} is marked ${response.document.statusLabel}.`);
        this.busy.set("");
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set("");
        this.note.set(error.error?.error || "The document status could not be saved.");
      }
    });
  }

  download(url: string, name: string): void {
    this.api.download(url).subscribe({
      next: (blob) => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = name;
        link.click();
        URL.revokeObjectURL(link.href);
      },
      error: () => this.note.set("That file could not be opened.")
    });
  }

  fileLine(person: AdminAccount): string {
    const count = person.files || 0;
    if (!count) return "No file";
    const label = this.customerStatus(person.latestStatus || "");
    return count === 1 ? label : `${count} files · ${label}`;
  }

  roleLabel(role: string): string {
    if (role === "admin") return "Admin";
    if (role === "consultant") return "Consultant";
    return "Customer";
  }

  customerStatus(status: string): string {
    if (status === "in_progress") return "In progress";
    if (status === "decided") return "Decided";
    if (!status) return "No file";
    return "Under review";
  }

  statusClass(status: string): string {
    if (status === "in_progress") return "pill progress";
    if (status === "decided") return "pill decided";
    if (status === "submitted" || status === "started") return "pill review";
    return "pill";
  }

  paperFor(current: AdminUserFile, applicationId: string, slot: string) {
    const names: Record<string, string> = { passport: "Passport copy", photo: "Photograph", extra: "Other document" };
    const name = names[slot];
    if (!name) return null;
    return current.documents.find((doc) => doc.name === name && String(doc.applicationId) === String(applicationId)) || null;
  }

  docClass(status: string): string {
    if (status === "verified") return "pill decided";
    if (status === "under_review") return "pill review";
    if (status === "invalid" || status === "incomplete") return "pill reject";
    return "pill wait";
  }

  answerCount(current: AdminUserFile): number {
    return current.steps.reduce((sum, group) => sum + group.steps.length, 0);
  }

  titleFor(current: AdminUserFile, applicationId: string): string {
    return current.applications.find((item) => item.id === applicationId)?.title || "Application";
  }

  stepName(n: number): string {
    return ["Consultation", "Documents", "Application", "Embassy review", "Decision"][n - 1] || "Step";
  }

  when(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
  }

  rows(step: AdminStep): { label: string; value: string }[] {
    return Object.entries(step.data || {})
      .filter(([, value]) => value !== "" && value !== null && value !== undefined)
      .map(([key, value]) => ({
        label: key.replace(/[A-Z]/g, (letter) => " " + letter).replace(/^./, (letter) => letter.toUpperCase()),
        value: typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)
      }));
  }
}
