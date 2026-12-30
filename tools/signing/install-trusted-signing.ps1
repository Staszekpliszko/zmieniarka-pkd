# F3.5.ext — Pobiera Microsoft Trusted Signing Client (Azure.CodeSigning.Dlib.dll)
# z NuGet i rozpakowuje do tools/signing/dlib/.
# Uruchom raz przed pierwszym podpisanym buildem (potem dlib jest gotowy).
#
# Uzycie: powershell -ExecutionPolicy Bypass -File tools/signing/install-trusted-signing.ps1

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$SigningDir  = Join-Path $ProjectRoot 'tools\signing'
$DlibDir     = Join-Path $SigningDir 'dlib'
$NuGetExe    = Join-Path $SigningDir 'nuget.exe'
$PackageDir  = Join-Path $SigningDir 'packages'

Write-Host "==> Microsoft Trusted Signing Client installer"
Write-Host "    Project root: $ProjectRoot"

# 1) Pobierz nuget.exe jesli brak
if (-not (Test-Path $NuGetExe)) {
  Write-Host "    Pobieram nuget.exe..."
  Invoke-WebRequest -Uri 'https://dist.nuget.org/win-x86-commandline/latest/nuget.exe' -OutFile $NuGetExe
} else {
  Write-Host "    nuget.exe juz istnieje"
}

# 2) Pobierz Microsoft.ArtifactSigning.Client (po rebrandzie z Trusted Signing -> Artifact Signing)
Write-Host "    Pobieram Microsoft.ArtifactSigning.Client (NuGet)..."
& $NuGetExe install 'Microsoft.ArtifactSigning.Client' -OutputDirectory $PackageDir -ExcludeVersion -NonInteractive

# 3) Skopiuj dlib do tools/signing/dlib (czystsza sciezka)
$SourceDlibDir = Join-Path $PackageDir 'Microsoft.ArtifactSigning.Client\bin\x64'
if (-not (Test-Path $SourceDlibDir)) {
  throw "Nie znaleziono $SourceDlibDir - struktura paczki sie zmienila?"
}

if (Test-Path $DlibDir) { Remove-Item -Recurse -Force $DlibDir }
New-Item -ItemType Directory -Path $DlibDir | Out-Null
Copy-Item -Path "$SourceDlibDir\*" -Destination $DlibDir -Recurse

Write-Host ""
Write-Host "==> Gotowe. Azure.CodeSigning.Dlib.dll w: $DlibDir"
Write-Host "    Mozesz teraz uruchomic 'npm run build' z podpisem Azure."
