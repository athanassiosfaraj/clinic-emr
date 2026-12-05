import { setLanguage } from "@/app/actions/auth";

export function LanguageSwitch({ locale, back }: { locale: "ar" | "en"; back: string }) {
  const other = locale === "ar" ? "en" : "ar";
  return (
    <form action={setLanguage}>
      <input type="hidden" name="locale" value={other} />
      <input type="hidden" name="back" value={back} />
      <button className="btn-secondary btn-sm">{other === "ar" ? "العربية" : "English"}</button>
    </form>
  );
}
