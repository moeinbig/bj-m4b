// First-party visit and click counts, logged by server.js at GET /e (no cookies, no IPs, no answers).
// Only runs on the real domain or localhost, so previews elsewhere stay quiet.

const ON =
  typeof location !== "undefined" &&
  /(^|\.)behzadjamshidi\.ir$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);

const SOURCES: Record<string, string> = { ig: "از اینستاگرام" };

// ?src=ig on the first page view, remembered for the rest of the visit.
export function source(): string {
  if (typeof location === "undefined") return "";
  let s = new URLSearchParams(location.search).get("src") || "";
  s = s.replace(/[^\w-]/g, "").slice(0, 24);
  try {
    if (s) sessionStorage.setItem("bj-src", s);
    else s = sessionStorage.getItem("bj-src") || "";
  } catch { /* storage blocked */ }
  return s;
}

export function track(name: string, extra: Record<string, string> = {}) {
  if (!ON) return;
  const q = new URLSearchParams({
    n: name,
    s: source() || "-",
    d: matchMedia("(pointer: coarse)").matches ? "m" : "d",
    ...extra,
  });
  try {
    fetch(`/e?${q}`, { keepalive: true, credentials: "omit", cache: "no-store" }).catch(() => {});
  } catch { /* offline */ }
}

// Clicks on [data-track="channel:place"] (e.g. "wa:hero") are counted, and WhatsApp/SMS messages
// get a short source note ("از اینستاگرام") so a message can be matched to the campaign.
export function initTracking(): () => void {
  track("view");
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-track]");
    if (!el) return;
    const [c, p = ""] = (el.dataset.track || "").split(":");
    track("cta", { c, p });
    const note = SOURCES[source()];
    if (note && el instanceof HTMLAnchorElement && !el.dataset.tagged && /^(https:\/\/wa\.me\/|sms:)/.test(el.href)) {
      el.href += encodeURIComponent(`\n(${note})`);
      el.dataset.tagged = "1";
    }
  };
  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
