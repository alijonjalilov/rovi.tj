import type { NotificationChannel } from "./types";
import { plainTextNotification } from "./format";

/** Номера чатов из TELEGRAM_CHAT_ID — можно несколько через запятую. */
function chatIds(): string[] {
  return (process.env.TELEGRAM_CHAT_ID ?? "")
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Telegram Bot API. Нужны TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID (один или несколько через запятую). */
export const telegramChannel: NotificationChannel = {
  name: "telegram",
  isConfigured: () => Boolean(process.env.TELEGRAM_BOT_TOKEN && chatIds().length),
  async send(n) {
    const token = process.env.TELEGRAM_BOT_TOKEN!;
    // Обычный текст — без parse_mode, чтобы спецсимволы в ответах клиента ничего не ломали
    const text = plainTextNotification(n).slice(0, 4000);
    // Отправляем каждому; если один чат недоступен, остальные всё равно получат заявку
    const results = await Promise.allSettled(
      chatIds().map(async (chat_id) => {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text, disable_web_page_preview: true }),
        });
        if (!res.ok) throw new Error(`Telegram API ${res.status} (чат ${chat_id}): ${await res.text()}`);
      }),
    );
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    if (failed.length === results.length) throw failed[0].reason;
    for (const f of failed) console.error("[telegram]", f.reason);
  },
};
