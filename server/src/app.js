import path from "path";
import fs from "fs";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import applicationRoutes from "./routes/applications.js";
import customerStepRoutes from "./routes/customer-steps.js";
import adminReviewRoutes from "./routes/admin-review.js";
import documentRoutes from "./routes/documents.js";
import appointmentRoutes from "./routes/appointments.js";
import updateRoutes from "./routes/updates.js";
import countryRoutes from "./routes/countries.js";
import siteRoutes from "./routes/site.js";

const secretFields = new Set(["password", "passwordhash", "token", "authorization", "jwt"]);

function redact(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(redact);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key,
    secretFields.has(key.toLowerCase()) ? "[redacted]" : redact(item)
  ]));
}

function requestLog(req, res, next) {
  const started = Date.now();
  res.on("finish", () => {
    const body = req.body && Object.keys(req.body).length ? ` body=${JSON.stringify(redact(req.body))}` : "";
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms${body}`);
  });
  next();
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  const allowedOrigins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map((item) => item.trim()).filter(Boolean)
    : [];
  app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));
  app.use(express.json({ limit: "32kb" }));
  app.use(requestLog);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/customer-steps", customerStepRoutes);
  app.use("/api/countries", countryRoutes);
  app.use("/api/admin-review", adminReviewRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/appointments", appointmentRoutes);
  app.use("/api/updates", updateRoutes);
  app.use("/api", helmet());
  app.use("/api", siteRoutes);

  const publicDir = path.resolve(process.cwd(), "../client/public");
  app.use(express.static(publicDir));
  app.get("/", (_req, res) => {
    res.sendFile(path.join(publicDir, "home.html"));
  });

  const browser = path.resolve(process.cwd(), "../client/dist/client/browser");
  if (fs.existsSync(path.join(browser, "index.html"))) {
    app.use(express.static(browser));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(browser, "index.html"));
    });
  }

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "That address was not found." });
  });

  app.use((error, _req, res, _next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ error: status >= 500 ? "Something went wrong. Try again." : error.message });
  });

  return app;
}
