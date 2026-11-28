"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import { t } from "@/i18n/t";
import type { ClientStage } from "@/lib/deposit";
import { rememberBooking } from "@/lib/my-bookings";

export type MyBookingData = {
  locale: Locale;
  token: string;
  number: number;
  stage: ClientStage;
  amount: number | null;
  paidAt: { date: string; time: string } | null;
  depositPhone: string;
  whatsapp: string;
  pageUrl: string;
};

/** Копирует текст; если браузер не даёт — ничего не ломается. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function CopyBox({ label, value, copyValue, locale }: { label: string; value: string; copyValue: string; locale: Locale }) {
  const [done, setDone] = useState(false);
  return (
    <div className="mb-copy">
      <div>
        <small>{label}</small>
        <b>{value}</b>
      </div>
      <button
        type="button"
        className="mb-btn dark sm"
        onClick={async () => {
          if (await copy(copyValue)) {
            setDone(true);
            setTimeout(() => setDone(false), 2000);
          }
        }}
      >
        {done ? t(locale, "Скопировано") : t(locale, "Скопировать")}
      </button>
    </div>
  );
}

/** Депозит по шагам: что нужно сделать → номер и сумма → «вы перевели?». */
function PaySteps({ d, onSent }: { d: MyBookingData; onSent: () => void }) {
  const tr = (s: string, v?: Record<string, string | number>) => t(d.locale, s, v);
  const [step, setStep] = useState(1);
  const [notYet, setNotYet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const amount = d.amount ?? 0;

  async function sent() {
    setBusy(true);
    setErr(false);
    try {
      const res = await fetch(`/api/z/${d.token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sent" }),
      });
      if (!res.ok) throw new Error();
      onSent();
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-card mb-anim" key={step}>
      <div className="mb-steps" aria-hidden>
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= step ? "on" : ""} />
        ))}
      </div>
      <p className="mb-stepn">{tr("Шаг {n} из 3", { n: step })}</p>

      {step === 1 && (
        <>
          <h2>{tr("Закрепите дату депозитом")}</h2>
          <p>{tr("Мы обсудили детали и подтвердили дату. Чтобы она осталась за вами, внесите депозит:")}</p>
          <div className="mb-amount">
            {amount} {tr("сомони")}
          </div>
          <p className="mb-rule">{tr("Если вы отмените бронь, депозит не возвращается.")}</p>
          <button type="button" className="mb-btn dark" onClick={() => setStep(2)}>
            {tr("Понятно, дальше")}
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h2>{tr("Переведите депозит через Алиф или Душанбе Сити")}</h2>
          <ol className="mb-ol">
            <li>{tr("Откройте приложение Алиф или Душанбе Сити.")}</li>
            <li>{tr("Выберите перевод по номеру телефона.")}</li>
            <li>{tr("Вставьте номер и сумму ниже и отправьте.")}</li>
          </ol>
          <CopyBox locale={d.locale} label={tr("Номер получателя (Алиф или Душанбе Сити)")} value={d.depositPhone} copyValue={d.depositPhone.replace(/[^\d+]/g, "")} />
          <CopyBox locale={d.locale} label={tr("Сумма")} value={`${amount} ${tr("сомони")}`} copyValue={String(amount)} />
          {notYet && <p className="mb-note">{tr("Без депозита дата не закрепляется. Переведите, когда будете готовы: эта страница сохранится по вашей ссылке.")}</p>}
          <div className="mb-row">
            <button type="button" className="mb-btn ghost" onClick={() => setStep(1)}>
              {tr("Назад")}
            </button>
            <button type="button" className="mb-btn dark" onClick={() => setStep(3)}>
              {tr("Дальше")}
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h2>{tr("Вы перевели депозит?")}</h2>
          <p>{tr("После перевода нажмите «Да». Мы проверим поступление, и статус заявки сменится на «Депозит оплачен».")}</p>
          {err && <p className="mb-rule">{tr("Не получилось отправить. Проверьте интернет и попробуйте ещё раз.")}</p>}
          <div className="mb-row">
            <button
              type="button"
              className="mb-btn ghost"
              onClick={() => {
                setNotYet(true);
                setStep(2);
              }}
            >
              {tr("Пока нет")}
            </button>
            <button type="button" className="mb-btn dark" disabled={busy} onClick={sent}>
              {busy ? tr("Отправляем…") : tr("Да, перевёл(а)")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Блок «Сохраните ссылку» — чтобы вернуться к заявке с любого телефона. */
export function SaveLink({ locale, number, url }: { locale: Locale; number: number; url: string }) {
  const tr = (s: string, v?: Record<string, string | number>) => t(locale, s, v);
  const [done, setDone] = useState(false);
  const text = tr("Моя заявка №{n} на rovi.tj: {url}", { n: number, url });
  return (
    <div className="mb-save">
      <p>{tr("Сохраните ссылку на заявку: по ней можно в любой момент посмотреть статус и оплатить депозит.")}</p>
      <div className="mb-row">
        <button
          type="button"
          className="mb-btn ghost sm"
          onClick={async () => {
            if (await copy(url)) {
              setDone(true);
              setTimeout(() => setDone(false), 2000);
            }
          }}
        >
          {done ? tr("Скопировано") : tr("Скопировать ссылку")}
        </button>
        <a className="mb-btn ghost sm" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          {tr("В WhatsApp")}
        </a>
        <a
          className="mb-btn ghost sm"
          href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(tr("Моя заявка №{n} на rovi.tj", { n: number }))}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {tr("В Telegram")}
        </a>
      </div>
    </div>
  );
}

export function MyBooking(d: MyBookingData) {
  const tr = (s: string, v?: Record<string, string | number>) => t(d.locale, s, v);
  const [stage, setStage] = useState<ClientStage>(d.stage);

  // Запоминаем заявку в этом браузере — на главной появится «Ваша заявка №…»
  useEffect(() => rememberBooking(d.token, d.number), [d.token, d.number]);

  const status: Record<ClientStage, { cls: string; title: string; sub: string }> = {
    waiting: {
      cls: "",
      title: tr("Ждём подтверждения"),
      sub: tr("Ведущий свяжется с вами, чтобы обсудить детали и подтвердить дату. После этого здесь появится депозит."),
    },
    pay: { cls: "", title: tr("Дата подтверждена"), sub: tr("Осталось внести депозит — по шагам ниже.") },
    checking: {
      cls: "",
      title: tr("Проверяем ваш перевод"),
      sub: tr("Как только деньги придут, статус сменится на «Депозит оплачен». Обычно это занимает немного времени."),
    },
    paid: { cls: "ok", title: tr("Дата за вами"), sub: tr("Депозит получен, дата закреплена за вами. До встречи на мероприятии!") },
    refunded: { cls: "bad", title: tr("Депозит возвращён"), sub: tr("К сожалению, на эту дату ведущий занят. Депозит вернули вам переводом.") },
    rejected: { cls: "bad", title: tr("Заявка отклонена"), sub: tr("К сожалению, ведущий не сможет провести это мероприятие. Свяжитесь с нами, если есть вопросы.") },
  };
  const s = status[stage];

  return (
    <>
      <div className={`mb-status ${s.cls} mb-anim`} key={stage} role="status">
        <i aria-hidden />
        <div>
          <b>{s.title}</b>
          <small>{s.sub}</small>
        </div>
      </div>

      {stage === "pay" && <PaySteps d={d} onSent={() => setStage("checking")} />}

      {(stage === "paid" || stage === "checking") && d.amount && (
        <div className="mb-paid">
          <small>{stage === "paid" ? tr("Депозит оплачен") : tr("Депозит")}</small>
          <b>
            {d.amount} {tr("сомони")}
          </b>
          {stage === "paid" && d.paidAt && <small>{tr("{date} в {time}", d.paidAt)}</small>}
        </div>
      )}

      <SaveLink locale={d.locale} number={d.number} url={d.pageUrl} />

      <p className="mb-help">
        {tr("Есть вопросы?")}{" "}
        <a href={d.whatsapp} target="_blank" rel="noopener noreferrer">
          {tr("Напишите в WhatsApp")}
        </a>
      </p>
    </>
  );
}
