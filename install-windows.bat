@echo off
setlocal
chcp 65001 >nul
title Clinic EMR installer
REM Clinic EMR installer for Windows. Requires Docker Desktop: https://www.docker.com/products/docker-desktop/
REM Every problem ends at a message that stays on screen, and details are saved to install-log.txt.
cd /d "%~dp0"
echo ==========================================================
echo   Clinic EMR installer
echo   تثبيت نظام العيادة
echo ==========================================================
echo.

REM Running the file from inside the zip (without extracting) leaves the other files behind.
if not exist "docker-compose.yml" goto not_extracted
if not exist ".env.example" goto not_extracted

echo [1/4] Checking Docker Desktop...
where docker >nul 2>nul
if errorlevel 1 goto no_docker
docker info >nul 2>nul
if errorlevel 1 goto docker_not_running

echo [2/4] Preparing settings...
if exist .env goto env_ready
powershell -NoProfile -Command "$r={param($n) -join ((48..57)+(65..90)+(97..122) | Get-Random -Count $n | %% {[char]$_})}; (Get-Content .env.example) -replace '^DB_PASSWORD=.*', ('DB_PASSWORD=' + (& $r 32)) -replace '^SESSION_SECRET=.*', ('SESSION_SECRET=' + (& $r 48)) | Set-Content -Encoding ascii .env"
if not exist .env goto env_failed
echo       Created .env with random passwords.
:env_ready
if not exist backups mkdir backups
set "PORT=8080"
for /f "tokens=2 delims==" %%a in ('findstr /b /c:"APP_PORT=" .env') do set "PORT=%%a"

echo [3/4] Building and starting the system. The first time takes 5 to 10 minutes and needs internet...
echo       جاري التثبيت. أول مرة تأخذ من ٥ إلى ١٠ دقائق وتحتاج إنترنت...
docker compose up -d --build
if errorlevel 1 goto compose_failed

echo [4/4] Waiting for the system to be ready...
powershell -NoProfile -Command "for ($i = 0; $i -lt 90; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 'http://localhost:%PORT%/api/health'; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Seconds 2 }; exit 1"
if errorlevel 1 goto not_ready

echo.
echo ==========================================================
echo   Clinic EMR is running: http://localhost:%PORT%
echo   النظام يعمل الآن: http://localhost:%PORT%
echo ==========================================================
start "" "http://localhost:%PORT%"
goto finish

:not_extracted
echo.
echo ERROR: This file was opened from inside the zip, or the folder is incomplete.
echo Right-click clinic-emr.zip, choose "Extract All...", open the extracted folder
echo and double-click install-windows.bat there.
echo.
echo خطأ: يجب فك ضغط الملف أولاً. اضغط على clinic-emr.zip بالزر الأيمن واختر Extract All
echo ثم افتح المجلد الجديد واضغط مرتين على install-windows.bat من داخله.
goto finish

:no_docker
echo.
echo ERROR: Docker Desktop is not installed.
echo Install it from https://www.docker.com/products/docker-desktop/ then run this file again.
echo.
echo خطأ: برنامج Docker Desktop غير مثبت. ثبته من الرابط أعلاه ثم شغل هذا الملف مرة أخرى.
goto finish

:docker_not_running
echo.
echo ERROR: Docker Desktop is installed but not running.
echo Open Docker Desktop from the Start menu, wait until it says "Engine running",
echo then run this file again.
echo.
echo خطأ: برنامج Docker Desktop غير مفتوح. افتحه من قائمة ابدأ وانتظر حتى يظهر Engine running
echo ثم شغل هذا الملف مرة أخرى.
goto finish

:env_failed
echo.
echo ERROR: Could not create the settings file .env in this folder.
echo Move the folder somewhere you can write to, for example C:\clinic-emr, and try again.
echo.
echo خطأ: لم يتم إنشاء ملف الإعدادات. انقل المجلد إلى C:\clinic-emr وحاول مرة أخرى.
goto finish

:compose_failed
echo.
echo ERROR: The system could not be built or started. Saving details to install-log.txt ...
echo خطأ: لم يتم تشغيل النظام. يتم حفظ التفاصيل في ملف install-log.txt ...
call :write_log
goto finish

:not_ready
echo.
echo ERROR: The system started but is not answering on http://localhost:%PORT%
echo Saving details to install-log.txt ...
echo خطأ: النظام لا يستجيب. يتم حفظ التفاصيل في ملف install-log.txt ...
call :write_log
goto finish

:write_log
> install-log.txt echo Clinic EMR install log %DATE% %TIME%
>> install-log.txt ver
>> install-log.txt docker version 2>&1
>> install-log.txt echo.
>> install-log.txt echo ===== docker compose build =====
docker compose build >> install-log.txt 2>&1
>> install-log.txt echo.
>> install-log.txt echo ===== docker compose up =====
docker compose up -d >> install-log.txt 2>&1
>> install-log.txt echo.
>> install-log.txt echo ===== docker compose ps =====
docker compose ps -a >> install-log.txt 2>&1
>> install-log.txt echo.
>> install-log.txt echo ===== logs =====
docker compose logs --tail 80 >> install-log.txt 2>&1
echo Please send the file install-log.txt from this folder to the person who helps you.
echo برجاء إرسال ملف install-log.txt الموجود في هذا المجلد لمن يساعدك.
start "" notepad install-log.txt
exit /b 0

:finish
echo.
echo Press any key to close this window.
echo اضغط أي زر لإغلاق هذه النافذة.
pause >nul
endlocal
