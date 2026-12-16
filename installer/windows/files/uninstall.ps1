# Clinic EMR: removes the services, backup task, firewall rule and shortcuts.
# The data folder (%ProgramData%\ClinicEMR: database, uploads, backups) is kept on purpose.
param([Parameter(Mandatory = $true)][string]$AppDir)
. (Join-Path $PSScriptRoot 'common.ps1')
if (Test-Path -LiteralPath $LogDir) { $Script:LogFile = Join-Path $LogDir 'install.log' }
Write-Log '===== Clinic EMR uninstall ====='
try {
  Stop-ServiceSafe $AppService
  Stop-ServiceSafe $DbService
  if (Get-ServiceSafe $AppService) { Invoke-Native (Join-Path $AppDir 'service\ClinicEMR.exe') @('uninstall') -AllowFail | Out-Null }
  if (Get-ServiceSafe $DbService) { Invoke-Native (Join-Path $AppDir 'pgsql\bin\pg_ctl.exe') @('unregister', '-N', $DbService) -AllowFail | Out-Null }
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
  Get-NetFirewallRule -DisplayName $FirewallRule -ErrorAction SilentlyContinue | Remove-NetFirewallRule
  Remove-Shortcuts
  # wait for the processes to exit so their files can be deleted
  Get-Process node, postgres -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($AppDir, [StringComparison]::OrdinalIgnoreCase) } |
    Stop-Process -Force -ErrorAction SilentlyContinue
  Write-Log "Uninstalled. Data kept in $DataDir"
} catch {
  Write-Log "Uninstall problem: $_"
}
exit 0
