import type { Locale } from "./i18n";

const tag = (l: Locale) => (l === "ar" ? "ar-EG-u-nu-latn" : "en-GB");

export function fmtDate(d: Date | string | null | undefined, locale: Locale) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d.length === 10 ? d + "T00:00:00" : d) : d;
  return date.toLocaleDateString(tag(locale), { day: "numeric", month: "short", year: "numeric" });
}

export function fmtTime(d: Date, locale: Locale) {
  return d.toLocaleTimeString(tag(locale), { hour: "numeric", minute: "2-digit" });
}

export function fmtDateTime(d: Date, locale: Locale) {
  return `${fmtDate(d, locale)} ${fmtTime(d, locale)}`;
}

export function fmtMoney(n: number, currency: string, locale: Locale) {
  return `${n.toLocaleString(tag(locale), { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency === "EGP" && locale === "ar" ? "ج.م" : currency}`;
}

export function ageFrom(dob: string | null | undefined) {
  if (!dob) return null;
  const b = new Date(dob + "T00:00:00");
  const n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return age;
}

/** yyyy-mm-dd in local time */
export function isoDay(d: Date = new Date()) {
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** yyyy-mm-ddThh:mm in local time, for datetime-local inputs */
export function isoLocalDateTime(d: Date) {
  const p = (x: number) => String(x).padStart(2, "0");
  return `${isoDay(d)}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function dayRange(day: string) {
  const start = new Date(day + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export function fileNo(id: number) {
  return String(id).padStart(5, "0");
}

/** Converts an Egyptian local phone (01xxxxxxxxx) to an international WhatsApp number. */
export function waNumber(phone: string | null | undefined) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return "2" + digits;
  return digits;
}
