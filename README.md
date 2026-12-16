# Clinic EMR · نظام العيادة

[![CI](https://github.com/athanassiosfaraj/clinic-emr/actions/workflows/ci.yml/badge.svg)](https://github.com/athanassiosfaraj/clinic-emr/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-teal.svg)](LICENSE)
![Arabic & English](https://img.shields.io/badge/lang-%D8%B9%D8%B1%D8%A8%D9%8A%20%7C%20English-0d8571)

**Free, open-source clinic management for private clinics.** Arabic and English, works on any computer, tablet or phone in the clinic, and keeps your data on your own machine.

**نظام مجاني ومفتوح المصدر لإدارة العيادات الخاصة.** عربي وإنجليزي، يعمل على أي كمبيوتر أو تابلت أو موبايل داخل العيادة، وبياناتك تبقى على جهازك أنت.

<p align="center">
  <img src="docs/screenshots/10-dashboard.png" alt="Dashboard in Arabic" width="900">
</p>

---

## Screenshots · صور من النظام

| | |
|---|---|
| ![Patient file](docs/screenshots/03-patient.png) **Patient file · ملف المريض** | ![Prescription print](docs/screenshots/06-rx-print.png) **Printed prescription · الروشتة** |
| ![Prescription editor](docs/screenshots/05-rx-editor.png) **Writing a prescription · كتابة الروشتة** | ![Invoice](docs/screenshots/08-invoice.png) **Invoice and payments · الفاتورة** |
| ![Appointments](docs/screenshots/04-appointments.png) **Appointments · المواعيد** | ![Reports](docs/screenshots/11-reports.png) **Reports · التقارير** |
| ![English dashboard](docs/screenshots/15-dashboard-en.png) **Full English interface** | <img src="docs/screenshots/18-mobile.png" width="220" alt="Mobile"> **Works on phones · يعمل على الموبايل** |

## Features · المميزات

| | English | العربية |
|---|---|---|
| 👤 | Patient files: demographics, allergies, chronic conditions, medical/surgical/family history, uploaded labs and scans | ملف المريض: البيانات، الحساسية، الأمراض المزمنة، التاريخ المرضي والجراحي والعائلي، رفع التحاليل والأشعة |
| 🔎 | Fast search by name (Arabic-aware: احمد finds أحمد), phone, national ID or file number | بحث سريع بالاسم (يتعرف على أ/ا و ة/ه)، الهاتف، الرقم القومي أو رقم الملف |
| 📅 | Appointments with a week strip, walk-ins, live waiting queue, WhatsApp reminders | مواعيد بعرض أسبوعي، حضور بدون موعد، قائمة انتظار مباشرة، تذكير عبر واتساب |
| 🩺 | Visits: vitals with BMI, complaint, examination, diagnosis, ICD-10, plan, follow-up date, last-visit summary | الزيارة: العلامات الحيوية ومؤشر كتلة الجسم، الشكوى، الفحص، التشخيص، ICD-10، الخطة، موعد المتابعة |
| 💊 | Prescriptions that remember your drugs and doses, printed on an A5 letterhead with allergy warning | روشتة تحفظ أدويتك وجرعاتك تلقائياً، وتُطبع على ورق A5 باسم العيادة مع تنبيه الحساسية |
| 💰 | Invoices, services price list, discounts, partial payments, cash / card / InstaPay / wallet, daily cash report, outstanding balances | فواتير، قائمة أسعار الخدمات، خصومات، دفعات جزئية، نقدي/بطاقة/إنستاباي/محفظة، تقرير الخزينة اليومي، المستحقات |
| 📊 | Reports: revenue by day, visits, new patients, top diagnoses and services | تقارير: الإيراد اليومي، الزيارات، المرضى الجدد، أكثر التشخيصات والخدمات |
| 🔐 | Roles (admin, doctor, nurse, reception), audit log of who opened which record, login lockout | صلاحيات (مدير، طبيب، تمريض، استقبال)، سجل بكل من فتح أي ملف، قفل بعد محاولات دخول خاطئة |
| 💾 | Automatic nightly backups (30 days) plus a one-click download | نسخ احتياطي تلقائي كل ليلة (٣٠ يوماً) وتنزيل نسخة بضغطة زر |

## Install in 5 minutes · التثبيت في ٥ دقائق

**Windows (easiest, no Docker):** download `ClinicEMR-Setup-x.y.z.exe` from [Releases](https://github.com/athanassiosfaraj/clinic-emr/releases) and double-click it. See **[docs/INSTALL-WINDOWS.md](docs/INSTALL-WINDOWS.md)**.

**ويندوز (الأسهل، بدون Docker):** حمّل `ClinicEMR-Setup-x.y.z.exe` من صفحة [Releases](https://github.com/athanassiosfaraj/clinic-emr/releases) واضغط عليه مرتين. التفاصيل في **[docs/INSTALL-WINDOWS.md](docs/INSTALL-WINDOWS.md)**.

See **[docs/INSTALL.md](docs/INSTALL.md)** for step-by-step instructions with pictures-in-words, in Arabic and English.

راجع **[docs/INSTALL.md](docs/INSTALL.md)** لخطوات التثبيت بالتفصيل بالعربي والإنجليزي.

Short version (any computer with [Docker](https://www.docker.com/products/docker-desktop/)):

- **Windows:** double-click `install-windows.bat`
- **Mac / Linux:** run `./install.sh`

Then open **http://localhost:8080** and create your account. Other devices in the clinic use `http://<clinic-computer-IP>:8080`.

## Backups · النسخ الاحتياطي

Backups are written to the `backups` folder every night. Copy that folder to a USB drive or cloud storage regularly. Restoring is explained in **[docs/BACKUP.md](docs/BACKUP.md)**.

## Data protection · حماية البيانات

The system is designed to help clinics follow Egypt's Personal Data Protection Law (Law 151 of 2020): data stays on the clinic's own computer, every user has their own login and role, every access to a patient file is logged, passwords are hashed with bcrypt, and backups are automatic. See [SECURITY.md](SECURITY.md). The clinic remains responsible for how it uses the system.

## For developers

- Next.js 16 (App Router, server actions), TypeScript, Tailwind CSS 4
- PostgreSQL 17 with Drizzle ORM; migrations in `drizzle/`, applied on start-up by `scripts/migrate.mjs`
- Translations in `src/lib/i18n/{ar,en}.ts`

```bash
cp .env.example .env    # set DATABASE_URL=postgres://... for local dev
npm install
npx drizzle-kit generate   # after changing src/db/schema.ts
node --env-file=.env scripts/migrate.mjs
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to get started. Contributions, bug reports from clinics and translations are all welcome.

## Licence

[MIT](LICENSE): free to use, change and share, including in commercial clinics.
