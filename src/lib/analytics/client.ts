/**
 * Счётчик посещений сайта (работает в браузере).
 * Ничего личного: случайный номер браузера в localStorage, без cookies и без IP.
 * Посещения администратора не считаются: после входа в /admin этот браузер помечается.
 */

const VID = "rovi:vid";
const SID = "rovi:sid";
const SRC = "rovi:src";
const REF = "rovi:ref";
const OFF = "rovi:no-track";

export type TrackType = "view" | "click" | "form_start" | "booking_sent" | "stage" | "ping";

function rand() {
  try {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

function store(s: Storage | undefined, k: string, v?: string) {
  try {
    if (!s) return null;
    if (v !== undefined) s.setItem(k, v);
    return s.getItem(k);
  } catch {
    return null;
  }
}

/** Откуда пришёл человек: по метке utm_source, приложению или сайту-источнику */
function detectSource(): { source: string; ref: string } {
  const q = new URLSearchParams(location.search);
  const utm = (q.get("utm_source") || "").toLowerCase().trim();
  const ua = navigator.userAgent;
  let host = "";
  try {
    host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "").toLowerCase() : "";
  } catch {
    host = "";
  }
  if (host === location.hostname.replace(/^www\./, "")) host = "";
  const s = `${utm} ${host}`;
  const pick = (): string => {
    if (/google\./.test(s) || utm === "google") return "google";
    if (/yandex\.|(^| )ya\.ru/.test(s) || utm === "yandex") return "yandex";
    if (/bing\./.test(s)) return "bing";
    if (/instagram/.test(s) || /Instagram/.test(ua)) return "instagram";
    if (/facebook|fb\.com|(^| )fb( |$)/.test(s) || /FBAN|FBAV/.test(ua)) return "facebook";
    if (/t\.me|telegram/.test(s)) return "telegram";
    if (/whatsapp|wa\.me/.test(s)) return "whatsapp";
    if (/youtube|youtu\.be/.test(s)) return "youtube";
    if (/tiktok/.test(s)) return "tiktok";
    if (host || utm) return "other";
    return "direct";
  };
  return { source: pick(), ref: host || utm };
}

/** Убираем из адреса личные части (ссылка на заявку клиента) */
function cleanPath(p: string) {
  return p.replace(/\/z\/[^/]+$/, "/z/…").slice(0, 200) || "/";
}

export function track(type: TrackType, value?: string | number) {
  if (typeof window === "undefined") return;
  const path = location.pathname;
  if (path.startsWith("/admin")) {
    store(localStorage, OFF, "1");
    return;
  }
  if (store(localStorage, OFF) || navigator.webdriver) return;

  let vid = store(localStorage, VID);
  let isNew = false;
  if (!vid) {
    vid = rand();
    isNew = !!store(localStorage, VID, vid);
  }
  let sid = store(sessionStorage, SID);
  let source = store(sessionStorage, SRC);
  let ref = store(sessionStorage, REF);
  if (!sid || !source) {
    const d = detectSource();
    sid = store(sessionStorage, SID, rand()) || rand();
    source = d.source;
    ref = d.ref;
    store(sessionStorage, SRC, source);
    store(sessionStorage, REF, ref);
  }

  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {}

  const body = JSON.stringify({
    type,
    value: value === undefined ? undefined : String(value).slice(0, 40),
    path: cleanPath(path),
    vid,
    sid,
    source,
    ref: ref || undefined,
    isNew,
    tz,
    lang: document.documentElement.lang,
  });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon("/api/t", new Blob([body], { type: "text/plain" }))) return;
  } catch {}
  fetch("/api/t", { method: "POST", body, keepalive: true }).catch(() => {});
}
