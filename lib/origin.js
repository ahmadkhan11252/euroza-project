import { appBaseUrl } from "./mail.js";

const PUBLIC_ORIGIN = "https://euroza.apps.grok.bot";

function named(value) {
  const raw = String(value || "").split(",")[0].trim();
  if (!raw || /[\s/\\]/.test(raw)) return null;
  const name = raw.replace(/:\d+$/, "").toLowerCase();
  const portMatch = raw.match(/:(\d+)$/);
  return { name: name, port: portMatch ? portMatch[1] : "" };
}

export function siteOrigin(forwardedHost, forwardedProto, hostHeader) {
  const configured = appBaseUrl();
  if (configured) return configured;
  const proto = String(forwardedProto || "").split(",")[0].trim() === "https" ? "https" : "http";
  const candidates = [forwardedHost, hostHeader];
  for (let i = 0; i < candidates.length; i += 1) {
    const host = named(candidates[i]);
    if (!host) continue;
    if (host.name === "euroza.apps.grok.bot") return PUBLIC_ORIGIN;
    if (host.name === "localhost" || host.name === "127.0.0.1") {
      return proto + "://" + host.name + (host.port ? ":" + host.port : "");
    }
  }
  return PUBLIC_ORIGIN;
}
