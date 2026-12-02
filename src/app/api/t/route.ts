import { after } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { lookupGeo } from "@/lib/analytics/geo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = new Set(["view", "click", "form_start", "booking_sent", "stage", "ping"]);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp\/|telegrambot|python|curl|wget/i;
const ID = /^[a-z0-9]{6,40}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

function deviceOf(ua: string) {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "phone";
  return "computer";
}

const none = () => new Response(null, { status: 204 });

/** Приём событий счётчика посещений. Отвечает сразу, запись — после ответа. */
export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return none();

  const ip = clientIp(request.headers);
  if (!rateLimit(`t:${ip}`, 300, 10 * 60 * 1000).ok) return none();

  const raw = (await request.text().catch(() => "")).slice(0, 2000);
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw);
  } catch {
    return none();
  }
  const type = str(b.type, 20);
  const vid = str(b.vid, 40);
  const sid = str(b.sid, 40);
  if (!type || !TYPES.has(type) || !vid || !ID.test(vid) || !sid || !ID.test(sid)) return none();
  const path = str(b.path, 200) ?? "/";
  if (path.startsWith("/admin") || path.startsWith("/api")) return none();
  // Администратор сайта в статистику не попадает
  if (await getAdminSession()) return none();

  const lang = str(b.lang, 5);
  const tz = str(b.tz, 60) ?? "";

  after(async () => {
    const geo = await lookupGeo(ip, tz);
    await prisma.siteEvent
      .create({
        data: {
          type,
          visitor: vid,
          session: sid,
          path,
          value: str(b.value, 40),
          source: str(b.source, 20),
          ref: str(b.ref, 80),
          device: deviceOf(ua),
          country: geo.country,
          city: geo.city,
          lang: lang && ["ru", "tg", "en"].includes(lang) ? lang : null,
          newVisitor: b.isNew === true && type === "view",
        },
      })
      .catch(() => {});
    // Отметки «ещё на сайте» нужны только для «Сейчас на сайте» — старше двух суток удаляем
    if (type === "ping" && Math.random() < 0.01) {
      await prisma.siteEvent
        .deleteMany({ where: { type: "ping", at: { lt: new Date(Date.now() - 2 * 24 * 3600_000) } } })
        .catch(() => {});
    }
  });

  return none();
}
