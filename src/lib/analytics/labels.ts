import { getCity } from "@/content/cities";
import { getEventCategory } from "@/content/events";

/** Подписи для статистики: источники, устройства, языки, контакты, страницы */
export const SOURCE: Record<string, string> = {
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
export const DEVICE: Record<string, string> = { phone: "Телефон", computer: "Компьютер", tablet: "Планшет" };
export const LANG: Record<string, string> = { tg: "Таджикский", ru: "Русский", en: "Английский" };
export const CLICK: Record<string, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  phone: "Звонок по телефону",
  instagram: "Instagram",
  email: "Почта",
};
/** Понятное название страницы по адресу */
export function pageName(path: string) {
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

