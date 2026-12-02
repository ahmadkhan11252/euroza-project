import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { catchError, throwError } from "rxjs";
import { AuthService } from "./auth.service";

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const outgoing = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(outgoing).pipe(
    catchError((error: HttpErrorResponse) => {
      const signingIn = req.url.includes("/auth/login") || req.url.includes("/auth/register");
      if (error.status === 401 && !signingIn) {
        auth.logout();
        window.location.replace("/login.html");
      }
      return throwError(() => error);
    })
  );
};
