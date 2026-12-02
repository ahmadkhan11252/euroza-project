import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { handleAccount } from "./lib/accounts.js";
import { warnIfMailUnset } from "./lib/mail.js";
import { siteOrigin } from "./lib/origin.js";
import { normalizeLead, saveLead, tooMany } from "./lib/leads.js";
import { clientAddress } from "./lib/client.js";
import { beginLogin, confirmCode, confirmPasswordChange, endSession, requestPasswordChange, sessionCustomers, staffReady } from "./lib/staff.js";

const root = path.dirname(fileURLToPath(import.meta.url));
if (process.env.EUROZA_SKIP_ENV_FILE !== "1") {
  try {
    loadEnvFile(path.join(root, ".env"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation"
};

function securityHeaders(request) {
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  };
  if (request.headers["x-forwarded-proto"] === "https") {
    headers["Strict-Transport-Security"] = "max-age=31536000";
  }
  return headers;
}

function sendJson(response, request, status, body, extra) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...securityHeaders(request),
    ...(extra || {})
  });
  response.end(payload);
}

function staffCookie(request, token) {
  const secure = request.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
  if (!token) return "euroza_staff=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" + secure;
  return "euroza_staff=" + encodeURIComponent(token) + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800" + secure;
}

function readStaffToken(request) {
  const header = request.headers.cookie || "";
  const parts = header.split(";");
  for (let i = 0; i < parts.length; i += 1) {
    const piece = parts[i].trim();
    if (piece.startsWith("euroza_staff=")) return decodeURIComponent(piece.slice("euroza_staff=".length));
  }
  return "";
}

function readBody(request) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    request.on("data", function (chunk) {
      size += chunk.length;
      if (size > 16 * 1024) {
        reject(Object.assign(new Error("too large"), { code: "LARGE" }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", function () {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (error) {
        reject(Object.assign(new Error("bad json"), { code: "JSON" }));
      }
    });
    request.on("error", reject);
  });
}

function requestOrigin(request) {
  return siteOrigin(request.headers["x-forwarded-host"], request.headers["x-forwarded-proto"], request.headers.host);
}

function sitePost(request) {
  return request.headers["x-euroza-request"] === "1";
}

function clientKey(request) {
  return clientAddress(request.headers["x-forwarded-for"], request.socket.remoteAddress);
}

const publicFiles = new Set([
  "index.html", "home.html", "about.html", "contact.html", "countries.html", "country.html",
  "jobs.html", "job.html", "how-it-works.html", "login.html", "register.html", "file.html",
  "inbox.html", "staff.html", "style.css", "theme.css", "reveal.css", "script.js", "data.js", "pages.js",
  "logo.jpg", "favicon.png", "theme-boot.js", "staff-page.js"
]);

function safeFile(urlPath) {
  let requested = urlPath.split("?")[0];
  try {
    requested = decodeURIComponent(requested);
  } catch (error) {
    return null;
  }
  const relative = requested === "/" ? "index.html" : requested.replace(/^\/+/, "");
  if (relative === "Euroza-Proposal.pptx") return path.join(root, "Euroza-Proposal.pptx");
  if (relative === "proposal") return path.join(root, "proposal.html");
  if (relative === "proposal.css" || relative === "proposal.js") return path.join(root, relative);
  if (relative.startsWith("proposal/assets/")) {
    const full = path.normalize(path.join(root, relative));
    const base = path.normalize(path.join(root, "proposal", "assets"));
    const ext = path.extname(full).toLowerCase();
    if ((full === base || full.startsWith(base + path.sep)) && (ext === ".png" || ext === ".jpg" || ext === ".jpeg" || ext === ".webp")) return full;
    return null;
  }
  if (!publicFiles.has(relative)) return null;
  return path.join(root, relative);
}

const server = http.createServer(async function (request, response) {
  const url = new URL(request.url || "/", "http://localhost");
  if (url.pathname === "/api/leads") {
    if (request.method === "POST") {
      if (!sitePost(request)) {
        sendJson(response, request, 403, { error: "Open this page on the Euroza site and try again." });
        return;
      }
      if (tooMany(clientKey(request))) {
        sendJson(response, request, 429, { error: "Too many messages. Wait a few minutes and try again." });
        return;
      }
      let body;
      try {
        body = await readBody(request);
      } catch (error) {
        sendJson(response, request, 400, { error: "Send the customer's name and email." });
        return;
      }
      const lead = normalizeLead(body);
      if (!lead) {
        sendJson(response, request, 400, { error: "Add a name and a valid email." });
        return;
      }
      if (lead.honeypot) {
        sendJson(response, request, 201, { ok: true });
        return;
      }
      try {
        await saveLead(lead);
      } catch (error) {
        if (error.code === "FULL") {
          sendJson(response, request, 429, { error: "Euroza cannot store more messages right now. Email info.eurozaglobal@gmail.com instead." });
          return;
        }
        console.error("Could not save a customer message.");
        sendJson(response, request, 500, { error: "The office could not save this message." });
        return;
      }
      sendJson(response, request, 201, { ok: true });
      return;
    }
    if (request.method === "GET") {
      sendJson(response, request, 404, { error: "Customer records are not available on the public site." });
      return;
    }
    sendJson(response, request, 405, { error: "That action is not available." });
    return;
  }

  if (url.pathname === "/api/account") {
    if (request.method !== "POST") {
      sendJson(response, request, 405, { error: "That action is not available." }, { "Cache-Control": "no-store" });
      return;
    }
    if (!sitePost(request)) {
      sendJson(response, request, 403, { error: "Open this page on the Euroza site and try again." }, { "Cache-Control": "no-store" });
      return;
    }
    let body;
    try {
      body = await readBody(request);
    } catch (error) {
      sendJson(response, request, 400, { error: "The account request could not be read." }, { "Cache-Control": "no-store" });
      return;
    }
    let result;
    try {
      result = await handleAccount(body, clientKey(request), requestOrigin(request));
    } catch (error) {
      console.error("Could not complete the account request.");
      sendJson(response, request, 500, { error: "The account could not be updated." }, { "Cache-Control": "no-store" });
      return;
    }
    if (body && body.action === "login" && result.status !== 200) {
      await new Promise(function (resolve) {
        setTimeout(resolve, 600);
      });
    }
    sendJson(response, request, result.status, result.body, { "Cache-Control": "no-store" });
    return;
  }

  if (url.pathname === "/api/staff" && request.method === "GET") {
    try {
      const ready = await staffReady();
      const customers = ready ? await sessionCustomers(readStaffToken(request)) : null;
      if (!customers) {
        sendJson(response, request, 200, { ready, signedIn: false, customers: [] });
        return;
      }
      sendJson(response, request, 200, { ready: true, signedIn: true, customers });
    } catch (error) {
      console.error("Could not read customer records.");
      sendJson(response, request, 500, { error: "The customer list could not be opened." });
    }
    return;
  }

  if (url.pathname === "/api/staff" && request.method === "POST") {
    if (!sitePost(request)) {
      sendJson(response, request, 403, { error: "Open this page on the Euroza site and try again." });
      return;
    }
    let body;
    try {
      body = await readBody(request);
    } catch (error) {
      sendJson(response, request, 400, { error: "Enter the office email and password." });
      return;
    }
    if (!body || typeof body !== "object") {
      sendJson(response, request, 400, { error: "Enter the office email and password." });
      return;
    }
    try {
      if (body.action === "logout") {
        await endSession(readStaffToken(request));
        sendJson(response, request, 200, { ok: true }, { "Set-Cookie": staffCookie(request, "") });
        return;
      }
      const ip = clientKey(request);
      if (body.action === "change-password") {
        const change = await requestPasswordChange(readStaffToken(request), body.currentPassword, body.newPassword, body.confirmPassword, requestOrigin(request));
        if (change.status !== 200) {
          await new Promise(function (resolve) {
            setTimeout(resolve, 600);
          });
          sendJson(response, request, change.status, { error: change.error });
          return;
        }
        sendJson(response, request, 200, { ok: true, sentTo: change.sentTo });
        return;
      }
      if (body.action === "verify-password") {
        const confirmed = await confirmPasswordChange(body.token);
        if (confirmed.status !== 200) {
          await new Promise(function (resolve) {
            setTimeout(resolve, 600);
          });
          sendJson(response, request, confirmed.status, { error: confirmed.error });
          return;
        }
        sendJson(response, request, 200, { ok: true }, { "Set-Cookie": staffCookie(request, "") });
        return;
      }
      let result;
      if (body.action === "code") result = await confirmCode(body.code, ip);
      else result = await beginLogin(body.email, body.password, ip);
      if (result.status !== 200) {
        await new Promise(function (resolve) {
          setTimeout(resolve, 600);
        });
        sendJson(response, request, result.status, { error: result.error });
        return;
      }
      if (result.token) {
        sendJson(response, request, 200, { ok: true, customers: result.customers }, { "Set-Cookie": staffCookie(request, result.token) });
        return;
      }
      sendJson(response, request, 200, { ok: true, step: result.step || "reset" });
    } catch (error) {
      console.error("Could not complete the staff sign-in.");
      sendJson(response, request, 500, { error: "Sign-in could not be completed. Try again in a minute." });
    }
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    sendJson(response, request, 405, { error: "That action is not available." });
    return;
  }
  const filePath = safeFile(url.pathname);
  if (!filePath) {
    sendJson(response, request, 404, { error: "That page was not found." });
    return;
  }
  fs.stat(filePath, function (error, stat) {
    const finalPath = !error && stat.isDirectory() ? path.join(filePath, "index.html") : filePath;
    fs.readFile(finalPath, function (readError, contents) {
      if (readError) {
        sendJson(response, request, 404, { error: "That page was not found." });
        return;
      }
      const headers = {
        "Content-Type": types[path.extname(finalPath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-cache",
        ...securityHeaders(request)
      };
      if (path.extname(finalPath).toLowerCase() === ".pptx") headers["Content-Disposition"] = "attachment; filename=\"Euroza-Proposal.pptx\"";
      response.writeHead(200, headers);
      response.end(request.method === "HEAD" ? undefined : contents);
    });
  });
});

const port = Number(process.env.PORT || 8743);

function readSelectedEnv(file, keys) {
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    return;
  }
  const allowed = new Set(keys);
  text.split(/\r?\n/).forEach(function (line) {
    const eq = line.indexOf("=");
    if (eq < 1 || line.trim().startsWith("#")) return;
    const key = line.slice(0, eq).trim();
    if (!allowed.has(key) || process.env[key]) return;
    process.env[key] = line.slice(eq + 1).trim();
  });
}

if (process.env.EUROZA_SKIP_ENV_FILE !== "1") {
  readSelectedEnv(path.join(root, "server", ".env"), ["MONGO_URI", "JWT_SECRET"]);
  const { connectDatabase } = await import("./server/src/db.js");
  const { installLandingStores } = await import("./server/src/landing-store.js");
  await connectDatabase();
  await installLandingStores();
}

server.listen(port, "0.0.0.0", function () {
  warnIfMailUnset();
  console.log("Euroza is listening on " + port);
});
