# Clinic EMR: configures the database, Windows services, firewall, nightly backup and shortcuts.
# Run by the setup wizard after it copies the files (as Administrator). Safe to run again:
# an upgrade or repair keeps the existing database, settings and passwords.
param([Parameter(Mandatory = $true)][string]$AppDir)

. (Join-Path $PSScriptRoot 'common.ps1')

New-Item -ItemType Directory -Force -Path $DataDir, $LogDir | Out-Null
$Script:LogFile = Join-Path $LogDir 'install.log'
Write-Log '===== Clinic EMR setup started ====='
Write-Log "Program folder: $AppDir"
Write-Log "Data folder:    $DataDir"

$PgBin = Join-Path $AppDir 'pgsql\bin'

# Patient data: only SYSTEM and Administrators may open it. The folder gets explicit
# permissions; everything inside just inherits them.
function Set-DataAcl {
  $icacls = "$env:SystemRoot\System32\icacls.exe"
  Invoke-Native $icacls @($DataDir, '/inheritance:r', '/grant:r', '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F', '/C', '/Q') | Out-Null
  $me = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
  if ($me -ne 'S-1-5-18') { Invoke-Native $icacls @($DataDir, '/remove:g', "*$me", '/C', '/Q') -AllowFail | Out-Null }
  Invoke-Native $icacls @((Join-Path $DataDir '*'), '/reset', '/T', '/C', '/Q') -AllowFail | Out-Null
}
$DbDir = Join-Path $DataDir 'db'

try {
  foreach ($d in 'uploads', 'backups') { New-Item -ItemType Directory -Force -Path (Join-Path $DataDir $d) | Out-Null }

  Set-DataAcl

  # ---- Settings (created once, then kept) ----
  $cfg = Read-Config
  $changed = $false
  if (-not $cfg.DB_PASSWORD) { $cfg.DB_PASSWORD = New-Secret 32; $changed = $true }
  if (-not $cfg.SESSION_SECRET) { $cfg.SESSION_SECRET = New-Secret 48; $changed = $true }
  if (-not $cfg.APP_PORT) {
    $cfg.APP_PORT = (8080..8099 | Where-Object { Test-PortFree $_ } | Select-Object -First 1)
    if (-not $cfg.APP_PORT) { throw 'No free port between 8080 and 8099.' }
    $changed = $true
  }
  if (-not $cfg.DB_PORT) {
    $cfg.DB_PORT = (54329..54339 | Where-Object { Test-PortFree $_ } | Select-Object -First 1)
    if (-not $cfg.DB_PORT) { throw 'No free port for the database between 54329 and 54339.' }
    $changed = $true
  }
  foreach ($kv in @{ TZ = 'Africa/Cairo'; BACKUP_HOUR = '2'; KEEP_DAYS = '30'; COOKIE_SECURE = 'false' }.GetEnumerator()) {
    if (-not $cfg[$kv.Key]) { $cfg[$kv.Key] = $kv.Value; $changed = $true }
  }
  if ($changed) {
    $lines = @(
      '# Clinic EMR settings. Keep this file private: it holds the database password.',
      '# After changing it, restart the "Clinic EMR" service (or the computer).',
      "DB_PASSWORD=$($cfg.DB_PASSWORD)",
      "SESSION_SECRET=$($cfg.SESSION_SECRET)",
      '# Web address: http://localhost:APP_PORT',
      "APP_PORT=$($cfg.APP_PORT)",
      "DB_PORT=$($cfg.DB_PORT)",
      "TZ=$($cfg.TZ)",
      '# Hour of the nightly backup (0-23) and how many days of backups to keep',
      "BACKUP_HOUR=$($cfg.BACKUP_HOUR)",
      "KEEP_DAYS=$($cfg.KEEP_DAYS)",
      "COOKIE_SECURE=$($cfg.COOKIE_SECURE)")
    Set-Content -LiteralPath $ConfigFile -Value $lines -Encoding ASCII
    Write-Log 'Wrote settings file config.env'
  } else {
    Write-Log 'Keeping existing settings file config.env'
  }
  $env:PGPASSWORD = $cfg.DB_PASSWORD

  # ---- Remove old service registrations (upgrade / repair) ----
  Stop-ServiceSafe $AppService
  Stop-ServiceSafe $DbService
  $winsw = Join-Path $AppDir 'service\ClinicEMR.exe'
  if (Get-ServiceSafe $AppService) { Invoke-Native $winsw @('uninstall') -AllowFail | Out-Null }
  if (Get-ServiceSafe $DbService) { Invoke-Native "$PgBin\pg_ctl.exe" @('unregister', '-N', $DbService) -AllowFail | Out-Null }
  Start-Sleep -Seconds 2

  # ---- Database ----
  if (-not (Test-Path -LiteralPath (Join-Path $DbDir 'PG_VERSION'))) {
    Write-Log 'Creating a new database cluster'
    if (Test-Path -LiteralPath $DbDir) { Remove-Item -LiteralPath $DbDir -Recurse -Force }
    $pwFile = Join-Path $DataDir 'initdb-pw.tmp'
    Set-Content -LiteralPath $pwFile -Value $cfg.DB_PASSWORD -Encoding ASCII -NoNewline
    # initdb drops admin rights while it runs, so let this user write here for a moment
    $me = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    Invoke-Native "$env:SystemRoot\System32\icacls.exe" @($DataDir, '/grant', "*${me}:(OI)(CI)F", '/C', '/Q') | Out-Null
    try {
      Invoke-Native "$PgBin\initdb.exe" @('-D', $DbDir, '-U', 'clinic', "--pwfile=$pwFile", '-A', 'scram-sha-256', '-E', 'UTF8', '--no-locale') | Out-Null
    } finally {
      Remove-Item -LiteralPath $pwFile -Force -ErrorAction SilentlyContinue
      Set-DataAcl
    }
  }
  # Our settings go in a separate file so upgrades can rewrite them safely.
  $includeLine = "include_if_exists = 'clinic.conf'"
  $mainConf = Join-Path $DbDir 'postgresql.conf'
  if (-not (Select-String -LiteralPath $mainConf -SimpleMatch $includeLine -Quiet)) {
    Add-Content -LiteralPath $mainConf -Value "`r`n# Clinic EMR`r`n$includeLine" -Encoding ASCII
  }
  Set-Content -LiteralPath (Join-Path $DbDir 'clinic.conf') -Encoding ASCII -Value @(
    "port = $($cfg.DB_PORT)",
    "listen_addresses = 'localhost'",
    "timezone = '$($cfg.TZ)'",
    "log_timezone = '$($cfg.TZ)'",
    'logging_collector = on',
    "log_directory = 'log'",
    'log_rotation_age = 7d',
    'log_truncate_on_rotation = on',
    "log_filename = 'postgresql-%a.log'")


  Invoke-Native "$PgBin\pg_ctl.exe" @('register', '-N', $DbService, '-D', $DbDir, '-S', 'auto', '-w', '-t', '120') | Out-Null
  Invoke-Native "$env:SystemRoot\System32\sc.exe" @('description', $DbService, 'Clinic EMR database (PostgreSQL)') | Out-Null
  Invoke-Native "$env:SystemRoot\System32\sc.exe" @('failure', $DbService, 'reset=', '3600', 'actions=', 'restart/10000/restart/30000/restart/60000') | Out-Null
  Write-Log "Starting $DbService"
  Start-Service -Name $DbService

  $ErrorActionPreference = 'Continue'   # pg_isready/psql may write to stderr while waiting
  $ready = $false
  for ($i = 0; $i -lt 60; $i++) {
    & "$PgBin\pg_isready.exe" -h 127.0.0.1 -p $cfg.DB_PORT -U clinic -d postgres 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 2
  }
  if (-not $ready) { throw 'The database did not start. See the log folder inside the db folder.' }

  $exists = & "$PgBin\psql.exe" -h 127.0.0.1 -p $cfg.DB_PORT -U clinic -d postgres -tAc "select 1 from pg_database where datname = 'clinic'" 2>$null
  $ErrorActionPreference = 'Stop'
  if ("$exists".Trim() -ne '1') {
    Invoke-Native "$PgBin\createdb.exe" @('-h', '127.0.0.1', '-p', $cfg.DB_PORT, '-U', 'clinic', 'clinic') | Out-Null
    Write-Log 'Created database "clinic"'
  }

  # ---- Web app service (applies migrations, then serves) ----
  Invoke-Native $winsw @('install') | Out-Null
  Write-Log "Starting $AppService"
  Start-Service -Name $AppService

  $url = "http://localhost:$($cfg.APP_PORT)"
  $healthy = $false
  for ($i = 0; $i -lt 90; $i++) {
    try {
      $r = Invoke-WebRequest -Uri "$url/api/health" -UseBasicParsing -TimeoutSec 5
      if ($r.StatusCode -eq 200) { $healthy = $true; break }
    } catch { }
    Start-Sleep -Seconds 2
  }
  if (-not $healthy) { throw "The web app did not answer at $url. See ClinicEMR.err.log in $LogDir." }
  Write-Log "Web app is running at $url"

  # ---- Firewall: let other devices on the clinic network open it ----
  try {
    Get-NetFirewallRule -DisplayName $FirewallRule -ErrorAction SilentlyContinue | Remove-NetFirewallRule
    New-NetFirewallRule -DisplayName $FirewallRule -Description 'Clinic EMR web app' -Direction Inbound -Protocol TCP `
      -LocalPort $cfg.APP_PORT -Action Allow -Profile Domain, Private | Out-Null
    Write-Log "Firewall: allowed TCP $($cfg.APP_PORT) on private networks"
  } catch { Write-Log "Firewall rule not added: $_" }

  # ---- Nightly backup (runs at the next start-up if the computer was off) ----
  $action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" `
    -Argument ('-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f (Join-Path $AppDir 'setup\backup.ps1'))
  $trigger = New-ScheduledTaskTrigger -Daily -At ([datetime]::Today.AddHours([int]$cfg.BACKUP_HOUR))
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Hours 2)
  $principal = New-ScheduledTaskPrincipal -UserId 'S-1-5-18' -LogonType ServiceAccount -RunLevel Highest
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
  Write-Log "Nightly backup scheduled at $($cfg.BACKUP_HOUR):00"

  # ---- Shortcuts ----
  $icon = Join-Path $AppDir 'clinic.ico'
  $urlFile = @('[InternetShortcut]', "URL=$url/", "IconFile=$icon", 'IconIndex=0')
  $menuDir = Join-Path ([Environment]::GetFolderPath('CommonPrograms')) 'Clinic EMR'
  New-Item -ItemType Directory -Force -Path $menuDir | Out-Null
  Set-Content -LiteralPath (Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Clinic EMR.url') -Value $urlFile -Encoding ASCII
  Set-Content -LiteralPath (Join-Path $menuDir 'Clinic EMR.url') -Value $urlFile -Encoding ASCII

  Write-Log '===== Clinic EMR setup finished ====='
  exit 0
} catch {
  Write-Log "SETUP FAILED: $_"
  Write-Log $_.ScriptStackTrace
  exit 1
}
