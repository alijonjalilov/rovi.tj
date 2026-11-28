import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { DEPOSIT_SELECT, markClientSent } from "@/lib/deposit-server";
import { isDepositVia } from "@/lib/deposit";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ number: string }> };

/** Клиент открыл заявку только по номеру и отмечает, что перевёл депозит. */
export async function POST(request: Request, { params }: Ctx) {
  const limit = rateLimit(`znum:${clientIp(request.headers)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false }, { status: 429 });
  const body = (await request.json().catch(() => null)) as { action?: unknown; via?: unknown } | null;
  if (body?.action !== "sent" || !isDepositVia(body.via)) return NextResponse.json({ ok: false }, { status: 400 });
  const n = Number((await params).number);
  if (!Number.isInteger(n) || n <= 0) return NextResponse.json({ ok: false }, { status: 400 });
  const b = await prisma.booking.findFirst({ where: { number: n, deletedAt: null }, select: DEPOSIT_SELECT });
  if (!b) return NextResponse.json({ ok: false }, { status: 404 });
  await markClientSent(b, body.via);
  return NextResponse.json({ ok: true });
}
