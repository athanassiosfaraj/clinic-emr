# Builds the Clinic EMR Windows installer. Run on Windows from the repository root:
#   powershell -ExecutionPolicy Bypass -File installer\windows\build.ps1
# Needs Node.js 22 + npm (to build the app) and Inno Setup 6.5+ (ISCC.exe).
# Downloads: Node.js runtime, PostgreSQL 17 binaries, WinSW service wrapper.
param(
  [string]$NodeVersion = '22',          # major version, latest release is used
  [string[]]$PgVersions = @('17.12', '17.11', '17.10', '17.9', '17.8', '17.7', '17.6', '17.5'),
  [switch]$SkipAppBuild
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Here = $PSScriptRoot
$Cache = Join-Path $Here 'cache'
$Stage = Join-Path $Here 'stage'
New-Item -ItemType Directory -Force -Path $Cache | Out-Null
if (Test-Path $Stage) { Remove-Item $Stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $Stage | Out-Null

function Get-File([string]$Url, [string]$Out) {
  if (-not (Test-Path $Out)) {
    Write-Host "Downloading $Url"
    Invoke-WebRequest -Uri $Url -OutFile "$Out.part" -UseBasicParsing
    Move-Item "$Out.part" $Out
  }
}
function Assert-Hash([string]$File, [string]$Expected) {
  $actual = (Get-FileHash $File -Algorithm SHA256).Hash
  if ($actual -ne $Expected.ToUpper()) { Remove-Item $File; throw "Checksum mismatch for $File" }
}

# ---- 1. The web app (Next.js standalone build) ----
Push-Location $Root
try {
  if (-not $SkipAppBuild) {
    $env:NEXT_TELEMETRY_DISABLED = '1'
    npm ci --no-audit --no-fund; if ($LASTEXITCODE) { throw 'npm ci failed' }
    npm run build; if ($LASTEXITCODE) { throw 'npm run build failed' }
  }
  $app = Join-Path $Stage 'app'
  Copy-Item '.next\standalone' $app -Recurse
  Copy-Item '.next\static' (Join-Path $app '.next\static') -Recurse
  foreach ($d in 'public', 'drizzle', 'scripts') { Copy-Item $d (Join-Path $app $d) -Recurse -Force }
  # full copies of the database libraries for the migration and password scripts
  foreach ($m in 'drizzle-orm', 'postgres', 'bcryptjs') {
    $dest = Join-Path $app "node_modules\$m"
    if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
    Copy-Item "node_modules\$m" $dest -Recurse
  }
  Get-ChildItem $app -Filter '.env*' -Force | Remove-Item -Force
  Copy-Item 'src\app\favicon.ico' (Join-Path $Stage 'clinic.ico')
  $version = (Get-Content package.json -Raw | ConvertFrom-Json).version
} finally { Pop-Location }

# ---- 2. Node.js runtime (node.exe only) ----
$shas = (Invoke-WebRequest "https://nodejs.org/dist/latest-v$NodeVersion.x/SHASUMS256.txt" -UseBasicParsing).Content
$line = ($shas -split "`n") | Where-Object { $_ -match 'node-v[\d.]+-win-x64\.zip$' } | Select-Object -First 1
$nodeHash, $nodeZip = ($line.Trim() -split '\s+')
$nodeVer = $nodeZip -replace '^node-(v[\d.]+)-win-x64\.zip$', '$1'
Get-File "https://nodejs.org/dist/$nodeVer/$nodeZip" (Join-Path $Cache $nodeZip)
Assert-Hash (Join-Path $Cache $nodeZip) $nodeHash
$tmp = Join-Path $Cache 'node-x'
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive (Join-Path $Cache $nodeZip) $tmp
New-Item -ItemType Directory -Force -Path (Join-Path $Stage 'node') | Out-Null
$nodeDir = Join-Path $tmp ($nodeZip -replace '\.zip$', '')
Copy-Item (Join-Path $nodeDir 'node.exe'), (Join-Path $nodeDir 'LICENSE') (Join-Path $Stage 'node')
Write-Host "Node.js $nodeVer"

# ---- 3. PostgreSQL 17 binaries (EnterpriseDB zip) ----
$pgZip = $null
foreach ($v in $PgVersions) {
  $name = "postgresql-$v-1-windows-x64-binaries.zip"
  $out = Join-Path $Cache $name
  try { Get-File "https://get.enterprisedb.com/postgresql/$name" $out; $pgZip = $out; $pgVer = $v; break }
  catch { Write-Host "  PostgreSQL $v not available: $($_.Exception.Message)"; Remove-Item "$out.part" -ErrorAction SilentlyContinue }
}
if (-not $pgZip) { throw 'Could not download PostgreSQL 17 binaries' }
$tmp = Join-Path $Cache 'pg-x'
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive $pgZip $tmp
$pg = Join-Path $Stage 'pgsql'
New-Item -ItemType Directory -Force -Path $pg | Out-Null
foreach ($d in 'bin', 'lib', 'share') { Copy-Item (Join-Path $tmp "pgsql\$d") (Join-Path $pg $d) -Recurse }
Get-ChildItem (Join-Path $pg 'lib') -Filter '*.lib' | Remove-Item -Force   # link libraries, not needed to run
Get-ChildItem $pg -Recurse -Filter '*.pdb' | Remove-Item -Force
Write-Host "PostgreSQL $pgVer"

# ---- 4. WinSW (runs node as a Windows service) ----
$winsw = Join-Path $Cache 'WinSW-x64-2.12.0.exe'
Get-File 'https://github.com/winsw/winsw/releases/download/v2.12.0/WinSW-x64.exe' $winsw
Assert-Hash $winsw '05b82d46ad331cc16bdc00de5c6332c1ef818df8ceefcd49c726553209b3a0da'
$svc = Join-Path $Stage 'service'
New-Item -ItemType Directory -Force -Path $svc | Out-Null
Copy-Item $winsw (Join-Path $svc 'ClinicEMR.exe')
Copy-Item (Join-Path $Here 'files\ClinicEMR.xml'), (Join-Path $Here 'files\start.mjs') $svc

# ---- 5. Setup scripts ----
$setup = Join-Path $Stage 'setup'
New-Item -ItemType Directory -Force -Path $setup | Out-Null
Get-ChildItem (Join-Path $Here 'files') -Filter '*.ps1' | Copy-Item -Destination $setup

# ---- 6. Compile the installer ----
$iscc = @("${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 6\ISCC.exe", "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe") |
  Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw 'Inno Setup 6 (ISCC.exe) not found' }
& $iscc "/DAppVersion=$version" (Join-Path $Here 'clinic-emr.iss')
if ($LASTEXITCODE) { throw 'ISCC failed' }
Get-ChildItem (Join-Path $Here 'output') -Filter '*.exe' | ForEach-Object { Write-Host "Built $($_.FullName) ($([math]::Round($_.Length / 1MB)) MB)" }
