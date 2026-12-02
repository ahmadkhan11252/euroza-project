import { computed, Injectable, signal } from "@angular/core";
import { PublicUser } from "./models";

const TOKEN_KEY = "euroza-case-token";
const SITE_SESSION = "euroza-session";
const SITE_ACCOUNTS = "euroza-accounts";

@Injectable({ providedIn: "root" })
export class AuthService {
  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<PublicUser | null>(null);
  readonly admin = computed(() => this.user()?.role === "admin" || this.tokenRole(this.token()) === "admin");

  setSession(token: string, user: PublicUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    this.token.set(token);
    this.user.set(user);
    this.rememberSiteLogin(user);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SITE_SESSION);
    this.token.set(null);
    this.user.set(null);
  }

  private tokenRole(token: string | null): string {
    if (!token) return "";
    try {
      const part = token.split(".")[1] || "";
      const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
      return typeof payload.role === "string" ? payload.role : "";
    } catch {
      return "";
    }
  }

  private rememberSiteLogin(user: PublicUser): void {
    const email = user.email.toLowerCase();
    localStorage.setItem(SITE_SESSION, email);
    let accounts: Record<string, Record<string, unknown>> = {};
    try {
      const parsed = JSON.parse(localStorage.getItem(SITE_ACCOUNTS) || "{}");
      if (parsed && typeof parsed === "object") accounts = parsed;
    } catch {
      accounts = {};
    }
    const existing = accounts[email] && typeof accounts[email] === "object" ? accounts[email] : {};
    const parts = String(user.name || user.firstName || "").trim().split(/\s+/).filter(Boolean);
    accounts[email] = {
      ...existing,
      firstName: existing["firstName"] || user.firstName || parts[0] || email,
      lastName: existing["lastName"] || parts.slice(1).join(" "),
      email,
      phone: existing["phone"] || "",
      savedRoles: existing["savedRoles"] || [],
      documents: existing["documents"] || { passport: false, cv: false, certificates: false, photo: false },
      enquiries: existing["enquiries"] || [],
      applications: existing["applications"] || []
    };
    localStorage.setItem(SITE_ACCOUNTS, JSON.stringify(accounts));
  }
}
