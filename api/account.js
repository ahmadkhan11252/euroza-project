import { handleAccount } from "../lib/accounts.js";

function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "unknown";
}

const PUBLIC_SITE = "https://euroza.apps.grok.bot";

function hostAllowed(host) {
  const name = String(host || "").replace(/:\d+$/, "").trim().toLowerCase();
  return name === "euroza.apps.grok.bot" || name === "localhost" || name === "127.0.0.1";
}

function requestOrigin(request) {
  let url = null;
  try {
    url = new URL(request.url);
  } catch (error) {
    url = null;
  }
  const forwardedHost = request.headers.get("x-forwarded-host") || "";
  const forwardedProto = request.headers.get("x-forwarded-proto") || "";
  const host = (forwardedHost || (url ? url.host : "")).split(",")[0].trim();
  const protoHeader = forwardedProto.split(",")[0].trim();
  const proto = protoHeader === "https" || protoHeader === "http" ? protoHeader : (url ? url.protocol.replace(":", "") : "");
  if (hostAllowed(host) && (proto === "https" || proto === "http")) return proto + "://" + host;
  if (url && hostAllowed(url.hostname)) return url.origin;
  return PUBLIC_SITE;
}

function noStore() {
  return { "Cache-Control": "no-store" };
}

export async function POST(request) {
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
