import { timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const KINDS = new Set(["account", "question", "appointment"]);
const FILE_PATH = path.join(process.cwd(), "data", "leads.json");
const MAX_STORED = 2000;
const postHits = new Map();
const inboxFailures = new Map();
let inboxGlobalFailures = [];
let inboxGlobalLockUntil = 0;
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
let pool;

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function normalizeLead(body) {
  if (!body || typeof body !== "object") return null;
  if (clean(body.website, 200)) return { honeypot: true };
  const kind = KINDS.has(body.kind) ? body.kind : "";
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const lead = {
    kind,
    name,
    email,
    phone: clean(body.phone, 40),
    topic: clean(body.topic, 80),
    country: clean(body.country, 80),
    roleLabel: clean(body.roleLabel, 160),
    message: clean(body.message, 2000)
  };
  if (!kind || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (lead.phone && lead.phone.replace(/\D/g, "").length < 6) return null;
  if (kind === "account") {
    const firstName = clean(body.firstName, 40);
    const lastName = clean(body.lastName, 40);
    if (!firstName || !lastName) return null;
    lead.name = firstName + " " + lastName;
    return lead;
  }
  if (name.length < 2 || lead.message.length < 10) return null;
  return lead;
}

export function tooMany(key) {
  const now = Date.now();
  const recent = (postHits.get(key) || []).filter(function (time) {
    return now - time < FAIL_WINDOW_MS;
  });
  if (recent.length >= 8) {
    postHits.set(key, recent);
    return true;
  }
  recent.push(now);
  postHits.set(key, recent);
  return false;
}

export function passwordIsStrong(value) {
  const password = String(value || "");
  return password.length >= 12 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export function officePasswordReady() {
  return passwordIsStrong(process.env.LEADS_PASSWORD || "");
}

export function inboxGate(key, given) {
  const now = Date.now();
  if (inboxGlobalLockUntil > now) {
    return { status: 429, error: "The office inbox is locked. Wait 15 minutes and try again." };
  }
  const record = inboxFailures.get(key) || { times: [], lockedUntil: 0 };
  if (record.lockedUntil > now) {
    return { status: 429, error: "Too many wrong passwords. Wait 15 minutes and try again." };
  }
  if (!officePasswordReady()) {
    return { status: 503, error: "Choose an office password of at least 12 characters, with a letter and a number." };
  }
  if (!officePasswordMatches(given)) {
    record.times = record.times.filter(function (time) {
      return now - time < FAIL_WINDOW_MS;
    });
    record.times.push(now);
    if (record.times.length >= 5) {
      record.lockedUntil = now + LOCK_MS;
      record.times = [];
    }
    inboxFailures.set(key, record);
    inboxGlobalFailures = inboxGlobalFailures.filter(function (time) {
      return now - time < FAIL_WINDOW_MS;
    });
    inboxGlobalFailures.push(now);
    if (inboxGlobalFailures.length >= 20) {
      inboxGlobalLockUntil = now + LOCK_MS;
      inboxGlobalFailures = [];
    }
    return { status: 401, error: "That office password is not right." };
  }
  inboxFailures.delete(key);
  return { status: 200 };
}

export function inboxFailureDelay(status) {
  if (status !== 401) return Promise.resolve();
  return new Promise(function (resolve) {
    setTimeout(resolve, 800);
  });
}

export function officePasswordMatches(given) {
  const expected = process.env.LEADS_PASSWORD || "";
  const actual = String(given || "");
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  if (!passwordIsStrong(expected) || actualBuffer.length !== expectedBuffer.length) {
    timingSafeEqual(expectedBuffer, expectedBuffer);
    return false;
  }
  return timingSafeEqual(actualBuffer, expectedBuffer);
}

function database() {
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }
  return pool;
}

async function ensureTable() {
  await database().query(`
    CREATE TABLE IF NOT EXISTS leads (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      role_label TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT ''
    )
  `);
}

async function readFileLeads() {
  try {
    const parsed = JSON.parse(await fs.readFile(FILE_PATH, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export async function saveLead(lead) {
  if (process.env.DATABASE_URL) {
    await ensureTable();
    const count = await database().query("SELECT COUNT(*)::int AS count FROM leads");
    if (count.rows[0].count >= MAX_STORED) {
      const error = new Error("full");
      error.code = "FULL";
      throw error;
    }
    await database().query(
      `INSERT INTO leads (kind, name, email, phone, topic, country, role_label, message)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [lead.kind, lead.name, lead.email, lead.phone, lead.topic, lead.country, lead.roleLabel, lead.message]
    );
    return;
  }
  const current = await readFileLeads();
  if (current.length >= MAX_STORED) {
    const error = new Error("full");
    error.code = "FULL";
    throw error;
  }
  current.unshift({
    id: Date.now(),
    createdAt: new Date().toISOString(),
    kind: lead.kind,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    topic: lead.topic,
    country: lead.country,
    roleLabel: lead.roleLabel,
    message: lead.message
  });
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(current));
}

export async function listLeads() {
  if (process.env.DATABASE_URL) {
    await ensureTable();
    const result = await database().query(
      `SELECT id, created_at, kind, name, email, phone, topic, country, role_label, message
       FROM leads ORDER BY created_at DESC LIMIT 100`
    );
    return result.rows.map(function (row) {
      return {
        id: row.id,
        createdAt: row.created_at,
        kind: row.kind,
        name: row.name,
        email: row.email,
        phone: row.phone,
        topic: row.topic,
        country: row.country,
        roleLabel: row.role_label,
        message: row.message
      };
    });
  }
  return (await readFileLeads()).slice(0, 100);
}
