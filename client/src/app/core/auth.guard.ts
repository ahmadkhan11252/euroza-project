import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "./auth.service";

function homeFor(token: string | null): string {
  if (!token) return "/dashboard";
  try {
    const part = token.split(".")[1] || "";
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return payload.role === "admin" ? "/admin" : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.token()) return true;
  window.location.replace("/login.html");
  return false;
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.token()) return true;
  return inject(Router).createUrlTree([homeFor(auth.token())]);
};
