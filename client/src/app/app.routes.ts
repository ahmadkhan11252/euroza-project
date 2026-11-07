import { Routes } from "@angular/router";
import { authGuard, guestGuard } from "./core/auth.guard";
import { LoginPage } from "./pages/login/login.page";
import { RegisterPage } from "./pages/register/register.page";
import { ShellComponent } from "./shell/shell.component";
import { DashboardPage } from "./pages/dashboard/dashboard.page";
import { CountryDeskPage } from "./pages/country-desk/country-desk.page";
import { ApplicationsPage } from "./pages/applications/applications.page";
import { ApplicationDetailPage } from "./pages/application-detail/application-detail.page";
import { DocumentsPage } from "./pages/documents/documents.page";
import { AppointmentsPage } from "./pages/appointments/appointments.page";
import { MessagesPage } from "./pages/messages/messages.page";
import { ProfilePage } from "./pages/profile/profile.page";

export const routes: Routes = [
  { path: "login", component: LoginPage, canActivate: [guestGuard] },
  { path: "register", component: RegisterPage, canActivate: [guestGuard] },
  {
    path: "",
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: "dashboard", component: DashboardPage },
      { path: "dashboard/:countryId", component: CountryDeskPage },
      { path: "applications", component: ApplicationsPage },
      { path: "applications/:id", component: ApplicationDetailPage },
      { path: "documents", component: DocumentsPage },
      { path: "appointments", component: AppointmentsPage },
      { path: "messages", component: MessagesPage },
      { path: "profile", component: ProfilePage },
      { path: "", pathMatch: "full", redirectTo: "dashboard" }
    ]
  },
  { path: "**", redirectTo: "dashboard" }
];
