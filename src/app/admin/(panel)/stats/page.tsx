import Link from "next/link";
import { cn } from "@/lib/utils";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { StatsChart } from "@/components/admin/stats-chart";
import { EVENT_TYPE_BY_KEY } from "@/lib/booking/event-types";
import { getCity } from "@/content/cities";
import { getEventCategory } from "@/content/events";
import { PERIODS, isPeriod, loadStats, periodRange, type Item, type PeriodKey, type Totals } from "@/lib/analytics/stats";

export const dynamic = "force-dynamic";
export const metadata = { title: "Статистика" };

const SOURCE: Record<string, string> = {
  direct: "Прямой заход (ссылка, закладка, мессенджер)",
  google: "Google",
  yandex: "Яндекс",
  bing: "Bing",
  instagram: "Instagram",
  facebook: "Facebook",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  tiktok: "TikTok",
  other: "Другие сайты",
};
const DEVICE: Record<string, string> = { phone: "Телефон", computer: "Компьютер", tablet: "Планшет" };
const LANG: Record<string, string> = { tg: "Таджикский", ru: "Русский", en: "Английский" };
const CLICK: Record<string, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  phone: "Звонок по телефону",
  instagram: "Instagram",
  email: "Почта",
};
const SCENES = [
  "Открыли главную",
  "Больше, чем микрофон",
  "Один вечер в цифрах",
  "Форматы мероприятий",
  "Спасибо за доверие",
  "Как мы будем работать",
  "Финал — «Ваш вечер — следующий»",
];

/** Понятное название страницы по адресу */
function pageName(path: string) {
  const m = path.match(/^\/(tg|en)(?=\/|$)/);
  const lang = m ? m[1] : "ru";
  const p = path.slice(m ? m[0].length : 0) || "/";
  const suffix = lang === "ru" ? "" : lang === "tg" ? " · тадж." : " · англ.";
  let name = p;
  if (p === "/") name = "Главная";
  else if (p === "/booking" || p.startsWith("/booking/")) name = "Форма заявки";
  else if (p === "/z" || p.startsWith("/z/")) name = "Страница заявки клиента";
  else if (p === "/events") name = "Мероприятия";
  else if (p.startsWith("/events/")) name = getEventCategory(p.split("/")[2])?.title ?? p;
  else if (p.startsWith("/cities/")) name = `Город: ${getCity(p.split("/")[2])?.name.ru ?? p}`;
  else
    name =
      { "/about": "Обо мне", "/portfolio": "Портфолио", "/reviews": "Отзывы", "/contacts": "Контакты" }[p] ?? p;
  return name + suffix;
}

const fmt = (v: number) => v.toLocaleString("ru-RU");
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "—");

function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev) return <span className="text-sm text-muted">нет данных за прошлый период</span>;
  const d = Math.round(((cur - prev) / prev) * 100);
  const up = d >= 0;
  return (
    <span className={cn("text-sm", up ? "text-success" : "text-danger")}>
      {up ? "▲" : "▼"} {up ? "+" : ""}
      {d}% <span className="text-muted">к прошлому периоду</span>
    </span>
  );
}

function Card({ title, note, children, className }: { title: string; note?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-white p-5 md:p-6", className)}>
      <h2 className="font-display text-lg font-normal">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Empty() {
  return <p className="text-sm text-muted">Пока нет данных за этот период.</p>;
}

/** Список с полосками: название, число и доля */
function Bars({ items, names, unit }: { items: Item[]; names?: Record<string, string> | ((k: string) => string); unit?: string }) {
  if (!items.length) return <Empty />;
  const total = items.reduce((a, i) => a + i.value, 0);
  const max = Math.max(...items.map((i) => i.value));
  const nm = (k: string) => (typeof names === "function" ? names(k) : (names?.[k] ?? k));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{nm(i.key)}</span>
            <span className="shrink-0 tabular-nums">
              {fmt(i.value)}
              {unit ? ` ${unit}` : ""} <span className="text-muted">· {pct(i.value, total)}</span>
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-paper-2">
            <div className="h-full rounded-full bg-brass" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Воронка: от посетителя до оплаченного депозита */
function Funnel({ steps, base = "от посетителей" }: { steps: { label: string; value: number }[]; base?: string }) {
  const first = steps[0]?.value || 0;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>
              <span className="text-muted">{i + 1}.</span> {s.label}
            </span>
            <span className="shrink-0 tabular-nums">
              <b className="font-medium">{fmt(s.value)}</b>{" "}
              {i > 0 && (
                <span className="text-muted">
                  · {pct(s.value, first)}<span className="hidden sm:inline"> {base}</span>
                </span>
              )}
            </span>
          </div>
          <div className="mt-1 h-3 rounded bg-paper-2">
            <div className="h-full rounded bg-velvet-2" style={{ width: first ? `${Math.max(s.value ? 1 : 0, (s.value / first) * 100)}%` : 0 }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function Kpi({ label, value, cur, prev, hint }: { label: string; value: string; cur?: number; prev?: number; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-5">
      <span className="block text-sm text-muted">{label}</span>
      <span className="mt-2 block font-display text-3xl font-light tabular-nums">{value}</span>
      <span className="mt-1 block">{cur !== undefined && prev !== undefined ? <Delta cur={cur} prev={prev} /> : <span className="text-sm text-muted">{hint}</span>}</span>
    </div>
  );
}

const conv = (t: Totals) => (t.visitors ? t.sentForm / t.visitors : 0);

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams;
  const period: PeriodKey = isPeriod(sp.p ?? "") ? (sp.p as PeriodKey) : "7d";
  const range = periodRange(period);

  let s: Awaited<ReturnType<typeof loadStats>>;
  try {
    s = await loadStats(range);
  } catch (e) {
    console.error("stats", e);
    return (
      <div role="alert" className="rounded-3xl border border-danger/30 bg-white p-8">
        <h1 className="font-display text-2xl font-light">Статистика пока недоступна</h1>
        <p className="mt-3 text-muted">Не удалось прочитать данные. Подробности — в логах сервера.</p>
      </div>
    );
  }

  const { cur, prev } = s;
  const typeName = (k: string) => EVENT_TYPE_BY_KEY[k as keyof typeof EVENT_TYPE_BY_KEY]?.short ?? k;
  const depthItems = s.depth.map((v, i) => ({ label: SCENES[i], value: v }));

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-light tracking-tight">Статистика сайта</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-success align-middle" aria-hidden />
            Сейчас на сайте: <b className="font-medium text-ink">{s.online}</b> · время — Душанбе · ваши посещения не считаются
          </p>
        </div>
        <nav aria-label="Период" className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <Link
              key={p.key}
              href={`/admin/stats?p=${p.key}`}
              aria-current={p.key === period ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm transition-colors",
                p.key === period ? "bg-velvet text-paper" : "bg-white text-muted hover:text-ink",
              )}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </div>

      <section aria-label="Главное" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Посетители" value={fmt(cur.visitors)} cur={cur.visitors} prev={prev.visitors} />
        <Kpi label="Просмотры страниц" value={fmt(cur.views)} cur={cur.views} prev={prev.views} />
        <Kpi label="Заявки с сайта" value={fmt(s.bookings.total)} hint={`отправили форму: ${fmt(cur.sentForm)} чел.`} />
        <Kpi
          label="Конверсия в заявку"
          value={cur.visitors ? `${(conv(cur) * 100).toFixed(1)}%` : "—"}
          hint={cur.visitors ? `из ${fmt(cur.visitors)} посетителей ${fmt(cur.sentForm)} оставили заявку` : "посетители → заявка"}
        />
      </section>

      <Card
        title={range.bucket === "hour" ? "Посетители по часам" : range.bucket === "day" ? "Посетители по дням" : "Посетители по месяцам"}
        note={`Новых посетителей: ${fmt(cur.newVisitors)} · вернувшихся: ${fmt(Math.max(0, cur.visitors - cur.newVisitors))} · визитов: ${fmt(cur.visits)}`}
      >
        <StatsChart points={s.chart} bucket={range.bucket} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Путь к заявке" note="Сколько людей дошли до каждого шага">
          <Funnel
            steps={[
              { label: "Зашли на сайт", value: cur.visitors },
              { label: "Открыли форму заявки", value: cur.openedForm },
              { label: "Начали заполнять", value: cur.startedForm },
              { label: "Отправили заявку", value: cur.sentForm },
              { label: "Оплатили депозит", value: s.deposits.paidCount },
            ]}
          />
        </Card>
        <Card title="Откуда приходят" note="Визиты по источнику">
          <Bars items={s.sources} names={SOURCE} />
          {s.refs.length > 0 && (
            <p className="mt-4 text-sm text-muted">
              Другие сайты: {s.refs.map((r) => `${r.key} (${r.value})`).join(", ")}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Страны">
          <Bars items={s.countries} />
        </Card>
        <Card title="Города" note="Определяется примерно, по интернет-адресу">
          <Bars items={s.cities} />
        </Card>
        <div className="space-y-6">
          <Card title="Устройства">
            <Bars items={s.devices} names={DEVICE} />
          </Card>
          <Card title="Язык сайта">
            <Bars items={s.langs} names={LANG} />
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Популярные страницы">
          {s.pages.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="pb-2 font-normal">Страница</th>
                  <th className="pb-2 text-right font-normal">Просмотры</th>
                  <th className="pb-2 text-right font-normal">Посетители</th>
                </tr>
              </thead>
              <tbody>
                {s.pages.map((p) => (
                  <tr key={p.key} className="border-t border-line">
                    <td className="py-2 pr-3">{pageName(p.key)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(p.views)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(p.visitors)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty />
          )}
        </Card>
        <Card title="Главная: до какого слайда смотрят" note="Сколько визитов дошли хотя бы до этого слайда">
          {s.depth[0] ? <Funnel steps={depthItems} base="от открывших главную" /> : <Empty />}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Нажатия на контакты" note="Сколько раз нажали кнопку">
          <Bars items={s.clicks} names={CLICK} unit="раз" />
        </Card>
        <Card title="Откуда пришли те, кто оставил заявку">
          <Bars items={s.bookingSources} names={SOURCE} />
        </Card>
        <Card title="Депозиты за период">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Получено</dt>
              <dd className="tabular-nums">
                <b className="font-display text-2xl font-light">{fmt(s.deposits.paidSum)}</b> сомони · {s.deposits.paidCount} шт.
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Возвращено</dt>
              <dd className="tabular-nums">
                {fmt(s.deposits.refundedSum)} сомони · {s.deposits.refundedCount} шт.
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Заявки по форматам">
          <Bars items={s.bookings.byType} names={typeName} />
        </Card>
        <Card title="Заявки по городам">
          <Bars items={s.bookings.byCity} />
        </Card>
        <Card title="Заявки по месяцам" note="Последние 12 месяцев">
          <StatsChart points={s.bookings.months.map((m) => ({ key: m.key, visitors: m.value, views: m.value }))} bucket="month" kind="bookings" height={140} />
        </Card>
      </div>

      <p className="text-sm text-muted">
        Счётчик работает без cookies и не хранит IP-адреса. Учитываются посещения с {new Date("2026-12-02").toLocaleDateString("ru-RU")}.
      </p>
    </div>
  );
}
