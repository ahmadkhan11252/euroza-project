import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listLeads, normalizeLead, officePasswordMatches, officePasswordReady, saveLead, tooMany } from "./lib/leads.js";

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

function safeFile(urlPath) {
  const requested = decodeURIComponent(urlPath.split("?")[0]);
  const relative = requested === "/" ? "index.html" : requested.replace(/^\/+/, "");
  if (relative.includes("\0") || relative.split("/").some(function (part) { return part === ".." || part.startsWith("."); })) return null;
  if (/^(data|node_modules|server|client\/node_modules)(\/|$)/.test(relative)) return null;
  const full = path.resolve(root, relative);
  if (!full.startsWith(root + path.sep) && full !== root) return null;
  return full;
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
          sendJson(response, 429, { error: "The office inbox is full. Email info.eurozaglobal@gmail.com instead." });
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
      if (!officePasswordReady()) {
        sendJson(response, 503, { error: "Choose an office password before opening the inbox." });
        return;
      }
      if (!officePasswordMatches(request.headers["x-office-key"] || "")) {
        sendJson(response, 401, { error: "That office password is not right." });
        return;
      }
      try {
        sendJson(response, 200, { leads: await listLeads() });
      } catch (error) {
        console.error("Could not read the office inbox.");
        sendJson(response, 500, { error: "The office inbox could not be opened." });
      }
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
