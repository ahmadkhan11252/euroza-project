import { Injectable, signal } from "@angular/core";
import { PublicUser } from "./models";

const TOKEN_KEY = "euroza-case-token";

@Injectable({ providedIn: "root" })
export class AuthService {
  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<PublicUser | null>(null);

  setSession(token: string, user: PublicUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    this.token.set(token);
    this.user.set(user);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    this.user.set(null);
  }
}
