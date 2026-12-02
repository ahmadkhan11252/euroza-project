import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { appBaseUrl, mailConfigured, sendAccountEmail, sendVerificationEmail, verificationContent } from "./mail.js";

const FILE_PATH = path.join(process.cwd(), "data", "accounts.json");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VERIFY_MS = 24 * 60 * 60 * 1000;
const RESET_MS = 30 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const LOGIN_WINDOW_MS = 2 * 60 * 1000;
const MAX_ACCOUNTS = 5000;
const NOT_SENT_REGISTER = "The verification email could not be sent. Please try again.";
const NOT_SAVED_REGISTER = "The account could not be created. Please try again.";
const NOT_SENT_RESET = "The reset email was not sent. Your password is unchanged.";
const LINK_VERIFY = "This verification link is not valid or it has expired.";
const LINK_RESET = "This reset link is not valid or it has expired. Your password is unchanged.";
const LOGIN_BAD = "That email or password is not right.";
const LOGIN_UNVERIFIED = "Open the verification link in your email before you sign in.";
const PASSWORD_RULE = "Use 8 to 200 characters, and enter the same password twice.";
const EXISTS = "An account with this email already exists. Log in instead.";
const DUMMY_SALT = randomBytes(16).toString("base64");
const DUMMY_HASH = scryptSync("euroza-account-dummy", DUMMY_SALT, 32).toString("base64");
const hits = new Map();
let pool;
let tableReady = false;
let queue = Promise.resolve();
let mongoStore = null;

export function useAccountStore(store) {
  mongoStore = store;
}

function serial(work) {
  if (process.env.DATABASE_URL) return work();
  const run = queue.then(work, work);
  queue = run.then(function () {}, function () {});
  return run;
}

function database() {
  if (!pool) pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  return pool;
}

async function ensureTable() {
  if (tableReady) return;
  await database().query(`
    CREATE TABLE IF NOT EXISTS customer_accounts (
      email TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      verified_at TIMESTAMPTZ,
      verify_hash TEXT,
      verify_expires TIMESTAMPTZ,
      reset_hash TEXT,
      reset_expires TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await database().query(`
    CREATE UNIQUE INDEX IF NOT EXISTS customer_accounts_verify_hash_idx
      ON customer_accounts (verify_hash) WHERE verify_hash IS NOT NULL
  `);
  await database().query(`
    CREATE UNIQUE INDEX IF NOT EXISTS customer_accounts_reset_hash_idx
      ON customer_accounts (reset_hash) WHERE reset_hash IS NOT NULL
  `);
  tableReady = true;
}

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function normalizeEmail(value) {
  return clean(value, 120).toLowerCase();
}

function toIso(value) {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString();
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return "";
  return new Date(parsed).toISOString();
}

function recordOf(account) {
  return {
    email: account.email,
    firstName: account.firstName,
    lastName: account.lastName,
    phone: account.phone || "",
    passwordSalt: account.passwordSalt,
    passwordHash: account.passwordHash,
    verifiedAt: account.verifiedAt || "",
    verifyHash: account.verifyHash || "",
    verifyExpires: account.verifyExpires || "",
    resetHash: account.resetHash || "",
    resetExpires: account.resetExpires || "",
    createdAt: account.createdAt || ""
  };
}

function publicAccount(account) {
  return {
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
    phone: account.phone || ""
  };
}

function fromRow(row) {
  return recordOf({
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone || "",
    passwordSalt: row.password_salt,
    passwordHash: row.password_hash,
    verifiedAt: toIso(row.verified_at),
    verifyHash: row.verify_hash || "",
    verifyExpires: toIso(row.verify_expires),
    resetHash: row.reset_hash || "",
    resetExpires: toIso(row.reset_expires),
    createdAt: toIso(row.created_at)
  });
}

function orNull(value) {
  return value ? value : null;
}

function sameHash(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  if (!a.length || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function hashToken(token) {
  const raw = String(token || "").trim();
  if (!raw || raw.length > 200) return "";
  return createHash("sha256").update(raw).digest("base64url");
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("base64");
  const hash = scryptSync(String(password), salt, 32).toString("base64");
  return { salt: salt, hash: hash };
}

function passwordMatches(password, salt, hash) {
  let actual;
  try {
    actual = scryptSync(String(password || ""), String(salt || "x"), 32);
  } catch (error) {
    return false;
  }
  const expected = Buffer.from(String(hash || ""), "base64");
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(actual, expected);
}

function passwordError(password, confirm) {
  const next = String(password == null ? "" : password);
  const again = String(confirm == null ? "" : confirm);
  if (next.length < 8 || next.length > 200 || next !== again) return PASSWORD_RULE;
  return "";
}

function safeOrigin(origin) {
  try {
    const url = new URL(origin);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch (error) {
    return "";
  }
  return "";
}

function limited(action, ip) {
  const limits = { register: 8, login: 15, forgot: 8, verify: 20, reset: 10 };
  const max = limits[action] || 8;
  const windowMs = action === "login" ? LOGIN_WINDOW_MS : WINDOW_MS;
  const key = action + ":" + String(ip || "unknown");
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(function (time) {
    return now - time < windowMs;
  });
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

async function readFileStore() {
  try {
    const parsed = JSON.parse(await fs.readFile(FILE_PATH, "utf8"));
    if (!parsed || typeof parsed !== "object" || !parsed.accounts || typeof parsed.accounts !== "object") {
      return { accounts: {} };
    }
    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") return { accounts: {} };
    throw error;
  }
}

async function writeFileStore(data) {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  const temp = FILE_PATH + ".tmp";
  await fs.writeFile(temp, JSON.stringify(data));
  await fs.rename(temp, FILE_PATH);
}

async function getAccount(email) {
  if (mongoStore) return mongoStore.get(email);
  if (process.env.DATABASE_URL) {
    await ensureTable();
    const result = await database().query(
      `SELECT email, first_name, last_name, phone, password_salt, password_hash,
              verified_at, verify_hash, verify_expires, reset_hash, reset_expires, created_at
       FROM customer_accounts WHERE email = $1`,
      [email]
    );
    return result.rows[0] ? fromRow(result.rows[0]) : null;
  }
  const data = await readFileStore();
  return data.accounts[email] ? recordOf(data.accounts[email]) : null;
}

async function countAccounts() {
  if (mongoStore) return mongoStore.count();
  if (process.env.DATABASE_URL) {
    await ensureTable();
    const result = await database().query("SELECT COUNT(*)::int AS count FROM customer_accounts");
    return result.rows[0].count;
  }
  const data = await readFileStore();
  return Object.keys(data.accounts).length;
}

async function putAccount(account) {
  const row = recordOf(account);
  if (mongoStore) {
    await mongoStore.put(row);
    return;
  }
  if (process.env.DATABASE_URL) {
    await ensureTable();
    await database().query(
      `INSERT INTO customer_accounts (
         email, first_name, last_name, phone, password_salt, password_hash,
         verified_at, verify_hash, verify_expires, reset_hash, reset_expires, created_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (email) DO UPDATE SET
         first_name = EXCLUDED.first_name,
         last_name = EXCLUDED.last_name,
         phone = EXCLUDED.phone,
         password_salt = EXCLUDED.password_salt,
         password_hash = EXCLUDED.password_hash,
         verified_at = EXCLUDED.verified_at,
         verify_hash = EXCLUDED.verify_hash,
         verify_expires = EXCLUDED.verify_expires,
         reset_hash = EXCLUDED.reset_hash,
         reset_expires = EXCLUDED.reset_expires`,
      [
        row.email,
        row.firstName,
        row.lastName,
        row.phone,
        row.passwordSalt,
        row.passwordHash,
        orNull(row.verifiedAt),
        orNull(row.verifyHash),
        orNull(row.verifyExpires),
        orNull(row.resetHash),
        orNull(row.resetExpires),
        orNull(row.createdAt) || new Date()
      ]
    );
    return;
  }
  const data = await readFileStore();
  data.accounts[row.email] = row;
  await writeFileStore(data);
}

async function deleteAccount(email) {
  if (mongoStore) {
    await mongoStore.remove(email);
    return;
  }
  if (process.env.DATABASE_URL) {
    await ensureTable();
    await database().query("DELETE FROM customer_accounts WHERE email = $1", [email]);
    return;
  }
  const data = await readFileStore();
  delete data.accounts[email];
  await writeFileStore(data);
}

function freshToken() {
  return randomBytes(32).toString("base64url");
}

function deliverWith(send) {
  return typeof send === "function" ? send : sendAccountEmail;
}

function mailReady(send) {
  return typeof send === "function" || mailConfigured();
}

function localSite(site) {
  let parsed;
  try {
    parsed = new URL(site);
  } catch (error) {
    return false;
  }
  return parsed.protocol === "http:" && (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost");
}

function localVerification(site, send) {
  if (typeof send === "function" || mailConfigured()) return false;
  return localSite(site);
}

function emailEnvDefined() {
  return {
    SMTP_HOST: Boolean(process.env.SMTP_HOST),
    SMTP_USER: Boolean(process.env.SMTP_USER),
    SMTP_PASSWORD: Boolean(process.env.SMTP_PASSWORD),
    EMAIL_FROM: Boolean(process.env.EMAIL_FROM),
    APP_BASE_URL: Boolean(process.env.APP_BASE_URL)
  };
}

export async function registerAccount(body, origin, send) {
  return serial(async function () {
    if (clean(body && body.website, 200)) return { status: 200, body: { ok: true } };
    const firstName = clean(body && body.firstName, 40);
    const lastName = clean(body && body.lastName, 40);
    const email = normalizeEmail(body && body.email);
    const phone = clean(body && body.phone, 40);
    if (!firstName || !lastName || !EMAIL.test(email)) {
      return { status: 400, body: { error: "First name, last name, and email are required. Phone can be left empty." } };
    }
    if (phone && phone.replace(/\D/g, "").length < 6) {
      return { status: 400, body: { error: "Add a phone number we can read, or leave the phone field empty." } };
    }
    const rule = passwordError(body && body.password, body && body.confirm);
    if (rule) return { status: 400, body: { error: rule } };
    const site = appBaseUrl();
    let existing = null;
    try {
      existing = await getAccount(email);
    } catch (error) {
      console.error("Could not read the customer account.");
      return { status: 503, body: { error: NOT_SAVED_REGISTER } };
    }
    if (existing && existing.verifiedAt) return { status: 409, body: { error: EXISTS } };
    const preview = localVerification(site, send);
    if (!site || (!mailReady(send) && !preview)) return { status: 503, body: { error: NOT_SENT_REGISTER } };
    const pendingExpiry = existing ? Date.parse(existing.verifyExpires || "") : 0;
    const pendingLive = Boolean(existing && !existing.verifiedAt && Number.isFinite(pendingExpiry) && pendingExpiry > Date.now());
    if (pendingLive && !passwordMatches(body.password, existing.passwordSalt, existing.passwordHash)) {
      return { status: 200, body: { ok: true } };
    }
    if (!existing) {
      let count = 0;
      try {
        count = await countAccounts();
      } catch (error) {
        console.error("Could not read the customer account.");
        return { status: 503, body: { error: NOT_SAVED_REGISTER } };
      }
      if (count >= MAX_ACCOUNTS) {
        return { status: 503, body: { error: "Euroza cannot create an account right now. Email info.eurozaglobal@gmail.com instead." } };
      }
    }
    const token = freshToken();
    const password = pendingLive ? null : hashPassword(body.password);
    const expires = new Date(Date.now() + VERIFY_MS).toISOString();
    const next = {
      email: email,
      firstName: firstName,
      lastName: lastName,
      phone: phone,
      passwordSalt: pendingLive ? existing.passwordSalt : password.salt,
      passwordHash: pendingLive ? existing.passwordHash : password.hash,
      verifiedAt: "",
      verifyHash: hashToken(token),
      verifyExpires: expires,
      resetHash: "",
      resetExpires: "",
      createdAt: existing && existing.createdAt ? existing.createdAt : new Date().toISOString()
    };
    try {
      await putAccount(next);
    } catch (error) {
      console.error("Could not save the customer account.", error && error.message);
      return { status: 503, body: { error: NOT_SAVED_REGISTER } };
    }
    const link = site + "/login.html?verify=" + encodeURIComponent(token);
    if (preview) {
      console.log("Verification email is not connected. Open this local link for " + email + ".");
      return { status: 200, body: { ok: true, verifyLink: link } };
    }
    const content = verificationContent(link, expires);
    try {
      if (typeof send === "function") {
        await send({ to: email, subject: content.subject, text: content.text });
      } else {
        await sendVerificationEmail(email, link, expires);
      }
    } catch (error) {
      try {
        if (existing) await putAccount(existing);
        else await deleteAccount(email);
      } catch (rollbackError) {
        console.error("Could not undo an unverified account after email failed.");
      }
      console.error("Could not send the account verification email.", error && error.message, error && error.name);
      console.error("Email env defined:", emailEnvDefined());
      return { status: 503, body: { error: NOT_SENT_REGISTER } };
    }
    return { status: 200, body: { ok: true } };
  });
}

export async function loginAccount(email, password) {
  return serial(async function () {
    const normalized = normalizeEmail(email);
    const given = String(password == null ? "" : password);
    let account = null;
    try {
      account = EMAIL.test(normalized) ? await getAccount(normalized) : null;
    } catch (error) {
      console.error("Could not read the customer account.");
      return { status: 500, body: { error: "The account could not be opened." } };
    }
    const salt = account ? account.passwordSalt : DUMMY_SALT;
    const hash = account ? account.passwordHash : DUMMY_HASH;
    const candidate = given.length > 200 ? "" : given;
    const matches = passwordMatches(candidate, salt, hash);
    if (!account || !matches || given.length > 200) {
      return { status: 401, body: { error: LOGIN_BAD } };
    }
    if (!account.verifiedAt) return { status: 403, body: { error: LOGIN_UNVERIFIED } };
    return { status: 200, body: { ok: true, user: publicAccount(account) } };
  });
}

export async function verifyAccount(token) {
  return serial(async function () {
    const tokenHash = hashToken(token);
    if (!tokenHash) return { status: 400, body: { error: LINK_VERIFY } };
    try {
      if (mongoStore) {
        const verified = await mongoStore.verify(tokenHash);
        if (!verified) return { status: 400, body: { error: LINK_VERIFY } };
        return { status: 200, body: { ok: true } };
      }
      if (process.env.DATABASE_URL) {
        await ensureTable();
        const result = await database().query(
          `UPDATE customer_accounts
           SET verified_at = NOW(), verify_hash = NULL, verify_expires = NULL
           WHERE verify_hash = $1 AND verify_expires > NOW() AND verified_at IS NULL
           RETURNING email`,
          [tokenHash]
        );
        if (!result.rows[0]) return { status: 400, body: { error: LINK_VERIFY } };
        return { status: 200, body: { ok: true } };
      }
      const data = await readFileStore();
      const accounts = Object.keys(data.accounts);
      for (let i = 0; i < accounts.length; i += 1) {
        const account = data.accounts[accounts[i]];
        if (!account || account.verifiedAt || !sameHash(account.verifyHash, tokenHash)) continue;
        if (Date.parse(account.verifyExpires) <= Date.now()) return { status: 400, body: { error: LINK_VERIFY } };
        account.verifiedAt = new Date().toISOString();
        account.verifyHash = "";
        account.verifyExpires = "";
        data.accounts[accounts[i]] = recordOf(account);
        await writeFileStore(data);
        return { status: 200, body: { ok: true } };
      }
    } catch (error) {
      console.error("Could not verify the customer account.");
      return { status: 500, body: { error: "The account could not be verified." } };
    }
    return { status: 400, body: { error: LINK_VERIFY } };
  });
}

export async function requestPasswordReset(email, origin, send) {
  return serial(async function () {
    const normalized = normalizeEmail(email);
    if (!EMAIL.test(normalized)) return { status: 400, body: { error: "Enter the email on the account." } };
    const site = safeOrigin(origin);
    if (!site || !mailReady(send)) return { status: 503, body: { error: NOT_SENT_RESET } };
    let account = null;
    try {
      account = await getAccount(normalized);
    } catch (error) {
      console.error("Could not read the customer account.");
      return { status: 503, body: { error: NOT_SENT_RESET } };
    }
    if (!account || !account.verifiedAt) return { status: 200, body: { ok: true } };
    const token = freshToken();
    const expires = new Date(Date.now() + RESET_MS).toISOString();
    const previous = { resetHash: account.resetHash, resetExpires: account.resetExpires };
    account.resetHash = hashToken(token);
    account.resetExpires = expires;
    try {
      await putAccount(account);
    } catch (error) {
      console.error("Could not prepare the password reset.");
      return { status: 503, body: { error: NOT_SENT_RESET } };
    }
    const link = site + "/login.html?reset=" + encodeURIComponent(token);
    try {
      await deliverWith(send)({
        to: account.email,
        subject: "Reset your Euroza password",
        text: [
          "Open this link to choose a new Euroza password. It works once and expires at " + new Date(expires).toUTCString() + ".",
          "",
          link,
          "",
          "Your password does not change until you save a new one from this link.",
          "If you did not ask for this, ignore this email."
        ].join("\n")
      });
    } catch (error) {
      account.resetHash = previous.resetHash;
      account.resetExpires = previous.resetExpires;
      try {
        await putAccount(account);
      } catch (rollbackError) {
        console.error("Could not clear an unsent password reset.");
      }
      console.error("Could not send the password reset email.", error && error.message, error && error.name);
      return { status: 503, body: { error: NOT_SENT_RESET } };
    }
    return { status: 200, body: { ok: true } };
  });
}

export async function resetPassword(token, password, confirm) {
  return serial(async function () {
    const rule = passwordError(password, confirm);
    if (rule) return { status: 400, body: { error: rule } };
    const tokenHash = hashToken(token);
    if (!tokenHash) return { status: 400, body: { error: LINK_RESET } };
    const next = hashPassword(password);
    try {
      if (mongoStore) {
        const saved = await mongoStore.reset(tokenHash, next.salt, next.hash);
        if (!saved) return { status: 400, body: { error: LINK_RESET } };
        return { status: 200, body: { ok: true } };
      }
      if (process.env.DATABASE_URL) {
        await ensureTable();
        const result = await database().query(
          `UPDATE customer_accounts
           SET password_salt = $2, password_hash = $3, reset_hash = NULL, reset_expires = NULL
           WHERE reset_hash = $1 AND reset_expires > NOW() AND verified_at IS NOT NULL
           RETURNING email`,
          [tokenHash, next.salt, next.hash]
        );
        if (!result.rows[0]) return { status: 400, body: { error: LINK_RESET } };
        return { status: 200, body: { ok: true } };
      }
      const data = await readFileStore();
      const accounts = Object.keys(data.accounts);
      for (let i = 0; i < accounts.length; i += 1) {
        const account = data.accounts[accounts[i]];
        if (!account || !account.verifiedAt || !sameHash(account.resetHash, tokenHash)) continue;
        if (Date.parse(account.resetExpires) <= Date.now()) return { status: 400, body: { error: LINK_RESET } };
        account.passwordSalt = next.salt;
        account.passwordHash = next.hash;
        account.resetHash = "";
        account.resetExpires = "";
        data.accounts[accounts[i]] = recordOf(account);
        await writeFileStore(data);
        return { status: 200, body: { ok: true } };
      }
    } catch (error) {
      console.error("Could not save the new customer password.");
      return { status: 500, body: { error: "Your password is unchanged." } };
    }
    return { status: 400, body: { error: LINK_RESET } };
  });
}

export async function handleAccount(body, ip, origin) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { status: 400, body: { error: "The account request could not be read." } };
  }
  const action = String(body.action || "");
  if (limited(action, ip)) {
    const wait = action === "login" ? "Wait 2 minutes and try again." : "Wait a few minutes and try again.";
    return { status: 429, body: { error: "Too many attempts. " + wait } };
  }
  if (action === "register") return registerAccount(body, origin);
  if (action === "login") return loginAccount(body.email, body.password);
  if (action === "verify") return verifyAccount(body.token);
  if (action === "forgot") return requestPasswordReset(body.email, origin);
  if (action === "reset") return resetPassword(body.token, body.password, body.confirm);
  return { status: 400, body: { error: "That action is not available." } };
}
