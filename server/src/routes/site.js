import { Router } from "express";
import { handleAccount } from "../../../lib/accounts.js";
import { normalizeLead, saveLead, tooMany } from "../../../lib/leads.js";
import { sendOfficeEmail } from "../../../lib/mail.js";
import { clientAddress } from "../../../lib/client.js";
import { siteOrigin } from "../../../lib/origin.js";
import {
  beginLogin,
  confirmCode,
  confirmPasswordChange,
  endSession,
  requestPasswordChange,
  sessionCustomers,
  staffReady
} from "../../../lib/staff.js";

const router = Router();

function sitePost(req) {
  return req.get("x-euroza-request") === "1";
}

function clientKey(req) {
  return clientAddress(req.get("x-forwarded-for"), req.socket?.remoteAddress || "");
}

function requestOrigin(req) {
  return siteOrigin(req.get("x-forwarded-host"), req.get("x-forwarded-proto"), req.get("host"));
}

function staffToken(req) {
  const header = req.get("cookie") || "";
  const parts = header.split(";");
  for (const part of parts) {
    const piece = part.trim();
    if (piece.startsWith("euroza_staff=")) return decodeURIComponent(piece.slice("euroza_staff=".length));
  }
  return "";
}

function staffCookie(req, token) {
  const secure = req.get("x-forwarded-proto") === "https" ? "; Secure" : "";
  if (!token) return "euroza_staff=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" + secure;
  return "euroza_staff=" + encodeURIComponent(token) + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800" + secure;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

router.post("/leads", async (req, res) => {
  if (!sitePost(req)) return res.status(403).json({ error: "Open this page on the Euroza site and try again." });
  if (tooMany(clientKey(req))) {
    return res.status(429).json({ error: "Too many messages. Wait a few minutes and try again." });
  }
  const lead = normalizeLead(req.body);
  if (!lead) return res.status(400).json({ error: "Add a name and a valid email." });
  if (lead.honeypot) return res.status(201).json({ ok: true });
  try {
    await saveLead(lead);
  } catch (error) {
    if (error.code === "FULL") {
      return res.status(429).json({ error: "Euroza cannot store more messages right now. Email info.eurozaglobal@gmail.com instead." });
    }
    console.error("Could not save a customer message.");
    return res.status(500).json({ error: "The office could not save this message." });
  }
  return res.status(201).json({ ok: true });
});

router.post("/account", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!sitePost(req)) return res.status(403).json({ error: "Open this page on the Euroza site and try again." });
  let result;
  try {
    result = await handleAccount(req.body, clientKey(req), requestOrigin(req));
  } catch (error) {
    console.error("Could not complete the account request.");
    return res.status(500).json({ error: "The account could not be updated." });
  }
  if (req.body && req.body.action === "login" && result.status !== 200) await delay(600);
  return res.status(result.status).json(result.body);
});

router.get("/staff", async (req, res) => {
  try {
    const ready = await staffReady();
    const customers = ready ? await sessionCustomers(staffToken(req)) : null;
    if (!customers) return res.json({ ready, signedIn: false, customers: [] });
    return res.json({ ready: true, signedIn: true, customers });
  } catch (error) {
    console.error("Could not read customer records.");
    return res.status(500).json({ error: "The customer list could not be opened." });
  }
});

router.post("/staff", async (req, res) => {
  if (!sitePost(req)) return res.status(403).json({ error: "Open this page on the Euroza site and try again." });
  const body = req.body;
  if (!body || typeof body !== "object") {
    return res.status(400).json({ error: "Enter the office email and password." });
  }
  try {
    if (body.action === "logout") {
      await endSession(staffToken(req));
      res.set("Set-Cookie", staffCookie(req, ""));
      return res.json({ ok: true });
    }
    const ip = clientKey(req);
    if (body.action === "change-password") {
      const change = await requestPasswordChange(staffToken(req), body.currentPassword, body.newPassword, body.confirmPassword, requestOrigin(req));
      if (change.status !== 200) {
        await delay(600);
        return res.status(change.status).json({ error: change.error });
      }
      return res.json({ ok: true, sentTo: change.sentTo });
    }
    if (body.action === "verify-password") {
      const confirmed = await confirmPasswordChange(body.token);
      if (confirmed.status !== 200) {
        await delay(600);
        return res.status(confirmed.status).json({ error: confirmed.error });
      }
      res.set("Set-Cookie", staffCookie(req, ""));
      return res.json({ ok: true });
    }
    const result = body.action === "code"
      ? await confirmCode(body.code, ip)
      : await beginLogin(body.email, body.password, ip);
    if (result.status !== 200) {
      await delay(600);
      return res.status(result.status).json({ error: result.error });
    }
    if (result.token) {
      res.set("Set-Cookie", staffCookie(req, result.token));
      return res.json({ ok: true, customers: result.customers });
    }
    return res.json({ ok: true, step: result.step || "reset" });
  } catch (error) {
    console.error("Could not complete the staff sign-in.");
    return res.status(500).json({ error: "Sign-in could not be completed. Try again in a minute." });
  }
});

export default router;
