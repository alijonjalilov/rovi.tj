import { prisma } from "@/lib/db";
import { depositState, dushanbeDateTime } from "@/lib/deposit";
import { EVENT_TYPE_BY_KEY } from "@/lib/booking/event-types";
import { sendTelegramText } from "@/lib/notifications/telegram";
import { siteUrl } from "@/lib/site";

type B = { id: string; number: number; eventType: string; clientName: string; depositAmount: number | null; depositState: string | null };

/** Клиент нажал «Да, перевёл(а)»: меняем этап и сообщаем в Telegram. */
export async function markClientSent(b: B): Promise<boolean> {
  if (depositState(b.depositState) !== "REQUESTED") return false;
  const now = new Date();
  await prisma.booking.update({ where: { id: b.id }, data: { depositState: "CLIENT_SENT", depositSentAt: now } });
  const { date, time } = dushanbeDateTime(now);
  await sendTelegramText(
    [
      `💰 Клиент отметил перевод депозита`,
      `Заявка №${b.number} — ${EVENT_TYPE_BY_KEY[b.eventType as keyof typeof EVENT_TYPE_BY_KEY]?.label ?? ""}`,
      `${b.clientName}: ${b.depositAmount ?? "?"} сомони, ${date} в ${time}`,
      `Проверьте поступление в Алифе или Душанбе Сити и нажмите «Депозит получен»:`,
      `${siteUrl()}/admin/bookings/${b.id}`,
    ].join("\n"),
  ).catch((e) => console.error("[deposit] telegram:", e));
  return true;
}

export const DEPOSIT_SELECT = {
  id: true,
  number: true,
  status: true,
  eventType: true,
  clientName: true,
  depositAmount: true,
  depositState: true,
} as const;
