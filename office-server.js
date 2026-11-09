import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeLead, saveLead, tooMany } from "./lib/leads.js";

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

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  response.end(payload);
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
  "inbox.html", "style.css", "theme.css", "reveal.css", "script.js", "data.js", "pages.js",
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
        sendJson(response, 429, { error: "Too many messages. Wait a few minutes and try again." });
        return;
      }
      let body;
      try {
        body = await readBody(request);
      } catch (error) {
        sendJson(response, 400, { error: "Send the customer's name and email." });
        return;
      }
      const lead = normalizeLead(body);
      if (!lead) {
        sendJson(response, 400, { error: "Add a name and a valid email." });
        return;
      }
      if (lead.honeypot) {
        sendJson(response, 201, { ok: true });
        return;
      }
      try {
        await saveLead(lead);
      } catch (error) {
        if (error.code === "FULL") {
          sendJson(response, 429, { error: "Euroza cannot store more messages right now. Email info.eurozaglobal@gmail.com instead." });
          return;
        }
        console.error("Could not save a customer message.");
        sendJson(response, 500, { error: "The office could not save this message." });
        return;
      }
      sendJson(response, 201, { ok: true });
      return;
    }
    if (request.method === "GET") {
      sendJson(response, 404, { error: "Customer records are not available on the public site." });
      return;
    }
    sendJson(response, 405, { error: "That action is not available." });
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    sendJson(response, 405, { error: "That action is not available." });
    return;
  }
  const filePath = safeFile(url.pathname);
  if (!filePath) {
    sendJson(response, 404, { error: "That page was not found." });
    return;
  }
  fs.stat(filePath, function (error, stat) {
    const finalPath = !error && stat.isDirectory() ? path.join(filePath, "index.html") : filePath;
    fs.readFile(finalPath, function (readError, contents) {
      if (readError) {
        sendJson(response, 404, { error: "That page was not found." });
        return;
      }
      response.writeHead(200, {
        "Content-Type": types[path.extname(finalPath).toLowerCase()] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache"
      });
      response.end(request.method === "HEAD" ? undefined : contents);
    });
  });
});

const port = Number(process.env.PORT || 8743);
server.listen(port, "0.0.0.0", function () {
  console.log("Euroza is listening on " + port);
});
