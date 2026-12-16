# Restores a Clinic EMR backup. Run from an Administrator PowerShell, for example:
#   & "C:\Program Files\Clinic EMR\setup\restore.ps1" -File "C:\ProgramData\ClinicEMR\backups\db_2026-12-05_0200.sql.gz"
# Add -Files "...\files_2026-12-05_0200.tar.gz" to restore uploaded files too.
# The backup file can also be one downloaded from the Backups page, or made by the Docker version.
param([Parameter(Mandatory = $true)][string]$File, [string]$Files)
. (Join-Path $PSScriptRoot 'common.ps1')
$Script:LogFile = Join-Path $LogDir 'restore.log'
$AppDir = Split-Path $PSScriptRoot -Parent
$PgBin = Join-Path $AppDir 'pgsql\bin'
$cfg = Read-Config
$env:PGPASSWORD = $cfg.DB_PASSWORD

if (-not (Test-Path -LiteralPath $File)) { throw "File not found: $File" }
Write-Log "Restoring $File"
$sqlFile = $File
$tmp = $null
if ($File -like '*.gz') {
  $tmp = Join-Path $env:TEMP ("clinic-restore-{0}.sql" -f [guid]::NewGuid())
  $in = [System.IO.File]::OpenRead((Resolve-Path -LiteralPath $File))
  $gz = New-Object System.IO.Compression.GZipStream($in, [System.IO.Compression.CompressionMode]::Decompress)
  $out = [System.IO.File]::Create($tmp)
  try { $gz.CopyTo($out) } finally { $out.Dispose(); $gz.Dispose(); $in.Dispose() }
  $sqlFile = $tmp
}

Stop-ServiceSafe $AppService
try {
  Invoke-Native "$PgBin\psql.exe" @('-h', '127.0.0.1', '-p', $cfg.DB_PORT, '-U', 'clinic', '-d', 'clinic', '-v', 'ON_ERROR_STOP=0', '-q', '-f', $sqlFile) | Out-Null
  if ($Files) {
    Write-Log "Restoring uploaded files from $Files"
    Invoke-Native "$env:SystemRoot\System32\tar.exe" @('-xzf', $Files, '-C', (Join-Path $DataDir 'uploads')) | Out-Null
  }
} finally {
  if ($tmp) { Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue }
  Start-Service -Name $AppService
}
Write-Log 'Restore finished'
