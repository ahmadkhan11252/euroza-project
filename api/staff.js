import { listLeads } from "../lib/leads.js";
import { createSessionToken, loginResult, sessionValid, staffReady } from "../lib/staff.js";

function tokenFrom(request) {
  const header = request.headers.get("cookie") || "";
  const parts = header.split(";");
  for (let i = 0; i < parts.length; i += 1) {
    const piece = parts[i].trim();
    if (piece.startsWith("euroza_staff=")) return decodeURIComponent(piece.slice("euroza_staff=".length));
  }
  return "";
}

function secureCookie(request) {
  const forwarded = request.headers.get("x-forwarded-proto") || "";
  return forwarded.split(",")[0].trim() === "https" || new URL(request.url).protocol === "https:";
}

function cookie(request, token) {
  const secure = secureCookie(request) ? "; Secure" : "";
  if (!token) return "euroza_staff=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" + secure;
  return "euroza_staff=" + encodeURIComponent(token) + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800" + secure;
}

function signedIn(request) {
  return staffReady() && sessionValid(tokenFrom(request));
}

export async function GET(request) {
  if (!signedIn(request)) {
    return Response.json({ ready: staffReady(), signedIn: false, customers: [] }, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const customers = await listLeads();
    return Response.json({ ready: true, signedIn: true, customers: customers }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not read customer records.");
    return Response.json({ error: "The customer list could not be opened." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch (error) {
    return Response.json({ error: "Enter the office email and password." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Enter the office email and password." }, { status: 400 });
  }
  if (body.action === "logout") {
    return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie(request, ""), "Cache-Control": "no-store" } });
  }
  const result = loginResult(body.email, body.password);
  if (result.status !== 200) {
    await new Promise(function (resolve) {
      setTimeout(resolve, 600);
    });
    return Response.json({ error: result.error }, { status: result.status, headers: { "Cache-Control": "no-store" } });
  }
  let customers = [];
  try {
    customers = await listLeads();
  } catch (error) {
    console.error("Could not read customer records.");
    return Response.json({ error: "The customer list could not be opened." }, { status: 500 });
  }
  return Response.json(
    { ok: true, customers: customers },
    { headers: { "Set-Cookie": cookie(request, createSessionToken()), "Cache-Control": "no-store" } }
  );
}
