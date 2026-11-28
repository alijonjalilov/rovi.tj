import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { phoneKey } from "@/lib/deposit";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Поиск своей заявки по номеру заявки и телефону. Возвращает ссылку только при совпадении обоих. */
export async function POST(request: Request) {
  const limit = rateLimit(`zfind:${clientIp(request.headers)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "limit" }, { status: 429 });

  const body = (await request.json().catch(() => null)) as { number?: unknown; phone?: unknown } | null;
  const number = Number(String(body?.number ?? "").replace(/\D/g, ""));
  const phone = phoneKey(String(body?.phone ?? ""));
  if (!Number.isInteger(number) || number <= 0 || phone.length < 9) {
    return NextResponse.json({ ok: false, reason: "input" }, { status: 400 });
  }

  const b = await prisma.booking.findFirst({
    where: { number, deletedAt: null },
    select: { publicToken: true, phone: true, whatsapp: true, extraPhones: true },
  });
  const phones = b ? [b.phone, b.whatsapp ?? "", ...b.extraPhones].map(phoneKey).filter(Boolean) : [];
  if (!b || !phones.includes(phone)) return NextResponse.json({ ok: false, reason: "notfound" }, { status: 404 });
  return NextResponse.json({ ok: true, token: b.publicToken });
}
