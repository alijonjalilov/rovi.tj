import type { Locale } from "@/i18n/config";

/** Города и районы Таджикистана для подсказок в вопросе «Город». [русский, таджикский, английский] */
type Place = { ru: string; tg: string; en: string; kind: "city" | "district" | "region" };

const C = (ru: string, tg: string, en: string): Place => ({ ru, tg, en, kind: "city" });
const D = (ru: string, tg: string, en: string): Place => ({ ru, tg, en, kind: "district" });

export const PLACES: Place[] = [
  // Города
  C("Душанбе", "Душанбе", "Dushanbe"),
  C("Худжанд", "Хуҷанд", "Khujand"),
  C("Бохтар", "Бохтар", "Bokhtar"),
  C("Куляб", "Кӯлоб", "Kulob"),
  C("Истаравшан", "Истаравшан", "Istaravshan"),
  C("Турсунзаде", "Турсунзода", "Tursunzoda"),
  C("Вахдат", "Ваҳдат", "Vahdat"),
  C("Гиссар", "Ҳисор", "Hisor"),
  C("Пенджикент", "Панҷакент", "Panjakent"),
  C("Канибадам", "Конибодом", "Konibodom"),
  C("Исфара", "Исфара", "Isfara"),
  C("Хорог", "Хоруғ", "Khorog"),
  C("Нурек", "Норак", "Nurek"),
  C("Рогун", "Роғун", "Rogun"),
  C("Бустон", "Бӯстон", "Buston"),
  C("Гулистон", "Гулистон", "Guliston"),
  C("Истиклол", "Истиқлол", "Istiqlol"),
  C("Левакант", "Левакант", "Levakant"),
  // Районы
  D("Рудаки", "Рӯдакӣ", "Rudaki"),
  D("Варзоб", "Варзоб", "Varzob"),
  D("Файзабад", "Файзобод", "Fayzobod"),
  D("Рашт", "Рашт", "Rasht"),
  D("Таджикабад", "Тоҷикобод", "Tojikobod"),
  D("Лахш", "Лахш", "Lakhsh"),
  D("Сангвор", "Сангвор", "Sangvor"),
  D("Нурабад", "Нуробод", "Nurobod"),
  D("Шахринав", "Шаҳринав", "Shahrinav"),
  D("Яван", "Ёвон", "Yovon"),
  D("Хуросон", "Хуросон", "Khuroson"),
  D("Вахш", "Вахш", "Vakhsh"),
  D("Дусти", "Дӯстӣ", "Dusti"),
  D("Джайхун", "Ҷайҳун", "Jayhun"),
  D("Кушониён", "Кушониён", "Kushoniyon"),
  D("Джалолиддини Балхи", "Ҷалолиддини Балхӣ", "Jaloliddini Balkhi"),
  D("Абдурахмони Джоми", "Абдураҳмони Ҷомӣ", "Abdurahmoni Jomi"),
  D("Кубодиён", "Қубодиён", "Qubodiyon"),
  D("Шахритус", "Шаҳритус", "Shahritus"),
  D("Носири Хусрав", "Носири Хусрав", "Nosiri Khusrav"),
  D("Пяндж", "Панҷ", "Panj"),
  D("Хамадони", "Ҳамадонӣ", "Hamadoni"),
  D("Восе", "Восеъ", "Vose"),
  D("Фархор", "Фархор", "Farkhor"),
  D("Темурмалик", "Темурмалик", "Temurmalik"),
  D("Бальджуван", "Балҷувон", "Baljuvon"),
  D("Ховалинг", "Ховалинг", "Khovaling"),
  D("Муминабад", "Мӯъминобод", "Muminobod"),
  D("Шамсиддин Шохин", "Шамсиддин Шоҳин", "Shamsiddin Shohin"),
  D("Дангара", "Данғара", "Danghara"),
  D("Спитамен", "Спитамен", "Spitamen"),
  D("Бободжон Гафуров", "Бобоҷон Ғафуров", "Bobojon Ghafurov"),
  D("Джаббор Расулов", "Ҷаббор Расулов", "Jabbor Rasulov"),
  D("Зафарабад", "Зафаробод", "Zafarobod"),
  D("Матча", "Мастчоҳ", "Mastchoh"),
  D("Горная Матча", "Кӯҳистони Мастчоҳ", "Kuhistoni Mastchoh"),
  D("Деваштич", "Деваштич", "Devashtich"),
  D("Шахристан", "Шаҳристон", "Shahriston"),
  D("Айни", "Айнӣ", "Ayni"),
  D("Ашт", "Ашт", "Asht"),
  D("Ишкашим", "Ишкошим", "Ishkoshim"),
  D("Рошткала", "Роштқалъа", "Roshtqala"),
  D("Шугнан", "Шуғнон", "Shughnon"),
  D("Рушан", "Рӯшон", "Rushon"),
  D("Ванч", "Ванҷ", "Vanj"),
  D("Дарваз", "Дарвоз", "Darvoz"),
  D("Мургаб", "Мурғоб", "Murghob"),
  { ru: "Памир (ГБАО)", tg: "Помир (ВМКБ)", en: "Pamir (GBAO)", kind: "region" },
];

/** Для сравнения: строчные, ё→е, таджикские буквы → близкие русские. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[ҷ]/g, "ч")
    .replace(/[ҳ]/g, "х")
    .replace(/[ӯ]/g, "у")
    .replace(/[ӣ]/g, "и")
    .replace(/[қ]/g, "к")
    .replace(/[ғ]/g, "г")
    .replace(/[ʼ'’`ъ]/g, "")
    .trim();

export const placeName = (p: Place, locale: Locale) => p[locale] ?? p.ru;

export const KIND_LABEL: Record<Place["kind"], string> = { city: "город", district: "район", region: "регион" };

/** Подсказки по первым буквам: сначала совпадение с начала названия, потом с начала любого слова. */
export function suggestPlaces(query: string, locale: Locale, limit = 6): Place[] {
  const q = norm(query);
  if (!q) return [];
  const scored: { p: Place; s: number; i: number }[] = [];
  PLACES.forEach((p, i) => {
    // Ищем по названию на языке сайта; латиницей — по английскому (чтобы «Х» не давало «Гиссар» через «Ҳисор»)
    const latin = /^[a-z]/.test(q);
    const names = (latin ? [p.en] : locale === "en" ? [p.ru] : [p[locale], ...(locale === "tg" ? [p.ru] : [])]).map(norm);
    let s = 0;
    if (names.some((n) => n.startsWith(q))) s = 3;
    else if (names.some((n) => n.split(/[\s()-]+/).some((w) => w.startsWith(q)))) s = 2;
    if (!s) return;
    if (p.kind === "city") s += 0.5;
    scored.push({ p, s, i });
  });
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  // Если уже введено точное название — не мешаем подсказками
  const exact = scored.some((x) => [x.p.ru, x.p.tg, x.p.en].some((n) => norm(n) === q));
  return exact ? [] : scored.slice(0, limit).map((x) => x.p);
}
