import { handleAccount } from "../lib/accounts.js";

function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "unknown";
}

function requestOrigin(request) {
  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return "";
  }
  const forwardedHost = request.headers.get("x-forwarded-host") || "";
  const forwardedProto = request.headers.get("x-forwarded-proto") || "";
  const host = (forwardedHost || url.host).split(",")[0].trim();
  const proto = (forwardedProto || url.protocol.replace(":", "")).split(",")[0].trim();
  if (!host || (proto !== "https" && proto !== "http")) return "";
  return proto + "://" + host;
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
