"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, LockOpen } from "lucide-react";

/** Надпись в шапке админки: работает сайт или закрыт */
export function SiteStatus({ closed }: { closed: boolean }) {
  return closed ? (
    <span className="inline-flex items-center gap-1.5 text-danger">
      <span aria-hidden className="size-2 rounded-full bg-danger" />
      Сайт закрыт
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-success">
      <span aria-hidden className="size-2 rounded-full bg-success" />
      Сайт работает
    </span>
  );
}

/** Замок в углу «Настроек сайта»: открытый — сайт работает, закрытый (красный) — сайт закрыт */
export function SiteLock({ closed }: { closed: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function apply(next: boolean) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/site", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ closed: next }),
    }).catch(() => null);
    setBusy(false);
    setConfirming(false);
    if (!res?.ok) {
      setError("Не получилось. Попробуйте ещё раз.");
      return;
    }
    router.refresh();
  }

  const label = closed ? "Открыть сайт" : "Закрыть сайт";
  return (
    <div className="relative flex flex-col items-end gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => (closed ? apply(false) : setConfirming((v) => !v))}
        title={label}
        aria-label={label}
        aria-expanded={closed ? undefined : confirming}
        className={`inline-flex size-12 items-center justify-center rounded-full text-white shadow-sm transition-colors disabled:opacity-50 ${
          closed ? "bg-danger hover:opacity-90" : "bg-ink hover:bg-velvet-2"
        }`}
      >
        {closed ? <Lock aria-hidden className="size-5" /> : <LockOpen aria-hidden className="size-5" />}
      </button>
      {confirming && !closed && (
        <div role="dialog" aria-label="Подтверждение" className="absolute top-14 right-0 z-20 w-72 rounded-2xl border border-line bg-white p-4 shadow-lg">
          <p className="text-sm">Закрыть сайт для всех посетителей? Они увидят страницу «технические работы».</p>
          <div className="mt-3 flex justify-end gap-2 text-sm">
            <button type="button" onClick={() => setConfirming(false)} className="rounded-full px-3 py-1.5 hover:bg-paper-2">
              Отмена
            </button>
            <button type="button" disabled={busy} onClick={() => apply(true)} className="rounded-full bg-danger px-4 py-1.5 font-medium text-white">
              {busy ? "Закрываю…" : "Да, закрыть"}
            </button>
          </div>
        </div>
      )}
      {error && (
        <span role="alert" className="text-sm text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
