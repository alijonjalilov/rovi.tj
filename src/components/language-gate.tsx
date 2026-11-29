"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_LABELS, lp, type Locale } from "@/i18n/config";
import { RoviWord } from "@/components/rovi-word";

const KEY = "rovi:lang-chosen-v2"; // новая версия — с 29.11.2026 язык спрашиваем у всех заново, по одному разу

/** Подписи на всех трёх языках сразу — человек ещё не выбрал язык */
const TITLES: { lang: Locale; text: string }[] = [
  { lang: "tg", text: "Забонро интихоб кунед" },
  { lang: "ru", text: "Выберите язык" },
  { lang: "en", text: "Choose your language" },
];

const CSS = `
.lg,.lg *{box-sizing:border-box}
.lg{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.45);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);color:#f5f5f5;font-family:var(--font-golos),var(--font-manrope),system-ui,sans-serif}
.lg-card{width:min(420px,100%);padding:30px 26px 26px;border-radius:26px;background:rgba(14,14,14,.86);border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px rgba(0,0,0,.5)}
.lg-logo{font:800 15px var(--font-unbounded),var(--font-display-face),sans-serif;letter-spacing:.06em;opacity:.45}
.lg-t{margin:18px 0 22px;display:grid;gap:2px}
.lg-t p{margin:0;font-size:15px;color:#9a9a9a;line-height:1.35}
.lg-t p:first-child{font-size:22px;font-weight:700;color:#f5f5f5}
.lg-list{display:grid;gap:10px;margin:0;padding:0;list-style:none}
.lg-list a{display:flex;align-items:center;justify-content:space-between;min-height:58px;padding:0 20px;border-radius:16px;border:1px solid rgba(255,255,255,.16);color:#f5f5f5;text-decoration:none;font-size:18px;font-weight:600;transition:background .15s,border-color .15s}
.lg-list a:hover,.lg-list a:focus-visible{background:#fff;color:#000;border-color:#fff;outline:none}
.lg-list small{font-size:13px;font-weight:700;opacity:.5;letter-spacing:.04em}
@media (max-width:480px){.lg-card{width:min(330px,100%);padding:22px 18px 18px;border-radius:22px}.lg-t{margin:12px 0 16px}.lg-t p{font-size:13px}.lg-t p:first-child{font-size:18px}.lg-list{gap:8px}.lg-list a{min-height:48px;padding:0 16px;font-size:16px;border-radius:14px}}
@media (prefers-reduced-motion:no-preference){.lg{animation:lgIn .35s ease}.lg-card{animation:lgUp .45s cubic-bezier(.22,1,.36,1)}}
@keyframes lgIn{from{opacity:0}}
@keyframes lgUp{from{opacity:0;transform:translateY(14px) scale(.98)}}
`;

/**
 * При первом посещении сайта — окно выбора языка поверх сайта.
 * Спрашиваем один раз на каждом устройстве; не показывается в админке и на странице заявки.
 * Окно появляется только в браузере, поэтому поисковики видят обычную страницу.
 */
export function LanguageGate() {
  const path = usePathname() || "/";
  const [show, setShow] = useState(false);

  // Переключил язык глобусом или в шапке — тоже считаем, что язык выбран
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[lang]");
      const l = a?.getAttribute("lang");
      if (l && (LOCALES as readonly string[]).includes(l)) {
        try {
          localStorage.setItem(KEY, l);
        } catch {
          /* ignore */
        }
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (/^\/(admin|api|z|tg\/z|en\/z)(\/|$)/.test(path)) return;
    try {
      if (localStorage.getItem(KEY)) return;
    } catch {
      return;
    }
    setShow(true);
  }, [path]);

  if (!show) return null;

  // Та же страница на выбранном языке: /events → /tg/events
  const bare = path.replace(/^\/(tg|en)(?=\/|$)/, "") || "/";
  const choose = (l: Locale) => {
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="lg" role="dialog" aria-modal="true" aria-labelledby="lg-title">
      <style>{CSS}</style>
      <div className="lg-card">
        <div className="lg-logo">
          <RoviWord />
        </div>
        <div className="lg-t" id="lg-title">
          {TITLES.map((x) => (
            <p key={x.lang} lang={x.lang}>
              {x.text}
            </p>
          ))}
        </div>
        <ul className="lg-list">
          {LOCALES.map((l) => (
            <li key={l}>
              <a
                href={lp(l, bare)}
                lang={LOCALE_LABELS[l].htmlLang}
                onClick={(e) => {
                  choose(l);
                  // Уже на нужном языке — просто закрываем окно
                  const cur = path.startsWith("/tg") ? "tg" : path.startsWith("/en") ? "en" : "ru";
                  if (cur === l) {
                    e.preventDefault();
                    setShow(false);
                  }
                }}
              >
                {LOCALE_LABELS[l].name}
                <small>{LOCALE_LABELS[l].short}</small>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
