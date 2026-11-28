import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientStage, depositState, dushanbeDateTime } from "@/lib/deposit";
import { EVENT_TYPE_BY_KEY } from "@/lib/booking/event-types";
import { sendTelegramText } from "@/lib/notifications/telegram";
import { siteUrl } from "@/lib/site";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

const TOKEN_RE = /^[0-9a-f-]{36}$/i;

async function load(token: string) {
  if (!TOKEN_RE.test(token)) return null;
  return prisma.booking.findFirst({
    where: { publicToken: token, deletedAt: null },
    select: { id: true, number: true, status: true, eventType: true, clientName: true, depositAmount: true, depositState: true },
  });
}

/** Короткий статус заявки — для полосы «Ваша заявка» на главной. */
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const b = await load(token);
  if (!b) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, number: b.number, stage: clientStage(b) });
}

/** Клиент отмечает, что перевёл депозит. */
export async function POST(request: Request, { params }: Ctx) {
  const { token } = await params;
  const limit = rateLimit(`z:${clientIp(request.headers)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false }, { status: 429 });

  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  if (body?.action !== "sent") return NextResponse.json({ ok: false }, { status: 400 });

  const b = await load(token);
  if (!b) return NextResponse.json({ ok: false }, { status: 404 });
  if (depositState(b.depositState) !== "REQUESTED") return NextResponse.json({ ok: true, stage: clientStage(b) });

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

  return NextResponse.json({ ok: true, stage: "checking" });
}
