"use client";

import { useState } from "react";
import { lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";

/** «Моя заявка»: достаточно номера заявки — откроется дата и депозит. */
export function FindBookingForm({ locale, initial = "", error }: { locale: Locale; initial?: string; error?: string | null }) {
  const tr = (s: string) => t(locale, s);
  const [number, setNumber] = useState(initial);
  const [err, setErr] = useState<string | null>(error ?? null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mb-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const n = number.replace(/\D/g, "");
        if (!n) {
          setErr(tr("Введите номер заявки."));
          return;
        }
        setBusy(true);
        window.location.href = `${lp(locale, "/z")}?n=${n}`;
      }}
    >
      <label>
        {tr("Номер заявки")}
        <input
          inputMode="numeric"
          autoComplete="off"
          placeholder="4821"
          maxLength={6}
          value={number}
          onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
          required
        />
      </label>
      {err && (
        <p className="mb-err" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className="mb-btn" disabled={busy}>
        {busy ? tr("Ищем…") : tr("Найти заявку")}
      </button>
    </form>
  );
}
