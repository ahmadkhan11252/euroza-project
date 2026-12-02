import { clientAddress } from "../lib/client.js";
import { warnIfMailUnset } from "../lib/mail.js";
import { siteOrigin } from "../lib/origin.js";
import { beginLogin, confirmCode, confirmPasswordChange, endSession, requestPasswordChange, sessionCustomers, staffReady } from "../lib/staff.js";
import { databaseMessage, ensureReady } from "../server/src/ready.js";

warnIfMailUnset();

function tokenFrom(request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)euroza_staff=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

function cookie(request, token) {
  const secure = request.headers.get("x-forwarded-proto") === "https" || new URL(request.url).protocol === "https:";
  const base = "euroza_staff=" + encodeURIComponent(token) + "; HttpOnly; SameSite=Strict; Path=/";
  if (!token) return base + "; Max-Age=0";
  return base + "; Max-Age=28800" + (secure ? "; Secure" : "");
}

function ipFrom(request) {
  return clientAddress(request.headers.get("x-forwarded-for"), "");
}

function requestOrigin(request) {
  let host = "";
  try {
    host = new URL(request.url).host;
  } catch (error) {
    host = "";
  }
  return siteOrigin(request.headers.get("x-forwarded-host"), request.headers.get("x-forwarded-proto"), host);
}

export async function GET(request) {
  try {
    await ensureReady();
    const ready = await staffReady();
    const customers = ready ? await sessionCustomers(tokenFrom(request)) : null;
    if (!customers) return Response.json({ ready, signedIn: false, customers: [] });
    return Response.json({ ready: true, signedIn: true, customers });
  } catch (error) {
    console.error("Could not read the staff session.");
    return Response.json({ error: "The customer list could not be opened." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureReady();
  } catch (error) {
    console.error(error);
    return Response.json({ error: databaseMessage(error) }, { status: 503 });
  }
  if (request.headers.get("x-euroza-request") !== "1") {
    return Response.json({ error: "Open this page on the Euroza site and try again." }, { status: 403 });
  }
  let body;
  try {
    body = await request.json();
  } catch (error) {
    return Response.json({ error: "Enter the office email and password." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Enter the office email and password." }, { status: 400 });
  }
  try {
    if (body.action === "logout") {
      await endSession(tokenFrom(request));
      return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie(request, "") } });
    }
    if (body.action === "change-password") {
      const result = await requestPasswordChange(tokenFrom(request), body.currentPassword, body.newPassword, body.confirmPassword, requestOrigin(request));
      if (result.status !== 200) return Response.json({ error: result.error }, { status: result.status });
      return Response.json({ ok: true, sentTo: result.sentTo });
    }
    if (body.action === "verify-password") {
      const result = await confirmPasswordChange(body.token);
      if (result.status !== 200) return Response.json({ error: result.error }, { status: result.status });
      return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie(request, "") } });
    }
    if (body.action === "code") {
      const result = await confirmCode(body.code, ipFrom(request));
      if (result.status !== 200) return Response.json({ error: result.error }, { status: result.status });
      return Response.json({ ok: true, customers: result.customers }, { headers: { "Set-Cookie": cookie(request, result.token) } });
    }
    const result = await beginLogin(body.email, body.password, ipFrom(request));
    if (result.status !== 200) {
      await new Promise(function (resolve) {
        setTimeout(resolve, 600);
      });
      return Response.json({ error: result.error }, { status: result.status });
    }
    return Response.json({ ok: true, step: "code" });
  } catch (error) {
    console.error("Could not complete the staff sign-in.");
    return Response.json({ error: "Sign-in could not be completed. Try again in a minute." }, { status: 500 });
  }
}
