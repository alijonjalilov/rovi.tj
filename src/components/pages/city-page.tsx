import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingBand } from "@/components/booking-band";
import { cities, cityTexts, getCity } from "@/content/cities";
import { eventCategories } from "@/content/events";
import { lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";
import { pageMetadata } from "@/lib/seo";

export function cityMetadata(locale: Locale, slug: string): Metadata {
  const c = getCity(slug);
  if (!c) return {};
  const x = cityTexts(c, locale);
  const m = pageMetadata(locale, `/cities/${c.slug}`, { description: x.description });
  return { ...m, title: { absolute: x.title }, openGraph: { ...m.openGraph, title: x.title }, twitter: { ...m.twitter, title: x.title } };
}

/** Страница «Ведущий мероприятий в <городе>» */
export function CityPage({ locale, slug }: { locale: Locale; slug: string }) {
  const c = getCity(slug);
  if (!c) notFound();
  const x = cityTexts(c, locale);
  const tr = (s: string) => t(locale, s);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: x.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <section className="container-site pt-32 pb-12 md:pt-44 md:pb-16">
        <h1 className="t-h1 max-w-4xl">{x.h1}</h1>
        <div className="measure mt-8 space-y-4 text-lg text-ink/80">
          {x.p.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <Link href={lp(locale, "/booking")} className="btn btn-primary mt-10">
          {tr("Забронировать дату")}
        </Link>
      </section>

      <section className="bg-paper-2 py-16 md:py-20">
        <div className="container-site">
          <h2 className="t-h2">{x.formats}</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {eventCategories.map((e) => (
              <li key={e.slug}>
                <Link href={lp(locale, `/events/${e.slug}`)} className="block rounded-2xl bg-white p-5 transition-colors hover:bg-paper">
                  <span className="text-lg font-medium">{tr(e.title)}</span>
                  <span className="mt-1 block text-sm text-muted">{tr(e.short)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="faq-title" className="container-site py-16 md:py-20">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
        <h2 id="faq-title" className="t-h2">
          {tr("Частые вопросы")}
        </h2>
        <div className="mt-6 divide-y divide-line">
          {x.faq.map((f) => (
            <div key={f.q} className="py-5">
              <h3 className="text-lg font-medium">{f.q}</h3>
              <p className="mt-2 text-ink/80">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted">
          {x.others}:{" "}
          {cities
            .filter((o) => o.slug !== c.slug)
            .map((o, i) => (
              <span key={o.slug}>
                {i > 0 && " · "}
                <Link href={lp(locale, `/cities/${o.slug}`)} className="underline-offset-4 hover:underline">
                  {o.name[locale]}
                </Link>
              </span>
            ))}
        </p>
      </section>

      <BookingBand locale={locale} />
    </>
  );
}
