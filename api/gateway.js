import { createApp } from "../server/src/app.js";
import { databaseMessage, ensureReady } from "../server/src/ready.js";

let app;

function requestPath(req) {
  const url = req.url || "/";
  const pathOnly = url.split("?")[0];
  const queryPath = req.query && req.query.path;
  const joined = Array.isArray(queryPath) ? queryPath.filter(Boolean).join("/") : String(queryPath || "");
  const clean = joined.replace(/^\/+/, "").split("?")[0];
  if (pathOnly === "/api/gateway" && clean) return `/api/${clean}`;
  if (pathOnly.startsWith("/api/") && pathOnly !== "/api/gateway") return pathOnly;
  if (clean) return `/api/${clean}`;
  return pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
}

export default async function handler(req, res) {
  try {
    await ensureReady();
  } catch (error) {
    console.error(error);
    res.status(503).json({ error: databaseMessage(error) });
    return;
  }
  if (!app) app = createApp();
  req.url = requestPath(req);
  return app(req, res);
}
