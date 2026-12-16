# Resets a Clinic EMR user's password. Run from an Administrator PowerShell:
#   & "C:\Program Files\Clinic EMR\setup\reset-password.ps1" admin NewPassword123
param([Parameter(Mandatory = $true)][string]$Username, [Parameter(Mandatory = $true)][string]$Password)
$AppDir = Split-Path $PSScriptRoot -Parent
& (Join-Path $AppDir 'node\node.exe') (Join-Path $AppDir 'service\start.mjs') --reset-password $Username $Password
