import Link from "next/link";
import { SECTIONS, type SectionKey } from "@/lib/content/sections";
import { getSectionValue } from "@/lib/content/store";
import { isSiteClosed } from "@/lib/site-settings";
import { SiteLock } from "@/components/admin/site-switch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Настройки сайта" };

const fmt = (d: Date) => d.toLocaleString("ru-RU", { timeZone: "Asia/Dushanbe", dateStyle: "medium", timeStyle: "short" });

export default async function SettingsPage() {
  const keys = Object.keys(SECTIONS) as SectionKey[];
  const [info, closed] = await Promise.all([Promise.all(keys.map((k) => getSectionValue(k))), isSiteClosed()]);
  const design = {
    href: "/admin/design",
    title: "Дизайн главной страницы",
    text: "Классический или «Сцена с микрофоном», фото площадок, блок «Один вечер в цифрах»",
  };
  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6">
      <div>
        <h1 className="font-display text-3xl font-light tracking-tight">Настройки сайта</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Тексты и вопросы сайта на трёх языках. Изменения появляются на сайте сразу после сохранения. Если что-то пошло не так — в
          каждом разделе можно вернуть предыдущую версию.
        </p>
      </div>
        <SiteLock closed={closed} />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li>
          <Link href={design.href} className="flex h-full flex-col gap-2 rounded-2xl bg-velvet p-6 text-paper transition-colors hover:bg-velvet-2">
            <span className="font-medium">{design.title}</span>
            <span className="text-sm text-paper/70">{design.text}</span>
          </Link>
        </li>
        {keys.map((k, i) => (
          <li key={k}>
            <Link href={`/admin/settings/${k}`} className="flex h-full flex-col gap-2 rounded-2xl bg-white p-6 transition-colors hover:bg-paper">
              <span className="font-medium">{SECTIONS[k].title}</span>
              <span className="text-sm text-muted">{SECTIONS[k].description}</span>
              <span className="mt-auto pt-3 text-xs text-muted">
                {info[i].updatedAt ? `Изменено: ${fmt(info[i].updatedAt!)}` : "Исходный вариант"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
