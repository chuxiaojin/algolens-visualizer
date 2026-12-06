param(
    [int]$Port = 8788
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$WorkDir = Join-Path $RootDir "_work"
$TmpDir = Join-Path $WorkDir "tmp"
$CacheDir = Join-Path $WorkDir "cache"

New-Item -ItemType Directory -Force -Path $TmpDir, $CacheDir, (Join-Path $WorkDir "data"), (Join-Path $WorkDir "build\sandbox") | Out-Null

$env:TEMP = $TmpDir
$env:TMP = $TmpDir
$env:npm_config_cache = Join-Path $CacheDir "npm"
$env:XDG_CACHE_HOME = $CacheDir
$env:PORT = "$Port"

Set-Location $RootDir

if (-not (Test-Path (Join-Path $WorkDir "output\dist\index.html"))) {
    Write-Host "[AlgoLens] Building frontend bundle..."
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "[AlgoLens] Starting platform on http://127.0.0.1:$Port ..."
npx.cmd tsx server/index.ts
