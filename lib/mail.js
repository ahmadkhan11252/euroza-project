import fs from "node:fs";
import net from "node:net";
import tls from "node:tls";

const VERIFICATION_TO = "ahmaddkhan1332@gmail.com";
const GMAIL_SENDERS = ["ahmaddkhan1332@gmail.com", "info.eurozaglobal@gmail.com"];

function cleanHeader(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

function envelopeAddress(value) {
  const source = cleanHeader(value);
  const wrapped = source.match(/<([^>]+)>/);
  const address = (wrapped ? wrapped[1] : source).trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)) return "";
  return address;
}

export function mailConfigured() {
  return readConfig() !== null;
}

function explicitConfig() {
  const host = cleanHeader(process.env.SMTP_HOST);
  const portText = cleanHeader(process.env.SMTP_PORT);
  const user = cleanHeader(process.env.SMTP_USER);
  const password = String(process.env.SMTP_PASSWORD || "");
  const fromHeader = cleanHeader(process.env.SMTP_FROM);
  if (!host && !portText && !user && !password && !fromHeader) return null;
  const port = Number(process.env.SMTP_PORT);
  const from = envelopeAddress(process.env.SMTP_FROM);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  if (!user || !password || !from) return null;
  let ca;
  const caFile = cleanHeader(process.env.SMTP_CA_FILE);
  if (caFile) {
    try {
      ca = fs.readFileSync(caFile);
    } catch (error) {
      return null;
    }
  }
  return { host: host, port: port, user: user, password: password, from: from, fromHeader: fromHeader, ca: ca };
}

function gmailPassword() {
  return String(process.env.STAFF_SMTP_PASSWORD || "").replace(/\s+/g, "");
}

function readConfig() {
  const explicit = explicitConfig();
  if (explicit) return explicit;
  const password = gmailPassword();
  if (!password) return null;
  return {
    host: "smtp.gmail.com",
    port: 465,
    user: VERIFICATION_TO,
    password: password,
    from: VERIFICATION_TO,
    fromHeader: VERIFICATION_TO
  };
}

function Reader(socket) {
  this.socket = socket;
  this.buffer = "";
  this.pending = null;
  const self = this;
  socket.on("data", function (chunk) {
    self.buffer += chunk.toString("utf8");
    self.drain();
  });
  function fail(error) {
    if (!self.pending) return;
    const reject = self.pending.reject;
    self.pending = null;
    reject(error);
  }
  socket.on("error", fail);
  socket.on("close", function () {
    fail(new Error("closed"));
  });
}

Reader.prototype.drain = function () {
  if (!this.pending || !this.buffer.includes("\r\n")) return;
  const parts = this.buffer.split("\r\n");
  let end = -1;
  for (let i = 0; i < parts.length; i += 1) {
    const finished = i < parts.length - 1 || this.buffer.endsWith("\r\n");
    if (finished && /^\d{3} /.test(parts[i])) {
      end = i;
      break;
    }
  }
  if (end === -1) return;
  const lines = parts.slice(0, end + 1);
  this.buffer = this.buffer.slice(lines.join("\r\n").length + 2);
  const resolve = this.pending.resolve;
  this.pending = null;
  resolve({ code: Number(lines[lines.length - 1].slice(0, 3)), lines: lines });
};

Reader.prototype.read = function () {
  const self = this;
  return new Promise(function (resolve, reject) {
    if (self.pending) {
      reject(new Error("busy"));
      return;
    }
    self.pending = { resolve: resolve, reject: reject };
    self.drain();
  });
};

Reader.prototype.command = function (line) {
  this.socket.write(line + "\r\n");
  return this.read();
};

function tlsName(host) {
  return net.isIP(host) ? undefined : host;
}

function connectPlain(config) {
  return new Promise(function (resolve, reject) {
    let socket;
    if (config.port === 465) {
      const options = { host: config.host, port: config.port, rejectUnauthorized: true };
      const name = tlsName(config.host);
      if (name) options.servername = name;
      if (config.ca) options.ca = config.ca;
      socket = tls.connect(options);
    } else {
      socket = net.connect({ host: config.host, port: config.port });
    }
    const fail = function (error) {
      socket.destroy();
      reject(error);
    };
    socket.setTimeout(20000, function () {
      fail(new Error("timeout"));
    });
    socket.once("error", fail);
    if (config.port === 465) {
      socket.once("secureConnect", function () {
        socket.removeListener("error", fail);
        resolve(socket);
      });
      return;
    }
    socket.once("connect", function () {
      socket.removeListener("error", fail);
      resolve(socket);
    });
  });
}

function startTls(socket, config) {
  return new Promise(function (resolve, reject) {
    const options = { socket: socket, rejectUnauthorized: true };
    const name = tlsName(config.host);
    if (name) options.servername = name;
    if (config.ca) options.ca = config.ca;
    const secure = tls.connect(options);
    const fail = function (error) {
      secure.destroy();
      reject(error);
    };
    secure.setTimeout(20000, function () {
      fail(new Error("timeout"));
    });
    secure.once("error", fail);
    secure.once("secureConnect", function () {
      secure.removeListener("error", fail);
      resolve(secure);
    });
  });
}

function stuffed(text) {
  return String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").map(function (line) {
    return line.startsWith(".") ? "." + line : line;
  }).join("\r\n");
}

function messageParts(message) {
  return {
    subject: cleanHeader(message && message.subject).slice(0, 200),
    text: String(message && message.text || "").slice(0, 20000)
  };
}

async function deliver(config, to, subject, text) {
  let socket = null;
  try {
    try {
      socket = await connectPlain(config);
    } catch (error) {
      throw mailError("REACH", "reach", { message: error && error.message });
    }
    let session = new Reader(socket);
    let reply = await session.read();
    if (reply.code !== 220) throw mailError("REACH", "greeting", smtpResponse(reply));
    reply = await session.command("EHLO euroza");
    if (reply.code !== 250) throw mailError("REACH", "ehlo", smtpResponse(reply));
    if (config.port !== 465) {
      if (!reply.lines.join("\n").toUpperCase().includes("STARTTLS")) throw mailError("REACH", "starttls", smtpResponse(reply));
      reply = await session.command("STARTTLS");
      if (reply.code !== 220) throw mailError("REACH", "starttls", smtpResponse(reply));
      socket.removeAllListeners();
      socket = await startTls(socket, config);
      session = new Reader(socket);
      reply = await session.command("EHLO euroza");
      if (reply.code !== 250) throw mailError("REACH", "ehlo", smtpResponse(reply));
    }
    reply = await session.command("AUTH LOGIN");
    if (reply.code !== 334) throw mailError("AUTH", "auth", smtpResponse(reply));
    reply = await session.command(Buffer.from(config.user, "utf8").toString("base64"));
    if (reply.code !== 334) throw mailError("AUTH", "auth", smtpResponse(reply));
    reply = await session.command(Buffer.from(config.password, "utf8").toString("base64"));
    if (reply.code !== 235) throw mailError("AUTH", "auth", smtpResponse(reply));
    reply = await session.command("MAIL FROM:<" + config.from + ">");
    if (reply.code !== 250) throw mailError("REJECT", "from", smtpResponse(reply));
    reply = await session.command("RCPT TO:<" + to + ">");
    if (reply.code !== 250) throw mailError("REJECT", "to", smtpResponse(reply));
    reply = await session.command("DATA");
    if (reply.code !== 354) throw mailError("REJECT", "data", smtpResponse(reply));
    const payload = [
      "From: " + config.fromHeader,
      "To: " + to,
      "Subject: " + subject,
      "Date: " + new Date().toUTCString(),
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "",
      stuffed(text)
    ].join("\r\n");
    socket.write(payload + "\r\n.\r\n");
    reply = await session.read();
    if (reply.code !== 250) throw Object.assign(new Error("data"), { response: smtpResponse(reply) });
    try {
      await session.command("QUIT");
    } catch (error) {
      return;
    }
  } finally {
    if (socket) socket.destroy();
  }
}

function missingMail() {
  return Object.assign(new Error("Mail is not configured."), { code: "NO_MAIL" });
}

function smtpResponse(reply) {
  if (!reply) return null;
  return { code: reply.code, lines: reply.lines };
}

function mailError(code, step, response) {
  return Object.assign(new Error(step || code), { code: code, response: response || null });
}

async function deliverConfigured(to, subject, text) {
  const explicit = explicitConfig();
  if (explicit) {
    await deliver(explicit, to, subject, text);
    return;
  }
  const password = gmailPassword();
  if (!password) throw missingMail();
  let last = missingMail();
  for (const user of GMAIL_SENDERS) {
    for (const port of [465, 587]) {
      try {
        await deliver({
          host: "smtp.gmail.com",
          port: port,
          user: user,
          password: password,
          from: user,
          fromHeader: user
        }, to, subject, text);
        return;
      } catch (error) {
        last = error && error.code ? error : mailError("REACH", "reach", error && (error.response || { message: error && error.message }));
        if (last.code === "AUTH" || last.code === "REJECT") break;
      }
    }
  }
  throw last;
}

export async function sendVerificationEmail(message) {
  const parts = messageParts(message);
  if (!parts.subject || !parts.text) throw missingMail();
  await deliverConfigured(VERIFICATION_TO, parts.subject, parts.text);
}

export async function sendAccountEmail(message) {
  const to = envelopeAddress(message && message.to);
  const parts = messageParts(message);
  if (!to || !parts.subject || !parts.text) throw missingMail();
  await deliverConfigured(to, parts.subject, parts.text);
}
