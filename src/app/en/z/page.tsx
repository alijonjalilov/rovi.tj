import type { Metadata } from "next";
import { FindBookingRoute } from "@/components/pages/my-booking-route";
import { ensureContent } from "@/lib/content/store";
import { t } from "@/i18n/t";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: t("en", "Моя заявка"), robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ n?: string | string[] }> };

export default async function FindBookingPage({ searchParams }: Props) {
  await ensureContent();
  const sp = await searchParams;
  const n = Array.isArray(sp.n) ? sp.n[0] : sp.n;
  return <FindBookingRoute locale="en" n={n} />;
}
