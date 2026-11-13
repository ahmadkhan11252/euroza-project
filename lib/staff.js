import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import tls from "node:tls";
import pg from "pg";
import { listLeads } from "./leads.js";

const OFFICE_EMAIL = "info.eurozaglobal@gmail.com";
const SESSION_MS = 8 * 60 * 60 * 1000;
const CODE_MS = 10 * 60 * 1000;
const CHANGE_MS = 30 * 60 * 1000;
const NOT_SENT = "The verification email was not sent. The staff password is unchanged.";
const LINK_UNUSED = "This confirmation link is not valid or it has expired. The staff password is unchanged.";
const LOCK_MS = 15 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const FILE_PATH = path.join(process.cwd(), "data", "staff-auth.json");
let pool;
let mailer = sendOfficeMail;

export const officeEmail = OFFICE_EMAIL;

function same(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function hashValue(value, salt) {
  return scryptSync(String(value), salt, 32).toString("base64url");
}

function tokenHash(token) {
  return createHash("sha256").update(String(token)).digest("base64url");
}

function database() {
  if (!pool) pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  return pool;
}

async function ensureTables() {
  await database().query(`
    CREATE TABLE IF NOT EXISTS staff_account (
      email TEXT PRIMARY KEY,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL
    )
  `);
  await database().query(`
    CREATE TABLE IF NOT EXISTS staff_session (
      token_hash TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `);
  await database().query(`
    CREATE TABLE IF NOT EXISTS staff_code (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      purpose TEXT NOT NULL,
      code_salt TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `);
  await database().query(`
    CREATE TABLE IF NOT EXISTS staff_failure (
      ip TEXT PRIMARY KEY,
      times JSONB NOT NULL DEFAULT '[]',
      locked_until TIMESTAMPTZ
    )
  `);
  await database().query(`
    CREATE TABLE IF NOT EXISTS staff_password_pending (
      email TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `);
}

async function readFile() {
  try {
    const parsed = JSON.parse(await fs.readFile(FILE_PATH, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

async function writeFile(data) {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(data));
}

async function accountRow() {
  if (process.env.DATABASE_URL) {
    await ensureTables();
    const result = await database().query("SELECT email, password_salt, password_hash FROM staff_account WHERE email = $1", [OFFICE_EMAIL]);
    return result.rows[0] || null;
  }
  const data = await readFile();
  return data.account && data.account.email === OFFICE_EMAIL ? data.account : null;
}

async function saveAccount(salt, hash) {
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query(
      `INSERT INTO staff_account (email, password_salt, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password_salt = EXCLUDED.password_salt, password_hash = EXCLUDED.password_hash`,
      [OFFICE_EMAIL, salt, hash]
    );
    return;
  }
  const data = await readFile();
  data.account = { email: OFFICE_EMAIL, password_salt: salt, password_hash: hash };
  await writeFile(data);
}

export async function staffReady() {
  if (await accountRow()) return true;
  return Boolean(process.env.STAFF_PASSWORD);
}

async function ensureAccount() {
  const existing = await accountRow();
  if (existing) return existing;
  const password = process.env.STAFF_PASSWORD || "";
  if (!password) return null;
  const salt = randomBytes(16).toString("base64url");
  const hash = hashValue(password, salt);
  await saveAccount(salt, hash);
  return accountRow();
}

function passwordMatches(account, email, password) {
  const given = String(email || "").trim().toLowerCase();
  const actual = hashValue(String(password || ""), account.password_salt);
  return same(given, OFFICE_EMAIL) && same(actual, account.password_hash);
}

async function failureState(ip) {
  const key = String(ip || "unknown").slice(0, 80);
  if (process.env.DATABASE_URL) {
    await ensureTables();
    const result = await database().query("SELECT times, locked_until FROM staff_failure WHERE ip = $1", [key]);
    const row = result.rows[0];
    return {
      key,
      times: row && Array.isArray(row.times) ? row.times.map(Number) : [],
      lockedUntil: row && row.locked_until ? new Date(row.locked_until).getTime() : 0
    };
  }
  const data = await readFile();
  const row = (data.failures && data.failures[key]) || { times: [], lockedUntil: 0 };
  return { key, times: row.times || [], lockedUntil: row.lockedUntil || 0 };
}

async function saveFailure(state) {
  if (process.env.DATABASE_URL) {
    await database().query(
      `INSERT INTO staff_failure (ip, times, locked_until) VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (ip) DO UPDATE SET times = EXCLUDED.times, locked_until = EXCLUDED.locked_until`,
      [state.key, JSON.stringify(state.times), state.lockedUntil ? new Date(state.lockedUntil).toISOString() : null]
    );
    return;
  }
  const data = await readFile();
  data.failures = data.failures || {};
  data.failures[state.key] = { times: state.times, lockedUntil: state.lockedUntil };
  await writeFile(data);
}

async function locked(ip) {
  const state = await failureState(ip);
  return state.lockedUntil > Date.now();
}

async function noteFailure(ip) {
  const now = Date.now();
  const state = await failureState(ip);
  state.times = state.times.filter(function (time) {
    return now - time < WINDOW_MS;
  });
  state.times.push(now);
  if (state.times.length >= 5) {
    state.lockedUntil = now + LOCK_MS;
    state.times = [];
  }
  await saveFailure(state);
}

async function clearFailures(ip) {
  const state = await failureState(ip);
  state.times = [];
  state.lockedUntil = 0;
  await saveFailure(state);
}

async function issueCode(purpose) {
  const code = String(randomInt(100000, 1000000));
  const salt = randomBytes(16).toString("base64url");
  const hash = hashValue(code, salt);
  const expires = new Date(Date.now() + CODE_MS).toISOString();
  const id = randomBytes(16).toString("base64url");
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query("DELETE FROM staff_code WHERE email = $1 AND purpose = $2", [OFFICE_EMAIL, purpose]);
    await database().query(
      "INSERT INTO staff_code (id, email, purpose, code_salt, code_hash, expires_at) VALUES ($1, $2, $3, $4, $5, $6)",
      [id, OFFICE_EMAIL, purpose, salt, hash, expires]
    );
    return code;
  }
  const data = await readFile();
  data.codes = (data.codes || []).filter(function (item) {
    return !(item.email === OFFICE_EMAIL && item.purpose === purpose);
  });
  data.codes.push({ id, email: OFFICE_EMAIL, purpose, code_salt: salt, code_hash: hash, expires_at: expires });
  await writeFile(data);
  return code;
}

async function takeCode(purpose, code) {
  const now = Date.now();
  if (process.env.DATABASE_URL) {
    await ensureTables();
    const result = await database().query(
      "SELECT id, code_salt, code_hash, expires_at FROM staff_code WHERE email = $1 AND purpose = $2",
      [OFFICE_EMAIL, purpose]
    );
    const row = result.rows[0];
    if (!row || new Date(row.expires_at).getTime() < now) return false;
    const ok = same(hashValue(code, row.code_salt), row.code_hash);
    if (ok) await database().query("DELETE FROM staff_code WHERE id = $1", [row.id]);
    return ok;
  }
  const data = await readFile();
  const row = (data.codes || []).find(function (item) {
    return item.email === OFFICE_EMAIL && item.purpose === purpose;
  });
  if (!row || new Date(row.expires_at).getTime() < now) return false;
  const ok = same(hashValue(code, row.code_salt), row.code_hash);
  if (ok) {
    data.codes = data.codes.filter(function (item) {
      return item.id !== row.id;
    });
    await writeFile(data);
  }
  return ok;
}

function smtpSend(user, pass, subject, text) {
  const commands = [
    { write: "EHLO euroza\r\n", expect: 250 },
    { write: "AUTH LOGIN\r\n", expect: 334 },
    { write: Buffer.from(user).toString("base64") + "\r\n", expect: 334 },
    { write: Buffer.from(pass).toString("base64") + "\r\n", expect: 235 },
    { write: "MAIL FROM:<" + user + ">\r\n", expect: 250 },
    { write: "RCPT TO:<" + user + ">\r\n", expect: 250 },
    { write: "DATA\r\n", expect: 354 },
    {
      write: "From: " + user + "\r\nTo: " + user + "\r\nSubject: " + subject + "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n" + text + "\r\n.\r\n",
      expect: 250
    },
    { write: "QUIT\r\n", expect: 221 }
  ];
  return new Promise(function (resolve, reject) {
    const socket = tls.connect(465, "smtp.gmail.com", { servername: "smtp.gmail.com" });
    let buf = "";
    let step = -1;
    function finish(error) {
      socket.destroy();
      if (error) reject(error);
      else resolve();
    }
    socket.setTimeout(20000, function () {
      const error = new Error("mail");
      error.code = "MAIL";
      finish(error);
    });
    socket.on("error", finish);
    function next() {
      step += 1;
      if (step >= commands.length) return finish();
      socket.write(commands[step].write);
    }
    socket.on("data", function (chunk) {
      buf += chunk.toString("utf8");
      const parts = buf.split(/\r?\n/);
      buf = parts.pop() || "";
      const complete = parts.filter(Boolean);
      if (!complete.length) return;
      const last = complete[complete.length - 1];
      if (last.length < 4 || last[3] === "-") return;
      const expected = step < 0 ? 220 : commands[step].expect;
      if (Number(last.slice(0, 3)) !== expected) {
        const error = new Error("mail");
        error.code = "MAIL";
        finish(error);
        return;
      }
      if (step >= commands.length - 1) return finish();
      next();
    });
  });
}

async function sendOfficeMail(subject, text) {
  const pass = String(process.env.STAFF_SMTP_PASSWORD || "").replace(/\s+/g, "");
  if (!pass) {
    const error = new Error("mail");
    error.code = "NO_MAIL";
    throw error;
  }
  const safeSubject = String(subject).replace(/[\r\n]/g, " ");
  const safeText = String(text).replace(/[\r\n]/g, " ");
  await smtpSend(OFFICE_EMAIL, pass, safeSubject, safeText);
}

export function setMailer(fn) {
  mailer = fn;
}

async function mailCode(purpose, code) {
  const subject = purpose === "reset" ? "Euroza staff password change" : "Euroza staff sign-in code";
  const text = purpose === "reset"
    ? "Your password change code is " + code + ". It expires in 10 minutes. If you did not ask for this, ignore the email."
    : "Your staff sign-in code is " + code + ". It expires in 10 minutes. If you did not ask for this, ignore the email.";
  await mailer(subject, text);
}

function mailError(error) {
  if (error && error.code === "NO_MAIL") return { status: 503, error: "The verification email is not connected yet." };
  console.error("Could not send the office verification email.");
  return { status: 500, error: "The verification email could not be sent." };
}

async function openSession() {
  const token = randomBytes(32).toString("base64url");
  const hash = tokenHash(token);
  const expires = new Date(Date.now() + SESSION_MS).toISOString();
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query("INSERT INTO staff_session (token_hash, email, expires_at) VALUES ($1, $2, $3)", [hash, OFFICE_EMAIL, expires]);
    return token;
  }
  const data = await readFile();
  data.sessions = data.sessions || [];
  data.sessions.push({ token_hash: hash, email: OFFICE_EMAIL, expires_at: expires });
  await writeFile(data);
  return token;
}

async function revokeAll() {
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query("DELETE FROM staff_session WHERE email = $1", [OFFICE_EMAIL]);
    return;
  }
  const data = await readFile();
  data.sessions = [];
  await writeFile(data);
}

async function sessionOpen(token) {
  if (!token) return false;
  const hash = tokenHash(token);
  const now = Date.now();
  if (process.env.DATABASE_URL) {
    await ensureTables();
    const result = await database().query("SELECT expires_at FROM staff_session WHERE token_hash = $1", [hash]);
    const row = result.rows[0];
    return Boolean(row && new Date(row.expires_at).getTime() >= now);
  }
  const data = await readFile();
  const row = (data.sessions || []).find(function (item) {
    return item.token_hash === hash;
  });
  return Boolean(row && new Date(row.expires_at).getTime() >= now);
}

export async function sessionCustomers(token) {
  if (!(await sessionOpen(token))) return null;
  return listLeads();
}

export async function endSession(token) {
  if (!token) return;
  const hash = tokenHash(token);
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query("DELETE FROM staff_session WHERE token_hash = $1", [hash]);
    return;
  }
  const data = await readFile();
  data.sessions = (data.sessions || []).filter(function (item) {
    return item.token_hash !== hash;
  });
  await writeFile(data);
}

export async function beginLogin(email, password, ip) {
  if (await locked(ip)) return { status: 429, error: "Too many sign-in attempts from this network. Wait 15 minutes and try again." };
  const account = await ensureAccount();
  if (!account) return { status: 503, error: "Staff sign-in is not turned on yet." };
  if (!passwordMatches(account, email, password)) {
    await noteFailure(ip);
    return { status: 401, error: "That email or password is not right." };
  }
  await clearFailures(ip);
  try {
    const code = await issueCode("login");
    await mailCode("login", code);
  } catch (error) {
    return mailError(error);
  }
  return { status: 200, step: "code" };
}

export async function confirmCode(code, ip) {
  if (await locked(ip)) return { status: 429, error: "Too many sign-in attempts from this network. Wait 15 minutes and try again." };
  const ok = await takeCode("login", String(code || "").trim());
  if (!ok) {
    await noteFailure(ip);
    return { status: 401, error: "That code is not right or it has expired." };
  }
  await clearFailures(ip);
  const token = await openSession();
  const customers = await listLeads();
  return { status: 200, token, customers };
}

function mailReady() {
  return Boolean(String(process.env.STAFF_SMTP_PASSWORD || "").replace(/\s+/g, ""));
}

async function savePending(record) {
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query(
      `INSERT INTO staff_password_pending (email, token_hash, password_salt, password_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET
         token_hash = EXCLUDED.token_hash,
         password_salt = EXCLUDED.password_salt,
         password_hash = EXCLUDED.password_hash,
         expires_at = EXCLUDED.expires_at`,
      [OFFICE_EMAIL, record.token_hash, record.password_salt, record.password_hash, record.expires_at]
    );
    return;
  }
  const data = await readFile();
  data.passwordPending = record;
  await writeFile(data);
}

async function clearPending(pendingHash) {
  if (process.env.DATABASE_URL) {
    await ensureTables();
    await database().query("DELETE FROM staff_password_pending WHERE email = $1 AND token_hash = $2", [OFFICE_EMAIL, pendingHash]);
    return;
  }
  const data = await readFile();
  if (!data.passwordPending || data.passwordPending.token_hash !== pendingHash) return;
  delete data.passwordPending;
  await writeFile(data);
}

async function applyPending(pendingHash) {
  if (process.env.DATABASE_URL) {
    await ensureTables();
    const client = await database().connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `DELETE FROM staff_password_pending
         WHERE email = $1 AND token_hash = $2 AND expires_at > NOW()
         RETURNING password_salt, password_hash`,
        [OFFICE_EMAIL, pendingHash]
      );
      const row = result.rows[0];
      if (!row) {
        await client.query("ROLLBACK");
        return false;
      }
      await client.query(
        `INSERT INTO staff_account (email, password_salt, password_hash) VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE SET password_salt = EXCLUDED.password_salt, password_hash = EXCLUDED.password_hash`,
        [OFFICE_EMAIL, row.password_salt, row.password_hash]
      );
      await client.query("DELETE FROM staff_session WHERE email = $1", [OFFICE_EMAIL]);
      await client.query("COMMIT");
      return true;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  const data = await readFile();
  const pending = data.passwordPending;
  if (!pending || !pending.password_salt || !pending.password_hash) return false;
  const stored = Buffer.from(String(pending.token_hash || ""));
  const given = Buffer.from(pendingHash);
  if (stored.length !== given.length || !timingSafeEqual(stored, given)) return false;
  if (!pending.expires_at || new Date(pending.expires_at).getTime() <= Date.now()) return false;
  data.account = { email: OFFICE_EMAIL, password_salt: pending.password_salt, password_hash: pending.password_hash };
  delete data.passwordPending;
  data.sessions = [];
  await writeFile(data);
  return true;
}

export async function requestPasswordChange(sessionToken, currentPassword, newPassword, confirmPassword, origin) {
  if (!(await sessionOpen(sessionToken))) return { status: 401, error: "Sign in on the staff page." };
  const account = await ensureAccount();
  if (!account) return { status: 503, error: "Staff sign-in is not turned on yet." };
  if (!passwordMatches(account, OFFICE_EMAIL, currentPassword)) {
    return { status: 401, error: "The current password is not right." };
  }
  const next = String(newPassword == null ? "" : newPassword);
  const confirm = String(confirmPassword == null ? "" : confirmPassword);
  if (next.length < 8 || next.length > 200) {
    return { status: 400, error: "Use 8 to 200 characters for the new password." };
  }
  if (next !== confirm) return { status: 400, error: "The new password and confirmation do not match." };
  if (passwordMatches(account, OFFICE_EMAIL, next)) return { status: 400, error: "Choose a different password." };
  let safeOrigin = "";
  try {
    const url = new URL(origin);
    if (url.protocol === "https:" || url.protocol === "http:") safeOrigin = url.origin;
  } catch (error) {
    safeOrigin = "";
  }
  if (!safeOrigin || !mailReady()) return { status: 503, error: NOT_SENT };
  const token = randomBytes(32).toString("base64url");
  const pendingHash = tokenHash(token);
  const salt = randomBytes(16).toString("base64url");
  const expires = new Date(Date.now() + CHANGE_MS).toISOString();
  try {
    await savePending({
      token_hash: pendingHash,
      password_salt: salt,
      password_hash: hashValue(next, salt),
      expires_at: expires
    });
  } catch (error) {
    console.error("Could not prepare the staff password confirmation.");
    return { status: 503, error: NOT_SENT };
  }
  const link = safeOrigin + "/staff.html?verify=" + encodeURIComponent(token);
  try {
    await mailer(
      "Confirm the Euroza staff password change",
      "A staff head asked to change the password for Euroza staff access. Open this link once. It expires at " + new Date(expires).toUTCString() + ". " + link + " The password does not change until this link is opened. If you did not ask for this, ignore this email."
    );
  } catch (error) {
    try {
      await clearPending(pendingHash);
    } catch (clearError) {
      console.error("Could not clear an unsent staff password confirmation.");
    }
    console.error("Could not send the staff verification email.");
    return { status: 503, error: NOT_SENT };
  }
  return { status: 200, sentTo: OFFICE_EMAIL };
}

export async function confirmPasswordChange(token) {
  const raw = String(token || "").trim();
  if (!raw || raw.length > 200) return { status: 400, error: LINK_UNUSED };
  let applied = false;
  try {
    applied = await applyPending(tokenHash(raw));
  } catch (error) {
    console.error("Could not confirm the staff password.");
    return { status: 500, error: "The staff password is unchanged." };
  }
  if (!applied) return { status: 400, error: LINK_UNUSED };
  return { status: 200 };
}
