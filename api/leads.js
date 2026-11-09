import { inboxFailureDelay, inboxGate, listLeads, normalizeLead, saveLead, tooMany } from "../lib/leads.js";

function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || "unknown";
}

export async function POST(request) {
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
      return Response.json({ error: "The office inbox is full. Email info.eurozaglobal@gmail.com instead." }, { status: 429 });
    }
    console.error("Could not save a customer message.");
    return Response.json({ error: "The office could not save this message." }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}

export async function GET(request) {
  const gate = inboxGate(clientKey(request), request.headers.get("x-office-key") || "");
  await inboxFailureDelay(gate.status);
  if (gate.status !== 200) return Response.json({ error: gate.error }, { status: gate.status });
  const leads = await listLeads();
  return Response.json({ leads });
}
