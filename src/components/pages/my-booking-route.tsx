import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";
import { contactLinks } from "@/content/site";
import { siteUrl } from "@/lib/site";
import { EVENT_TYPE_BY_KEY } from "@/lib/booking/event-types";
import { formatDate } from "@/lib/booking/engine";
import { DEPOSIT, bookingPagePath, clientStage, dushanbeDateTime } from "@/lib/deposit";
import { stageFontVars } from "@/components/stage/fonts";
import { MY_BOOKING_CSS } from "@/components/booking/my-booking-css";
import { MyBooking } from "@/components/booking/my-booking";
import { FindBookingForm } from "@/components/booking/find-booking";

const HOST_NAME: Record<string, string> = { ru: "Субхон Джалилов", tg: "Субҳон Ҷалилов", en: "Subhon Jalilov" };

function Frame({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <div className={`mb ${stageFontVars}`} data-locale={locale}>
      <style>{MY_BOOKING_CSS}</style>
      <header className="mb-top">
        <Link className="mb-logo" href={lp(locale, "/")}>
          <span>ROVI.TJ</span>
          <span>{HOST_NAME[locale] ?? HOST_NAME.ru}</span>
        </Link>
      </header>
      <main id="main" className="mb-main">
        {children}
      </main>
    </div>
  );
}

/** Личная страница заявки клиента: статус и депозит. */
export async function MyBookingRoute({ locale, token }: { locale: Locale; token: string }) {
  await connection();
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const b = await prisma.booking.findFirst({
    where: { publicToken: token, deletedAt: null },
    select: {
      number: true,
      status: true,
      eventType: true,
      eventDate: true,
      eventTime: true,
      city: true,
      guests: true,
      depositAmount: true,
      depositState: true,
      depositPaidAt: true,
    },
  });
  if (!b) notFound();
  const tr = (s: string, v?: Record<string, string | number>) => t(locale, s, v);
  const type = EVENT_TYPE_BY_KEY[b.eventType as keyof typeof EVENT_TYPE_BY_KEY];
  const facts = [
    { label: tr("Дата"), value: b.eventDate ? formatDate(b.eventDate.toISOString().slice(0, 10), locale) : null },
    { label: tr("Время"), value: b.eventTime },
    { label: tr("Город"), value: b.city },
    { label: tr("Гостей"), value: b.guests },
  ].filter((f) => f.value);

  return (
    <Frame locale={locale}>
      <div>
        <p className="mb-num">{tr("Заявка №{n}", { n: b.number })}</p>
        <h1>{type ? tr(type.label) : tr("Заявка")}</h1>
      </div>
      {facts.length > 0 && (
        <dl className="mb-facts">
          {facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <MyBooking
        locale={locale}
        token={token}
        number={b.number}
        stage={clientStage(b)}
        amount={b.depositAmount}
        paidAt={b.depositPaidAt ? dushanbeDateTime(b.depositPaidAt, locale) : null}
        depositPhone={DEPOSIT.phone}
        whatsapp={contactLinks.whatsapp}
        pageUrl={`${siteUrl()}${bookingPagePath(locale, token)}`}
      />
    </Frame>
  );
}

/** «Моя заявка»: найти заявку по номеру и телефону. */
export function FindBookingRoute({ locale }: { locale: Locale }) {
  const tr = (s: string) => t(locale, s);
  return (
    <Frame locale={locale}>
      <div>
        <h1>{tr("Моя заявка")}</h1>
        <p className="mb-help" style={{ marginTop: 10 }}>
          {tr("Введите номер заявки и телефон, который вы указали при бронировании.")}
        </p>
      </div>
      <FindBookingForm locale={locale} />
      <p className="mb-help">
        {tr("Не помните номер заявки?")}{" "}
        <a href={contactLinks.whatsapp} target="_blank" rel="noopener noreferrer">
          {tr("Напишите в WhatsApp")}
        </a>
      </p>
    </Frame>
  );
}
