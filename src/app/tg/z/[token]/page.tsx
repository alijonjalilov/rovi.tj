import type { Metadata } from "next";
import { MyBookingRoute } from "@/components/pages/my-booking-route";
import { ensureContent } from "@/lib/content/store";
import { t } from "@/i18n/t";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: t("tg", "Моя заявка"), robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };

export default async function MyBookingPage({ params }: Props) {
  await ensureContent();
  const { token } = await params;
  return <MyBookingRoute locale="tg" token={token} />;
}
