/** Заявки, которые этот браузер уже отправлял или открывал, — чтобы клиент нашёл свою заявку снова. */
const KEY = "rovi:my-bookings";

export type SavedBooking = { token: string; number: number; at: number };

export function readMyBookings(): SavedBooking[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.token === "string" && typeof x.number === "number") : [];
  } catch {
    return [];
  }
}

export function rememberBooking(token: string, number: number) {
  try {
    const list = readMyBookings().filter((b) => b.token !== token);
    list.unshift({ token, number, at: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 5)));
  } catch {
    /* браузер не даёт сохранять — ничего страшного, есть ссылка */
  }
}

export function forgetBooking(token: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(readMyBookings().filter((b) => b.token !== token)));
  } catch {
    /* ignore */
  }
}
