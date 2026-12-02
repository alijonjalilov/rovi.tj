import { prisma } from "@/lib/db";

/** Посетитель считается «на сайте», если его вкладка отозвалась за последние 90 секунд */
const ONLINE_MS = 90_000;

export type LiveVisitor = {
  visitor: string;
  path: string;
  city: string | null;
  country: string | null;
  device: string | null;
  lang: string | null;
  source: string | null;
  since: string;
  last: string;
};
export type LiveEvent = {
  id: string;
  type: string;
  value: string | null;
  path: string;
  city: string | null;
  device: string | null;
  source: string | null;
  at: string;
};
export type LiveData = { now: string; online: number; visitors: LiveVisitor[]; events: LiveEvent[] };

type Row = Record<string, unknown>;
const s = (v: unknown) => (v == null ? null : String(v));
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString());

export async function loadLive(): Promise<LiveData> {
  const now = new Date();
  const since = new Date(now.getTime() - ONLINE_MS);
  const [visitors, events] = await Promise.all([
    // Для каждого посетителя онлайн: последняя открытая страница и начало визита
    prisma.$queryRaw<Row[]>`
      SELECT DISTINCT ON (e.visitor)
        e.visitor, e.session, e.city, e.country, e.device, e.lang, e.source,
        (SELECT p.path FROM "SiteEvent" p WHERE p.session = e.session AND p.type = 'view' ORDER BY p."at" DESC LIMIT 1) AS path,
        (SELECT min(f."at") FROM "SiteEvent" f WHERE f.session = e.session) AS since,
        e."at" AS last
      FROM "SiteEvent" e
      WHERE e."at" >= ${since}
      ORDER BY e.visitor, e."at" DESC
      LIMIT 50`,
    prisma.siteEvent.findMany({
      where: { type: { in: ["view", "click", "form_start", "booking_sent"] } },
      orderBy: { at: "desc" },
      take: 12,
      select: { id: true, type: true, value: true, path: true, city: true, device: true, source: true, at: true },
    }),
  ]);
  const list = visitors
    .map((v: Row) => ({
      visitor: String(v.visitor),
      path: s(v.path) ?? "/",
      city: s(v.city),
      country: s(v.country),
      device: s(v.device),
      lang: s(v.lang),
      source: s(v.source),
      since: iso(v.since),
      last: iso(v.last),
    }))
    .sort((a: LiveVisitor, b: LiveVisitor) => a.since.localeCompare(b.since));
  return {
    now: now.toISOString(),
    online: list.length,
    visitors: list,
    events: events.map((e: { id: bigint | number; type: string; value: string | null; path: string; city: string | null; device: string | null; source: string | null; at: Date }) => ({
      id: String(e.id),
      type: e.type,
      value: e.value,
      path: e.path,
      city: e.city,
      device: e.device,
      source: e.source,
      at: e.at.toISOString(),
    })),
  };
}
