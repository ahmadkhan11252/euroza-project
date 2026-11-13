export function clientAddress(headerValue, fallback) {
  const parts = String(headerValue || "")
    .split(",")
    .map(function (part) {
      return part.trim();
    })
    .filter(Boolean);
  const chosen = parts.length ? parts[parts.length - 1] : String(fallback || "unknown");
  return chosen.slice(0, 80) || "unknown";
}
