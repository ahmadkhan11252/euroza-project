import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listLeads, normalizeLead, saveLead, tooMany } from "./lib/leads.js";
import { loginResult, sessionValid, staffReady } from "./lib/staff.js";

const root = path.dirname(fileURLToPath(import.meta.url));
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
  ".json": "application/json; charset=utf-8"
};

function securityHeaders(request) {
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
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

function clientKey(request) {
  const forwarded = request.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) return forwarded.split(",")[0].trim();
  return request.socket.remoteAddress || "unknown";
}

const publicFiles = new Set([
  "index.html", "home.html", "about.html", "contact.html", "countries.html", "country.html",
  "jobs.html", "job.html", "how-it-works.html", "login.html", "register.html", "dashboard.html",
  "inbox.html", "staff.html", "style.css", "theme.css", "reveal.css", "script.js", "data.js", "pages.js",
  "logo.jpg", "favicon.png"
]);

function safeFile(urlPath) {
  let requested = urlPath.split("?")[0];
  try {
    requested = decodeURIComponent(requested);
  } catch (error) {
    return null;
  }
  const relative = requested === "/" ? "index.html" : requested.replace(/^\/+/, "");
  if (!publicFiles.has(relative)) return null;
  return path.join(root, relative);
}

const server = http.createServer(async function (request, response) {
  const url = new URL(request.url || "/", "http://localhost");
  if (url.pathname === "/api/leads") {
    if (request.method === "POST") {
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

  if (url.pathname === "/api/staff" && request.method === "GET") {
    if (!staffReady() || !sessionValid(readStaffToken(request))) {
      sendJson(response, request, 200, { ready: staffReady(), signedIn: false, customers: [] });
      return;
    }
    try {
      sendJson(response, request, 200, { ready: true, signedIn: true, customers: await listLeads() });
    } catch (error) {
      console.error("Could not read customer records.");
      sendJson(response, request, 500, { error: "The customer list could not be opened." });
    }
    return;
  }

  if (url.pathname === "/api/staff" && request.method === "POST") {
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
    if (body.action === "logout") {
      sendJson(response, request, 200, { ok: true }, { "Set-Cookie": staffCookie(request, "") });
      return;
    }
    const result = loginResult(body.email, body.password);
    if (result.status !== 200) {
      await new Promise(function (resolve) {
        setTimeout(resolve, 600);
      });
      sendJson(response, request, result.status, { error: result.error });
      return;
    }
    try {
      sendJson(response, request, 200, { ok: true, customers: await listLeads() }, { "Set-Cookie": staffCookie(request, result.token) });
    } catch (error) {
      console.error("Could not read customer records.");
      sendJson(response, request, 500, { error: "The customer list could not be opened." });
    }
    return;
  }

  if (url.pathname === "/api/staff/session" && request.method === "GET") {
    sendJson(response, request, 200, {
      ready: staffReady(),
      signedIn: sessionValid(readStaffToken(request))
    });
    return;
  }

  if (url.pathname === "/api/staff/login" && request.method === "POST") {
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
    const result = loginResult(body.email, body.password);
    if (result.status !== 200) {
      await new Promise(function (resolve) {
        setTimeout(resolve, 600);
      });
      sendJson(response, request, result.status, { error: result.error });
      return;
    }
    sendJson(response, request, 200, { ok: true }, { "Set-Cookie": staffCookie(request, result.token) });
    return;
  }

  if (url.pathname === "/api/staff/logout" && request.method === "POST") {
    sendJson(response, request, 200, { ok: true }, { "Set-Cookie": staffCookie(request, "") });
    return;
  }

  if (url.pathname === "/api/staff/customers" && request.method === "GET") {
    if (!staffReady() || !sessionValid(readStaffToken(request))) {
      sendJson(response, request, 401, { error: "Sign in on the staff page." });
      return;
    }
    try {
      const customers = await listLeads();
      sendJson(response, request, 200, { customers: customers });
    } catch (error) {
      console.error("Could not read customer records.");
      sendJson(response, request, 500, { error: "The customer list could not be opened." });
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
      response.writeHead(200, {
        "Content-Type": types[path.extname(finalPath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-cache",
        ...securityHeaders(request)
      });
      response.end(request.method === "HEAD" ? undefined : contents);
    });
  });
});

const port = Number(process.env.PORT || 8743);
server.listen(port, "0.0.0.0", function () {
  console.log("Euroza is listening on " + port);
});
