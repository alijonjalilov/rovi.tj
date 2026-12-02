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

/** Счётчик посещений: просмотр каждой страницы и нажатия на мессенджеры и телефон */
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
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
