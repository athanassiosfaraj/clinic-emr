# Backups and restore · النسخ الاحتياطي والاسترجاع

[العربية](#العربية) · [English](#english)

## العربية

### كيف يعمل النسخ الاحتياطي؟

- كل ليلة (الساعة ٢ صباحاً افتراضياً) يحفظ النظام ملفين داخل مجلد `backups`:
  - `db_التاريخ.sql.gz`: كل بيانات المرضى والزيارات والفواتير.
  - `files_التاريخ.tar.gz`: الملفات المرفوعة (تحاليل، أشعة).
- يحتفظ بآخر ٣٠ يوماً ويحذف الأقدم تلقائياً.
- من صفحة **النسخ الاحتياطي** (للمدير فقط) يمكنك تنزيل نسخة فورية أو أي نسخة ليلية.

### مهم جداً

النسخة الموجودة على نفس الجهاز لا تحميك إذا تعطل الجهاز أو سُرق. **انسخ مجلد `backups` أسبوعياً على فلاشة أو على Google Drive / OneDrive.** يمكنك جعل مجلد `backups` داخل مجلد OneDrive ليتزامن تلقائياً.

### الاسترجاع

1. افتح Terminal (أو PowerShell في ويندوز) داخل مجلد النظام.
2. أوقف التطبيق: `docker compose stop app`
3. استرجع قاعدة البيانات (غيّر اسم الملف):
   - ماك/لينكس: `gunzip -c backups/db_2026-12-05_0200.sql.gz | docker compose exec -T db psql -U clinic -d clinic`
   - ويندوز (PowerShell): فك ضغط الملف أولاً بـ 7-Zip ليصبح `.sql` ثم:
     `Get-Content backups\db_2026-12-05_0200.sql | docker compose exec -T db psql -U clinic -d clinic`
4. استرجع الملفات المرفوعة (اختياري):
   `docker compose run --rm -v ./backups:/b --entrypoint sh app -c "cd /data/uploads && tar -xzf /b/files_2026-12-05_0200.tar.gz"`
5. شغّل التطبيق: `docker compose start app`

### النقل إلى جهاز جديد

ثبّت النظام على الجهاز الجديد كالمعتاد، ثم انسخ ملف `.env` ومجلد `backups` من الجهاز القديم، ثم اتبع خطوات الاسترجاع.

## English

### How backups work

- Every night (2 AM by default) two files are written to the `backups` folder: `db_<date>.sql.gz` (all records) and `files_<date>.tar.gz` (uploaded files).
- The last 30 days are kept.
- Admins can download a fresh backup, or any nightly one, from the **Backups** page.

### Important

A backup on the same computer won't help if that computer fails or is stolen. **Copy the `backups` folder to a USB drive or cloud storage every week.** Placing the folder inside OneDrive/Google Drive makes this automatic.

### Restore

1. Open a terminal in the system folder.
2. Stop the app: `docker compose stop app`
3. Restore the database (change the file name):
   `gunzip -c backups/db_2026-12-05_0200.sql.gz | docker compose exec -T db psql -U clinic -d clinic`
   On Windows PowerShell, unzip the file to `.sql` first (e.g. with 7-Zip), then:
   `Get-Content backups\db_2026-12-05_0200.sql | docker compose exec -T db psql -U clinic -d clinic`
4. Restore uploaded files (optional):
   `docker compose run --rm -v ./backups:/b --entrypoint sh app -c "cd /data/uploads && tar -xzf /b/files_2026-12-05_0200.tar.gz"`
5. Start the app: `docker compose start app`

### Moving to a new computer

Install the system on the new computer, copy `.env` and the `backups` folder from the old one, then follow the restore steps.
