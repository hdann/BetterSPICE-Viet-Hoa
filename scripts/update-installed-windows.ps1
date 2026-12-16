param(
    [string]$Installer = 'D:\BetterSPICE-main\Windows-installer\BetterSPICE-1.3.0-Windows-x64-Studio-Qoder-Setup.exe',
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$installDir = 'D:\BetterSPICE Việt hóa'
$registration = Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\BetterSPICE Việt hóa'
if ($registration.InstallLocation.Trim('"') -ne $installDir) {
    throw "BetterSPICE is registered at '$($registration.InstallLocation)', expected '$installDir'. Update stopped."
}
if (-not (Test-Path -LiteralPath (Join-Path $installDir 'betterspice.exe') -PathType Leaf)) {
    throw "No installed BetterSPICE found at '$installDir'."
}
if (-not (Test-Path -LiteralPath $Installer -PathType Leaf)) {
    throw "Installer not found: '$Installer'."
}
$hash = (Get-FileHash -LiteralPath $Installer -Algorithm SHA256).Hash
if ($DryRun) {
    Write-Output "Ready to update in place: $installDir"
    Write-Output "Installer SHA256: $hash"
    return
}
if (Get-Process betterspice -ErrorAction SilentlyContinue) {
    throw 'BetterSPICE is running. Save your circuit, close the app, then run this update again.'
}

$process = Start-Process -FilePath $Installer -ArgumentList '/S', "/D=$installDir" -Wait -PassThru -WindowStyle Hidden
if ($process.ExitCode -ne 0) {
    throw "BetterSPICE installer failed (exit code $($process.ExitCode))."
}
if (-not (Test-Path -LiteralPath (Join-Path $installDir 'betterspice.exe') -PathType Leaf)) {
    throw 'Installer finished but betterspice.exe is missing.'
}
Write-Output "Updated BetterSPICE in place at $installDir. No separate uninstall step was needed."
