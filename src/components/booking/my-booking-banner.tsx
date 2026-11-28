"use client";

import { useEffect, useState } from "react";
import { lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";
import { STAGE_LABEL, type ClientStage } from "@/lib/deposit";
import { forgetBooking, readMyBookings } from "@/lib/my-bookings";

const CSS = `
.myb{position:fixed;left:max(2vw,12px);bottom:max(2vw,12px);z-index:40;display:flex;align-items:center;gap:4px;max-width:calc(100vw - 24px);padding:6px 6px 6px 16px;border-radius:999px;background:rgba(12,12,12,.92);color:#f5f5f5;border:1px solid rgba(255,255,255,.2);box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font:600 14px/1.3 var(--font-manrope),var(--font-golos),system-ui,sans-serif}
.myb i{flex:none;width:8px;height:8px;border-radius:50%;background:#f0b44c;margin-right:6px}
.myb i.ok{background:#3ccf7a}.myb i.bad{background:#e5484d}
.myb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.myb em{font-style:normal}.myb .myb-short{display:none}
.myb span small{color:#9a9a9a;font-size:13px;font-weight:600}
.myb a{flex:none;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;margin-left:8px;border-radius:999px;background:#fff;color:#000;text-decoration:none;font-weight:700}
.myb button{flex:none;display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:50%;background:none;color:#9a9a9a;cursor:pointer;font-size:18px}
.myb a:focus-visible,.myb button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (max-width:760px){.myb{bottom:12px;max-width:calc(100vw - 136px)}.myb span small,.myb .myb-long{display:none}.myb .myb-short{display:inline}.myb span{flex:none}.myb a{margin-left:6px;padding:0 12px}}
@media (prefers-reduced-motion:no-preference){.myb{animation:mybIn .5s cubic-bezier(.22,1,.36,1)}}
@keyframes mybIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
`;

const HIDE_KEY = "rovi:my-bookings-hidden";

/** Полоса «Ваша заявка №…» на главной — если этот браузер уже отправлял заявку. */
export function MyBookingBanner({ locale }: { locale: Locale }) {
  const [b, setB] = useState<{ token: string; number: number; stage: ClientStage } | null>(null);

  useEffect(() => {
    let off = false;
    const last = readMyBookings()[0];
    if (!last) return;
    try {
      if (sessionStorage.getItem(HIDE_KEY) === last.token) return;
    } catch {
      /* ignore */
    }
    fetch(`/api/z/${last.token}`)
      .then(async (r) => {
        if (r.status === 404) {
          forgetBooking(last.token);
          return;
        }
        const d = (await r.json()) as { ok?: boolean; number?: number; stage?: ClientStage };
        if (!off && d.ok && d.stage) setB({ token: last.token, number: d.number ?? last.number, stage: d.stage });
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  if (!b) return null;
  const tone = b.stage === "paid" ? "ok" : b.stage === "refunded" || b.stage === "rejected" ? "bad" : "";
  return (
    <div className="myb" role="region" aria-label={t(locale, "Ваша заявка")}>
      <style>{CSS}</style>
      <i className={tone} aria-hidden />
      <span>
        <em className="myb-long">{t(locale, "Заявка №{n}", { n: b.number })}</em>
        <em className="myb-short">№{b.number}</em> <small>· {t(locale, STAGE_LABEL[b.stage])}</small>
      </span>
      <a href={lp(locale, `/z/${b.token}`)}>{t(locale, "Открыть")}</a>
      <button
        type="button"
        aria-label={t(locale, "Скрыть")}
        onClick={() => {
          try {
            sessionStorage.setItem(HIDE_KEY, b.token);
          } catch {
            /* ignore */
          }
          setB(null);
        }}
      >
        ×
      </button>
    </div>
  );
}
