import { sql, type SQL, type AnyColumn } from "drizzle-orm";

/** Normalises common Arabic letter variants so "احمد" matches "أحمد" and "فاطمه" matches "فاطمة". */
const FROM = "أإآةىؤئ";
const TO = "اااهيوي";

export function normalizeArabic(s: string) {
  return s.replace(/[أإآةىؤئ]/g, (c) => TO[FROM.indexOf(c)]).replace(/[ً-ْ]/g, "");
}

export function arabicILike(column: AnyColumn | SQL, term: string) {
  return sql`translate(${column}, ${FROM}, ${TO}) ilike ${"%" + normalizeArabic(term) + "%"}`;
}
