import { contactLinks, site } from "@/content/site";
import { LOCALES, LOCALE_LABELS, lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";
import { STAGE_CSS } from "./stage-css";
import { RoviWord } from "@/components/rovi-word";

const HOST_NAME: Record<string, string> = { ru: "Субхон Джалилов", tg: "Субҳон Ҷалилов", en: "Subhon Jalilov" };

/** Страница «Сайт закрыт» в стиле дизайна «Сцена с микрофоном»: микрофон выключен, контакты под рукой. */
const CSS = `
.mt{position:relative;min-height:100svh;overflow:hidden;display:flex;flex-direction:column}
.mt .halo{position:absolute;right:8%;top:50%;width:min(90vh,70vw);aspect-ratio:1;transform:translate(25%,-50%);background:radial-gradient(closest-side,rgba(255,255,255,.06),rgba(255,255,255,.015) 55%,transparent);pointer-events:none}
.mt .mic{position:absolute;right:16%;top:50%;height:84vh;width:auto;transform:translate(50%,-50%) rotate(-16deg);filter:brightness(.5) saturate(.6);pointer-events:none;user-select:none}
.mt .top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px max(4vw,14px)}
.mt .brand{display:inline-flex;align-items:center;gap:14px;min-height:44px;white-space:nowrap;font:800 18px var(--font-unbounded),var(--f-head);letter-spacing:.04em;color:var(--ink);text-decoration:none}
.mt .brand-t{opacity:.4}
.mt .brand-n{letter-spacing:.02em;color:#fff}
.stage-root[data-locale="tg"] .mt .brand-n{font-family:var(--f-head)}
.mt .langs{display:flex;gap:4px;margin:0;padding:0;list-style:none}
.mt .langs a{display:grid;place-items:center;min-width:44px;height:44px;padding:0 10px;border-radius:999px;color:var(--mute);text-decoration:none;font:600 14px var(--f-body);border:1px solid transparent}
.mt .langs a:hover{color:var(--ink)}
.mt .langs a[aria-current]{color:var(--ink);border-color:var(--line)}
.mt main{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;justify-content:center;padding:40px max(7vw,20px) 64px;max-width:min(900px,64vw)}
.mt .status{display:inline-flex;align-items:center;gap:10px;align-self:flex-start;padding:8px 14px;border-radius:999px;border:1px solid var(--line);color:var(--silver);font:600 14px var(--f-body)}
.mt .status i{width:8px;height:8px;border-radius:50%;background:#e5484d;box-shadow:0 0 0 4px rgba(229,72,77,.18)}
.mt h1{margin-top:26px;font-size:clamp(34px,4.6vw,68px)}
.mt main p{margin-top:22px;color:var(--mute);font-size:18px;max-width:32em}
.mt .btns{display:flex;flex-wrap:wrap;gap:10px;margin:36px 0 0;padding:0;list-style:none}
@media (prefers-reduced-motion:no-preference){.mt .status i{animation:mtblink 2.4s ease-in-out infinite}}
@keyframes mtblink{50%{opacity:.35}}
@media (max-width:760px){
 .mt .mic{right:50%;height:70vh;opacity:.35;transform:translate(50%,-50%) rotate(-16deg)}
 .mt .halo{right:50%;transform:translate(50%,-50%)}
 .mt main{max-width:none;padding-top:24px}
 .mt .brand{flex-direction:column;align-items:flex-start;gap:2px}
 .mt .brand-t{font-size:16px}.mt .brand-n{font-size:11px;letter-spacing:.01em}
 .mt main p{font-size:16px}
 .mt .btns .sbtn{flex:1 1 auto;padding:0 16px}
}`;

export function StageMaintenance({ locale, fontVars = "" }: { locale: Locale; fontVars?: string }) {
  const tr = (s: string) => t(locale, s);
  const links = [
    { href: contactLinks.whatsapp, label: "WhatsApp", main: true },
    { href: contactLinks.telegram, label: "Telegram" },
    { href: contactLinks.instagram, label: "Instagram" },
    { href: contactLinks.phone, label: site.contacts.phone },
  ];
  return (
    <div className={`stage-root ${fontVars}`} data-locale={locale}>
      <style>{STAGE_CSS + CSS}</style>
      <div className="mt">
        <div className="halo" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mic" src="/images/stage/mic.webp" alt="" aria-hidden />
        <header className="top">
          <span className="brand">
            <span className="brand-t">
              <RoviWord locale={locale} />
            </span>
            <span className="brand-n">{HOST_NAME[locale] ?? HOST_NAME.ru}</span>
          </span>
          <ul className="langs">
            {LOCALES.map((l) => (
              <li key={l}>
                <a href={lp(l, "/")} lang={LOCALE_LABELS[l].htmlLang} aria-current={l === locale ? "true" : undefined}>
                  {LOCALE_LABELS[l].short}
                </a>
              </li>
            ))}
          </ul>
        </header>
        <main id="main">
          <span className="status">
            <i aria-hidden />
            {tr("Технические работы")}
          </span>
          <h1>{tr("Сайт временно закрыт")}</h1>
          <p>
            {tr("Идут технические работы, скоро всё снова заработает. Чтобы заказать ведущего, позвоните или напишите — я на связи.")}
          </p>
          <ul className="btns">
            {links.map((l) => (
              <li key={l.label} style={{ display: "contents" }}>
                <a
                  className={l.main ? "sbtn" : "sbtn ghost"}
                  href={l.href}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel={l.href.startsWith("http") ? "noopener noreferrer" : undefined}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}
