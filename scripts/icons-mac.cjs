// Ikona macOS i tło okna .dmg z docs/design/ikona. Uruchamia je `npm run icons:mac` (tylko macOS).
// Rysuje Electron, bo potrzebny jest font z src/styles.css; .icns składa systemowe iconutil.
const { app, BrowserWindow } = require('electron');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const czytaj = (p) => readFileSync(join(ROOT, p), 'utf8');
const FONT = czytaj('src/styles.css').split('\n').filter((l) => l.startsWith('@font-face{font-family:"Atkinson Hyperlegible Next"')).join('\n');

// Siatka ikon Apple: kafel 824 px na płótnie 1024 px, promień rogu 185,4 px. W B.svg kafel ma 240 jednostek od punktu 8.
const SKALA = 824 / 240;
const BOK = 1024 / SKALA;
const START = 8 - 100 / SKALA;

function zamien(t, a, b) {
  if (!t.includes(a)) throw new Error(`Zmieniło się źródło ikony, brakuje: ${a}`);
  return t.replace(a, b);
}
const ikona = (plik) => {
  const t = zamien(czytaj(`docs/design/ikona/${plik}`), 'viewBox="0 0 256 256"', `viewBox="${START} ${START} ${BOK} ${BOK}"`);
  return zamien(t, 'rx="48"', `rx="${185.4 / SKALA}"`);
};

// Pasek tytułu zasłania dół tła: z 440 px widać 408.
const TLO = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="440" viewBox="0 0 600 440">
<rect width="600" height="440" fill="#DDEFE4"/><path d="M0 328H600V440H0Z" fill="#0B6340"/>
<text x="300" y="70" text-anchor="middle" font-family="Atkinson Hyperlegible Next" font-weight="700" font-size="24" fill="#13211A">Przeciągnij program do Aplikacji</text>
<path d="M245 200H338" stroke="#0B6340" stroke-width="10"/><path d="M332 180L362 200L332 220Z" fill="#0B6340"/>
<text x="300" y="374" text-anchor="middle" font-family="Atkinson Hyperlegible Next" font-weight="600" font-size="17" fill="#fff">PKD 2007 → PKD 2025 z opisami GUS</text></svg>`;

async function main() {
  await app.whenReady();
  const okno = new BrowserWindow({ show: false });
  await okno.loadURL('about:blank');
  const png = async (svg, w, h) => {
    const zFontem = svg.replace(/(<svg[^>]*>)/, (m) => `${m}<style>${FONT}</style>`);
    const url = await okno.webContents.executeJavaScript(`(async () => {
      const i = new Image();
      i.src = 'data:image/svg+xml;base64,${Buffer.from(zFontem).toString('base64')}';
      await i.decode();
      const c = document.createElement('canvas');
      c.width = ${w}; c.height = ${h};
      const x = c.getContext('2d');
      x.drawImage(i, 0, 0, ${w}, ${h});
      await new Promise((r) => setTimeout(r, 150)); // font z data: bywa gotowy dopiero przy drugim rysowaniu
      x.clearRect(0, 0, ${w}, ${h});
      x.drawImage(i, 0, 0, ${w}, ${h});
      return c.toDataURL('image/png');
    })()`);
    return Buffer.from(url.split(',')[1], 'base64');
  };

  const tmp = mkdtempSync(join(tmpdir(), 'pkd-ikona-'));
  try {
    const zestaw = join(tmp, 'icon.iconset');
    mkdirSync(zestaw);
    const duza = ikona('B.svg');
    const mala = ikona('B-maly.svg');
    for (const pkt of [16, 32, 128, 256, 512]) {
      for (const x of [1, 2]) {
        const px = pkt * x;
        writeFileSync(join(zestaw, `icon_${pkt}x${pkt}${x === 2 ? '@2x' : ''}.png`), await png(px <= 32 ? mala : duza, px, px));
      }
    }
    execFileSync('iconutil', ['-c', 'icns', zestaw, '-o', join(ROOT, 'build', 'icon.icns')]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  writeFileSync(join(ROOT, 'build', 'background.png'), await png(TLO, 600, 440));
  writeFileSync(join(ROOT, 'build', 'background@2x.png'), await png(TLO, 1200, 880));
  console.log('Gotowe: build/icon.icns, build/background.png, build/background@2x.png');
}

main().then(() => app.exit(0), (e) => { console.error(e); app.exit(1); });
