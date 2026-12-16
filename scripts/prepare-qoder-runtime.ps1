param([string]$NodePath = (Get-Command node.exe -ErrorAction Stop).Source)
$ErrorActionPreference = 'Stop'
$runtimeDir = Join-Path (Split-Path $PSScriptRoot) 'qoder-runtime'
$nodeVersion = (& $NodePath --version).Trim()
if ($nodeVersion -notmatch '^v(2[4-9]|[3-9][0-9])\.\d+\.\d+$') { throw 'Qoder runtime requires Node 24 or newer.' }
$checks = (Invoke-WebRequest "https://nodejs.org/dist/$nodeVersion/SHASUMS256.txt").Content
$expected = (($checks -split "`n" | Where-Object { $_ -match '  win-x64/node.exe\s*$' }) -split '\s+')[0]
if (-not $expected -or (Get-FileHash -LiteralPath $NodePath -Algorithm SHA256).Hash -ne $expected) { throw 'Node binary does not match the official Windows x64 release.' }
Copy-Item -LiteralPath $NodePath -Destination (Join-Path $runtimeDir 'node.exe') -Force
Invoke-WebRequest "https://raw.githubusercontent.com/nodejs/node/$nodeVersion/LICENSE" -OutFile (Join-Path $runtimeDir 'NODE-LICENSE.txt')
Push-Location $runtimeDir
try {
    & npm.cmd ci --omit=dev
    if ($LASTEXITCODE -ne 0) { throw 'Qoder SDK install failed.' }
    & .\node.exe --input-type=module -e "import {query,startDaemon,accessToken} from '@qoder-ai/qoder-agent-sdk'; if (![query,startDaemon,accessToken].every(x => typeof x === 'function')) process.exit(1)"
    if ($LASTEXITCODE -ne 0) { throw 'Qoder SDK exports are unavailable.' }
    $workerPath = Join-Path $runtimeDir 'node_modules/@qoder-ai/qoder-agent-sdk/dist/_worker'
    $workerInfo = Get-Content -LiteralPath (Join-Path $workerPath 'runtime-info.json') -Raw | ConvertFrom-Json
    if ($workerInfo.target -ne 'win32-x64' -or -not (Test-Path -LiteralPath (Join-Path $workerPath $workerInfo.entrypoint) -PathType Leaf)) {
        throw 'Qoder Windows x64 worker runtime is missing or incompatible.'
    }
} finally { Pop-Location }
Write-Output "Prepared Qoder runtime with verified Node $nodeVersion. For this local installation; preserve vendor licenses."
