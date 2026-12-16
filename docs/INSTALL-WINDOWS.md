# Windows installer (no Docker) · برنامج التثبيت لويندوز (بدون Docker)

[العربية](#العربية) · [English](#english)

---

## العربية

أسهل طريقة لتشغيل النظام على ويندوز ١٠ أو ١١ (٦٤ بت). لا يحتاج Docker ولا إنترنت.

### التثبيت

1. حمّل ملف `ClinicEMR-Setup-x.y.z.exe` من صفحة [Releases](https://github.com/athanassiosfaraj/clinic-emr/releases).
2. اضغط عليه مرتين.
3. إذا ظهرت رسالة **"Windows protected your PC"** اضغط **More info** ثم **Run anyway** (البرنامج غير موقّع رقمياً، وهذا طبيعي للبرامج المجانية).
4. وافق على رسالة "هل تسمح لهذا التطبيق بإجراء تغييرات" واضغط **التالي** حتى النهاية. يستغرق دقيقة أو اثنتين.
5. في النهاية يفتح المتصفح على http://localhost:8080 وتظهر صفحة "إعداد العيادة لأول مرة".

بعد ذلك افتح النظام من أيقونة **Clinic EMR** على سطح المكتب. النظام يعمل تلقائياً عند تشغيل الجهاز، ولا تحتاج تشغيل أي شيء يدوياً.

### أين بياناتي؟

- كل البيانات في `C:\ProgramData\ClinicEMR` (قاعدة البيانات، الملفات المرفوعة، النسخ الاحتياطية).
- نسخة احتياطية تلقائية كل ليلة الساعة ٢ صباحاً في `C:\ProgramData\ClinicEMR\backups`. إذا كان الجهاز مطفأً، تُعمل النسخة عند تشغيله. يحتفظ بآخر ٣٠ يوماً.
- **انسخ مجلد backups أسبوعياً على فلاشة أو على Google Drive.** (قد يطلب ويندوز الموافقة على فتح المجلد، اضغط **Continue**.)

### الدخول من باقي الأجهزة

افتح على أي جهاز في نفس الشبكة: `http://<عنوان IP لجهاز السيرفر>:8080`. إذا لم يفتح، تأكد أن شبكة الواي فاي في ويندوز مضبوطة على **Private** (خاصة) وليست Public.

### التحديث

شغّل ملف التثبيت الجديد فوق القديم. بياناتك وكلمات المرور تبقى كما هي.

### إزالة النظام

من **الإعدادات ← التطبيقات** اختر Clinic EMR ثم **إلغاء التثبيت**. بيانات المرضى لا تُحذف وتبقى في `C:\ProgramData\ClinicEMR`.

### إذا حدثت مشكلة

أرسل ملف `C:\ProgramData\ClinicEMR\logs\install.log` لمن يساعدك.

---

## English

The easiest way to run the system on Windows 10 or 11 (64-bit). No Docker or internet needed.

### Install

1. Download `ClinicEMR-Setup-x.y.z.exe` from the [Releases](https://github.com/athanassiosfaraj/clinic-emr/releases) page.
2. Double-click it.
3. If you see **"Windows protected your PC"**, click **More info**, then **Run anyway** (the installer is not code-signed).
4. Allow the "make changes to your device" prompt and click **Next** to the end. It takes a minute or two.
5. Your browser opens http://localhost:8080 with the "First-time setup" page.

Afterwards, open the system from the **Clinic EMR** icon on the desktop. It starts by itself whenever the computer starts.

### What gets installed

| | |
|---|---|
| Program | `C:\Program Files\Clinic EMR` (Node.js, PostgreSQL 17, the app) |
| Data | `C:\ProgramData\ClinicEMR`: `db` (database), `uploads`, `backups`, `logs`, `config.env` (passwords and port) |
| Services | `ClinicEMR-Database` and `ClinicEMR`, automatic start, restart on failure |
| Backup | Scheduled task "Clinic EMR nightly backup", 2 AM, keeps 30 days (change `BACKUP_HOUR` / `KEEP_DAYS` in `config.env`, then run the installer again) |
| Network | Port 8080 (or the next free one), allowed in Windows Firewall on private networks |

The data folder can only be opened by administrators: Windows asks once, click **Continue**.

### Other devices

Open `http://<server IP>:8080`. If that does not work, set the server's network to **Private** in Windows settings.

### Update

Run the new installer over the old one. Data, settings and passwords are kept.

### Restore a backup

In an **Administrator** PowerShell:

```powershell
& "C:\Program Files\Clinic EMR\setup\restore.ps1" -File "C:\ProgramData\ClinicEMR\backups\db_2026-12-05_0200.sql.gz" -Files "C:\ProgramData\ClinicEMR\backups\files_2026-12-05_0200.tar.gz"
```

Backups from the Docker version (and the "download backup" button) restore the same way, so this also moves a clinic from Docker to the Windows installer.

### Forgot the admin password

```powershell
& "C:\Program Files\Clinic EMR\setup\reset-password.ps1" admin NewPassword123
```

### Uninstall

**Settings → Apps → Clinic EMR → Uninstall.** Services, the backup task, the firewall rule and shortcuts are removed. Patient data in `C:\ProgramData\ClinicEMR` is kept; delete that folder yourself only if you are sure.

### Troubleshooting

Logs are in `C:\ProgramData\ClinicEMR\logs` (`install.log`, `backup.log`, `ClinicEMR.err.log`) and `C:\ProgramData\ClinicEMR\db\log`.

### Building the installer

`installer/windows/build.ps1` on Windows with Node.js 22 and Inno Setup 6.5+. GitHub Actions (`.github/workflows/windows-installer.yml`) builds and tests it on every pull request and attaches it to each published release.
