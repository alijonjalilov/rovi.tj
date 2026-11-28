import Link from "next/link";
import { Trash2 } from "lucide-react";

/** Иконка корзины в углу раздела «Заявки»; цифра — сколько заявок в корзине */
export function TrashLink({ count }: { count: number }) {
  return (
    <Link
      href="/admin/trash"
      className="relative inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-muted hover:text-ink"
      title="Корзина"
      aria-label={count > 0 ? `Корзина: ${count}` : "Корзина"}
    >
      <Trash2 aria-hidden className="size-5" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-ink px-1.5 text-center text-xs leading-5 text-paper">{count}</span>
      )}
    </Link>
  );
}
