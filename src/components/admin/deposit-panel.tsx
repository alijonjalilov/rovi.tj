"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DepositState } from "@/lib/deposit";

type Props = {
  id: string;
  number: number;
  state: DepositState | null;
  amount: number | null;
  /** Время этапов по Душанбе, уже отформатированное */
  times: { requested?: string; sent?: string; paid?: string; refunded?: string };
  clientName: string;
  /** Номер клиента для WhatsApp — только цифры */
  clientWa: string;
  pageUrl: string;
  depositPhone: string;
  /** Через что клиент перевёл: «Алиф» или «Душанбе Сити» */
  via?: string | null;
};

const LABEL: Record<DepositState, { text: string; cls: string }> = {
  REQUESTED: { text: "Ждём перевод от клиента", cls: "bg-amber-100 text-amber-900" },
  CLIENT_SENT: { text: "Клиент перевёл — проверьте поступление", cls: "bg-amber-200 text-amber-950" },
  PAID: { text: "Депозит получен", cls: "bg-emerald-100 text-emerald-900" },
  REFUNDED: { text: "Депозит возвращён", cls: "bg-zinc-200 text-zinc-800" },
};

/** Депозит по заявке: подтвердить дату с суммой, отправить клиенту ссылку, отметить получение. */
export function DepositPanel(p: Props) {
  const router = useRouter();
  const [amount, setAmount] = useState(p.amount ? String(p.amount) : "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | "refund" | "cancel">(null);
  const [copied, setCopied] = useState(false);

  async function act(action: string, okText: string, withAmount = false) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/bookings/${p.id}/deposit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withAmount ? { action, amount } : { action }),
      });
      if (res.status === 401) return router.replace("/admin/login");
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) throw new Error(data.message || "Не удалось сохранить");
      setMsg({ ok: true, text: okText });
      setConfirm(null);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Не удалось сохранить" });
    } finally {
      setBusy(false);
    }
  }

  const sum = Number(amount);
  const sumOk = Number.isInteger(sum) && sum > 0;
  const first = p.clientName.split(/\s+/)[0] || "";
  const waText =
    p.state === "REQUESTED" || p.state === "CLIENT_SENT"
      ? `Здравствуйте${first ? `, ${first}` : ""}! Дата по заявке №${p.number} подтверждена. Чтобы закрепить её, внесите депозит ${p.amount} сомони через Алиф или Душанбе Сити на номер ${p.depositPhone}. Пошагово и статус оплаты — по ссылке: ${p.pageUrl}`
      : `Здравствуйте${first ? `, ${first}` : ""}! Ваша заявка №${p.number}: статус можно посмотреть по ссылке ${p.pageUrl}`;
  const waHref = p.clientWa ? `https://wa.me/${p.clientWa}?text=${encodeURIComponent(waText)}` : "";

  const input = (
    <label className="block">
      <span className="text-sm text-muted">Сумма депозита, сомони</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        step={10}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Например, 200"
        className="mt-1 h-11 w-full rounded-xl border border-line bg-paper px-3 text-base"
      />
    </label>
  );

  return (
    <section className="rounded-2xl bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">Депозит</h2>
        {p.state && <span className={`rounded-full px-3 py-1 text-sm font-medium ${LABEL[p.state].cls}`}>{LABEL[p.state].text}</span>}
      </div>

      {!p.state && (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Когда обсудите детали с клиентом и подтвердите дату, впишите сумму. Клиент увидит её на своей странице заявки с номером для перевода.
          </p>
          {input}
          <button type="button" disabled={busy || !sumOk} onClick={() => act("request", "Дата подтверждена, депозит запрошен", true)} className="btn btn-primary w-full disabled:opacity-40">
            Подтвердить дату и запросить депозит
          </button>
        </div>
      )}

      {(p.state === "REQUESTED" || p.state === "CLIENT_SENT") && (
        <div className="space-y-3">
          <p>
            <span className="font-display text-2xl">{p.amount} сомони</span>
            {p.times.requested && <span className="ml-2 text-sm text-muted">запрошен {p.times.requested}</span>}
          </p>
          {p.times.sent && p.state === "CLIENT_SENT" && <p className="text-sm">
              Клиент отметил перевод{p.via ? <> через <b>{p.via}</b></> : null} {p.times.sent}. Проверьте поступление{p.via ? ` в ${p.via === "Алиф" ? "Алифе" : "Душанбе Сити"}` : ""}.
            </p>}
          <button type="button" disabled={busy} onClick={() => act("paid", "Отмечено: депозит получен")} className="btn btn-primary w-full">
            Депозит получен
          </button>
          {p.state === "CLIENT_SENT" && (
            <button type="button" disabled={busy} onClick={() => act("notyet", "Клиент снова видит номер для перевода")} className="btn btn-outline w-full">
              Деньги не пришли
            </button>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer text-muted">Изменить сумму или отменить</summary>
            <div className="mt-3 space-y-3">
              {input}
              <button type="button" disabled={busy || !sumOk || sum === p.amount} onClick={() => act("amount", "Сумма изменена", true)} className="btn btn-outline w-full disabled:opacity-40">
                Сохранить сумму
              </button>
              <button type="button" disabled={busy} onClick={() => setConfirm("cancel")} className="btn btn-outline w-full">
                Отменить запрос депозита
              </button>
              <button type="button" disabled={busy} onClick={() => setConfirm("refund")} className="btn btn-outline w-full text-danger">
                Дата занята — депозит возвращён
              </button>
            </div>
          </details>
        </div>
      )}

      {p.state === "PAID" && (
        <div className="space-y-3">
          <p>
            <span className="font-display text-2xl">{p.amount} сомони</span>
            <span className="ml-2 text-sm text-muted">
              получен {p.times.paid}
              {p.via ? `, через ${p.via}` : ""}
            </span>
          </p>
          <details className="text-sm">
            <summary className="cursor-pointer text-muted">Исправить или вернуть</summary>
            <div className="mt-3 space-y-3">
              <button type="button" disabled={busy} onClick={() => act("undo_paid", "Отметка «Депозит получен» снята")} className="btn btn-outline w-full">
                Отметил «получен» по ошибке — отменить
              </button>
              <button type="button" disabled={busy} onClick={() => setConfirm("refund")} className="btn btn-outline w-full text-danger">
                Депозит возвращён клиенту
              </button>
            </div>
          </details>
        </div>
      )}

      {p.state === "REFUNDED" && (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            {p.amount} сомони отмечены как возвращённые {p.times.refunded}. Заявка отклонена.
          </p>
          <button type="button" disabled={busy} onClick={() => act("undo_refund", "Возврат отменён, заявка снова подтверждена")} className="btn btn-outline w-full">
            Деньги не возвращал — отменить возврат
          </button>
          <div className="space-y-3 border-t border-line pt-3">
            <p className="text-sm text-muted">Или запросите депозит заново — клиент снова увидит сумму и номер для перевода.</p>
            {input}
            <button type="button" disabled={busy || !sumOk} onClick={() => act("request", "Депозит запрошен заново", true)} className="btn btn-primary w-full disabled:opacity-40">
              Запросить депозит заново
            </button>
          </div>
        </div>
      )}

      {confirm && (
        <div role="alertdialog" className="mt-4 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm">
          <p className="font-medium">
            {confirm === "refund"
              ? "Отметить депозит как возвращённый? Заявка станет «Отклонена», клиент увидит «Депозит возвращён». Сами деньги верните клиенту переводом."
              : "Отменить запрос депозита? Клиент снова увидит «Ждём подтверждения»."}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={busy} onClick={() => act(confirm, confirm === "refund" ? "Отмечено: депозит возвращён" : "Запрос депозита отменён")} className="btn btn-primary">
              Да
            </button>
            <button type="button" onClick={() => setConfirm(null)} className="btn btn-outline">
              Нет
            </button>
          </div>
        </div>
      )}

      <div className="mt-5 space-y-2 border-t border-line pt-4">
        <p className="text-sm text-muted">Личная страница клиента</p>
        <div className="flex flex-wrap gap-2">
          {waHref && (
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
              Отправить клиенту в WhatsApp
            </a>
          )}
          <button
            type="button"
            className="btn btn-outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(p.pageUrl);
                setCopied(true);
              } catch {
                /* ignore */
              }
            }}
          >
            {copied ? "Скопировано" : "Скопировать ссылку"}
          </button>
          <a href={p.pageUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
            Открыть
          </a>
        </div>
      </div>

      {msg && (
        <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-emerald-700" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
