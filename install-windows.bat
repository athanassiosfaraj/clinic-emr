@echo off
chcp 65001 >nul
REM Clinic EMR installer for Windows. Requires Docker Desktop: https://www.docker.com/products/docker-desktop/
cd /d "%~dp0"
where docker >nul 2>nul
if errorlevel 1 (
  echo Docker Desktop is not installed. Please install it from https://www.docker.com/products/docker-desktop/ then run this file again.
  echo برجاء تثبيت Docker Desktop أولاً ثم تشغيل هذا الملف مرة أخرى.
  pause
  exit /b 1
)
docker info >nul 2>nul
if errorlevel 1 (
  echo Docker Desktop is not running. Open Docker Desktop, wait until it says "Engine running", then run this file again.
  echo برجاء فتح برنامج Docker Desktop والانتظار حتى يظهر Engine running ثم تشغيل هذا الملف مرة أخرى.
  pause
  exit /b 1
)
if not exist .env (
  powershell -NoProfile -Command "$r={param($n) -join ((48..57)+(65..90)+(97..122) | Get-Random -Count $n | %% {[char]$_})}; (Get-Content .env.example) -replace '^DB_PASSWORD=.*', ('DB_PASSWORD=' + (& $r 32)) -replace '^SESSION_SECRET=.*', ('SESSION_SECRET=' + (& $r 48)) | Set-Content -Encoding ascii .env"
  echo Created .env with random passwords.
)
if not exist backups mkdir backups
docker compose up -d --build
if errorlevel 1 (
  echo Something went wrong. Make sure Docker Desktop is running, then try again.
  pause
  exit /b 1
)
echo.
echo Clinic EMR is starting. Opening http://localhost:8080 ...
echo النظام يعمل الآن. افتح المتصفح على http://localhost:8080
timeout /t 15 >nul
start http://localhost:8080
pause
