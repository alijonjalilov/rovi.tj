import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/** Все даты статистики — по времени Душанбе (UTC+5, без перехода на летнее время) */
const TZ_OFFSET_H = 5;
const TZ = "Asia/Dushanbe";
const HOUR = 3600_000;
const DAY = 24 * HOUR;

export const PERIODS = [
  { key: "today", label: "Сегодня" },
  { key: "yesterday", label: "Вчера" },
  { key: "7d", label: "7 дней" },
  { key: "30d", label: "30 дней" },
  { key: "month", label: "Этот месяц" },
  { key: "12m", label: "12 месяцев" },
] as const;
export type PeriodKey = (typeof PERIODS)[number]["key"];
export const isPeriod = (v: string): v is PeriodKey => PERIODS.some((p) => p.key === v);

export type Bucket = "hour" | "day" | "month";
export type Range = { from: Date; to: Date; prevFrom: Date; prevTo: Date; bucket: Bucket };

/** Начало дня по Душанбе для момента t */
function dayStart(t: number) {
  const local = t + TZ_OFFSET_H * HOUR;
  return local - (local % DAY) - TZ_OFFSET_H * HOUR;
}

export function periodRange(key: PeriodKey, now = Date.now()): Range {
  const today = dayStart(now);
  const mk = (from: number, to: number, bucket: Bucket, prevFrom: number) => ({
    from: new Date(from),
    to: new Date(to),
    prevFrom: new Date(prevFrom),
    prevTo: new Date(from),
    bucket,
  });
  switch (key) {
    case "today":
      return mk(today, now, "hour", today - DAY);
    case "yesterday":
      return mk(today - DAY, today, "hour", today - 2 * DAY);
    case "7d":
      return mk(today - 6 * DAY, now, "day", today - 13 * DAY);
    case "30d":
      return mk(today - 29 * DAY, now, "day", today - 59 * DAY);
    case "month": {
      const l = new Date(now + TZ_OFFSET_H * HOUR);
      const from = Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), 1) - TZ_OFFSET_H * HOUR;
      const prev = Date.UTC(l.getUTCFullYear(), l.getUTCMonth() - 1, 1) - TZ_OFFSET_H * HOUR;
      return mk(from, now, "day", prev);
    }
    case "12m": {
      const l = new Date(now + TZ_OFFSET_H * HOUR);
      const from = Date.UTC(l.getUTCFullYear(), l.getUTCMonth() - 11, 1) - TZ_OFFSET_H * HOUR;
      const prev = Date.UTC(l.getUTCFullYear(), l.getUTCMonth() - 23, 1) - TZ_OFFSET_H * HOUR;
      return mk(from, now, "month", prev);
    }
  }
}

/** Подписи всех точек графика (чтобы пустые дни тоже были видны) */
export function bucketKeys(r: Range): string[] {
  const keys: string[] = [];
  const off = TZ_OFFSET_H * HOUR;
  if (r.bucket === "hour") {
    for (let h = 0; h < 24; h++) keys.push(String(h).padStart(2, "0"));
  } else if (r.bucket === "day") {
    for (let t = r.from.getTime(); t < r.to.getTime(); t += DAY) keys.push(new Date(t + off).toISOString().slice(0, 10));
  } else {
    const l = new Date(r.from.getTime() + off);
    for (let i = 0; i < 12; i++) {
      const d = new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth() + i, 1));
      keys.push(d.toISOString().slice(0, 7));
    }
  }
  return keys;
}

const n = (v: unknown) => Number(v ?? 0);
type Row = Record<string, unknown>;

const BUCKET_SQL: Record<Bucket, Prisma.Sql> = {
  hour: Prisma.sql`to_char(("at" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'HH24')`,
  day: Prisma.sql`to_char(("at" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM-DD')`,
  month: Prisma.sql`to_char(("at" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM')`,
};

async function totals(from: Date, to: Date) {
  const [r] = await prisma.$queryRaw<Row[]>`
    SELECT
      count(*) FILTER (WHERE type = 'view') AS views,
      count(DISTINCT visitor) FILTER (WHERE type = 'view') AS visitors,
      count(DISTINCT session) FILTER (WHERE type = 'view') AS visits,
      count(DISTINCT visitor) FILTER (WHERE type = 'view' AND "newVisitor") AS "newVisitors",
      count(DISTINCT visitor) FILTER (WHERE type = 'view' AND path ~ '^(/tg|/en)?/booking') AS "openedForm",
      count(DISTINCT visitor) FILTER (WHERE type = 'form_start') AS "startedForm",
      count(DISTINCT visitor) FILTER (WHERE type = 'booking_sent') AS "sentForm",
      count(*) FILTER (WHERE type = 'click') AS clicks
    FROM "SiteEvent" WHERE "at" >= ${from} AND "at" < ${to}`;
  return {
    views: n(r?.views),
    visitors: n(r?.visitors),
    visits: n(r?.visits),
    newVisitors: n(r?.newVisitors),
    openedForm: n(r?.openedForm),
    startedForm: n(r?.startedForm),
    sentForm: n(r?.sentForm),
    clicks: n(r?.clicks),
  };
}
export type Totals = Awaited<ReturnType<typeof totals>>;

/** Разбивка по полю: сколько разных посетителей (или визитов) на каждое значение */
async function breakdown(
  col: "source" | "device" | "country" | "city" | "lang" | "path" | "ref",
  from: Date,
  to: Date,
  limit = 10,
  count: "visitor" | "session" = "visitor",
) {
  const c = Prisma.raw(`"${col}"`);
  const what = Prisma.raw(`"${count}"`);
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT ${c} AS k, count(DISTINCT ${what}) AS v
    FROM "SiteEvent"
    WHERE type = 'view' AND "at" >= ${from} AND "at" < ${to} AND ${c} IS NOT NULL
    GROUP BY 1 ORDER BY 2 DESC LIMIT ${limit}`;
  return rows.map((r) => ({ key: String(r.k), value: n(r.v) }));
}

export type Item = { key: string; value: number };

export async function loadStats(r: Range) {
  const now = new Date();
  const bucket = BUCKET_SQL[r.bucket];
  const homePath = Prisma.sql`path IN ('/', '/tg', '/en')`;

  const [
    cur,
    prev,
    series,
    online,
    sources,
    devices,
    countries,
    cities,
    langs,
    pages,
    refs,
    clicks,
    stageRows,
    homeVisits,
    bookingSources,
    bookingsAll,
    bookingsByType,
    bookingsByCity,
    deposits,
    bookingMonths,
  ] = await Promise.all([
    totals(r.from, r.to),
    totals(r.prevFrom, r.prevTo),
    prisma.$queryRaw<Row[]>`
      SELECT ${bucket} AS k,
        count(DISTINCT visitor) FILTER (WHERE type = 'view') AS v,
        count(*) FILTER (WHERE type = 'view') AS pv
      FROM "SiteEvent" WHERE "at" >= ${r.from} AND "at" < ${r.to}
      GROUP BY 1`,
    prisma.$queryRaw<Row[]>`
      SELECT count(DISTINCT visitor) AS v FROM "SiteEvent"
      WHERE "at" >= ${new Date(now.getTime() - 5 * 60_000)}`,
    breakdown("source", r.from, r.to, 12, "session"),
    breakdown("device", r.from, r.to),
    breakdown("country", r.from, r.to, 12),
    breakdown("city", r.from, r.to, 12),
    breakdown("lang", r.from, r.to),
    prisma.$queryRaw<Row[]>`
      SELECT path AS k, count(*) AS pv, count(DISTINCT visitor) AS v
      FROM "SiteEvent" WHERE type = 'view' AND "at" >= ${r.from} AND "at" < ${r.to}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 15`,
    prisma.$queryRaw<Row[]>`
      SELECT ref AS k, count(DISTINCT session) AS v
      FROM "SiteEvent" WHERE type = 'view' AND source = 'other' AND ref IS NOT NULL
        AND "at" >= ${r.from} AND "at" < ${r.to}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
    prisma.$queryRaw<Row[]>`
      SELECT value AS k, count(*) AS v, count(DISTINCT visitor) AS u
      FROM "SiteEvent" WHERE type = 'click' AND "at" >= ${r.from} AND "at" < ${r.to}
      GROUP BY 1 ORDER BY 2 DESC`,
    prisma.$queryRaw<Row[]>`
      SELECT m AS k, count(*) AS v FROM (
        SELECT session, max(value::int) AS m FROM "SiteEvent"
        WHERE type = 'stage' AND value ~ '^[0-9]+$' AND "at" >= ${r.from} AND "at" < ${r.to}
        GROUP BY session
      ) s GROUP BY m`,
    prisma.$queryRaw<Row[]>`
      SELECT count(DISTINCT session) AS v FROM "SiteEvent"
      WHERE type = 'view' AND ${homePath} AND "at" >= ${r.from} AND "at" < ${r.to}`,
    prisma.$queryRaw<Row[]>`
      SELECT coalesce(v.source, 'direct') AS k, count(DISTINCT b.session) AS v
      FROM "SiteEvent" b
      LEFT JOIN LATERAL (
        SELECT source FROM "SiteEvent" s WHERE s.session = b.session AND s.type = 'view' ORDER BY s."at" LIMIT 1
      ) v ON true
      WHERE b.type = 'booking_sent' AND b."at" >= ${r.from} AND b."at" < ${r.to}
      GROUP BY 1 ORDER BY 2 DESC`,
    prisma.booking.count({ where: { deletedAt: null, createdAt: { gte: r.from, lt: r.to } } }),
    prisma.booking.groupBy({
      by: ["eventType"],
      where: { deletedAt: null, createdAt: { gte: r.from, lt: r.to } },
      _count: { _all: true },
    }),
    prisma.booking.groupBy({
      by: ["city"],
      where: { deletedAt: null, createdAt: { gte: r.from, lt: r.to } },
      _count: { _all: true },
    }),
    prisma.booking.findMany({
      where: {
        deletedAt: null,
        OR: [
          { depositPaidAt: { gte: r.from, lt: r.to } },
          { depositRefundedAt: { gte: r.from, lt: r.to } },
        ],
      },
      select: { depositAmount: true, depositState: true, depositPaidAt: true, depositRefundedAt: true },
    }),
    prisma.$queryRaw<Row[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM') AS k, count(*) AS v
      FROM "Booking" WHERE "deletedAt" IS NULL
        AND "createdAt" >= ${new Date(periodRange("12m").from)}
      GROUP BY 1`,
  ]);

  // График: все точки, включая пустые
  const byKey = new Map<string, { v: number; pv: number }>(series.map((s: Row) => [String(s.k), { v: n(s.v), pv: n(s.pv) }]));
  const chart = bucketKeys(r).map((k) => ({ key: k, visitors: byKey.get(k)?.v ?? 0, views: byKey.get(k)?.pv ?? 0 }));

  // Глубина просмотра главной: сколько визитов дошли хотя бы до слайда k
  const maxBy = new Map<number, number>(stageRows.map((s: Row) => [n(s.k), n(s.v)]));
  const homeTotal = n(homeVisits[0]?.v);
  const depth = [0, 1, 2, 3, 4, 5, 6].map((k) => {
    if (k === 0) return homeTotal;
    let sum = 0;
    for (const [m, v] of maxBy) if (m >= k) sum += v;
    return Math.min(sum, homeTotal || sum);
  });

  const paid = deposits.filter((d) => d.depositPaidAt && d.depositPaidAt >= r.from && d.depositPaidAt < r.to);
  const refunded = deposits.filter(
    (d) => d.depositRefundedAt && d.depositRefundedAt >= r.from && d.depositRefundedAt < r.to,
  );
  const sum = (xs: typeof deposits) => xs.reduce((a, d) => a + (d.depositAmount ?? 0), 0);

  const monthsKeys = bucketKeys(periodRange("12m"));
  const bm = new Map<string, number>(bookingMonths.map((b: Row) => [String(b.k), n(b.v)]));

  return {
    cur,
    prev,
    chart,
    online: n(online[0]?.v),
    sources,
    devices,
    countries,
    cities,
    langs,
    pages: pages.map((p) => ({ key: String(p.k), views: n(p.pv), visitors: n(p.v) })),
    refs: refs.map((p) => ({ key: String(p.k), value: n(p.v) })),
    clicks: clicks.map((c) => ({ key: String(c.k), value: n(c.v), people: n(c.u) })),
    depth,
    bookingSources: bookingSources.map((b) => ({ key: String(b.k), value: n(b.v) })),
    bookings: {
      total: bookingsAll,
      byType: bookingsByType
        .map((b) => ({ key: b.eventType as string, value: b._count._all }))
        .sort((a, b) => b.value - a.value),
      byCity: bookingsByCity
        .map((b) => ({ key: b.city?.trim() || "Не указан", value: b._count._all }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10),
      months: monthsKeys.map((k) => ({ key: k, value: bm.get(k) ?? 0 })),
    },
    deposits: {
      paidCount: paid.length,
      paidSum: sum(paid),
      refundedCount: refunded.length,
      refundedSum: sum(refunded),
    },
  };
}
export type Stats = Awaited<ReturnType<typeof loadStats>>;
