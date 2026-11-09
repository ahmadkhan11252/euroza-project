import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const OFFICE_EMAIL = "info.eurozaglobal@gmail.com";
const SESSION_MS = 8 * 60 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
let failures = [];
let lockedUntil = 0;
let keyCache = null;
let keyFor = "";

function passwordIsStrong(value) {
  const password = String(value || "");
  return password.length >= 16 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

function sessionKey() {
  const password = process.env.STAFF_PASSWORD || "";
  if (!passwordIsStrong(password)) return null;
  if (keyCache && keyFor === password) return keyCache;
  keyCache = scryptSync(password, "euroza-staff-v1", 32);
  keyFor = password;
  return keyCache;
}

export function staffReady() {
  return sessionKey() !== null;
}

function same(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyStaff(email, password) {
  const key = sessionKey();
  if (!key) return false;
  const givenEmail = String(email || "").trim().toLowerCase();
  const givenKey = scryptSync(String(password || ""), "euroza-staff-v1", 32);
  return same(givenEmail, OFFICE_EMAIL) && timingSafeEqual(givenKey, key);
}

export function createSessionToken() {
  const key = sessionKey();
  if (!key) return "";
  const body = String(Date.now() + SESSION_MS);
  const sig = createHmac("sha256", key).update(body).digest("base64url");
  return body + "." + sig;
}

export function sessionValid(token) {
  const key = sessionKey();
  if (!key || !token || String(token).split(".").length !== 2) return false;
  const [body, sig] = String(token).split(".");
  const exp = Number(body);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = createHmac("sha256", key).update(body).digest("base64url");
  return same(sig, expected);
}

export function loginResult(email, password) {
  const now = Date.now();
  if (lockedUntil > now) {
    return { status: 429, error: "Too many sign-in attempts. Wait 15 minutes and try again." };
  }
  if (!staffReady()) {
    return { status: 503, error: "Staff sign-in is not turned on yet." };
  }
  if (!verifyStaff(email, password)) {
    failures = failures.filter(function (time) {
      return now - time < WINDOW_MS;
    });
    failures.push(now);
    if (failures.length >= 5) {
      lockedUntil = now + LOCK_MS;
      failures = [];
    }
    return { status: 401, error: "That email or password is not right." };
  }
  failures = [];
  lockedUntil = 0;
  return { status: 200, token: createSessionToken() };
}

export const officeEmail = OFFICE_EMAIL;
