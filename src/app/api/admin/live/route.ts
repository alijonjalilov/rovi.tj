import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { loadLive } from "@/lib/analytics/live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** «Сейчас на сайте» для панели: кто онлайн и последние действия */
export async function GET() {
  if (!(await getAdminSession())) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const data = await loadLive();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
