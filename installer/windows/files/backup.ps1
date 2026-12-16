# Clinic EMR nightly backup (run by the "Clinic EMR nightly backup" scheduled task).
# Writes db_<date>.sql.gz (all records) and files_<date>.tar.gz (uploaded files) to
# %ProgramData%\ClinicEMR\backups and deletes backups older than KEEP_DAYS.
. (Join-Path $PSScriptRoot 'common.ps1')
$Script:LogFile = Join-Path $LogDir 'backup.log'
$AppDir = Split-Path $PSScriptRoot -Parent
$PgBin = Join-Path $AppDir 'pgsql\bin'
$BackupDir = Join-Path $DataDir 'backups'
$UploadDir = Join-Path $DataDir 'uploads'

$cfg = Read-Config
$env:PGPASSWORD = $cfg.DB_PASSWORD
$stamp = Get-Date -Format 'yyyy-MM-dd_HHmm'
$failed = $false
Write-Log "Backup $stamp started"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$part = Join-Path $BackupDir "db_$stamp.sql.gz.part"
$code = Invoke-Native "$PgBin\pg_dump.exe" @('-h', '127.0.0.1', '-p', $cfg.DB_PORT, '-U', 'clinic', '-d', 'clinic',
  '--no-owner', '--no-privileges', '--clean', '--if-exists', '-Z', '6', '-f', $part) -AllowFail
if ($code -eq 0 -and (Test-Path -LiteralPath $part)) {
  Move-Item -LiteralPath $part -Destination (Join-Path $BackupDir "db_$stamp.sql.gz") -Force
} else {
  Write-Log 'DATABASE BACKUP FAILED'
  Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
  $failed = $true
}

if (Test-Path -LiteralPath $UploadDir) {
  $code = Invoke-Native "$env:SystemRoot\System32\tar.exe" @('-czf', (Join-Path $BackupDir "files_$stamp.tar.gz"), '-C', $UploadDir, '.') -AllowFail
  if ($code -ne 0) { Write-Log 'files backup failed'; $failed = $true }
}

$keep = [int]($(if ($cfg.KEEP_DAYS) { $cfg.KEEP_DAYS } else { 30 }))
Get-ChildItem -LiteralPath $BackupDir -File |
  Where-Object { ($_.Name -like 'db_*.sql.gz' -or $_.Name -like 'files_*.tar.gz') -and $_.LastWriteTime -lt (Get-Date).AddDays(-$keep) } |
  ForEach-Object { Write-Log "Deleting old backup $($_.Name)"; Remove-Item -LiteralPath $_.FullName -Force }

Write-Log "Backup $stamp finished"
if ($failed) { exit 1 } else { exit 0 }
