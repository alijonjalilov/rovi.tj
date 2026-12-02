"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveData, LiveEvent } from "@/lib/analytics/live";
import { CLICK, DEVICE, SOURCE, pageName } from "@/lib/analytics/labels";
import { cn } from "@/lib/utils";

const POLL_MS = 5000;

const srcShort = (s: string | null) =>
  !s || s === "direct" ? "прямой заход" : s === "other" ? "с другого сайта" : `из ${SOURCE[s] ?? s}`;

function minutes(fromIso: string, nowMs: number) {
  const m = Math.max(0, Math.floor((nowMs - Date.parse(fromIso)) / 60000));
  if (m < 1) return "меньше минуты";
  if (m < 60) return `${m} мин`;
  return `${Math.floor(m / 60)} ч ${m % 60} мин`;
}

function ago(iso: string, nowMs: number) {
  const s = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 1000));
  if (s < 45) return "только что";
  if (s < 3600) return `${Math.round(s / 60)} мин назад`;
  return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dushanbe" });
}

function eventText(e: LiveEvent) {
  switch (e.type) {
    case "view":
      return `Открыта страница «${pageName(e.path)}»`;
    case "click":
      return `Нажали: ${CLICK[e.value ?? ""] ?? e.value}`;
    case "form_start":
      return "Начали заполнять заявку";
    case "booking_sent":
      return `Отправлена заявка${e.value ? ` №${e.value}` : ""}`;
    default:
      return e.type;
  }
}

/** «Сейчас на сайте»: обновляется каждые 5 секунд, пока страница открыта */
export function LiveBlock({ initial }: { initial: LiveData }) {
  const [data, setData] = useState(initial);
  const [nowMs, setNowMs] = useState(() => Date.parse(initial.now));
  const [offline, setOffline] = useState(false);
  const seen = useRef(new Set(initial.events.map((e) => e.id)));
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/admin/live", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const d = (await res.json()) as LiveData;
        if (stop) return;
        const nw = new Set(d.events.filter((e) => !seen.current.has(e.id)).map((e) => e.id));
        d.events.forEach((e) => seen.current.add(e.id));
        setFresh(nw);
        setData(d);
        setNowMs(Date.now());
        setOffline(false);
      } catch {
        if (!stop) setOffline(true);
      }
    };
    const t = setInterval(load, POLL_MS);
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    document.addEventListener("visibilitychange", load);
    return () => {
      stop = true;
      clearInterval(t);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  return (
    <section aria-label="Сейчас на сайте" className="rounded-2xl bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-normal">
          <span className="relative inline-flex h-2.5 w-2.5" aria-hidden>
            <span className={cn("absolute inset-0 rounded-full", data.online ? "animate-ping bg-success/60 motion-reduce:animate-none" : "")} />
            <span className={cn("relative h-2.5 w-2.5 rounded-full", data.online ? "bg-success" : "bg-line")} />
          </span>
          Сейчас на сайте:
          <b className="font-display text-2xl font-light tabular-nums" aria-live="polite">
            {data.online}
          </b>
        </h2>
        <span className={cn("text-sm", offline ? "text-danger" : "text-muted")}>
          {offline ? "Нет связи с сервером — пробую снова…" : "Обновляется каждые 5 секунд"}
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <h3 className="mb-2 text-sm text-muted">Кто на сайте</h3>
          {data.visitors.length ? (
            <ul className="divide-y divide-line">
              {data.visitors.map((v) => (
                <li key={v.visitor} className="py-2.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      Смотрит: <b className="font-medium">{pageName(v.path)}</b>
                    </span>
                    <span className="shrink-0 tabular-nums text-muted">{minutes(v.since, nowMs)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {[v.city ?? v.country ?? "Место неизвестно", DEVICE[v.device ?? ""]?.toLowerCase(), srcShort(v.source)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Сейчас на сайте никого нет.</p>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm text-muted">Только что</h3>
          {data.events.length ? (
            <ul className="divide-y divide-line">
              {data.events.map((e) => (
                <li
                  key={e.id}
                  className={cn(
                    "-mx-2 rounded-lg px-2 py-2.5 transition-colors duration-[2000ms]",
                    fresh.has(e.id) ? "bg-brass/15" : "bg-transparent",
                  )}
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className={cn("min-w-0", e.type === "booking_sent" && "font-medium text-success")}>{eventText(e)}</span>
                    <span className="shrink-0 tabular-nums text-muted">{ago(e.at, nowMs)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {[e.city, DEVICE[e.device ?? ""]?.toLowerCase(), srcShort(e.source)].filter(Boolean).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Пока нет действий.</p>
          )}
        </div>
      </div>
    </section>
  );
}
