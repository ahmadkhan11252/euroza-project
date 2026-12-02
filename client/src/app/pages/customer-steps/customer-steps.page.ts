import { HttpErrorResponse } from "@angular/common/http";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { CustomerStepView, CustomerStepsService, CustomerStepsView } from "../../core/customer-steps.service";

@Component({
  selector: "app-customer-steps-page",
  standalone: true,
  imports: [FormsModule, RouterLink],
  styles: [`
    :host { display: block; color: #17264b; }
    a.back { color: #667085; font-size: 13px; font-weight: 600; text-decoration: none; }
    .rail { display: flex; margin: 16px 0 10px; padding: 0; list-style: none; background: #fff; border: 1px solid #e6ebf4; border-radius: 12px; overflow: hidden; }
    .rail li { flex: 1; min-width: 0; border-right: 1px solid #e6ebf4; color: #667085; }
    .rail li:last-child { border-right: 0; }
    .rail button, .rail .locked { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 52px; padding: 10px 14px; border: 0; background: transparent; color: inherit; font: inherit; font-size: 13px; font-weight: 700; text-align: left; }
    .rail button { cursor: pointer; }
    .rail button:hover { background: #f8fafc; }
    .rail .n { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; flex: none; background: #f2f4f7; color: #667085; font-size: 12px; }
    .rail li[data-state="done"] { color: #172b63; }
    .rail li[data-state="done"] .n { background: #172b63; color: #fff; }
    .rail li[data-state="open"] { background: #f8fafc; color: #172b63; }
    .rail li[data-state="open"] .n { background: #e3a900; color: #172b63; }
    .rail li[data-state="editing"] { background: #fffaf0; color: #172b63; }
    .rail li[data-state="editing"] .n { background: #e3a900; color: #172b63; }
    .hint { margin: 0 0 14px; color: #667085; font-size: 13px; }
    .sheet { background: #fff; border: 1px solid #e7ebf3; border-radius: 16px; padding: 28px 28px 24px; }
    .record { background: #fff; border: 1px solid #e6ebf4; border-radius: 14px; margin-bottom: 14px; overflow: hidden; }
    .record-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 22px; }
    .record-head h2 { margin: 2px 0 0; font-size: 18px; line-height: 1.2; letter-spacing: -0.02em; }
    .kicker { display: block; font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #8b680e; }
    .record-actions { display: flex; align-items: center; gap: 10px; flex: none; }
    .status { font-size: 12px; font-weight: 700; color: #067647; background: #ecfdf3; border-radius: 999px; padding: 4px 10px; }
    .head { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 22px; }
    .edit, .ghost { height: 36px; border: 1px solid #d5deee; background: #fff; border-radius: 8px; padding: 0 12px; color: #172b63; font-weight: 700; cursor: pointer; }
    .edit:hover, .ghost:hover { background: #f7f9fd; }
    .ghost { height: 44px; }
    .bar { width: 4px; height: 26px; border-radius: 4px; background: #2f6fed; margin-top: 3px; flex: none; }
    .head h2 { margin: 0; font-size: 22px; line-height: 1.2; font-weight: 750; letter-spacing: -0.02em; }
    .head p { margin: 4px 0 0; color: #98a2b3; font-size: 14px; font-weight: 500; }
    .grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px 16px; }
    .s3 { grid-column: span 3; }
    .s4 { grid-column: span 4; }
    .s6 { grid-column: span 6; }
    .s12 { grid-column: span 12; }
    .f { display: grid; gap: 6px; color: #667085; font-size: 13px; font-weight: 500; }
    .f.bad { color: #b42318; }
    .f.bad input, .f.bad select, .f.bad textarea, .f.bad .phone, .f.bad .filebox {
      border-color: #e11d48; background: #fff1f2; box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.16);
    }
    .f.bad .phone select, .f.bad .phone input { background: transparent; box-shadow: none; border: 0; }
    .req { color: #e11d48; margin-left: 2px; }
    input, select, textarea {
      width: 100%; height: 44px; border: 1px solid #e4e7ec; border-radius: 10px;
      padding: 0 12px; background: #fff; color: #1c2434; font: inherit; font-weight: 500;
    }
    textarea { height: auto; min-height: 110px; padding: 10px 12px; resize: vertical; }
    input::placeholder { color: #98a2b3; font-weight: 500; }
    .phone { display: flex; align-items: center; height: 44px; border: 1px solid #e4e7ec; border-radius: 10px; background: #fff; overflow: hidden; }
    .phone select { width: 112px; border: 0; border-radius: 0; background: transparent; }
    .phone input { border: 0; border-radius: 0; height: 42px; }
    .filebox { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; border: 1px solid #e4e7ec; border-radius: 12px; padding: 6px 8px 6px 14px; color: #98a2b3; }
    .filebox button { height: 36px; border: 1px solid #d0d5dd; background: #fff; border-radius: 10px; padding: 0 12px; color: #344054; font-weight: 650; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 22px; }
    .save { height: 44px; border: 0; border-radius: 10px; padding: 0 18px; background: #2f6fed; color: #fff; font-weight: 700; cursor: pointer; }
    .save:disabled { opacity: 0.6; cursor: default; }
    .err { color: #b42318; margin: 14px 0 0; }
    .saved { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; gap: 1px; background: #eef2f7; border-top: 1px solid #eef2f7; }
    .saved div { padding: 14px 22px 16px; background: #fff; min-width: 0; }
    .saved div.wide { grid-column: 1 / -1; }
    .saved dt { font-size: 11px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #98a2b3; }
    .saved dd { margin: 4px 0 0; color: #17264b; font-size: 14px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
    .check { display: flex; gap: 8px; align-items: center; color: #344054; }
    .check input { width: 16px; height: 16px; }
    .check.bad { color: #b42318; background: #fff1f2; border: 1px solid #e11d48; border-radius: 10px; padding: 10px 12px; box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.16); }
    @media (max-width: 980px) {
      .s3, .s4, .s6 { grid-column: span 12; }
      .sheet { padding: 18px 14px; }
      .rail { flex-direction: column; }
      .rail li { border-right: 0; border-bottom: 1px solid #e6ebf4; }
      .rail li:last-child { border-bottom: 0; }
      .saved { grid-template-columns: 1fr; }
      .record-head, .saved div { padding-left: 16px; padding-right: 16px; }
    }
  `],
  template: `
    @if (loading()) {
      <article class="sheet"><div class="skeleton skeleton-block"></div></article>
    } @else if (error()) {
      <article class="sheet">
        <p class="err">{{ error() }}</p>
        <p><a class="back" routerLink="/applications">Back to applications</a></p>
      </article>
    } @else if (view()) {
      <a class="back" routerLink="/applications">Back to applications</a>
      <ol class="rail">
        @for (step of view()!.steps; track step.n) {
          <li [attr.data-state]="railState(step)">
            @if (canOpen(step)) {
              <button type="button" (click)="choose(step)"><span class="n">{{ step.n }}</span><span>{{ step.label }}</span></button>
            } @else {
              <span class="locked"><span class="n">{{ step.n }}</span><span>{{ step.label }}</span></span>
            }
          </li>
        }
      </ol>
      @if (!view()!.handedToTeam && view()!.completedThrough > 0) {
        <p class="hint">Open a completed step to correct a detail before you continue.</p>
      }
      @for (item of view()!.steps; track item.n) {
      @if (item.state === "done" && editing() !== item.n) {
        <article class="record">
          <header class="record-head">
            <div>
              <span class="kicker">Step {{ item.n }}</span>
              <h2>{{ item.label }}</h2>
            </div>
            <div class="record-actions">
              <span class="status">Completed</span>
              @if (!view()!.handedToTeam) { <button class="edit" type="button" (click)="choose(item)">Edit details</button> }
            </div>
          </header>
          <dl class="saved">
            @for (row of lines(item); track row.label) {
              <div [class.wide]="row.wide"><dt>{{ row.label }}</dt><dd>{{ row.value }}</dd></div>
            }
          </dl>
        </article>
      }
      @if (active()?.n === item.n) {
      @if (active(); as step) {
        <article class="sheet current-step">
          <div class="head">
            <span class="bar"></span>
            <div>
              <h2>{{ heading(step) }}</h2>
              <p>{{ intro(step) }}</p>
            </div>
          </div>
          @if (step.n === 1) {
            <form (ngSubmit)="savePersonal($event)">
              <div class="grid">
                <label class="f s3" [class.bad]="isBad('title')">Title<span class="req">*</span>
                  <select name="title" [(ngModel)]="one.title" (blur)="watch('title', one.title)" required>
                    <option value="">Title *</option>
                    @for (item of titles; track item) { <option [value]="item">{{ item }}</option> }
                  </select>
                </label>
                <label class="f s3" [class.bad]="isBad('firstName')">First Name<span class="req">*</span>
                  <input name="firstName" [(ngModel)]="one.firstName" (blur)="watch('firstName', one.firstName)" placeholder="First Name" required>
                </label>
                <label class="f s3">Middle Name
                  <input name="middleName" [(ngModel)]="one.middleName" placeholder="Middle Name">
                </label>
                <label class="f s3" [class.bad]="isBad('surname')">Surname<span class="req">*</span>
                  <input name="surname" [(ngModel)]="one.surname" (blur)="watch('surname', one.surname)" placeholder="Surname" required>
                </label>
                <label class="f s6" [class.bad]="isBad('email')">Email<span class="req">*</span>
                  <input name="email" type="email" [(ngModel)]="one.email" (blur)="watch('email', one.email)" placeholder="Email" required>
                </label>
                <label class="f s6" [class.bad]="isBad('phone')">Phone Number<span class="req">*</span>
                  <span class="phone">
                    <select name="phoneCode" [(ngModel)]="one.phoneCode" required>
                      @for (item of codes; track item.code) { <option [value]="item.code">{{ item.flag }} {{ item.code }}</option> }
                    </select>
                    <input name="phone" [(ngModel)]="one.phone" (blur)="watch('phone', one.phone)" placeholder="Phone Number" required>
                  </span>
                </label>
                <label class="f s4" [class.bad]="isBad('dateOfBirth')">Date of Birth<span class="req">*</span>
                  <input name="dateOfBirth" type="date" [(ngModel)]="one.dateOfBirth" (blur)="watch('dateOfBirth', one.dateOfBirth)" required>
                </label>
                <label class="f s4">Place of Birth
                  <input name="placeOfBirth" [(ngModel)]="one.placeOfBirth" placeholder="Place of Birth">
                </label>
                <label class="f s4">Country of Birth
                  <select name="countryOfBirth" [(ngModel)]="one.countryOfBirth">
                    <option value="">Select Country</option>
                    @for (item of countries; track item) { <option [value]="item">{{ item }}</option> }
                  </select>
                </label>
                <label class="f s4" [class.bad]="isBad('nationality')">Nationality / Citizenship<span class="req">*</span>
                  <select name="nationality" [(ngModel)]="one.nationality" (blur)="watch('nationality', one.nationality)" required>
                    <option value="">Select Nationality</option>
                    @for (item of countries; track item) { <option [value]="item">{{ item }}</option> }
                  </select>
                </label>
                <label class="f s4" [class.bad]="isBad('sex')">Sex<span class="req">*</span>
                  <select name="sex" [(ngModel)]="one.sex" (blur)="watch('sex', one.sex)" required>
                    <option value="">Sex *</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </label>
                <label class="f s4">Civil Status
                  <select name="civilStatus" [(ngModel)]="one.civilStatus">
                    <option value="">Civil Status</option>
                    @for (item of civil; track item) { <option [value]="item">{{ item }}</option> }
                  </select>
                </label>
                <label class="f s4">Country Where You Currently Live
                  <select name="countryOfResidence" [(ngModel)]="one.countryOfResidence">
                    <option value="">Select Country</option>
                    @for (item of countries; track item) { <option [value]="item">{{ item }}</option> }
                  </select>
                </label>
                <label class="f s4" [class.bad]="isBad('passportNumber')">Passport Number<span class="req">*</span>
                  <input name="passportNumber" [(ngModel)]="one.passportNumber" (blur)="watch('passportNumber', one.passportNumber)" placeholder="Passport Number" required>
                </label>
                <label class="f s4">Passport Date of Issue
                  <input name="passportIssue" type="date" [(ngModel)]="one.passportIssue">
                </label>
                <label class="f s6" [class.bad]="isBad('passportExpiry')">Passport Date of Expiry<span class="req">*</span>
                  <input name="passportExpiry" type="date" [(ngModel)]="one.passportExpiry" (blur)="watch('passportExpiry', one.passportExpiry)" required>
                </label>
                <label class="f s6">Issued By (Authority that issued the passport)
                  <input name="issuedBy" [(ngModel)]="one.issuedBy" placeholder="Issuing Authority">
                </label>
                <div class="f s12" [class.bad]="isBad('passport')">
                  <span>Upload Passport Copy (PDF, JPG &amp; PNG only)<span class="req">*</span></span>
                  <div class="filebox">
                    <span>{{ passportName() || "Upload Passport Copy (PDF, JPG & PNG only)" }}</span>
                    <button type="button" (click)="passportInput.click()">
                      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2"/></svg>
                      Add File
                    </button>
                  </div>
                  <input #passportInput name="passport" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" hidden (change)="nameFile($event)">
                </div>
              </div>
              @if (note()) { <p class="err">{{ note() }}</p> }
              <div class="actions">
                @if (editing() === 1) { <button class="ghost" type="button" (click)="backToCurrent()">Back to the current step</button> }
                <button class="save" type="submit" [disabled]="busy()">{{ actionLabel(1, "Saving…", "Save and continue") }}</button>
              </div>
            </form>
          }
          @if (step.n === 2) {
            <form (ngSubmit)="saveFiles($event)">
              <div class="grid">
                <div class="f s12" [class.bad]="isBad('photo')">
                  <span>Photograph<span class="req">*</span></span>
                  <div class="filebox">
                    <span>{{ photoName() || "PDF, JPG, or PNG. 5 MB maximum." }}</span>
                    <button type="button" (click)="photoInput.click()">Add File</button>
                  </div>
                  <input #photoInput name="photo" type="file" accept=".pdf,.jpg,.jpeg,.png" hidden (change)="namePhoto($event)">
                </div>
                <div class="f s12">
                  <span>Another document, if you have one</span>
                  <div class="filebox">
                    <span>{{ extraName() || "Optional" }}</span>
                    <button type="button" (click)="extraInput.click()">Add File</button>
                  </div>
                  <input #extraInput name="extra" type="file" accept=".pdf,.jpg,.jpeg,.png" hidden (change)="nameExtra($event)">
                </div>
              </div>
              @if (note()) { <p class="err">{{ note() }}</p> }
              <div class="actions">
                @if (editing() === 2) { <button class="ghost" type="button" (click)="backToCurrent()">Back to the current step</button> }
                <button class="save" type="submit" [disabled]="busy()">{{ actionLabel(2, "Uploading…", "Save and continue") }}</button>
              </div>
            </form>
          }
          @if (step.n === 3) {
            <form (ngSubmit)="saveText(3, three)">
              <div class="grid">
                <label class="f s6" [class.bad]="isBad('education')">Education<span class="req">*</span><input name="education" [(ngModel)]="three.education" (blur)="watch('education', three.education)" required></label>
                <label class="f s6" [class.bad]="isBad('work')">Current or last work<span class="req">*</span><input name="work" [(ngModel)]="three.work" (blur)="watch('work', three.work)" required></label>
                <label class="f s6" [class.bad]="isBad('yearsExperience')">Years of experience<span class="req">*</span><input name="yearsExperience" type="number" min="0" max="60" [(ngModel)]="three.yearsExperience" (blur)="watch('yearsExperience', three.yearsExperience)" required></label>
                <label class="f s6" [class.bad]="isBad('intendedStart')">Intended start<span class="req">*</span><input name="intendedStart" type="date" [(ngModel)]="three.intendedStart" (blur)="watch('intendedStart', three.intendedStart)" required></label>
                <label class="f s12" [class.bad]="isBad('statement')">What should Euroza know?<span class="req">*</span><textarea name="statement" [(ngModel)]="three.statement" (blur)="watch('statement', three.statement)" required></textarea></label>
              </div>
              @if (note()) { <p class="err">{{ note() }}</p> }
              <div class="actions">
                @if (editing() === 3) { <button class="ghost" type="button" (click)="backToCurrent()">Back to the current step</button> }
                <button class="save" type="submit" [disabled]="busy()">{{ actionLabel(3, "Saving…", "Save and continue") }}</button>
              </div>
            </form>
          }
          @if (step.n === 4) {
            <form (ngSubmit)="saveText(4, four)">
              <div class="grid">
                <label class="f s6" [class.bad]="isBad('travelledBefore')">Travelled abroad before?<span class="req">*</span>
                  <select name="travelledBefore" [(ngModel)]="four.travelledBefore" (blur)="watch('travelledBefore', four.travelledBefore)"><option value="no">No</option><option value="yes">Yes</option></select>
                </label>
                <label class="f s6" [class.bad]="isBad('previousRefusal')">Visa refused before?<span class="req">*</span>
                  <select name="previousRefusal" [(ngModel)]="four.previousRefusal" (blur)="watch('previousRefusal', four.previousRefusal)"><option value="no">No</option><option value="yes">Yes</option></select>
                </label>
                @if (four.previousRefusal === "yes") {
                  <label class="f s12" [class.bad]="isBad('refusalDetail')">Refusal note<span class="req">*</span><textarea name="refusalDetail" [(ngModel)]="four.refusalDetail" (blur)="watch('refusalDetail', four.refusalDetail)"></textarea></label>
                }
                <label class="f s6" [class.bad]="isBad('embassyCity')">Embassy city<span class="req">*</span><input name="embassyCity" [(ngModel)]="four.embassyCity" (blur)="watch('embassyCity', four.embassyCity)" required></label>
                <label class="f s6" [class.bad]="isBad('contactBy')">Contact by<span class="req">*</span>
                  <select name="contactBy" [(ngModel)]="four.contactBy" (blur)="watch('contactBy', four.contactBy)"><option value="phone">Phone</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select>
                </label>
                <label class="f s12" [class.bad]="isBad('preferredTime')">A time the team can reach you<span class="req">*</span><input name="preferredTime" [(ngModel)]="four.preferredTime" (blur)="watch('preferredTime', four.preferredTime)" required></label>
              </div>
              @if (note()) { <p class="err">{{ note() }}</p> }
              <div class="actions">
                @if (editing() === 4) { <button class="ghost" type="button" (click)="backToCurrent()">Back to the current step</button> }
                <button class="save" type="submit" [disabled]="busy()">{{ actionLabel(4, "Saving…", "Save and continue") }}</button>
              </div>
            </form>
          }
          @if (step.n === 5) {
            <form (ngSubmit)="saveFinal()">
              <label class="check" [class.bad]="isBad('confirm')"><input name="confirm" type="checkbox" [(ngModel)]="confirm" (change)="watch('confirm', confirm ? 'yes' : '')"> The information in the earlier steps is complete.</label>
              @if (note()) { <p class="err">{{ note() }}</p> }
              <div class="actions"><button class="save" type="submit" [disabled]="busy()">{{ busy() ? "Sending…" : "Finish and send to Euroza" }}</button></div>
            </form>
          }
        </article>
      }
      }
      }
      @if (view()!.handedToTeam) {
        <article class="sheet done-note">
          <div class="head"><span class="bar"></span><div><h2>Euroza will contact you</h2><p>The five steps are complete. The team will use the phone and email on this file. Euroza does not decide the visa.</p></div></div>
        </article>
      }
    }
  `
})
export class CustomerStepsPage {
  private readonly api = inject(CustomerStepsService);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly note = signal("");
  readonly busy = signal(false);
  readonly view = signal<CustomerStepsView | null>(null);
  readonly missing = signal<string[]>([]);
  readonly passportName = signal("");
  readonly photoName = signal("");
  readonly extraName = signal("");
  readonly editing = signal<number | null>(null);
  readonly titles = ["Mr", "Mrs", "Ms", "Miss", "Dr", "Eng"];
  readonly civil = ["Single", "Married", "Divorced", "Widowed", "Separated"];
  readonly codes = [
    { flag: "🇦🇪", code: "+971" }, { flag: "🇵🇰", code: "+92" }, { flag: "🇮🇹", code: "+39" },
    { flag: "🇫🇷", code: "+33" }, { flag: "🇪🇸", code: "+34" }, { flag: "🇩🇪", code: "+49" },
    { flag: "🇬🇧", code: "+44" }, { flag: "🇮🇳", code: "+91" }, { flag: "🇸🇦", code: "+966" },
    { flag: "🇹🇷", code: "+90" }, { flag: "🇺🇸", code: "+1" }
  ];
  readonly countries = [
    "Afghanistan", "Albania", "Algeria", "Argentina", "Australia", "Austria", "Bahrain", "Bangladesh",
    "Belgium", "Brazil", "Canada", "China", "Czech Republic", "Denmark", "Egypt", "France", "Germany",
    "Greece", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Italy", "Japan", "Jordan", "Kuwait",
    "Lebanon", "Malaysia", "Morocco", "Nepal", "Netherlands", "Nigeria", "Norway", "Oman", "Pakistan",
    "Philippines", "Poland", "Portugal", "Qatar", "Romania", "Saudi Arabia", "Serbia", "Spain",
    "Sri Lanka", "Sweden", "Switzerland", "Syria", "Tunisia", "Turkey", "Ukraine", "United Arab Emirates",
    "United Kingdom", "United States", "Yemen"
  ];
  one = {
    title: "", firstName: "", middleName: "", surname: "", email: "", phoneCode: "+971", phone: "",
    dateOfBirth: "", placeOfBirth: "", countryOfBirth: "", nationality: "", sex: "", civilStatus: "",
    countryOfResidence: "", passportNumber: "", passportIssue: "", passportExpiry: "", issuedBy: ""
  };
  three = { education: "", work: "", yearsExperience: "0", intendedStart: "", statement: "" };
  four = { travelledBefore: "no", previousRefusal: "no", refusalDetail: "", embassyCity: "", contactBy: "phone", preferredTime: "" };
  confirm = false;

  constructor() {
    this.load();
  }

  open(): CustomerStepView | null {
    return this.view()?.steps.find((step) => step.state === "open") || null;
  }

  active(): CustomerStepView | null {
    const view = this.view();
    if (!view || view.handedToTeam) return this.open();
    const picked = view.steps.find((step) => step.n === this.editing() && step.state === "done");
    return picked || this.open();
  }

  doneSteps(): CustomerStepView[] {
    const current = this.editing();
    return this.view()?.steps.filter((step) => step.state === "done" && step.n !== current) || [];
  }

  canOpen(step: CustomerStepView): boolean {
    return !this.view()?.handedToTeam && step.state !== "locked";
  }

  railState(step: CustomerStepView): string {
    return this.editing() === step.n ? "editing" : step.state;
  }

  choose(step: CustomerStepView): void {
    if (!this.canOpen(step)) return;
    this.note.set("");
    this.missing.set([]);
    if (step.state !== "done") {
      this.backToCurrent();
      return;
    }
    this.editing.set(step.n);
    this.fill(step);
  }

  backToCurrent(): void {
    this.editing.set(null);
    this.note.set("");
    this.missing.set([]);
    this.passportName.set("");
    this.photoName.set("");
    this.extraName.set("");
  }

  actionLabel(step: number, saving: string, idle: string): string {
    if (this.busy()) return saving;
    return this.editing() === step ? "Save changes" : idle;
  }

  heading(step: CustomerStepView): string {
    if (step.n === 1) return "Personal Details";
    return step.label;
  }

  intro(step: CustomerStepView): string {
    if (this.editing() === step.n) return "Update the details below. Steps already completed stay saved.";
    if (step.n === 1) return "Please give us a few details about yourself";
    if (step.n === 2) return "Add the photograph for this file. PDF, JPG, or PNG.";
    if (step.n === 5) return "Send the five steps to Euroza. The team will contact you.";
    return "Complete this step to open the next one.";
  }

  lines(step: CustomerStepView): { label: string; value: string; wide?: boolean }[] {
    const data = step.data || {};
    const files = Array.isArray(data.files) ? data.files : [];
    const dates = new Set(["dateOfBirth", "passportIssue", "passportExpiry", "intendedStart"]);
    const wideKeys = new Set(["statement", "refusalDetail", "issuedBy"]);
    const labels: Record<string, string> = {
      title: "Title", firstName: "First name", middleName: "Middle name", surname: "Surname",
      email: "Email", phone: "Phone", dateOfBirth: "Date of birth", placeOfBirth: "Place of birth",
      countryOfBirth: "Country of birth", nationality: "Nationality", sex: "Sex", civilStatus: "Civil status",
      countryOfResidence: "Country where you live", passportNumber: "Passport number",
      passportIssue: "Passport date of issue", passportExpiry: "Passport date of expiry", issuedBy: "Issued by",
      education: "Education", work: "Work", yearsExperience: "Years of experience", intendedStart: "Intended start",
      statement: "Note", travelledBefore: "Travelled before", previousRefusal: "Visa refused before",
      refusalDetail: "Refusal note", embassyCity: "Embassy city", contactBy: "Contact by", preferredTime: "Time to call"
    };
    const rows = Object.entries(labels)
      .filter(([key]) => data[key] !== undefined && data[key] !== "")
      .map(([key, label]) => {
        const raw = key === "phone" ? `${data["phoneCode"] || ""} ${data[key]}`.trim() : String(data[key]);
        return { label, value: dates.has(key) ? this.writtenDate(raw) : raw, wide: wideKeys.has(key) };
      });
    const fileLabels: Record<string, string> = { passport: "Passport copy", photo: "Photograph", extra: "Other document" };
    files.forEach((file) => rows.push({ label: fileLabels[file.slot] || "File", value: file.name, wide: true }));
    if (step.n === 5) rows.push({ label: "Sent to Euroza", value: "Yes", wide: false });
    return rows;
  }

  private writtenDate(value: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  isBad(name: string): boolean {
    return this.missing().includes(name);
  }

  watch(name: string, value: string): void {
    this.flag(name, !this.filled(name, value));
  }

  nameFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.passportName.set(file?.name || "");
    this.flag("passport", !file);
  }

  namePhoto(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.photoName.set(file?.name || "");
    this.flag("photo", !file);
  }

  nameExtra(event: Event): void {
    this.extraName.set((event.target as HTMLInputElement).files?.[0]?.name || "");
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get("id") || "";
    this.loading.set(true);
    this.error.set("");
    this.api.load(id).subscribe({
      next: (view) => {
        this.view.set(view);
        this.prefill();
        this.loading.set(false);
        this.focusStep();
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(error.error?.error || "That application was not found.");
      }
    });
  }

  savePersonal(event: Event): void {
    event.preventDefault();
    const id = this.view()?.applicationId;
    const form = event.target as HTMLFormElement;
    if (!id) return;
    const body = new FormData();
    Object.entries(this.one).forEach(([key, value]) => body.append(key, value));
    const file = form.querySelector<HTMLInputElement>("input[name=passport]")?.files?.[0];
    if (file) body.append("passport", file);
    const ready = this.blanks([
      ["title", this.filled("title", this.one.title)],
      ["firstName", this.filled("firstName", this.one.firstName)],
      ["surname", this.filled("surname", this.one.surname)],
      ["email", this.filled("email", this.one.email)],
      ["phone", this.filled("phone", this.one.phone)],
      ["dateOfBirth", this.filled("dateOfBirth", this.one.dateOfBirth)],
      ["nationality", this.filled("nationality", this.one.nationality)],
      ["sex", this.filled("sex", this.one.sex)],
      ["passportNumber", this.filled("passportNumber", this.one.passportNumber)],
      ["passportExpiry", this.filled("passportExpiry", this.one.passportExpiry)],
      ["passport", Boolean(file) || Boolean(this.keptFile(1, "passport"))]
    ]);
    if (!ready) return;
    this.busy.set(true);
    this.note.set("");
    this.api.save(id, 1, body).subscribe({
      next: (view) => this.saved(view),
      error: (error: HttpErrorResponse) => this.failed(error)
    });
  }

  saveText(step: number, body: object): void {
    const id = this.view()?.applicationId;
    if (!id) return;
    if (step === 3 && !this.blanks([
      ["education", this.filled("education", this.three.education)],
      ["work", this.filled("work", this.three.work)],
      ["yearsExperience", this.filled("yearsExperience", this.three.yearsExperience)],
      ["intendedStart", this.filled("intendedStart", this.three.intendedStart)],
      ["statement", this.filled("statement", this.three.statement)]
    ])) return;
    if (step === 4 && !this.blanks([
      ["travelledBefore", this.filled("travelledBefore", this.four.travelledBefore)],
      ["previousRefusal", this.filled("previousRefusal", this.four.previousRefusal)],
      ["refusalDetail", this.four.previousRefusal !== "yes" || this.filled("refusalDetail", this.four.refusalDetail)],
      ["embassyCity", this.filled("embassyCity", this.four.embassyCity)],
      ["contactBy", this.filled("contactBy", this.four.contactBy)],
      ["preferredTime", this.filled("preferredTime", this.four.preferredTime)]
    ])) return;
    this.busy.set(true);
    this.note.set("");
    this.api.save(id, step, body as Record<string, string>).subscribe({
      next: (view) => this.saved(view),
      error: (error: HttpErrorResponse) => this.failed(error)
    });
  }

  saveFiles(event: Event): void {
    event.preventDefault();
    const id = this.view()?.applicationId;
    const form = event.target as HTMLFormElement;
    if (!id) return;
    const body = new FormData();
    let photo: File | undefined;
    ["photo", "extra"].forEach((name) => {
      const file = form.querySelector<HTMLInputElement>(`input[name=${name}]`)?.files?.[0];
      if (name === "photo") photo = file;
      if (file) body.append(name, file);
    });
    if (!this.blanks([["photo", Boolean(photo) || Boolean(this.keptFile(2, "photo"))]])) return;
    this.busy.set(true);
    this.note.set("");
    this.api.save(id, 2, body).subscribe({
      next: (view) => this.saved(view),
      error: (error: HttpErrorResponse) => this.failed(error)
    });
  }

  saveFinal(): void {
    if (!this.blanks([["confirm", this.confirm]])) return;
    this.saveText(5, { confirm: true });
  }

  private prefill(): void {
    const user = this.auth.user();
    if (!user || this.one.firstName || this.one.email) return;
    this.one.email = user.email || "";
    this.one.firstName = user.firstName || "";
    const rest = String(user.name || "").replace(user.firstName || "", "").trim();
    if (rest) this.one.surname = rest;
  }

  private keptFile(step: number, slot: string): string {
    const files = this.view()?.steps.find((item) => item.n === step)?.data?.files || [];
    return files.find((file) => file.slot === slot)?.name || "";
  }

  private textOf(data: Record<string, string | number | boolean>, key: string, fallback = ""): string {
    const value = data[key];
    return value === undefined || value === null ? fallback : String(value);
  }

  private fill(step: CustomerStepView): void {
    const data = step.data || {};
    const files = data.files || [];
    if (step.n === 1) {
      this.one = {
        title: this.textOf(data, "title"),
        firstName: this.textOf(data, "firstName"),
        middleName: this.textOf(data, "middleName"),
        surname: this.textOf(data, "surname"),
        email: this.textOf(data, "email"),
        phoneCode: this.textOf(data, "phoneCode", "+971"),
        phone: this.textOf(data, "phone"),
        dateOfBirth: this.textOf(data, "dateOfBirth"),
        placeOfBirth: this.textOf(data, "placeOfBirth"),
        countryOfBirth: this.textOf(data, "countryOfBirth"),
        nationality: this.textOf(data, "nationality"),
        sex: this.textOf(data, "sex"),
        civilStatus: this.textOf(data, "civilStatus"),
        countryOfResidence: this.textOf(data, "countryOfResidence"),
        passportNumber: this.textOf(data, "passportNumber"),
        passportIssue: this.textOf(data, "passportIssue"),
        passportExpiry: this.textOf(data, "passportExpiry"),
        issuedBy: this.textOf(data, "issuedBy")
      };
      this.passportName.set(files.find((file) => file.slot === "passport")?.name || "");
    }
    if (step.n === 2) {
      this.photoName.set(files.find((file) => file.slot === "photo")?.name || "");
      this.extraName.set(files.find((file) => file.slot === "extra")?.name || "");
    }
    if (step.n === 3) {
      this.three = {
        education: this.textOf(data, "education"),
        work: this.textOf(data, "work"),
        yearsExperience: this.textOf(data, "yearsExperience", "0"),
        intendedStart: this.textOf(data, "intendedStart"),
        statement: this.textOf(data, "statement")
      };
    }
    if (step.n === 4) {
      this.four = {
        travelledBefore: this.textOf(data, "travelledBefore", "no"),
        previousRefusal: this.textOf(data, "previousRefusal", "no"),
        refusalDetail: this.textOf(data, "refusalDetail"),
        embassyCity: this.textOf(data, "embassyCity"),
        contactBy: this.textOf(data, "contactBy", "phone"),
        preferredTime: this.textOf(data, "preferredTime")
      };
    }
  }

  private saved(view: CustomerStepsView): void {
    this.view.set(view);
    this.editing.set(null);
    this.busy.set(false);
    this.note.set("");
    this.passportName.set("");
    this.photoName.set("");
    this.extraName.set("");
    this.missing.set([]);
    this.focusStep();
  }

  private focusStep(): void {
    queueMicrotask(() => document.querySelector(".current-step, .done-note")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  private filled(name: string, value: string): boolean {
    const text = String(value ?? "").trim();
    if (name === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
    if (name === "phone") return text.replace(/\D/g, "").length >= 6;
    if (name === "passportNumber") return text.length >= 5;
    if (name === "statement") return text.length >= 20;
    if (name === "yearsExperience") return text !== "" && Number(text) >= 0 && Number(text) <= 60;
    return text.length > 0;
  }

  private flag(name: string, bad: boolean): void {
    const next = new Set(this.missing());
    if (bad) next.add(name);
    else next.delete(name);
    this.missing.set([...next]);
  }

  private blanks(checks: [string, boolean][]): boolean {
    const bad = checks.filter(([, valid]) => !valid).map(([name]) => name);
    this.missing.set(bad);
    if (!bad.length) {
      this.note.set("");
      return true;
    }
    this.note.set(bad.length === 1 ? "This field is required." : "These fields are required.");
    queueMicrotask(() => document.querySelector(".f.bad, .check.bad")?.scrollIntoView({ block: "center", behavior: "smooth" }));
    return false;
  }

  private failed(error: HttpErrorResponse): void {
    this.busy.set(false);
    this.note.set(error.error?.error || "That step could not be saved.");
  }
}
