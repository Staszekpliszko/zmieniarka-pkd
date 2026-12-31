// afterAllArtifactBuild: notaryzuje .dmg i dołącza do niego bilet (staple).
// electron-builder robi to tylko dla .app. Na Windows nic nie robi.
// Profil notarytool z Pęku kluczy ustawia scripts/dist-mac.cjs.
const { execFileSync } = require('node:child_process');
const { basename } = require('node:path');

module.exports = async function notarizeDmg({ artifactPaths }) {
  if (process.platform !== 'darwin') return [];
  const dmg = artifactPaths.filter((p) => p.endsWith('.dmg'));
  const profil = process.env.APPLE_KEYCHAIN_PROFILE;
  if (dmg.length && !profil) throw new Error('Brak profilu notaryzacji. Buduj przez: npm run dist:mac');
  for (const plik of dmg) {
    console.log(`[notarize-dmg] Wysyłam do Apple: ${basename(plik)}`);
    execFileSync('xcrun', ['notarytool', 'submit', plik, '--keychain-profile', profil, '--wait'], { stdio: 'inherit' });
    execFileSync('xcrun', ['stapler', 'staple', plik], { stdio: 'inherit' });
  }
  return [];
};
