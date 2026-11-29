import type { Locale } from "@/i18n/config";

/**
 * Города, куда ведущий выезжает: страницы /cities/<slug> на трёх языках.
 * Тексты — честные и короткие: выезд из Душанбе, языки, как бронировать.
 */
type L = Record<Locale, string>;
export interface City {
  slug: string;
  name: L;
  /** «в Худжанде» / «дар Хуҷанд» / «in Khujand» */
  inCity: L;
  /** «в Худжанд» / «ба Хуҷанд» / «to Khujand» */
  toCity: L;
}

const city = (slug: string, ru: [string, string, string], tg: string, en: string): City => ({
  slug,
  name: { ru: ru[0], tg, en },
  inCity: { ru: `в ${ru[1]}`, tg: `дар ${tg}`, en: `in ${en}` },
  toCity: { ru: `в ${ru[2]}`, tg: `ба ${tg}`, en: `to ${en}` },
});

export const cities: City[] = [
  city("khujand", ["Худжанд", "Худжанде", "Худжанд"], "Хуҷанд", "Khujand"),
  city("bokhtar", ["Бохтар", "Бохтаре", "Бохтар"], "Бохтар", "Bokhtar"),
  city("kulob", ["Куляб", "Кулябе", "Куляб"], "Кӯлоб", "Kulob"),
  city("tursunzoda", ["Турсунзаде", "Турсунзаде", "Турсунзаде"], "Турсунзода", "Tursunzoda"),
  city("vahdat", ["Вахдат", "Вахдате", "Вахдат"], "Ваҳдат", "Vahdat"),
  city("hisor", ["Гиссар", "Гиссаре", "Гиссар"], "Ҳисор", "Hisor"),
];

export const getCity = (slug: string) => cities.find((c) => c.slug === slug);

/** Тексты страницы города на нужном языке */
export function cityTexts(c: City, locale: Locale) {
  const i = c.inCity[locale];
  const to = c.toCity[locale];
  if (locale === "tg")
    return {
      title: `Барандаи чорабиниҳо ${i} — Субҳон Ҷалилов | Ровӣ`,
      description: `Барандаи тӯй, конфронс ва шабнишиниҳои корпоративӣ ${i}. Аз Душанбе меоям, бо забони тоҷикӣ мегузаронам, барандаи дуюм бо забони русӣ — бо дархост.`,
      h1: `Барандаи чорабиниҳо ${i}`,
      p: [
        `Ман дар Душанбе зиндагӣ ва кор мекунам ва ${to} барои тӯйҳо, шабнишиниҳои корпоративӣ, конфронсҳо ва идҳои оилавӣ меравам. Омодагӣ ҳамон тавр аст, ки дар пойтахт: тамос мегирем, ҷузъиётро муҳокима мекунем, ман сенарияро тартиб медиҳам ва барвақт меоям, то майдон ва садоро санҷам.`,
        `Бо забони тоҷикӣ мегузаронам; агар лозим бошад, барандаи дуюмро бо забони русӣ илова мекунем. Шартҳои сафар ва нарх аз сана ва формат вобаста аст — дар сомона дархост гузоред, дар давоми як рӯз ҷавоб медиҳам.`,
      ],
      formats: "Форматҳо",
      faq: [
        { q: `Шумо воқеан ${to} меоед?`, a: `Бале. Ман ${to} ва ба ҳар шаҳри Тоҷикистон меравам. Роҳ ва ҷузъиётро баъди дархост муҳокима мекунем.` },
        { q: `Чӣ тавр барандаро ${i} банд кардан мумкин аст?`, a: "Дар сомона дархост гузоред: формат, сана ва шаҳрро интихоб кунед. Ман бо шумо тамос мегирам, то ҷузъиётро муҳокима кунем." },
      ],
      others: "Дигар шаҳрҳо",
    };
  if (locale === "en")
    return {
      title: `Event Host ${i} — Subhon Jalilov | Rovi`,
      description: `Host for weddings, conferences and corporate events ${i}. I travel from Dushanbe and host in Tajik, with a second host in Russian on request.`,
      h1: `Event host ${i}`,
      p: [
        `I live and work in Dushanbe and travel ${to} for weddings, corporate events, conferences and family celebrations. The preparation is the same as in the capital: we talk through the details, I put together the scenario and arrive early to check the venue and sound.`,
        "I host in Tajik; if needed, we'll add a second host in Russian. Travel terms and price depend on the date and format — leave a request on the site and I'll reply within a day.",
      ],
      formats: "Formats",
      faq: [
        { q: `Do you really travel ${to}?`, a: `Yes. I travel ${to} and to any city in Tajikistan. We'll discuss travel and details after your request.` },
        { q: `How do I book a host ${i}?`, a: "Leave a request on the site: choose the format, date and city. I'll get in touch to discuss the details." },
      ],
      others: "Other cities",
    };
  return {
    title: `Ведущий мероприятий ${i} — Субхон Джалилов | Rovi`,
    description: `Ведущий свадеб, конференций и корпоративов ${i}. Выезжаю из Душанбе, веду на таджикском, второй ведущий на русском — по запросу.`,
    h1: `Ведущий мероприятий ${i}`,
    p: [
      `Я живу и работаю в Душанбе и выезжаю ${to} на свадьбы, корпоративы, конференции и семейные праздники. Подготовка такая же, как в столице: созваниваемся, обсуждаем детали, я собираю сценарий и приезжаю заранее, чтобы проверить площадку и звук.`,
      "Веду на таджикском языке; если нужно, добавим второго ведущего на русском. Условия выезда и стоимость зависят от даты и формата — оставьте заявку на сайте, и я отвечу в течение дня.",
    ],
    formats: "Форматы",
    faq: [
      { q: `Вы действительно приезжаете ${to}?`, a: `Да. Я выезжаю ${to} и в любой город Таджикистана. Дорогу и детали обсудим после заявки.` },
      { q: `Как забронировать ведущего ${i}?`, a: "Оставьте заявку на сайте: выберите формат, дату и город. Я свяжусь с вами, чтобы обсудить детали." },
    ],
    others: "Другие города",
  };
}
