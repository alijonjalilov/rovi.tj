import { PLACES } from "@/lib/booking/places";

/**
 * Страна и город посетителя по IP-адресу. Сам IP нигде не сохраняется:
 * он нужен только на мгновение, чтобы спросить сервис ipapi.co (бесплатно до 1000 запросов в день).
 * Ответы кэшируются на сутки. Если сервис недоступен — страна по часовому поясу браузера.
 * Выключить запросы к сервису: переменная Railway GEO_LOOKUP=off.
 */

export type Geo = { country: string | null; city: string | null };

const cache = new Map<string, { at: number; geo: Geo }>();
const DAY = 24 * 60 * 60 * 1000;
let blockedUntil = 0;

/** Часовой пояс → страна (запасной способ) */
const TZ_COUNTRY: Record<string, string> = {
  "Asia/Dushanbe": "TJ",
  "Asia/Tashkent": "UZ",
  "Asia/Samarkand": "UZ",
  "Asia/Bishkek": "KG",
  "Asia/Almaty": "KZ",
  "Asia/Qyzylorda": "KZ",
  "Asia/Kabul": "AF",
  "Europe/Moscow": "RU",
  "Europe/Samara": "RU",
  "Asia/Yekaterinburg": "RU",
  "Asia/Novosibirsk": "RU",
  "Europe/Istanbul": "TR",
  "Asia/Dubai": "AE",
  "Europe/Berlin": "DE",
  "Europe/London": "GB",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Los_Angeles": "US",
};

const CITY_RU: Record<string, string> = {
  ...Object.fromEntries(PLACES.map((p) => [p.en.toLowerCase(), p.ru])),
  khujand: "Худжанд",
  khudzhand: "Худжанд",
  "qurghonteppa": "Бохтар",
  "kurgan-tyube": "Бохтар",
  kulyab: "Куляб",
  moscow: "Москва",
  "saint petersburg": "Санкт-Петербург",
  tashkent: "Ташкент",
  almaty: "Алматы",
  bishkek: "Бишкек",
  istanbul: "Стамбул",
  dubai: "Дубай",
};

let countryNames: Intl.DisplayNames | null = null;
function countryRu(code: string | null): string | null {
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  try {
    countryNames ??= new Intl.DisplayNames(["ru"], { type: "region" });
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

function cityRu(city: unknown): string | null {
  if (typeof city !== "string" || !city.trim()) return null;
  return CITY_RU[city.trim().toLowerCase()] ?? city.trim().slice(0, 60);
}

function isPublicIp(ip: string) {
  if (!ip || ip === "unknown") return false;
  if (ip.includes(":")) return !/^(::1|fc|fd|fe80)/i.test(ip);
  return !/^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip);
}

export async function lookupGeo(ip: string, tz: string): Promise<Geo> {
  const fallback: Geo = { country: countryRu(TZ_COUNTRY[tz] ?? null), city: null };
  if (process.env.GEO_LOOKUP === "off" || !isPublicIp(ip) || Date.now() < blockedUntil) return fallback;

  const hit = cache.get(ip);
  if (hit && Date.now() - hit.at < DAY) return hit.geo;

  try {
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      headers: { "User-Agent": "rovi.tj-stats" },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (res.status === 429) {
      blockedUntil = Date.now() + 60 * 60 * 1000;
      return fallback;
    }
    const j = (await res.json()) as { error?: boolean; country_code?: string; city?: string };
    if (j.error) return fallback;
    const geo: Geo = { country: countryRu(j.country_code ?? null) ?? fallback.country, city: cityRu(j.city) };
    if (cache.size > 5000) cache.clear();
    cache.set(ip, { at: Date.now(), geo });
    return geo;
  } catch {
    return fallback;
  }
}
