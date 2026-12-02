import { createApp } from "../server/src/app.js";
import { databaseMessage, ensureReady } from "../server/src/ready.js";

let app;

export default async function handler(req, res) {
  try {
    await ensureReady();
  } catch (error) {
    console.error(error);
    res.status(503).json({ error: databaseMessage(error) });
    return;
  }
  if (!app) app = createApp();
  const url = req.url || "/";
  if (!url.startsWith("/api")) {
    const parts = Array.isArray(req.query?.path) ? req.query.path : [];
    const query = url.includes("?") ? url.slice(url.indexOf("?")) : "";
    req.url = `/api/${parts.join("/")}${query}`;
  }
  return app(req, res);
}
