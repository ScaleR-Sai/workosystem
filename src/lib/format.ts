import type { Money } from "./domain/types";

const LOCALE = "en-ZA";
export function formatMoney(m: Money, opts: { compact?: boolean } = {}) {
  return new Intl.NumberFormat(LOCALE, { style: "currency", currency: m.currency, maximumFractionDigits: opts.compact ? 1 : 0, notation: opts.compact ? "compact" : "standard" }).format(m.amountMinor / 100);
}
export const sumMoney = (items: Money[], currency: Money["currency"] = "ZAR"): Money => ({ currency, amountMinor: items.reduce((a, b) => a + b.amountMinor, 0) });

const DAY = 86_400_000;
export function daysBetween(fromISO: string, toISO: string) {
  return Math.floor((Date.parse(toISO.length === 10 ? toISO + "T23:59:59Z" : toISO) - Date.parse(fromISO)) / DAY);
}
export function relativeTime(iso: string, now: string) {
  const diff = Date.parse(iso) - Date.parse(now);
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), "minute");
  if (abs < DAY) return rtf.format(Math.round(diff / 3_600_000), "hour");
  return rtf.format(Math.round(diff / DAY), "day");
}
export function formatDate(iso: string, withTime = false) {
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", ...(withTime ? { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg" } : { timeZone: "UTC" }) }).format(new Date(iso.length === 10 ? iso + "T00:00:00Z" : iso));
}
export function formatTime(iso: string) {
  return new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg" }).format(new Date(iso));
}
export const pct = (n: number) => `${Math.round(n)}%`;
