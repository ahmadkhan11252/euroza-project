import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { authGuard, guestGuard } from "./core/auth.guard";

@Component({
  selector: "app-landing-entry",
  standalone: true,
  template: ""
})
class LandingEntry {
  constructor() {
    window.location.replace("/home.html");
  }
}
import { LoginPage } from "./pages/login/login.page";
import { RegisterPage } from "./pages/register/register.page";
import { ShellComponent } from "./shell/shell.component";
import { DashboardPage } from "./pages/dashboard/dashboard.page";
import { CountryDeskPage } from "./pages/country-desk/country-desk.page";
import { MyApplicationsPage } from "./pages/my-applications/my-applications.page";
import { ApplicationDetailPage } from "./pages/application-detail/application-detail.page";
import { CustomerStepsPage } from "./pages/customer-steps/customer-steps.page";
import { DocumentsPage } from "./pages/documents/documents.page";
import { AppointmentsPage } from "./pages/appointments/appointments.page";
import { MessagesPage } from "./pages/messages/messages.page";
import { ProfilePage } from "./pages/profile/profile.page";
import { AdminDeskPage } from "./pages/admin-desk/admin-desk.page";
import { AdminReviewPage } from "./pages/admin-review/admin-review.page";


export const routes: Routes = [
  { path: "", pathMatch: "full", component: LandingEntry },
  { path: "login", component: LoginPage, canActivate: [guestGuard, () => { window.location.replace("/login.html"); return false; }] },
  { path: "register", component: RegisterPage, canActivate: [guestGuard, () => { window.location.replace("/register.html"); return false; }] },
  {
    path: "",
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: "dashboard", component: DashboardPage },
      { path: "dashboard/:countryId", component: CountryDeskPage },
      { path: "applications", component: MyApplicationsPage },
      { path: "applications/:id/steps", component: CustomerStepsPage },
      { path: "applications/:id", component: ApplicationDetailPage },
      { path: "documents", component: DocumentsPage },
      { path: "appointments", component: AppointmentsPage },
      { path: "messages", component: MessagesPage },
      { path: "profile", component: ProfilePage },
      { path: "admin", component: AdminDeskPage },
      { path: "admin/files", component: AdminReviewPage },
      { path: "", pathMatch: "full", redirectTo: "dashboard" }
    ]
  },
  { path: "**", redirectTo: "dashboard" }
];
