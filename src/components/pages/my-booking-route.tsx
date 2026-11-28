import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { headers } from "next/headers";
import { clientIp, rateLimit } from "@/lib/rate-limit";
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
        actionUrl={`/api/z/${token}`}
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

/**
 * «Моя заявка». По одному номеру — только дата и депозит (чтобы оплатить);
 * всю заявку — после ввода телефона, указанного при бронировании.
 */
export async function FindBookingRoute({ locale, n }: { locale: Locale; n?: string }) {
  await connection();
  const tr = (s: string, v?: Record<string, string | number>) => t(locale, s, v);
  const num = Number((n ?? "").replace(/\D/g, ""));
  let error: string | null = null;

  if (n !== undefined) {
    const limit = rateLimit(`zview:${clientIp(await headers())}`, 20, 10 * 60 * 1000);
    if (!limit.ok) error = tr("Слишком много попыток. Попробуйте через 10 минут.");
    else if (Number.isInteger(num) && num > 0) {
      const b = await prisma.booking.findFirst({
        where: { number: num, deletedAt: null },
        select: { number: true, status: true, eventDate: true, depositAmount: true, depositState: true, depositPaidAt: true },
      });
      if (b) {
        return (
          <Frame locale={locale}>
            <div>
              <p className="mb-num">{tr("Заявка №{n}", { n: b.number })}</p>
              <h1>{b.eventDate ? formatDate(b.eventDate.toISOString().slice(0, 10), locale) : tr("Моя заявка")}</h1>
            </div>
            <MyBooking
              locale={locale}
              actionUrl={`/api/z/num/${b.number}`}
              number={b.number}
              stage={clientStage(b)}
              amount={b.depositAmount}
              paidAt={b.depositPaidAt ? dushanbeDateTime(b.depositPaidAt, locale) : null}
              depositPhone={DEPOSIT.phone}
              whatsapp={contactLinks.whatsapp}
              pageUrl=""
            />
          </Frame>
        );
      }
    }
    if (!error) error = tr("Заявка с таким номером не найдена. Проверьте номер.");
  }

  return (
    <Frame locale={locale}>
      <div>
        <h1>{tr("Моя заявка")}</h1>
        <p className="mb-help" style={{ marginTop: 10 }}>
          {tr("Введите номер заявки — он есть на экране после отправки и в нашем сообщении.")}
        </p>
      </div>
      <FindBookingForm locale={locale} initial={n ?? ""} error={error} />
      <p className="mb-help">
        {tr("Не помните номер заявки?")}{" "}
        <a href={contactLinks.whatsapp} target="_blank" rel="noopener noreferrer">
          {tr("Напишите в WhatsApp")}
        </a>
      </p>
    </Frame>
  );
}
