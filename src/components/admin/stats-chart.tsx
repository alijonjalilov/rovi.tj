"use client";

import { useState } from "react";
import type { Bucket } from "@/lib/analytics/stats";

const MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

function label(key: string, bucket: Bucket, long = false) {
  if (bucket === "hour") return long ? `${key}:00–${key}:59` : key;
  if (bucket === "month") {
    const [y, m] = key.split("-");
    return long ? `${MONTHS[+m - 1]} ${y}` : MONTHS[+m - 1];
  }
  const [, m, d] = key.split("-");
  return long ? `${+d} ${MONTHS[+m - 1]}` : String(+d);
}

/** Столбики: посетители за каждый час / день / месяц. Наведите или нажмите — подробности. */
export function StatsChart({
  points,
  bucket,
  kind = "visits",
  height = 200,
}: {
  points: { key: string; visitors: number; views: number }[];
  bucket: Bucket;
  /** visits — посетители и просмотры; bookings — число заявок */
  kind?: "visits" | "bookings";
  height?: number;
}) {
  const tip = (p: { visitors: number; views: number }) =>
    kind === "bookings" ? `${p.visitors} заявок` : `${p.visitors} посетителей · ${p.views} просмотров`;
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.visitors));
  // Ровная шкала: 1, 2, 5, 10, 20, 50 …
  const step = [1, 2, 5].flatMap((s) => [s, s * 10, s * 100, s * 1000]).sort((a, b) => a - b).find((s) => max / s <= 4) ?? 1000;
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const every = points.length > 16 ? Math.ceil(points.length / 10) : points.length > 8 && kind === "bookings" ? 2 : 1;
  const h = hover !== null ? points[hover] : null;

  return (
    <div className="relative">
      <div className="mb-2 h-6 text-sm text-muted" aria-live="polite">
        {h ? (
          <>
            <b className="font-medium text-ink">{label(h.key, bucket, true)}</b>: {tip(h)}
          </>
        ) : (
          "Наведите на столбик, чтобы увидеть цифры"
        )}
      </div>
      <div className="flex gap-2">
        <div className="relative w-8 shrink-0 text-right text-xs tabular-nums text-muted" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>
              {t}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height }}>
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
            <div className="absolute inset-0 flex items-end" onMouseLeave={() => setHover(null)}>
              {points.map((p, i) => (
                <button
                  key={p.key}
                  type="button"
                  className="group flex h-full flex-1 items-end justify-center px-[1px] focus-visible:outline-none"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => setHover(i)}
                  aria-label={`${label(p.key, bucket, true)}: ${tip(p)}`}
                >
                  <span
                    className={`block w-full max-w-7 rounded-t-[4px] transition-colors ${hover === i ? "bg-brass-deep" : "bg-velvet-2 group-focus-visible:bg-brass-deep"}`}
                    style={{ height: p.visitors ? `max(3px, ${(p.visitors / top) * 100}%)` : 0 }}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1.5 flex text-xs text-muted">
            {points.map((p, i) => (
              <span key={p.key} className="flex-1 text-center tabular-nums">
                {i % every === 0 ? label(p.key, bucket) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
