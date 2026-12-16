# Shared helpers for the Clinic EMR Windows scripts. Windows PowerShell 5.1 compatible, ASCII only.
$ErrorActionPreference = 'Stop'

$Script:DataDir = Join-Path $env:ProgramData 'ClinicEMR'
$Script:LogDir = Join-Path $Script:DataDir 'logs'
$Script:ConfigFile = Join-Path $Script:DataDir 'config.env'
$Script:DbService = 'ClinicEMR-Database'
$Script:AppService = 'ClinicEMR'
$Script:TaskName = 'Clinic EMR nightly backup'
$Script:FirewallRule = 'Clinic EMR'

function Write-Log {
  param([string]$Message, [string]$File = $Script:LogFile)
  $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
  Write-Host $line
  if ($File) {
    try { Add-Content -LiteralPath $File -Value $line -Encoding UTF8 } catch { }
  }
}

# Runs a program, logs its output, and throws if it fails (unless -AllowFail).
function Invoke-Native {
  param([string]$Exe, [string[]]$Arguments = @(), [switch]$AllowFail)
  Write-Log ("> " + (Split-Path $Exe -Leaf) + ' ' + ($Arguments -join ' '))
  $old = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $out = & $Exe @Arguments 2>&1 | ForEach-Object { "$_" }
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $old
  }
  foreach ($l in $out) { if ($l -and $l.Trim()) { Write-Log "  $l" } }
  if ($code -ne 0 -and -not $AllowFail) { throw "$(Split-Path $Exe -Leaf) failed with exit code $code" }
  return $code
}

function Read-Config {
  $cfg = @{}
  if (Test-Path -LiteralPath $Script:ConfigFile) {
    foreach ($line in Get-Content -LiteralPath $Script:ConfigFile) {
      if ($line -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$') { $cfg[$Matches[1]] = $Matches[2] }
    }
  }
  return $cfg
}

function Test-PortFree {
  param([int]$Port)
  $listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
  return -not ($listeners | Where-Object { $_.Port -eq $Port })
}

function New-Secret {
  param([int]$Length)
  $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'.ToCharArray()
  $bytes = New-Object byte[] $Length
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  return -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })
}

function Get-ServiceSafe {
  param([string]$Name)
  return Get-Service -Name $Name -ErrorAction SilentlyContinue
}

function Stop-ServiceSafe {
  param([string]$Name)
  $s = Get-ServiceSafe $Name
  if ($s -and $s.Status -ne 'Stopped') {
    Write-Log "Stopping service $Name"
    try { Stop-Service -Name $Name -Force -ErrorAction Stop } catch { Write-Log "  could not stop ${Name}: $_" }
    try { $s.WaitForStatus('Stopped', (New-TimeSpan -Seconds 60)) } catch { }
  }
}

function Remove-Shortcuts {
  foreach ($p in @(
      (Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Clinic EMR.url'),
      (Join-Path ([Environment]::GetFolderPath('CommonPrograms')) 'Clinic EMR\Clinic EMR.url'))) {
    if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force }
  }
}
