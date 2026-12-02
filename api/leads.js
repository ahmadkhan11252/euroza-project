import { normalizeLead, saveLead, tooMany } from "../lib/leads.js";
import { clientAddress } from "../lib/client.js";
import { databaseMessage, ensureReady } from "../server/src/ready.js";

function clientKey(request) {
  return clientAddress(request.headers.get("x-forwarded-for"), "");
}

export async function POST(request) {
  try {
    await ensureReady();
  } catch (error) {
    console.error(error);
    return Response.json({ error: databaseMessage(error) }, { status: 503 });
  }
  if (request.headers.get("x-euroza-request") !== "1") {
    return Response.json({ error: "Open this page on the Euroza site and try again." }, { status: 403 });
  }
  if (tooMany(clientKey(request))) {
    return Response.json({ error: "Too many messages. Wait a few minutes and try again." }, { status: 429 });
  }
  let body;
  try {
    body = await request.json();
  } catch (error) {
    return Response.json({ error: "Send the customer's name and email." }, { status: 400 });
  }
  const lead = normalizeLead(body);
  if (!lead) return Response.json({ error: "Add a name and a valid email." }, { status: 400 });
  if (lead.honeypot) return Response.json({ ok: true }, { status: 201 });
  try {
    await saveLead(lead);
  } catch (error) {
    if (error.code === "FULL") {
      return Response.json({ error: "Euroza cannot store more messages right now. Email infoeuroza@gmail.com instead." }, { status: 429 });
    }
    console.error("Could not save a customer message.");
    return Response.json({ error: "The office could not save this message." }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}

