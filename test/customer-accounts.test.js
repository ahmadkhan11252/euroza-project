import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { pathToFileURL, fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = await mkdtemp(path.join(tmpdir(), "euroza-accounts-"));
delete process.env.DATABASE_URL;
for (const key of ["RESEND_API_KEY", "EMAIL_FROM", "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "SMTP_CA_FILE", "STAFF_SMTP_PASSWORD"]) {
  delete process.env[key];
}
process.chdir(dir);
const accounts = await import(pathToFileURL(path.join(repo, "lib/accounts.js")).href);
const mail = await import(pathToFileURL(path.join(repo, "lib/mail.js")).href);

const ORIGIN = "http://127.0.0.1:8743";
process.env.APP_BASE_URL = ORIGIN;
const NOT_SENT_REGISTER = "The verification email could not be sent. Please try again.";
const NOT_SENT_RESET = "The reset email was not sent. Your password is unchanged.";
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

after(async function () {
  process.chdir(repo);
  await rm(dir, { recursive: true, force: true });
});

describe("customer accounts", { concurrency: 1 }, function () {
  test("does not create an account when verification email cannot be sent", async function () {
    process.env.APP_BASE_URL = "https://euroza.example";
    try {
      const body = person();
      const result = await accounts.handleAccount({ action: "register", ...body }, "ip-no-mail", ORIGIN);
      assert.equal(result.status, 503);
      assert.equal(result.body.error, NOT_SENT_REGISTER);
      assert.equal(await stored(body.email), null);
    } finally {
      process.env.APP_BASE_URL = ORIGIN;
    }
  });

  test("shows a local verification link when email is not connected on this computer", async function () {
    const body = person();
    const result = await accounts.handleAccount({ action: "register", ...body }, "ip-local", ORIGIN);
    assert.equal(result.status, 200);
    assert.match(result.body.verifyLink, /^http:\/\/127\.0\.0\.1:8743\/login\.html\?verify=/);
    const row = await stored(body.email);
    assert.equal(row.verifiedAt, "");
    assert.equal(JSON.stringify(row).includes(result.body.verifyLink.split("verify=")[1]), false);
    assert.equal((await accounts.loginAccount(body.email, body.password)).status, 403);
  });

  test("a refused mailbox password does not create the account", async function () {
    const body = person();
    const result = await accounts.registerAccount(body, ORIGIN, async function () {
      throw Object.assign(new Error("auth"), { code: "AUTH" });
    });
    assert.equal(result.status, 503);
    assert.equal(result.body.error, NOT_SENT_REGISTER);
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
    assert.equal(down.body.error, NOT_SENT_RESET);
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

  test("customer mail goes to the address they entered and staff mail stays on the office inbox", async function () {
    const previousFetch = global.fetch;
    const previous = {
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      EMAIL_FROM: process.env.EMAIL_FROM
    };
    const seen = [];
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Euroza Global Consultants <no-reply@euroza.example>";
    global.fetch = async function (url, options) {
      const headers = options && options.headers;
      const authorization = headers && (headers.Authorization || headers.authorization || (typeof headers.get === "function" ? headers.get("authorization") : ""));
      seen.push({
        url: String(url),
        body: JSON.parse(options.body),
        authorization: String(authorization || "")
      });
      return new Response(JSON.stringify({ id: "email_123" }), {
        status: 200,
        headers: { "content-type": "application/json" }
      });
    };
    const link = ORIGIN + "/login.html?verify=abc123";
    try {
      await mail.sendVerificationEmail("person@gmail.com", link, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
      await mail.sendAccountEmail({
        to: "ahmaddkhan1332@gmail.com",
        subject: "Euroza staff sign-in code",
        text: "Your staff sign-in code is 123456."
      });
    } finally {
      global.fetch = previousFetch;
      for (const name of Object.keys(previous)) {
        if (previous[name] == null) delete process.env[name];
        else process.env[name] = previous[name];
      }
    }
    assert.equal(seen.length, 2);
    assert.match(seen[0].url, /\/emails$/);
    assert.equal(seen[0].authorization, "Bearer re_test_key");
    assert.deepEqual(seen[0].body.to, ["person@gmail.com"]);
    assert.match(seen[0].body.html, /Verify my email/);
    assert.match(seen[0].body.html, /verify=abc123/);
    assert.match(seen[0].body.text, /expires at /);
    assert.equal(seen[0].body.text.includes("re_test_key"), false);
    assert.deepEqual(seen[1].body.to, ["ahmaddkhan1332@gmail.com"]);
    assert.match(seen[1].body.text, /123456/);
    assert.equal(seen[1].body.to.includes("person@gmail.com"), false);
  });

  test("the public pages and account route are wired, and staff sign-in is unchanged", { timeout: 20000 }, async function () {
    const port = await freePort();
    const childEnv = { ...process.env, PORT: String(port) };
    delete childEnv.DATABASE_URL;
    delete childEnv.STAFF_PASSWORD;
    for (const key of ["RESEND_API_KEY", "EMAIL_FROM", "APP_BASE_URL", "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM", "SMTP_CA_FILE", "STAFF_SMTP_PASSWORD"]) {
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
      assert.equal(createdBody.error, NOT_SENT_REGISTER);
      const forgotten = await fetch(base + "/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Euroza-Request": "1" },
        body: JSON.stringify({ action: "forgot", email: "route.check@gmail.com" })
      });
      const forgottenBody = await forgotten.json();
      assert.equal(forgotten.status, 503);
      assert.equal(forgottenBody.error, NOT_SENT_RESET);
      assert.match(log, /RESEND_API_KEY is not set/);
      assert.match(log, /EMAIL_FROM is not set/);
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
