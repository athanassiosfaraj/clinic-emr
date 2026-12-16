# Installation guide · دليل التثبيت

[العربية](#العربية) · [English](#english)

---

## العربية

### ماذا تحتاج؟

- كمبيوتر واحد في العيادة يظل يعمل أثناء ساعات العمل (ويندوز ١٠/١١، ماك، أو لينكس). هذا الجهاز هو "سيرفر" العيادة.
- ٤ جيجا رام على الأقل، و١٠ جيجا مساحة فارغة.
- باقي الأجهزة (الاستقبال، موبايل الطبيب، التابلت) تحتاج فقط متصفح إنترنت وتكون على نفس شبكة الواي فاي.

### الخطوة ١: تثبيت Docker Desktop

1. افتح https://www.docker.com/products/docker-desktop/ وحمّل النسخة المناسبة لجهازك.
2. ثبّته واتبع الخطوات (على ويندوز قد يطلب إعادة تشغيل الجهاز وتفعيل WSL، وافق على ذلك).
3. افتح Docker Desktop مرة واحدة وانتظر حتى يظهر أنه يعمل (Engine running).
4. من إعدادات Docker Desktop فعّل "Start Docker Desktop when you sign in" ليعمل تلقائياً مع تشغيل الجهاز.

### الخطوة ٢: تشغيل النظام

1. حمّل ملف النظام من https://github.com/athanassiosfaraj/clinic-emr/releases/latest (اضغط على Source code (zip)) وفك ضغطه في مكان ثابت، مثل `C:\clinic-emr`.
2. **ويندوز:** اضغط مرتين على `install-windows.bat`.
   **ماك/لينكس:** افتح Terminal داخل المجلد واكتب `./install.sh`.
3. أول مرة تأخذ من ٥ إلى ١٠ دقائق (يحتاج إنترنت). بعدها سيفتح المتصفح على http://localhost:8080.

### الخطوة ٣: الإعداد لأول مرة

1. ستظهر صفحة "إعداد العيادة لأول مرة". اكتب اسم العيادة، التخصص، اسمك، واسم مستخدم وكلمة مرور. هذا هو حساب المدير.
2. من **الإعدادات**: أكمل العنوان والهاتف (تظهر على الروشتة)، وأضف الخدمات وأسعارها (كشف، استشارة، ...).
3. من **المستخدمون**: أضف حساباً لكل فرد في الفريق (استقبال، تمريض، طبيب آخر). لا تشاركوا حساباً واحداً.

### الدخول من باقي الأجهزة

1. على جهاز السيرفر اعرف عنوان الـ IP: في ويندوز افتح `cmd` واكتب `ipconfig` وابحث عن `IPv4 Address` (مثال: `192.168.1.20`).
2. من أي جهاز آخر على نفس الشبكة افتح المتصفح على: `http://192.168.1.20:8080`
3. يُفضّل ضبط IP ثابت لجهاز السيرفر من إعدادات الراوتر حتى لا يتغير العنوان.
4. إذا لم يفتح، اسمح بالمنفذ 8080 في جدار الحماية (Windows Firewall).

### التحديث لنسخة جديدة

استبدل ملفات المجلد بالنسخة الجديدة (لا تحذف ملف `.env` ولا مجلد `backups`) ثم شغّل `install-windows.bat` أو `./update.sh` مرة أخرى. بياناتك محفوظة.

### مشاكل شائعة

- **"Docker Desktop is not installed"**: ثبّت Docker Desktop وتأكد أنه يعمل.
- **الملف يفتح ويغلق بسرعة**: تأكد أنك فككت ضغط الملف (Extract All) وشغّلت `install-windows.bat` من داخل المجلد وليس من داخل الملف المضغوط. إذا ظهر خطأ أثناء التثبيت سيُحفظ في ملف `install-log.txt` داخل المجلد، أرسله لمن يساعدك.
- **الصفحة لا تفتح بعد التثبيت**: انتظر دقيقة ثم أعد تحميل الصفحة. أول تشغيل يأخذ وقتاً.
- **نسيت كلمة مرور المدير**: يمكن لأي مدير آخر تغييرها من صفحة المستخدمين. إن لم يوجد، افتح Terminal داخل مجلد النظام واكتب:
  `docker compose exec app node scripts/reset-password.mjs اسم_المستخدم كلمة_المرور_الجديدة`

---

## English

### What you need

- One clinic computer that stays on during working hours (Windows 10/11, macOS or Linux). This is the clinic "server".
- At least 4 GB of RAM and 10 GB of free disk space.
- Other devices (reception PC, doctor's phone, tablet) only need a web browser on the same Wi-Fi network.

### Step 1: Install Docker Desktop

1. Download it from https://www.docker.com/products/docker-desktop/.
2. Install it. On Windows it may ask to restart and enable WSL; accept.
3. Open Docker Desktop once and wait until it shows "Engine running".
4. In Docker Desktop settings, enable "Start Docker Desktop when you sign in".

### Step 2: Start the system

1. Download the system from https://github.com/athanassiosfaraj/clinic-emr/releases/latest (click **Source code (zip)**) and unzip it somewhere permanent, for example `C:\clinic-emr`.
2. **Windows:** double-click `install-windows.bat`.
   **Mac/Linux:** open a terminal in the folder and run `./install.sh`.
3. The first run takes 5 to 10 minutes and needs internet. Your browser then opens http://localhost:8080.

### Step 3: First-time setup

1. The "First-time setup" page asks for the clinic name, specialty, your name, a username and a password. This becomes the administrator account.
2. In **Settings**, fill in the address and phone (printed on prescriptions) and add your services and prices.
3. In **Users**, add an account for each team member (reception, nurse, other doctors). Don't share accounts.

### Using it from other devices

1. On the server computer, find its IP address: on Windows open `cmd` and run `ipconfig`, look for `IPv4 Address` (e.g. `192.168.1.20`).
2. On any device on the same network open `http://192.168.1.20:8080`.
3. Give the server a fixed IP in your router settings so the address doesn't change.
4. If it doesn't open, allow port 8080 in Windows Firewall.

### Updating

Replace the folder's files with the new version (keep `.env` and the `backups` folder), then run `install-windows.bat` or `./update.sh` again. Your data is kept and database changes apply automatically.

### Optional settings (`.env`)

| Setting | Meaning |
|---|---|
| `APP_PORT` | Port the system opens on (default 8080) |
| `TZ` | Clinic time zone (default `Africa/Cairo`) |
| `BACKUP_HOUR` | Hour of the nightly backup, 0-23 (default 2) |
| `KEEP_DAYS` | Days of backups to keep (default 30) |
| `COOKIE_SECURE` | Set to `true` only when served over HTTPS |

Run `docker compose up -d` after changing `.env`.

### If the installer shows an error

The installer stops with a message in English and Arabic. Make sure you extracted the zip first (right-click, **Extract All**) and run `install-windows.bat` from the extracted folder. If building or starting fails, the details are saved to `install-log.txt` in the folder and opened in Notepad; send that file to whoever helps you.

### Reset a password

If nobody can sign in as administrator, open a terminal in the folder and run (use your username and a new password):

```bash
docker compose exec app node scripts/reset-password.mjs doctor NewPassword123
```
