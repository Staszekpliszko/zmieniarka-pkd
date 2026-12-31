// Buduje podpisane i notaryzowane .dmg i .zip dla macOS: `npm run dist:mac`.
// Certyfikat i dane notaryzacji są tylko w Pęku kluczy; do repo ani logów nic nie trafia.
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const PROFIL = process.env.PKD_NOTARY_PROFILE || 'kondukto-notary';

function stop(powod) {
  console.error(`[dist-mac] STOP: ${powod}`);
  process.exit(1);
}

/** Nazwa jedynego ważnego certyfikatu Developer ID, bez przedrostka, jak wymaga electron-builder. */
function certyfikat() {
  const lista = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning'], { encoding: 'utf8' });
  const nazwy = [...lista.matchAll(/"Developer ID Application: ([^"]+)"/g)].map((m) => m[1]);
  if (nazwy.length !== 1) stop(`potrzebny jest dokładnie jeden ważny certyfikat „Developer ID Application”, znaleziono: ${nazwy.length}.`);
  return nazwy[0];
}

/** Bez tej kontroli electron-builder tylko ostrzega i zostawia program bez notaryzacji. */
function sprawdzProfil() {
  try {
    execFileSync('xcrun', ['notarytool', 'history', '--keychain-profile', PROFIL], { stdio: 'ignore' });
  } catch {
    stop(`profil notaryzacji „${PROFIL}” nie odpowiada. Sprawdź internet albo dodaj go: xcrun notarytool store-credentials`);
  }
}

if (process.platform !== 'darwin') stop('wersję na Maca można zbudować tylko na macOS.');
const nazwa = certyfikat();
sprawdzProfil();

// Hasło w zmiennych miałoby pierwszeństwo przed Pękiem kluczy i trafiłoby do argumentów notarytool.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(APPLE_|CSC_)/.test(k)));
const uruchom = (polecenie, argumenty, dodatkowe = {}) =>
  execFileSync(polecenie, argumenty, { cwd: ROOT, stdio: 'inherit', env: { ...env, ...dodatkowe } });

try {
  for (const s of ['typecheck', 'lint', 'test', 'build']) uruchom('npm', ['run', s]);
  uruchom(join(ROOT, 'node_modules', '.bin', 'electron-builder'), ['--mac', '--universal', '--publish', 'never'], {
    CSC_NAME: nazwa,
    APPLE_KEYCHAIN_PROFILE: PROFIL,
  });
  uruchom('xcrun', ['stapler', 'validate', join(ROOT, 'release', 'mac-universal', 'Zmieniarka PKD.app')]);
} catch (e) {
  stop(e.message);
}
console.log('[dist-mac] Gotowe: folder release/');
