import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientStage } from "@/lib/deposit";
import { DEPOSIT_SELECT, markClientSent } from "@/lib/deposit-server";
import { isDepositVia } from "@/lib/deposit";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

const TOKEN_RE = /^[0-9a-f-]{36}$/i;

async function load(token: string) {
  if (!TOKEN_RE.test(token)) return null;
  return prisma.booking.findFirst({ where: { publicToken: token, deletedAt: null }, select: DEPOSIT_SELECT });
}

/** Короткий статус заявки — для полосы «Ваша заявка» на главной. */
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const b = await load(token);
  if (!b) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json(
    { ok: true, number: b.number, stage: clientStage(b), amount: b.depositAmount },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Клиент отмечает, что перевёл депозит. */
export async function POST(request: Request, { params }: Ctx) {
  const { token } = await params;
  const limit = rateLimit(`z:${clientIp(request.headers)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false }, { status: 429 });
  const body = (await request.json().catch(() => null)) as { action?: unknown; via?: unknown } | null;
  if (body?.action !== "sent" || !isDepositVia(body.via)) return NextResponse.json({ ok: false }, { status: 400 });
  const b = await load(token);
  if (!b) return NextResponse.json({ ok: false }, { status: 404 });
  await markClientSent(b, body.via);
  return NextResponse.json({ ok: true });
}
