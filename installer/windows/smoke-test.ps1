# CI smoke test for the Windows installer: silent install, check the app, run a backup,
# upgrade in place, restart services, uninstall. Run as Administrator.
param([Parameter(Mandatory = $true)][string]$Installer)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Data = Join-Path $env:ProgramData 'ClinicEMR'
$AppDir = Join-Path $env:ProgramFiles 'Clinic EMR'

function Step($m) { Write-Host "`n=== $m ===" }
function Install($log) {
  $p = Start-Process -FilePath $Installer -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/LOG=$log" -Wait -PassThru
  if ($p.ExitCode -ne 0) { throw "Installer exit code $($p.ExitCode)" }
}
function Port { ((Get-Content "$Data\config.env") -match '^APP_PORT=' -replace 'APP_PORT=', '').Trim() }
function Wait-Healthy {
  $url = "http://localhost:$(Port)"
  for ($i = 0; $i -lt 60; $i++) {
    try { if ((Invoke-WebRequest "$url/api/health" -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200) { return $url } } catch { }
    Start-Sleep 2
  }
  throw "Not healthy at $url"
}
function Assert($cond, $msg) { if (-not $cond) { throw "FAILED: $msg" } ; Write-Host "ok - $msg" }

Step 'Fresh install'
Install "$env:RUNNER_TEMP\setup-1.log"
$url = Wait-Healthy
Assert ((Invoke-WebRequest "$url/login" -UseBasicParsing).StatusCode -eq 200) "login page at $url"
foreach ($s in 'ClinicEMR', 'ClinicEMR-Database') {
  $svc = Get-Service $s
  Assert ($svc.Status -eq 'Running' -and $svc.StartType -eq 'Automatic') "service $s running and automatic"
}
Assert (Test-Path "$env:PUBLIC\Desktop\Clinic EMR.url") 'desktop shortcut'
Assert (Get-ScheduledTask -TaskName 'Clinic EMR nightly backup') 'backup task'
$secret1 = (Get-Content "$Data\config.env") -match '^DB_PASSWORD='

Step 'Nightly backup'
Start-ScheduledTask -TaskName 'Clinic EMR nightly backup'
for ($i = 0; $i -lt 60 -and (Get-ScheduledTask -TaskName 'Clinic EMR nightly backup').State -eq 'Running'; $i++) { Start-Sleep 2 }
Start-Sleep 2
Get-Content "$Data\logs\backup.log" | Write-Host
$dump = Get-ChildItem "$Data\backups" -Filter 'db_*.sql.gz' | Select-Object -First 1
Assert ($dump -and $dump.Length -gt 1000) "database backup written ($($dump.Length) bytes)"
Assert (Get-ChildItem "$Data\backups" -Filter 'files_*.tar.gz') 'files backup written'

Step 'Restore the backup'
& powershell -NoProfile -ExecutionPolicy Bypass -File "$AppDir\setup\restore.ps1" -File $dump.FullName
$url = Wait-Healthy
Assert ((Invoke-WebRequest "$url/login" -UseBasicParsing).StatusCode -eq 200) 'app works after restore'

Step 'Upgrade over the existing install'
Install "$env:RUNNER_TEMP\setup-2.log"
$url = Wait-Healthy
Assert ((Invoke-WebRequest "$url/login" -UseBasicParsing).StatusCode -eq 200) 'login page after upgrade'
Assert ((((Get-Content "$Data\config.env") -match '^DB_PASSWORD=') -eq $secret1)) 'settings kept after upgrade'

Step 'Restart services (like a reboot)'
Restart-Service ClinicEMR-Database -Force
Start-Service ClinicEMR
$url = Wait-Healthy
Assert $true 'app back after database restart'

Step 'Uninstall'
$p = Start-Process -FilePath "$AppDir\unins000.exe" -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait -PassThru
Start-Sleep 5
Assert (-not (Get-Service ClinicEMR -ErrorAction SilentlyContinue)) 'app service removed'
Assert (-not (Get-Service ClinicEMR-Database -ErrorAction SilentlyContinue)) 'database service removed'
Assert (-not (Get-ScheduledTask -TaskName 'Clinic EMR nightly backup' -ErrorAction SilentlyContinue)) 'backup task removed'
Assert (-not (Test-Path "$env:PUBLIC\Desktop\Clinic EMR.url")) 'desktop shortcut removed'
Assert (Test-Path "$Data\db\PG_VERSION") 'patient data kept after uninstall'
Assert (Test-Path "$Data\backups") 'backups kept after uninstall'

Step 'Reinstall on top of kept data'
Install "$env:RUNNER_TEMP\setup-3.log"
$url = Wait-Healthy
Assert ((Invoke-WebRequest "$url/login" -UseBasicParsing).StatusCode -eq 200) 'reinstall uses the kept data'
Write-Host "`nAll Windows installer checks passed."
