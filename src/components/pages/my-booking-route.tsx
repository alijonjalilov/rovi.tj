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
import { buildSummary, formatDate, type SummaryItem } from "@/lib/booking/engine";
import type { Answers } from "@/lib/booking/types";
import { DEPOSIT, bookingPagePath, clientStage, dushanbeDateTime } from "@/lib/deposit";
import { stageFontVars } from "@/components/stage/fonts";
import { MY_BOOKING_CSS } from "@/components/booking/my-booking-css";
import { MyBooking } from "@/components/booking/my-booking";
import { FindBookingForm } from "@/components/booking/find-booking";
import { RoviWord } from "@/components/rovi-word";

const HOST_NAME: Record<string, string> = { ru: "Субхон Джалилов", tg: "Субҳон Ҷалилов", en: "Subhon Jalilov" };

function Frame({ locale, children, wide = false }: { locale: Locale; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mb ${stageFontVars}`} data-locale={locale}>
      <style>{MY_BOOKING_CSS}</style>
      <header className="mb-top">
        <Link className="mb-logo" href={lp(locale, "/")}>
          <span>
            <RoviWord locale={locale} />
          </span>
          <span>{HOST_NAME[locale] ?? HOST_NAME.ru}</span>
        </Link>
      </header>
      <main id="main" className={wide ? "mb-main mb-wide" : "mb-main"}>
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
      answers: true,
      clientName: true,
      phone: true,
      extraPhones: true,
      whatsapp: true,
      comment: true,
      depositAmount: true,
      depositState: true,
      depositPaidAt: true,
    },
  });
  if (!b) notFound();
  const tr = (s: string, v?: Record<string, string | number>) => t(locale, s, v);
  const type = EVENT_TYPE_BY_KEY[b.eventType as keyof typeof EVENT_TYPE_BY_KEY];
  // Все ответы анкеты — на языке страницы (только для просмотра)
  const raw = (b.answers as { raw?: unknown } | null)?.raw;
  let summary: SummaryItem[] = [];
  try {
    summary = raw && typeof raw === "object" && type ? buildSummary(type.key, raw as Answers, locale) : [];
  } catch {
    summary = [];
  }
  const contacts = [
    { label: tr("Имя"), value: b.clientName },
    { label: tr("Телефон"), value: [b.phone, ...b.extraPhones].join(", ") },
    { label: "WhatsApp", value: b.whatsapp && b.whatsapp !== b.phone ? b.whatsapp : null },
    { label: tr("Комментарий"), value: b.comment },
  ].filter((f) => f.value);

  return (
    <Frame locale={locale} wide>
      <div className="mb-cols">
        <div className="mb-col-l">
          <div>
            <p className="mb-num">{tr("Заявка №{n}", { n: b.number })}</p>
            <h1>{type ? tr(type.label) : tr("Заявка")}</h1>
            {b.eventDate && <p className="mb-date">{formatDate(b.eventDate.toISOString().slice(0, 10), locale)}</p>}
          </div>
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
        </div>
        <aside className="mb-col-r" aria-label={tr("Ваша заявка")}>
          <h2>{tr("Ваша заявка")}</h2>
          <dl className="mb-facts">
            {summary.map((f, i) => (
              <div key={`${f.label}-${i}`}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          {contacts.length > 0 && (
            <>
              <h3>{tr("Контакты")}</h3>
              <dl className="mb-facts">
                {contacts.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          <p className="mb-help">{tr("Чтобы что-то изменить в заявке, напишите нам в WhatsApp.")}</p>
        </aside>
      </div>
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
