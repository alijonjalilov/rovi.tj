import type { Locale } from "@/i18n/config";

/**
 * Логотип с клином-ударением над I / И.
 * Английская версия — ROVI.TJ; русская и таджикская — РОВИ.TJ
 * (на таджикском клин работает как чёрточка буквы Ӣ — «ровӣ»).
 * Правый край клина вертикальный и стоит ровно над правым краем буквы.
 */
export function RoviWord({ locale }: { locale?: Locale }) {
  const cyr = locale === "ru" || locale === "tg";
  return (
    <span className="rovi-w" lang={cyr ? locale : "en"}>
      {cyr ? "РОВ" : "ROV"}
      <span className="rovi-i">
        {cyr ? "И" : "I"}
        <svg viewBox="0 0 92 32" aria-hidden="true" focusable="false">
          <path d="M0 29 L92 0 L92 24Z" />
        </svg>
      </span>
      .TJ
    </span>
  );
}
