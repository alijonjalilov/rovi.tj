import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { Photo } from "@/components/photo";
import { SectionHeading } from "@/components/section";
import { YouTubeEmbed } from "@/components/youtube-embed";
import { BookingBand } from "@/components/booking-band";
import { getEventCategory } from "@/content/events";
import { lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";
import { pageMetadata } from "@/lib/seo";
import { getFaq } from "@/content/faq";
import { site } from "@/content/site";

export function eventMetadata(locale: Locale, slug: string): Metadata {
  const c = getEventCategory(slug);
  if (!c) return {};
  return pageMetadata(locale, `/events/${c.slug}`, { title: t(locale, c.title), description: t(locale, c.short) });
}

export function EventPage({ locale, slug }: { locale: Locale; slug: string }) {
  const tr = (s: string) => t(locale, s);
  const c = getEventCategory(slug);
  if (!c) notFound();

  // Пустые заглушки фото и видео не показываем — блок появится, когда добавите материалы в events.ts
  const videos = c.youtube;
  const mainPhoto = c.photos[0] ?? site.photos.hero; // пока нет фото формата — портрет ведущего
  const gallery = c.photos.slice(1);
  const hasMedia = videos.length > 0 || gallery.length > 0;
  const faq = getFaq(c.slug, locale);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <section className="container-site pt-32 pb-16 md:pt-44 md:pb-24">
        <nav aria-label={tr("Навигация по разделу")} className="mb-8 text-sm text-muted">
          <Link href={lp(locale, "/events")} className="hover:text-ink">
            {tr("Мероприятия")}
          </Link>
          <span aria-hidden> / </span>
          <span aria-current="page">{tr(c.title)}</span>
        </nav>
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-end md:gap-16">
          <div>
            <h1 className="t-h1">{tr(c.title)}</h1>
            <p className="t-lead measure mt-6">{tr(c.intro)}</p>
            <Link href={lp(locale, `/booking?type=${c.bookingType}`)} className="btn btn-primary mt-8">
              {tr("Забронировать дату")}
            </Link>
          </div>
          <Photo
            src={mainPhoto}
            alt={t(locale, "Площадка: {title}, Душанбе", { title: tr(c.title) })}
            placeholder={t(locale, "Главное фото: {title}", { title: tr(c.title).toLowerCase() })}
            locale={locale}
            priority
            sizes="(min-width: 768px) 45vw, 100vw"
            className="aspect-[4/5] rounded-3xl"
          />
        </div>
      </section>

      <section className="bg-paper-2 py-20 md:py-28">
        <div className="container-site grid gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <h2 className="t-h2">{tr("Что входит в работу")}</h2>
            <ul className="mt-8 space-y-4">
              {c.includes.map((item) => (
                <li key={item} className="flex gap-3 text-lg">
                  <Check aria-hidden className="mt-1 size-5 shrink-0 text-brass-deep" />
                  <span>{tr(item)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="t-h2">{tr("Как идёт подготовка")}</h2>
            <ol className="mt-8 space-y-6">
              {c.process.map((p, i) => (
                <li key={p.title} className="grid grid-cols-[2rem_1fr] gap-3">
                  <span className="font-display text-brass-deep" aria-hidden>
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-medium">{tr(p.title)}</h3>
                    <p className="mt-1 text-muted">{tr(p.text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {hasMedia && (
      <section className="container-site py-20 md:py-28">
        <SectionHeading title={tr("Фото и видео")} />
        <div className="grid gap-5 md:grid-cols-2">
          {videos.map((v, i) => (
            <YouTubeEmbed key={i} url={v} title={t(locale, "{title}: видео {n}", { title: tr(c.title), n: i + 1 })} locale={locale} />
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          {gallery.map((src, i) => (
            <Photo
              key={i}
              src={src}
              alt={t(locale, "{title}, фото {n}", { title: tr(c.title), n: i + 2 })}
              placeholder={tr("Место для фото")}
              locale={locale}
              sizes="(min-width: 768px) 33vw, 50vw"
              className="aspect-[4/3] rounded-2xl"
            />
          ))}
        </div>
      </section>
      )}

      {c.seo && (
        <section aria-labelledby="seo-title" className="container-site pt-20 md:pt-28">
          <h2 id="seo-title" className="t-h2 max-w-3xl">
            {tr(c.seo.h)}
          </h2>
          <div className="measure mt-6 space-y-4 text-lg text-ink/80">
            {c.seo.p.map((x) => (
              <p key={x.slice(0, 24)}>{tr(x)}</p>
            ))}
          </div>
        </section>
      )}

      {faq.length > 0 && (
        <section aria-labelledby="faq-title" className="container-site py-20 md:py-28">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
          <h2 id="faq-title" className="t-h2">
            {tr("Частые вопросы")}
          </h2>
          <div className="mt-10 divide-y divide-line border-y border-line">
            {faq.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium">
                  <h3 className="text-lg font-medium">{f.q}</h3>
                  <span aria-hidden className="text-2xl text-brass-deep transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="measure mt-3 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <BookingBand locale={locale} />
    </>
  );
}
