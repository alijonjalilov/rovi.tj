import type { Metadata } from "next";
import { FindBookingRoute } from "@/components/pages/my-booking-route";
import { t } from "@/i18n/t";

export const metadata: Metadata = { title: t("tg", "Моя заявка"), robots: { index: false, follow: false } };

export default function FindBookingPage() {
  return <FindBookingRoute locale="tg" />;
}
