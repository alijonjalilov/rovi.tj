"use client";

import { useState } from "react";
import { lp, type Locale } from "@/i18n/config";
import { t } from "@/i18n/t";

export function FindBookingForm({ locale }: { locale: Locale }) {
  const tr = (s: string) => t(locale, s);
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/z/find", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; reason?: string };
      if (data.ok && data.token) {
        window.location.href = lp(locale, `/z/${data.token}`);
        return;
      }
      setErr(
        data.reason === "limit"
          ? tr("Слишком много попыток. Попробуйте через 10 минут.")
          : data.reason === "input"
            ? tr("Проверьте номер заявки и телефон.")
            : tr("Заявка не найдена. Проверьте номер заявки и телефон."),
      );
    } catch {
      setErr(tr("Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз."));
    }
    setBusy(false);
  }

  return (
    <form className="mb-form" onSubmit={submit} noValidate>
      <label>
        {tr("Номер заявки")}
        <input inputMode="numeric" autoComplete="off" placeholder="1042" value={number} onChange={(e) => setNumber(e.target.value)} required />
      </label>
      <label>
        {tr("Телефон")}
        <input type="tel" autoComplete="tel" placeholder="+992 …" value={phone} onChange={(e) => setPhone(e.target.value)} required />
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
