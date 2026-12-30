// F3.5.ext — Custom signing helper dla electron-builder.
// Podpisuje plik EXE przez Azure Trusted Signing (Microsoft Artifact Signing).
//
// Wymagania:
//   1. signtool.exe z Windows SDK (zainstalowany)
//   2. Azure.CodeSigning.Dlib.dll w tools/signing/dlib/ (uruchom tools/signing/install-trusted-signing.ps1)
//   3. Env vars w .env (lub w shellu CI):
//        AZURE_TENANT_ID
//        AZURE_CLIENT_ID
//        AZURE_CLIENT_SECRET
//
// Wywoływany przez electron-builder dla każdego .exe wymagającego podpisu
// (główny installer, NSIS uninstaller, WinKeyServer.exe, clipboardy fallbacks, elevate.exe).
//
// Format API electron-builder: module.exports = async (configuration) => { ... }
// gdzie configuration.path to ścieżka do pliku który trzeba podpisać.

const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const { resolve, join } = require('node:path');

// Załaduj .env (jeśli istnieje) — pozwala lokalnemu deweloperowi mieć sekrety bez ustawiania PATH.
require('dotenv').config({ path: resolve(__dirname, '..', '.env') });

const PROJECT_ROOT = resolve(__dirname, '..');
const SIGNING_DIR = join(PROJECT_ROOT, 'tools', 'signing');
const DLIB_PATH = join(SIGNING_DIR, 'dlib', 'Azure.CodeSigning.Dlib.dll');
const METADATA_PATH = join(SIGNING_DIR, 'metadata.json');

// Lista typowych ścieżek do signtool.exe (Windows SDK 10.0.x). Microsoft instaluje SDK
// do `C:\Program Files (x86)\Windows Kits\10\bin\<sdk-version>\x64\signtool.exe`.
const SIGNTOOL_CANDIDATES = [
  'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.22621.0\\x64\\signtool.exe',
  'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.20348.0\\x64\\signtool.exe',
  'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.19041.0\\x64\\signtool.exe',
  'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\x64\\signtool.exe',
];

// Publiczny serwer timestamping RFC 3161 (DigiCert) — darmowy, niezawodny.
// Timestamping zapewnia że plik podpisany dziś pozostanie valid po wygaśnięciu cert'u.
const TIMESTAMP_URL = 'http://timestamp.digicert.com';

function findSigntool() {
  for (const candidate of SIGNTOOL_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    'Nie znaleziono signtool.exe — zainstaluj Windows 10 SDK (https://developer.microsoft.com/windows/downloads/windows-sdk/)',
  );
}

function checkPrerequisites() {
  if (!existsSync(DLIB_PATH)) {
    throw new Error(
      `Brakuje ${DLIB_PATH} — uruchom: powershell -File tools/signing/install-trusted-signing.ps1`,
    );
  }
  if (!existsSync(METADATA_PATH)) {
    throw new Error(`Brakuje ${METADATA_PATH}`);
  }
  const required = ['AZURE_TENANT_ID', 'AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET'];
  for (const key of required) {
    if (process.env[key] === undefined || process.env[key] === '') {
      throw new Error(
        `Brak env var ${key}. Skopiuj .env.example do .env i wypełnij wartościami z azure.txt`,
      );
    }
  }
}

module.exports = async function signAzure(configuration) {
  const filePath = configuration.path;
  if (typeof filePath !== 'string' || filePath === '') {
    throw new Error('signAzure: configuration.path nie jest stringiem');
  }

  checkPrerequisites();
  const signtool = findSigntool();

  console.log(`[sign-azure] Podpisuję: ${filePath}`);

  // signtool sign \
  //   /v                  — verbose
  //   /debug              — debug logi (pokazują co dlib robi)
  //   /fd SHA256          — file digest = SHA256
  //   /tr <url>           — timestamp server (RFC 3161)
  //   /td SHA256          — timestamp digest = SHA256
  //   /dlib <path>        — Azure.CodeSigning.Dlib.dll (custom signer)
  //   /dmdf <metadata>    — JSON z config (Endpoint, AccountName, ProfileName)
  //   <file-to-sign>
  const args = [
    'sign',
    '/v',
    '/debug',
    '/fd',
    'SHA256',
    '/tr',
    TIMESTAMP_URL,
    '/td',
    'SHA256',
    '/dlib',
    DLIB_PATH,
    '/dmdf',
    METADATA_PATH,
    filePath,
  ];

  const result = spawnSync(signtool, args, {
    stdio: 'inherit',
    env: { ...process.env },
  });

  if (result.status !== 0) {
    throw new Error(
      `signtool zakończył z kodem ${String(result.status)} dla pliku: ${filePath}`,
    );
  }

  console.log(`[sign-azure] ✓ Podpisano: ${filePath}`);
};
