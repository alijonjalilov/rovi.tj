import { site } from "@/content/site";
import { lp, type Locale } from "@/i18n/config";

/** Куда клиенты переводят депозит. */
export const DEPOSIT = {
  phone: site.contacts.phone,
  bank: "Алиф или Душанбе Сити",
} as const;

/**
 * Этапы депозита:
 * null — дата ещё не подтверждена, депозит не запрошен;
 * REQUESTED — вы подтвердили дату и вписали сумму, клиент должен перевести;
 * CLIENT_SENT — клиент отметил «Я перевёл»;
 * PAID — вы подтвердили, что деньги пришли;
 * REFUNDED — депозит возвращён (например, дата оказалась занята).
 */
export const DEPOSIT_STATES = ["REQUESTED", "CLIENT_SENT", "PAID", "REFUNDED"] as const;
export type DepositState = (typeof DEPOSIT_STATES)[number];

export function depositState(v: string | null | undefined): DepositState | null {
  return (DEPOSIT_STATES as readonly string[]).includes(v ?? "") ? (v as DepositState) : null;
}

/** Путь личной страницы заявки. */
export const bookingPagePath = (locale: Locale, token: string) => lp(locale, `/z/${token}`);

const INTL: Record<Locale, string> = { ru: "ru-RU", tg: "ru-RU", en: "en-GB" };

/** Дата и время по Душанбе: «28.11.2026», «23:10». */
export function dushanbeDateTime(d: Date, locale: Locale = "ru") {
  const date = new Intl.DateTimeFormat(INTL[locale], { timeZone: "Asia/Dushanbe", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Dushanbe", hour: "2-digit", minute: "2-digit" }).format(d);
  return { date, time };
}

/** Только цифры телефона, последние 9 (номер без кода страны) — для сравнения. */
export const phoneKey = (p: string) => p.replace(/\D/g, "").slice(-9);

/** Этап заявки, как его видит клиент. */
export type ClientStage = "waiting" | "pay" | "checking" | "paid" | "refunded" | "rejected";

export function clientStage(b: { status: string; depositState: string | null }): ClientStage {
  const d = depositState(b.depositState);
  if (d === "REFUNDED") return "refunded";
  if (d === "PAID") return "paid";
  if (d === "CLIENT_SENT") return "checking";
  if (d === "REQUESTED") return "pay";
  if (b.status === "REJECTED") return "rejected";
  return "waiting";
}

/** Короткие названия этапов (переводятся через t()). */
export const STAGE_LABEL: Record<ClientStage, string> = {
  waiting: "Ждём подтверждения",
  pay: "Внесите депозит",
  checking: "Проверяем ваш перевод",
  paid: "Депозит оплачен",
  refunded: "Депозит возвращён",
  rejected: "Заявка отклонена",
};

/** Номер для ссылки wa.me: только цифры, с кодом Таджикистана, если его нет. */
export function waDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.length === 9 ? `992${d}` : d;
}

/**
 * Случайный номер заявки: 4 цифры (1000–9999), чтобы соседнюю заявку нельзя было угадать, прибавив единицу.
 * Если четырёхзначные почти закончились — 5 цифр.
 */
export function randomBookingNumber(attempt: number): number {
  const digits = attempt < 25 ? 4 : 5;
  const min = 10 ** (digits - 1);
  return min + Math.floor(Math.random() * (9 * min));
}

/** Куда клиент перевёл депозит. */
export const DEPOSIT_VIA = { alif: "Алиф", dc: "Душанбе Сити" } as const;
export type DepositVia = keyof typeof DEPOSIT_VIA;
export const isDepositVia = (v: unknown): v is DepositVia => v === "alif" || v === "dc";
