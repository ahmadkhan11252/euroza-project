import { handleAccount } from "../lib/accounts.js";
import { warnIfMailUnset } from "../lib/mail.js";
import { siteOrigin } from "../lib/origin.js";
import { databaseMessage, ensureReady } from "../server/src/ready.js";

warnIfMailUnset();

function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "unknown";
}

function requestOrigin(request) {
  let host = "";
  try {
    host = new URL(request.url).host;
  } catch (error) {
    host = "";
  }
  return siteOrigin(request.headers.get("x-forwarded-host"), request.headers.get("x-forwarded-proto"), host);
}

function noStore() {
  return { "Cache-Control": "no-store" };
}

export async function POST(request) {
  try {
    await ensureReady();
  } catch (error) {
    console.error(error);
    return Response.json({ error: databaseMessage(error) }, { status: 503, headers: noStore() });
  }
  if (request.headers.get("x-euroza-request") !== "1") {
    return Response.json({ error: "Open this page on the Euroza site and try again." }, { status: 403, headers: noStore() });
  }
  let body;
  try {
    body = await request.json();
  } catch (error) {
    return Response.json({ error: "The account request could not be read." }, { status: 400, headers: noStore() });
  }
  let result;
  try {
    result = await handleAccount(body, clientKey(request), requestOrigin(request));
  } catch (error) {
    console.error("Could not complete the account request.");
    return Response.json({ error: "The account could not be updated." }, { status: 500, headers: noStore() });
  }
  if (body && body.action === "login" && result.status !== 200) {
    await new Promise(function (resolve) {
      setTimeout(resolve, 600);
    });
  }
  return Response.json(result.body, { status: result.status, headers: noStore() });
}
