import { getT } from "@/lib/i18n";
import { db } from "@/db";
import { LoginForm } from "./login-form";
import { LanguageSwitch } from "@/components/language-switch";
import { SetupForm } from "./setup-form";
import { users } from "@/db/schema";
import { sql } from "drizzle-orm";

export default async function LoginPage() {
  const { t, locale } = await getT();
  const settings = await db.query.clinicSettings.findFirst();
  const clinicName = settings ? (locale === "ar" ? settings.nameAr : settings.name) : t.appName;
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
  const firstRun = count === 0;
  const ar = locale === "ar";
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-2xl text-white shadow-lg">✚</div>
          <h1 className="text-xl font-bold text-slate-900">{clinicName}</h1>
          <p className="text-sm text-slate-500">{firstRun ? (ar ? "إعداد العيادة لأول مرة" : "First-time setup") : t.login.title}</p>
        </div>
        <div className="card card-body">
          {firstRun ? (
            <SetupForm
              l={{
                intro: ar ? "مرحباً! أنشئ حساب المدير الخاص بك. يمكنك إضافة باقي الفريق لاحقاً." : "Welcome! Create your administrator account. You can add the rest of your team later.",
                clinicName: t.settings.clinicName.replace(/ \(.*\)/, ""),
                specialty: t.settings.specialty,
                name: t.settings.doctorName,
                username: t.login.username,
                usernameHint: ar ? "حروف إنجليزية صغيرة وأرقام، ٣ أحرف على الأقل" : "Lowercase English letters and numbers, at least 3",
                password: t.login.password,
                passwordHint: ar ? "٨ أحرف على الأقل" : "At least 8 characters",
                submit: ar ? "إنشاء الحساب والبدء" : "Create account and start",
                missing: ar ? "من فضلك أكمل كل الحقول المطلوبة." : "Please fill in all required fields.",
                badUsername: ar ? "اسم المستخدم غير صالح." : "That username isn't valid.",
                badPassword: ar ? "كلمة المرور قصيرة جداً." : "The password is too short.",
              }}
            />
          ) : (
          <LoginForm
            labels={{
              username: t.login.username,
              password: t.login.password,
              submit: t.login.submit,
              invalid: t.login.invalid,
              locked: locale === "ar" ? "محاولات كثيرة. حاول بعد ٥ دقائق." : "Too many attempts. Try again in 5 minutes.",
            }}
          />
          )}
        </div>
        <div className="mt-4 flex justify-center">
          <LanguageSwitch locale={locale} back="/login" />
        </div>
      </div>
    </main>
  );
}
