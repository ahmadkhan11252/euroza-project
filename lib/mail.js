import { Resend } from "resend";

const VERIFY_HOURS = 24;

export function mailConfigured() {
  return Boolean(resendKey() && fromAddress());
}

export function appBaseUrl() {
  const raw = String(process.env.APP_BASE_URL || "").trim();
  if (!raw || /[\s\\]/.test(raw)) return "";
  let parsed;
  try {
    parsed = new URL(raw);
  } catch (error) {
    return "";
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return "";
  if (parsed.pathname !== "/" && parsed.pathname !== "") return "";
  if (parsed.protocol === "https:") return parsed.origin;
  if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) return parsed.origin;
  return "";
}

export function warnIfMailUnset() {
  if (!resendKey()) console.warn("RESEND_API_KEY is not set. Verification email cannot be sent.");
  if (!fromAddress()) console.warn("EMAIL_FROM is not set. Verification email cannot be sent.");
}

function resendKey() {
  return String(process.env.RESEND_API_KEY || "").trim();
}

function fromAddress() {
  return String(process.env.EMAIL_FROM || "").trim();
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function envelopeAddress(value) {
  const source = String(value || "").replace(/[\r\n]+/g, " ").trim();
  const wrapped = source.match(/<([^>]+)>/);
  const address = (wrapped ? wrapped[1] : source).trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)) return "";
  return address;
}

function safeLink(value) {
  const link = String(value || "").trim();
  if (!link || /[\s\\]/.test(link)) return "";
  try {
    const parsed = new URL(link);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (parsed.username || parsed.password) return "";
    return link;
  } catch (error) {
    return "";
  }
}

function expiryLabel(expiresAt) {
  const parsed = new Date(expiresAt || "");
  if (Number.isNaN(parsed.getTime())) return "in " + VERIFY_HOURS + " hours";
  return "at " + parsed.toUTCString();
}

export function verificationContent(verifyLink, expiresAt) {
  const when = expiryLabel(expiresAt);
  const text = [
    "Euroza Global Consultants received a request to open an account with this email address.",
    "",
    "Verify my email: " + verifyLink,
    "",
    "This link expires " + when + ". It works once.",
    "If you did not create an account, ignore this email."
  ].join("\n");
  const safe = escapeHtml(verifyLink);
  const html = [
    "<div style=\"font-family:Georgia,serif;color:#10233f;max-width:520px;line-height:1.5\">",
    "<p style=\"letter-spacing:.14em;font-size:12px;margin:0 0 12px\">EUROZA</p>",
    "<h1 style=\"font-size:28px;line-height:1.2;margin:0 0 12px\">Verify your email</h1>",
    "<p>Euroza Global Consultants received a request to open an account with this email address.</p>",
    "<p style=\"margin:24px 0\"><a href=\"" + safe + "\" style=\"display:inline-block;background:#c4a15a;color:#10233f;text-decoration:none;padding:12px 18px;border-radius:6px;font-weight:700\">Verify my email</a></p>",
    "<p>This link expires " + escapeHtml(when) + ". It works once.</p>",
    "<p>If the button does not open, copy this address into your browser:<br>" + safe + "</p>",
    "<p>If you did not create an account, ignore this email.</p>",
    "</div>"
  ].join("");
  return {
    subject: "Verify your Euroza account",
    text: text,
    html: html
  };
}

function missingMail() {
  return Object.assign(new Error("Mail is not configured."), { name: "MailNotConfigured", code: "NO_MAIL" });
}

function logMailError(error) {
  const key = resendKey();
  let message = String(error && error.message || "Email was not sent.");
  if (key) message = message.split(key).join("[redacted]");
  console.error(message, String(error && error.name || "Error"));
}

function mailFailure(error) {
  const key = resendKey();
  let message = String(error && error.message || "Email was not sent.");
  if (key) message = message.split(key).join("[redacted]");
  return Object.assign(new Error(message), {
    name: String(error && error.name || "Error"),
    code: error && error.code === "NO_MAIL" ? "NO_MAIL" : "SEND"
  });
}

async function deliver(payload) {
  if (!mailConfigured()) throw missingMail();
  const resend = new Resend(resendKey());
  let result;
  try {
    result = await resend.emails.send({
      from: fromAddress(),
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text
    });
  } catch (error) {
    logMailError(error);
    throw mailFailure(error);
  }
  if (result && result.error) {
    logMailError(result.error);
    throw mailFailure(result.error);
  }
}

export async function sendVerificationEmail(to, verifyLink, expiresAt) {
  const address = envelopeAddress(to);
  const link = safeLink(verifyLink);
  if (!address || !link) throw missingMail();
  const content = verificationContent(link, expiresAt);
  await deliver({ to: address, subject: content.subject, html: content.html, text: content.text });
}

export async function sendAccountEmail(message) {
  const to = envelopeAddress(message && message.to);
  const subject = String(message && message.subject || "").replace(/[\r\n]+/g, " ").trim().slice(0, 200);
  const text = String(message && message.text || "").slice(0, 20000);
  if (!to || !subject || !text) throw missingMail();
  await deliver({
    to: to,
    subject: subject,
    html: "<div style=\"font-family:Georgia,serif;color:#10233f;white-space:pre-wrap\">" + escapeHtml(text) + "</div>",
    text: text
  });
}
