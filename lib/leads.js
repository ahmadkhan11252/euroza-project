import { timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const KINDS = new Set(["account", "question", "appointment"]);
const FILE_PATH = path.join(process.cwd(), "data", "leads.json");
const MAX_STORED = 2000;
const hits = new Map();
let globalTimes = [];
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
  if (!kind || name.length < 2) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (kind !== "account" && lead.message.length < 10) return null;
  return lead;
}

export function tooMany(key) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(function (time) {
    return now - time < 15 * 60 * 1000;
  });
  if (recent.length >= 8) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  globalTimes = globalTimes.filter(function (time) {
    return now - time < 10 * 60 * 1000;
  });
  if (globalTimes.length >= 40) return true;
  globalTimes.push(now);
  return false;
}

export function officePasswordReady() {
  return (process.env.LEADS_PASSWORD || "").length >= 8;
}

export function officePasswordMatches(given) {
  const expected = process.env.LEADS_PASSWORD || "";
  const actual = String(given || "");
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  if (expected.length < 8 || actualBuffer.length !== expectedBuffer.length) {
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
