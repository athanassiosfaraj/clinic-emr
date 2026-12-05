import "server-only";
import { cookies } from "next/headers";
import ar from "./ar";
import en, { type Dictionary } from "./en";

export type Locale = "ar" | "en";
export const LOCALE_COOKIE = "clinic_lang";
const dictionaries: Record<Locale, Dictionary> = { ar, en };

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return store.get(LOCALE_COOKIE)?.value === "en" ? "en" : "ar";
}

export async function getT() {
  const locale = await getLocale();
  return { t: dictionaries[locale], locale, dir: locale === "ar" ? "rtl" : "ltr" } as const;
}

export type { Dictionary };
