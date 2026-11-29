import type { MetadataRoute } from "next";
import { eventCategories } from "@/content/events";
import { cities } from "@/content/cities";
import { features } from "@/content/site";
import { siteUrl } from "@/lib/site";
import { LOCALE_LABELS, LOCALES, lp } from "@/i18n/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/booking", priority: 0.9 },
    { path: "/about", priority: 0.8 },
    { path: "/events", priority: 0.8 },
    ...(features.portfolio ? [{ path: "/portfolio", priority: 0.7 }] : []),
    ...(features.reviews ? [{ path: "/reviews", priority: 0.6 }] : []),
    { path: "/contacts", priority: 0.7 },
    ...eventCategories.map((c) => ({ path: `/events/${c.slug}`, priority: 0.7 })),
    ...cities.map((c) => ({ path: `/cities/${c.slug}`, priority: 0.6 })),
  ];
  // Каждая страница — на каждом языке, со ссылками на версии на других языках
  return LOCALES.flatMap((locale) =>
    pages.map((p) => ({
      url: `${base}${lp(locale, p.path)}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: locale === "ru" ? p.priority : Math.max(0.1, p.priority - 0.1),
      alternates: {
        languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_LABELS[l].htmlLang, `${base}${lp(l, p.path)}`])),
      },
    })),
  );
}
