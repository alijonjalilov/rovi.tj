import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { depositState } from "@/lib/deposit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const amount = z.coerce.number().int().min(1).max(1_000_000);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), amount }),
  z.object({ action: z.literal("amount"), amount }),
  z.object({ action: z.literal("paid") }),
  z.object({ action: z.literal("notyet") }),
  z.object({ action: z.literal("refund") }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("undo_paid") }),
  z.object({ action: z.literal("undo_refund") }),
]);

/** Депозит по заявке: запросить, изменить сумму, отметить получение, вернуть, отменить запрос. */
export async function POST(request: Request, { params }: Ctx) {
  if (!(await getAdminSession())) return NextResponse.json({ ok: false, message: "Требуется вход" }, { status: 401 });
  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Проверьте сумму" }, { status: 400 });

  const b = await prisma.booking.findUnique({ where: { id }, select: { depositState: true, depositSentAt: true, depositPaidAt: true } });
  if (!b) return NextResponse.json({ ok: false, message: "Заявка не найдена" }, { status: 404 });
  const cur = depositState(b.depositState);
  const now = new Date();
  const d = parsed.data;

  let data: Prisma.BookingUpdateInput;
  switch (d.action) {
    case "request":
      // Дата обсуждена и подтверждена — клиент видит сумму и номер для перевода
      data = {
        status: "CONFIRMED",
        depositAmount: d.amount,
        depositState: "REQUESTED",
        depositRequestedAt: now,
        depositSentAt: null,
        depositVia: null,
        depositPaidAt: null,
        depositRefundedAt: null,
      };
      break;
    case "amount":
      if (cur === "PAID" || cur === "REFUNDED") return NextResponse.json({ ok: false, message: "Депозит уже закрыт" }, { status: 409 });
      data = { depositAmount: d.amount };
      break;
    case "paid":
      if (cur !== "REQUESTED" && cur !== "CLIENT_SENT") return NextResponse.json({ ok: false, message: "Депозит не запрошен" }, { status: 409 });
      data = { depositState: "PAID", depositPaidAt: now };
      break;
    case "notyet":
      if (cur !== "CLIENT_SENT") return NextResponse.json({ ok: false, message: "Нечего отменять" }, { status: 409 });
      data = { depositState: "REQUESTED", depositSentAt: null, depositVia: null };
      break;
    case "refund":
      if (!cur || cur === "REFUNDED") return NextResponse.json({ ok: false, message: "Депозит не запрошен" }, { status: 409 });
      data = { depositState: "REFUNDED", depositRefundedAt: now, status: "REJECTED" };
      break;
    case "undo_paid":
      // Нажали «Депозит получен» по ошибке — возвращаем на предыдущий этап
      if (cur !== "PAID") return NextResponse.json({ ok: false, message: "Депозит не отмечен как полученный" }, { status: 409 });
      data = { depositState: b.depositSentAt ? "CLIENT_SENT" : "REQUESTED", depositPaidAt: null };
      break;
    case "undo_refund":
      // Нажали «возвращён» по ошибке — деньги на самом деле у вас
      if (cur !== "REFUNDED") return NextResponse.json({ ok: false, message: "Депозит не отмечен как возвращённый" }, { status: 409 });
      data = {
        depositState: b.depositPaidAt ? "PAID" : b.depositSentAt ? "CLIENT_SENT" : "REQUESTED",
        depositRefundedAt: null,
        status: "CONFIRMED",
      };
      break;
    case "cancel":
      if (cur === "PAID") return NextResponse.json({ ok: false, message: "Депозит уже получен" }, { status: 409 });
      data = {
        depositAmount: null,
        depositState: null,
        depositRequestedAt: null,
        depositSentAt: null,
        depositVia: null,
        depositPaidAt: null,
        depositRefundedAt: null,
      };
      break;
    default:
      return NextResponse.json({ ok: false }, { status: 400 });
  }

  await prisma.booking.update({ where: { id }, data });
  return NextResponse.json({ ok: true });
}
