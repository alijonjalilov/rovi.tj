"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/analytics/client";

/** Какой контакт нажали: по адресу ссылки */
function contactOf(href: string): string | null {
  if (/wa\.me|whatsapp/i.test(href)) return "whatsapp";
  if (/t\.me\/|telegram/i.test(href)) return "telegram";
  if (href.startsWith("tel:")) return "phone";
  if (/instagram\.com/i.test(href)) return "instagram";
  if (href.startsWith("mailto:")) return "email";
  return null;
}

/** Счётчик посещений: просмотр каждой страницы, нажатия на мессенджеры и телефон, отметка «ещё на сайте» */
export function SiteAnalytics() {
  const path = usePathname();

  useEffect(() => {
    track("view");
  }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      const v = a ? contactOf(a.getAttribute("href") || "") : null;
      if (v) track("click", v);
    };
    document.addEventListener("click", onClick, true);
    // «Я ещё на сайте»: раз в 30 секунд, пока вкладка на экране — для блока «Сейчас на сайте»
    const ping = () => {
      if (document.visibilityState === "visible") track("ping");
    };
    const timer = setInterval(ping, 30_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", ping);
      clearInterval(timer);
    };
  }, []);

  return null;
}
