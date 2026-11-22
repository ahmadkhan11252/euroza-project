import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import tls from "node:tls";
import { after, describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { pathToFileURL, fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = await mkdtemp(path.join(tmpdir(), "euroza-accounts-"));
delete process.env.DATABASE_URL;
for (const key of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "SMTP_CA_FILE", "STAFF_SMTP_PASSWORD"]) {
  delete process.env[key];
}
process.chdir(dir);
const accounts = await import(pathToFileURL(path.join(repo, "lib/accounts.js")).href);
const mail = await import(pathToFileURL(path.join(repo, "lib/mail.js")).href);

const ORIGIN = "http://127.0.0.1:8743";
const NOT_SENT_REGISTER = "The verification email was not sent. The account was not created.";
const NOT_SENT_RESET = "The reset email was not sent. Your password is unchanged.";
const NOT_READY_REGISTER = "Euroza has no mailbox password saved, so the verification email was not sent. The account was not created.";
const NOT_READY_RESET = "Euroza has no mailbox password saved, so the reset email was not sent. Your password is unchanged.";
let seq = 0;

function person(password) {
  seq += 1;
  const chosen = password || "correct-horse-" + seq;
  return {
    firstName: "Amina",
    lastName: "Rahman",
    email: "amina" + seq + "@gmail.com",
    phone: "+39 328 049 6165",
    password: chosen,
    confirm: chosen,
    website: ""
  };
}

function recorder() {
  const messages = [];
  return {
    messages: messages,
    send: async function (message) {
      messages.push(message);
    }
  };
}

function tokenFrom(text, name) {
  const match = String(text || "").match(new RegExp("[?&]" + name + "=([^\\s&]+)"));
  return match ? decodeURIComponent(match[1]) : "";
}

async function stored(email) {
  try {
    const raw = await readFile(path.join(dir, "data", "accounts.json"), "utf8");
    const parsed = JSON.parse(raw);
    return parsed.accounts && parsed.accounts[email] ? parsed.accounts[email] : null;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

function freePort() {
  return new Promise(function (resolve, reject) {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", function () {
      const port = probe.address().port;
      probe.close(function () {
        resolve(port);
      });
    });
  });
}

function startSmtp(cert, key) {
  const received = [];
  const server = net.createServer(function (socket) {
    socket.on("error", function () {});
    speak(socket, true);
  });

  function speak(socket, greet) {
    let buffer = "";
    let collecting = false;
    let body = "";
    let rcpt = "";
    let auth = 0;
    function write(text) {
      socket.write(text);
    }
    function finishData() {
      received.push({ rcpt: rcpt, body: body });
      collecting = false;
      body = "";
      write("250 ok\r\n");
    }
    function handleLine(line) {
      const upper = line.toUpperCase();
      if (auth === 1) {
        auth = 2;
        write("334 UGFzc3dvcmQ6\r\n");
        return;
      }
      if (auth === 2) {
        auth = 0;
        write("235 ok\r\n");
        return;
      }
      if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
        write("250-ready\r\n250-STARTTLS\r\n250 AUTH LOGIN\r\n");
        return;
      }
      if (upper === "STARTTLS") {
        write("220 ready\r\n");
        socket.removeAllListeners("data");
        const secure = new tls.TLSSocket(socket, { isServer: true, cert: cert, key: key });
        secure.on("error", function () {});
        speak(secure, false);
        return;
      }
      if (upper === "AUTH LOGIN") {
        auth = 1;
        write("334 VXNlcm5hbWU6\r\n");
        return;
      }
      if (upper.startsWith("MAIL FROM:")) {
        write("250 ok\r\n");
        return;
      }
      if (upper.startsWith("RCPT TO:")) {
        rcpt = line;
        write("250 ok\r\n");
        return;
      }
      if (upper === "DATA") {
        collecting = true;
        body = buffer;
        buffer = "";
        write("354 go\r\n");
        if (body.includes("\r\n.\r\n")) finishData();
        return;
      }
      if (upper === "QUIT") {
        write("221 bye\r\n");
        return;
      }
      write("250 ok\r\n");
    }
    if (greet) write("220 ready\r\n");
    socket.on("data", function (chunk) {
      const text = chunk.toString("utf8");
      if (collecting) {
        body += text;
        if (body.includes("\r\n.\r\n")) finishData();
        return;
      }
      buffer += text;
      let index = buffer.indexOf("\r\n");
      while (index !== -1) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        handleLine(line);
        if (collecting) {
          if (buffer) {
            body += buffer;
            buffer = "";
            if (body.includes("\r\n.\r\n")) finishData();
          }
          break;
        }
        index = buffer.indexOf("\r\n");
      }
    });
  }

  return new Promise(function (resolve) {
    server.listen(0, "127.0.0.1", function () {
      resolve({
        port: server.address().port,
        received: received,
        close: function () {
          return new Promise(function (done) {
            server.close(function () {
              done();
            });
          });
        }
      });
    });
  });
}

after(async function () {
  process.chdir(repo);
  await rm(dir, { recursive: true, force: true });
});

describe("customer accounts", { concurrency: 1 }, function () {
  test("does not create an account when verification email cannot be sent", async function () {
    const body = person();
    const result = await accounts.handleAccount({ action: "register", ...body }, "ip-no-mail", ORIGIN);
    assert.equal(result.status, 503);
    assert.equal(result.body.error, NOT_READY_REGISTER);
    assert.equal(await stored(body.email), null);
  });

  test("a refused mailbox password does not create the account", async function () {
    const body = person();
    const result = await accounts.registerAccount(body, ORIGIN, async function () {
      throw Object.assign(new Error("auth"), { code: "AUTH" });
    });
    assert.equal(result.status, 503);
    assert.match(result.body.error, /refused the office mailbox password/);
    assert.equal(await stored(body.email), null);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 401);
  });

  test("sends the verification link to the address they entered and keeps the password off disk", async function () {
    const box = recorder();
    const body = person();
    const result = await accounts.registerAccount(body, ORIGIN, box.send);
    assert.equal(result.status, 200);
    assert.equal(box.messages.length, 1);
    assert.equal(box.messages[0].to, body.email);
    assert.match(box.messages[0].text, /login\.html\?verify=/);
    assert.equal(box.messages[0].text.includes(body.password), false);
    const row = await stored(body.email);
    assert.equal(row.verifiedAt, "");
    assert.equal(row.passwordHash === body.password, false);
    assert.equal(JSON.stringify(row).includes(body.password), false);
    const token = tokenFrom(box.messages[0].text, "verify");
    assert.equal(JSON.stringify(row).includes(token), false);
    assert.equal((await accounts.loginAccount(body.email, "wrong-password-1")).status, 401);
    assert.equal((await accounts.loginAccount(body.email, "wrong-password-1")).body.error, "That email or password is not right.");
    const blocked = await accounts.loginAccount(body.email, body.password);
    assert.equal(blocked.status, 403);
    assert.match(blocked.body.error, /verification link/);
    assert.equal((await accounts.verifyAccount(token)).status, 200);
    assert.equal((await accounts.verifyAccount(token)).status, 400);
    const signedIn = await accounts.loginAccount(body.email, body.password);
    assert.equal(signedIn.status, 200);
    assert.equal(signedIn.body.user.email, body.email);
    assert.equal(signedIn.body.user.password, undefined);
  });

  test("an expired verification link does not open the account", async function () {
    const box = recorder();
    const body = person();
    await accounts.registerAccount(body, ORIGIN, box.send);
    const filePath = path.join(dir, "data", "accounts.json");
    const parsed = JSON.parse(await readFile(filePath, "utf8"));
    parsed.accounts[body.email].verifyExpires = new Date(Date.now() - 1000).toISOString();
    await writeFile(filePath, JSON.stringify(parsed));
    const token = tokenFrom(box.messages[0].text, "verify");
    assert.equal((await accounts.verifyAccount(token)).status, 400);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 403);
  });

  test("a new verification link retires the old one, and a failed resend leaves the old link in place", async function () {
    const firstBox = recorder();
    const body = person();
    await accounts.registerAccount(body, ORIGIN, firstBox.send);
    const firstToken = tokenFrom(firstBox.messages[0].text, "verify");
    const attackerBox = recorder();
    const attacker = { ...body, firstName: "Other", password: "attacker-horse-1", confirm: "attacker-horse-1" };
    assert.equal((await accounts.registerAccount(attacker, ORIGIN, attackerBox.send)).status, 200);
    assert.equal(attackerBox.messages.length, 0);
    assert.equal((await accounts.verifyAccount(firstToken)).status, 200);
    assert.equal((await accounts.loginAccount(body.email, "attacker-horse-1")).status, 401);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 200);
    const fresh = person();
    const freshBox = recorder();
    await accounts.registerAccount(fresh, ORIGIN, freshBox.send);
    const freshToken = tokenFrom(freshBox.messages[0].text, "verify");
    const replacement = recorder();
    assert.equal((await accounts.registerAccount(fresh, ORIGIN, replacement.send)).status, 200);
    assert.equal((await accounts.verifyAccount(freshToken)).status, 400);
    const nextToken = tokenFrom(replacement.messages[0].text, "verify");
    assert.equal((await accounts.verifyAccount(nextToken)).status, 200);
    assert.equal((await accounts.loginAccount(fresh.email, fresh.password)).status, 200);

    const pendingBox = recorder();
    const pending = person();
    await accounts.registerAccount(pending, ORIGIN, pendingBox.send);
    const pendingToken = tokenFrom(pendingBox.messages[0].text, "verify");
    const failed = await accounts.registerAccount(pending, ORIGIN, async function () {
      throw new Error("down");
    });
    assert.equal(failed.status, 503);
    assert.equal(failed.body.error, NOT_SENT_REGISTER);
    assert.equal((await accounts.verifyAccount(pendingToken)).status, 200);
    const duplicate = recorder();
    assert.equal((await accounts.registerAccount(pending, ORIGIN, duplicate.send)).status, 409);
    assert.equal(duplicate.messages.length, 0);
  });

  test("a failed first email removes the account", async function () {
    const body = person();
    const result = await accounts.registerAccount(body, ORIGIN, async function () {
      throw new Error("down");
    });
    assert.equal(result.status, 503);
    assert.equal(await stored(body.email), null);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 401);
  });

  test("a honeypot submission does not create an account or send mail", async function () {
    const box = recorder();
    const body = person();
    body.website = "https://spam.example";
    const result = await accounts.registerAccount(body, ORIGIN, box.send);
    assert.equal(result.status, 200);
    assert.equal(box.messages.length, 0);
    assert.equal(await stored(body.email), null);
  });

  test("forgot password does not reveal whether the email is registered", async function () {
    const box = recorder();
    const body = person();
    await accounts.registerAccount(body, ORIGIN, box.send);
    await accounts.verifyAccount(tokenFrom(box.messages[0].text, "verify"));
    const resetBox = recorder();
    const missingBox = recorder();
    const known = await accounts.requestPasswordReset(body.email, ORIGIN, resetBox.send);
    const missing = await accounts.requestPasswordReset("missing.person@gmail.com", ORIGIN, missingBox.send);
    assert.deepEqual(known, missing);
    assert.equal(known.status, 200);
    assert.equal(known.body.ok, true);
    assert.equal(known.body.error, undefined);
    assert.equal(resetBox.messages.length, 1);
    assert.equal(resetBox.messages[0].to, body.email);
    assert.match(resetBox.messages[0].text, /login\.html\?reset=/);
    assert.equal(resetBox.messages[0].text.includes(body.password), false);
    assert.equal(missingBox.messages.length, 0);
    const unverified = person();
    await accounts.registerAccount(unverified, ORIGIN, recorder().send);
    const quiet = recorder();
    const hidden = await accounts.requestPasswordReset(unverified.email, ORIGIN, quiet.send);
    assert.deepEqual(hidden, known);
    assert.equal(quiet.messages.length, 0);
  });

  test("a failed reset email does not change the password", async function () {
    const box = recorder();
    const body = person();
    await accounts.registerAccount(body, ORIGIN, box.send);
    await accounts.verifyAccount(tokenFrom(box.messages[0].text, "verify"));
    const failed = await accounts.requestPasswordReset(body.email, ORIGIN, async function () {
      throw new Error("down");
    });
    assert.equal(failed.status, 503);
    assert.equal(failed.body.error, NOT_SENT_RESET);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 200);
    const down = await accounts.handleAccount({ action: "forgot", email: "nobody@gmail.com" }, "ip-forgot-down", ORIGIN);
    assert.equal(down.status, 503);
    assert.equal(down.body.error, NOT_READY_RESET);
  });

  test("a reset link works once and then expires", async function () {
    const box = recorder();
    const body = person();
    await accounts.registerAccount(body, ORIGIN, box.send);
    await accounts.verifyAccount(tokenFrom(box.messages[0].text, "verify"));
    const resetBox = recorder();
    await accounts.requestPasswordReset(body.email, ORIGIN, resetBox.send);
    const token = tokenFrom(resetBox.messages[0].text, "reset");
    assert.equal((await accounts.resetPassword(token, "short", "short")).status, 400);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 200);
    assert.equal((await accounts.resetPassword(token, "brand-new-password", "brand-new-password")).status, 200);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 401);
    assert.equal((await accounts.loginAccount(body.email, "brand-new-password")).status, 200);
    assert.equal((await accounts.resetPassword(token, "third-password", "third-password")).status, 400);
    assert.equal((await accounts.loginAccount(body.email, "brand-new-password")).status, 200);
  });

  test("an expired reset link does not change the password", async function () {
    const box = recorder();
    const body = person();
    await accounts.registerAccount(body, ORIGIN, box.send);
    await accounts.verifyAccount(tokenFrom(box.messages[0].text, "verify"));
    const resetBox = recorder();
    await accounts.requestPasswordReset(body.email, ORIGIN, resetBox.send);
    const filePath = path.join(dir, "data", "accounts.json");
    const parsed = JSON.parse(await readFile(filePath, "utf8"));
    parsed.accounts[body.email].resetExpires = new Date(Date.now() - 1000).toISOString();
    await writeFile(filePath, JSON.stringify(parsed));
    const token = tokenFrom(resetBox.messages[0].text, "reset");
    assert.equal((await accounts.resetPassword(token, "brand-new-password", "brand-new-password")).status, 400);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 200);
  });

  test("customer mail goes to the address they entered and staff mail stays on the office inbox", { timeout: 20000 }, async function () {
    const certPath = path.join(dir, "smtp-cert.pem");
    const keyPath = path.join(dir, "smtp-key.pem");
    const made = spawnSync("openssl", [
      "req", "-x509", "-newkey", "rsa:2048",
      "-keyout", keyPath, "-out", certPath,
      "-days", "1", "-nodes",
      "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost"
    ], { stdio: "pipe" });
    assert.equal(made.status, 0, made.stderr && made.stderr.toString());
    const cert = await readFile(certPath);
    const key = await readFile(keyPath);
    const smtp = await startSmtp(cert, key);
    const previous = {};
    const keys = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "SMTP_CA_FILE"];
    for (const name of keys) previous[name] = process.env[name];
    process.env.SMTP_HOST = "localhost";
    process.env.SMTP_PORT = String(smtp.port);
    process.env.SMTP_USER = "mailer@euroza.example";
    process.env.SMTP_PASSWORD = "mail-secret";
    process.env.SMTP_FROM = "Euroza <mailer@euroza.example>";
    process.env.SMTP_CA_FILE = certPath;
    try {
      await mail.sendAccountEmail({
        to: "person@gmail.com",
        subject: "Verify your Euroza account",
        text: "Open this link"
      });
      await mail.sendVerificationEmail({
        to: "person@gmail.com",
        subject: "Confirm the Euroza staff password change",
        text: "Staff link"
      });
    } finally {
      for (const name of keys) {
        if (previous[name] == null) delete process.env[name];
        else process.env[name] = previous[name];
      }
      await smtp.close();
    }
    assert.equal(smtp.received.length, 2);
    assert.match(smtp.received[0].rcpt, /<person@gmail.com>/);
    assert.match(smtp.received[0].body, /To: person@gmail.com/);
    assert.match(smtp.received[1].rcpt, /<ahmaddkhan1332@gmail\.com>/);
    assert.match(smtp.received[1].body, /To: ahmaddkhan1332@gmail\.com/);
    assert.equal(smtp.received[1].body.includes("To: person@gmail.com"), false);
  });

  test("the public pages and account route are wired, and staff sign-in is unchanged", { timeout: 20000 }, async function () {
    const port = await freePort();
    const childEnv = { ...process.env, PORT: String(port) };
    delete childEnv.DATABASE_URL;
    delete childEnv.STAFF_PASSWORD;
    for (const key of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "SMTP_CA_FILE", "STAFF_SMTP_PASSWORD"]) {
      delete childEnv[key];
    }
    const child = spawn(process.execPath, [path.join(repo, "office-server.js")], {
      cwd: dir,
      env: childEnv,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let log = "";
    child.stdout.on("data", function (chunk) {
      log += chunk.toString();
    });
    child.stderr.on("data", function (chunk) {
      log += chunk.toString();
    });
    try {
      await new Promise(function (resolve, reject) {
        const timer = setTimeout(function () {
          reject(new Error(log || "server did not start"));
        }, 8000);
        child.stdout.on("data", function (chunk) {
          if (String(chunk).includes("listening")) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.once("exit", function () {
          clearTimeout(timer);
          reject(new Error(log || "server exited"));
        });
      });
      const base = "http://127.0.0.1:" + port;
      const registerPage = await fetch(base + "/register.html");
      const registerHtml = await registerPage.text();
      assert.equal(registerPage.status, 200);
      assert.match(registerHtml, /name="password"/);
      assert.match(registerHtml, /verification link/);
      const loginPage = await fetch(base + "/login.html");
      const loginHtml = await loginPage.text();
      assert.equal(loginPage.status, 200);
      assert.match(loginHtml, /Forgot password/);
      assert.match(loginHtml, /id="forgot-form"/);
      assert.match(loginHtml, /id="reset-form"/);
      const created = await fetch(base + "/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: base, "X-Euroza-Request": "1" },
        body: JSON.stringify({
          action: "register",
          firstName: "Amina",
          lastName: "Rahman",
          email: "route.check@gmail.com",
          phone: "",
          password: "correct-horse-9",
          confirm: "correct-horse-9"
        })
      });
      const createdBody = await created.json();
      assert.equal(created.status, 503);
      assert.equal(createdBody.error, NOT_READY_REGISTER);
      const forgotten = await fetch(base + "/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Euroza-Request": "1" },
        body: JSON.stringify({ action: "forgot", email: "route.check@gmail.com" })
      });
      const forgottenBody = await forgotten.json();
      assert.equal(forgotten.status, 503);
      assert.equal(forgottenBody.error, NOT_READY_RESET);
      const staff = await fetch(base + "/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Euroza-Request": "1" },
        body: JSON.stringify({ email: "ahmaddkhan1332@gmail.com", password: "nope" })
      });
      const staffBody = await staff.json();
      assert.equal(staff.status, 503);
      assert.equal(staffBody.error, "Staff sign-in is not turned on yet.");
    } finally {
      child.kill();
    }
  });
});
