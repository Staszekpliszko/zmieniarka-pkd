import raw from '../data/pkd.json?raw';
import { jakKod, norm, zapis } from './lib/code';
import { drugiRok, listaKodow, odpowiednik, opisy, przejscia, wynikTekst } from './lib/format';
import { pasuje, podswietl, szukaj } from './lib/search';
import type { Dane, Opis, Pozycja, Punkt, Rok } from './lib/types';

declare global {
  interface Window {
    pkd: { kopiuj(tekst: string): Promise<boolean> };
  }
}

/* ===== Dane ===== */
const DANE = JSON.parse(raw) as Dane;
const LISTY: Record<Rok, Pozycja[]> = { '2007': listaKodow(DANE, '2007'), '2025': listaKodow(DANE, '2025') };
const MAX_PODPOWIEDZI = 60;
const DUZO = 6;
const WIDOCZNE_PUNKTY = 4;

/* ===== Stan ===== */
interface Stan {
  q: string;
  kier: Rok;
  kod: string | null;
  lista: boolean;
  akt: number;
  filtr: string;
  brak: boolean;
}
const CZYSTY: Stan = { q: '', kier: '2007', kod: null, lista: false, akt: 0, filtr: '', brak: false };
let s: Stan = CZYSTY;

/** Pełny symbol od razu daje wynik, reszta otwiera podpowiedzi. */
function poWpisaniu(kier: Rok, q: string): Stan {
  const h = szukaj(LISTY[kier], q);
  const dl = norm(q).length;
  const b: Stan = { ...CZYSTY, kier, q };
  if (jakKod(q) && dl >= 4 && h.length === 1 && h[0]) return { ...b, kod: h[0].k };
  if (jakKod(q) && dl >= 5 && !h.length) return { ...b, brak: true };
  return { ...b, lista: !!q.trim() };
}
const poWyborze = (kier: Rok, k: string): Stan => ({ ...CZYSTY, kier, q: k, kod: k });

function poEnter(): Stan {
  if (s.kod || !s.q.trim()) return s;
  const h = szukaj(LISTY[s.kier], s.q).slice(0, MAX_PODPOWIEDZI);
  const w = h[Math.min(s.akt, h.length - 1)];
  return w ? poWyborze(s.kier, w.k) : { ...s, lista: false, brak: true };
}

/* ===== Widok ===== */
function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Brak elementu #${id}`);
  return e as T;
}
const ZNAKI: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (t: string) => t.replace(/[&<>"]/g, (z) => ZNAKI[z] ?? z);
const rok = (r: Rok, kl = '') => `<span class="rok ${kl}" data-r="${r}">PKD ${r}</span>`;
const punkty = (l: Punkt[], kl = '') => `<ul class="${kl}">${l.map(([p, t]) => `<li class="p${p}">${esc(t)}</li>`).join('')}</ul>`;

/** „Podklasa ta obejmuje:” powtarza nagłówek, więc samodzielnego wstępu nie pokazujemy. */
const bezWstepu = (l: Punkt[]) => l.filter(([p, t], i) => !(i === 0 && p === 0 && /^Pod\w+( ta)? (nie )?obejmuje:$/.test(t)));

function opis(w: Opis): string {
  if (!w.ob.length && !w.no.length) return '<p class="brakopisu">GUS podaje dla tego kodu tylko nazwę, bez opisu.</p>';
  const cz = (tytul: string, l: Punkt[]) => (l.length ? `<h3>${tytul}</h3>${punkty(l, l.length > 6 ? 'dlugi' : '')}` : '');
  return cz('Obejmuje', bezWstepu(w.ob)) + cz('Nie obejmuje', bezWstepu(w.no));
}

const BEZ_ZAKRESU: Punkt[] = [[0, 'GUS nie opisuje zakresu dla tego powiązania.']];
const zakres = (l: Punkt[]) => (l.length ? l : BEZ_ZAKRESU);

function zakresSkrocony(l: Punkt[]): string {
  if (l.length <= WIDOCZNE_PUNKTY + 1) return punkty(zakres(l));
  const reszta = l.slice(WIDOCZNE_PUNKTY);
  return `${punkty(l.slice(0, WIDOCZNE_PUNKTY))}<details><summary>Dalsza część zakresu (${reszta.length})</summary>${punkty(reszta)}</details>`;
}

const kopiuj = (k: string) =>
  `<button class="btn" type="button" data-kopiuj="${esc(k)}" data-tekst="Kopiuj" aria-label="Kopiuj ${esc(k)}">Kopiuj</button>`;
const kopiujZNazwa = (k: string, n: string) =>
  `<button class="btn lekki" type="button" data-kopiuj="${esc(`${k} ${n}`)}" data-tekst="Kopiuj z nazwą">Kopiuj z nazwą</button>`;

interface Cel {
  k: string;
  w: Opis;
  dom: boolean;
  zak: Punkt[];
}

const UWAGA_DOMYSLNY: Record<Rok, string> = {
  '2007': 'GUS przypisze ten kod automatycznie. Sprawdź, czy pasuje do Twojej działalności.',
  '2025': 'GUS wskazuje ten kod jako główny odpowiednik.',
};

function widokCelu(c: Cel, i: number, ostatni: boolean, duzo: boolean): string {
  const klasa = `cel${i === 0 ? ' dom pierwszy' : ''}${ostatni ? ' ostatni' : ''}`;
  return `
  <div class="${klasa}"><span class="szyna"></span><i class="grot"></i>
    <div class="tresc">
      <div class="wiersz1"><span class="kod">${esc(c.k)}</span>${rok(drugiRok(s.kier), 'pion')}${kopiuj(c.k)}</div>
      <p class="nazwa">${esc(c.w.n)}</p>
      ${c.dom ? `<p class="domyslny"><b>Domyślny wg GUS</b><span>${UWAGA_DOMYSLNY[s.kier]}</span></p>` : ''}
      ${duzo ? '' : `<div class="przech"><h3>Co tu przechodzi</h3><div class="opis">${zakresSkrocony(c.zak)}</div></div>`}
      <div class="akcje">${kopiujZNazwa(c.k, c.w.n)}<details><summary>Pełny opis</summary><div class="pelny opis">${
        duzo ? `<h3>Co tu przechodzi</h3>${punkty(zakres(c.zak))}` : ''
      }${opis(c.w)}</div></details></div>
    </div>
  </div>`;
}

function widokPozycji(reszta: Cel[]): { html: string; ile: string } {
  const l = reszta.filter((c) => pasuje({ k: c.k, n: c.w.n }, s.filtr));
  const html = l
    .map((c, i) => `
  <div class="cel poz${i % 2 ? '' : ' pas'}${i === l.length - 1 ? ' ostatni' : ''}"><span class="szyna"></span><div class="tresc"><span class="kod">${esc(c.k)}</span>${rok(drugiRok(s.kier))}<details class="n"><summary>${esc(c.w.n)}</summary><div class="opis"><h3>Co tu przechodzi</h3>${punkty(zakres(c.zak))}${opis(c.w)}${kopiujZNazwa(c.k, c.w.n)}</div></details>${kopiuj(c.k)}</div></div>`)
    .join('');
  return {
    html: html || `<div class="cel nic"><div class="tresc"><p>Żaden z pozostałych kodów nie pasuje do „${esc(s.filtr)}”.</p></div></div>`,
    ile: `${l.length} z ${reszta.length}`,
  };
}

function cele(): Cel[] {
  if (!s.kod) return [];
  const w = opisy(DANE, drugiRok(s.kier));
  return przejscia(DANE, s.kier, s.kod).flatMap(([k, dom, zak]) => {
    const o = w[k];
    return o ? [{ k, w: o, dom: !!dom, zak }] : [];
  });
}

/** Komunikat zamiast wyniku; przycisk tylko wtedy, gdy zmiana kierunku naprawdę pomoże. */
function komunikatBraku(): { tekst: string; przycisk: boolean } {
  const inny = drugiRok(s.kier);
  if (!jakKod(s.q)) return { tekst: `Nie ma nazwy ze słowem „${s.q.trim()}” w PKD ${s.kier}. Wpisz krótszy fragment albo symbol kodu.`, przycisk: false };
  const kod = zapis(s.q);
  if (szukaj(LISTY[inny], s.q).length) return { tekst: `Nie ma kodu ${kod} w PKD ${s.kier}, ale jest w PKD ${inny}.`, przycisk: true };
  return { tekst: `Nie ma kodu ${kod} ani w PKD 2007, ani w PKD 2025. Sprawdź cyfry i literę na końcu.`, przycisk: false };
}

function widokStart(): string {
  const [pelny, bezKropek, cyfry, slowo] =
    s.kier === '2007' ? ['62.01.Z', '6201Z', '6201', 'oprogramowanie'] : ['62.20.A', '6220A', '62 20 a', 'cyberbezpieczeństwo'];
  const wiersze = [
    [pelny, 'pełny symbol'],
    [bezKropek, 'bez kropek'],
    [cyfry, s.kier === '2007' ? 'same cyfry' : 'ze spacjami'],
    [slowo, 'słowo z nazwy'],
  ];
  return `
  <div class="start">
    <h2>Wpisz kod tak, jak masz go na wydruku</h2>
    <p>Każdy z tych zapisów prowadzi do tego samego kodu.</p>
    <div class="zbieg">
      <ul>${wiersze.map(([t, o]) => `<li><button type="button" data-wpisz="${t}">${t}</button><span>${o}</span></li>`).join('')}</ul>
      <div class="do"><i class="grot"></i><div class="w"><span class="kod">${pelny}</span>${rok(s.kier, 'pion')}</div><p>${esc(opisy(DANE, s.kier)[pelny ?? '']?.n ?? '')}</p></div>
    </div>
  </div>`;
}

function widokTabeli(): string {
  const c = cele();
  const duzo = c.length > DUZO;
  const z = s.kod ? opisy(DANE, s.kier)[s.kod] : undefined;
  const brak = s.brak ? komunikatBraku() : c.length ? null : { tekst: DANE.uwagi25[s.kod ?? ''] ?? 'GUS nie podaje odpowiednika tego kodu.', przycisk: false };
  const symbol = s.kod ?? (jakKod(s.q) ? zapis(s.q) : '?');
  const cel = drugiRok(s.kier);
  const nazwaCelu = (cel === '2025' ? ['Nowy kod', 'Nowe kody'] : ['Stary kod', 'Stare kody'])[c.length > 1 ? 1 : 0];
  const duze = duzo ? c.slice(0, 1) : c;
  const male = duzo ? widokPozycji(c.slice(1)) : null;
  return `
  <div class="wynik${duzo ? ' duzo' : ''}${brak ? ' jestbrak' : ''}">
    <div class="glowka">
      <h2 class="l">${s.kier === '2007' ? 'Stary kod' : 'Nowy kod'}</h2>
      <div class="p"><h2>${nazwaCelu} <span class="ile">${c.length ? `${c.length} ${odpowiednik(c.length)}` : ''}</span></h2>${
        c.length ? '<button class="btn gl" type="button" data-kopiuj-wszystko data-tekst="Kopiuj wynik">Kopiuj wynik</button>' : ''
      }</div>
    </div>
    <div class="tabela">
      <div class="stary">
        <div class="linia1"><span class="kod">${esc(symbol)}</span>${rok(s.kier, 'pion')}</div>
        ${z ? `<p class="nazwa">${esc(z.n)}</p><div class="opis">${opis(z)}</div>` : ''}
      </div>
      <div class="cele">
        ${duze.map((x, i) => widokCelu(x, i, !duzo && i === duze.length - 1, duzo)).join('')}
        ${male ? `
          <div class="cel filtr"><span class="szyna"></span><div class="tresc">
            <label class="ukryte" for="f">Filtruj pozostałe kody</label>
            <input id="f" type="text" maxlength="100" autocomplete="off" spellcheck="false" placeholder="Filtruj pozostałe: kod albo słowo z nazwy">
            <span class="ile" id="ile-filtr" aria-live="polite">${male.ile}</span>
          </div></div>
          <div id="male">${male.html}</div>` : ''}
        ${brak ? `<div class="cel brak"><span class="szyna"></span><div class="tresc"><p role="status">${esc(brak.tekst)}</p>${
          brak.przycisk ? `<button class="btn gl" type="button" data-kier="${cel}">Zmień kierunek na ${cel} → ${s.kier}</button>` : ''
        }</div></div>` : ''}
      </div>
    </div>
  </div>`;
}

const app = $('app');
const pole = $<HTMLInputElement>('q');

function rysujPodpowiedzi(): void {
  const h = s.lista ? szukaj(LISTY[s.kier], s.q) : [];
  const l = h.slice(0, MAX_PODPOWIEDZI);
  pole.setAttribute('aria-expanded', String(s.lista));
  if (l.length) pole.setAttribute('aria-activedescendant', `p${s.akt}`);
  else pole.removeAttribute('aria-activedescendant');
  const ul = $('podp');
  ul.hidden = !s.lista;
  ul.innerHTML = l
    .map((w, i) => {
      const { k, n } = podswietl(w, s.q);
      const z = ([a, b, c]: string[]) => `${esc(a ?? '')}<mark>${esc(b ?? '')}</mark>${esc(c ?? '')}`;
      return `<li role="option" id="p${i}" aria-selected="${i === s.akt}" data-wybierz="${esc(w.k)}"><span class="k">${z(k)}</span>${rok(s.kier)}<span>${z(n)}</span><span class="ent">Enter</span></li>`;
    })
    .join('');
  if (s.lista && !h.length) ul.innerHTML = `<li class="pusto">Nic nie pasuje do „${esc(s.q)}” w PKD ${s.kier}.</li>`;
  if (h.length > l.length) ul.insertAdjacentHTML('beforeend', `<li class="wiecej">Pasuje jeszcze ${h.length - l.length}. Dopisz kolejne słowo, żeby zawęzić.</li>`);
  if (l.length) document.getElementById(`p${s.akt}`)?.scrollIntoView({ block: 'nearest' });
}

function rysuj(): void {
  if (pole.value !== s.q) pole.value = s.q;
  $('q-rok').textContent = s.kier;
  $('czysc').hidden = !s.q;
  rysujPodpowiedzi();
  $('tresc').innerHTML = s.kod || s.brak ? widokTabeli() : widokStart();
  document.querySelectorAll<HTMLElement>('.kier [data-kier]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kier === s.kier)));
}

/* ===== Zdarzenia ===== */
const ustaw = (n: Stan) => { s = n; rysuj(); };
const doPola = () => { pole.focus(); pole.select(); };
const czysc = () => { ustaw({ ...CZYSTY, kier: s.kier }); doPola(); };

let zegar = 0;
async function skopiuj(b: HTMLElement, tekst: string): Promise<void> {
  const ok = await window.pkd.kopiuj(tekst).catch(() => false);
  const napis = ok ? 'Skopiowano' : 'Nie skopiowano';
  clearTimeout(zegar);
  const przywroc = () => {
    document.querySelectorAll<HTMLElement>('.btn.tak').forEach((x) => {
      x.classList.remove('tak');
      x.textContent = x.dataset.tekst ?? '';
    });
    $('glos').textContent = '';
  };
  przywroc();
  b.classList.add('tak');
  b.textContent = napis;
  $('glos').textContent = napis;
  zegar = window.setTimeout(przywroc, 1800);
}

pole.addEventListener('input', () => ustaw(poWpisaniu(s.kier, pole.value)));
pole.addEventListener('keydown', (e) => {
  if (s.lista && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    const n = Math.min(szukaj(LISTY[s.kier], s.q).length, MAX_PODPOWIEDZI);
    if (!n) return;
    e.preventDefault();
    s = { ...s, akt: (s.akt + (e.key === 'ArrowDown' ? 1 : n - 1)) % n };
    rysujPodpowiedzi();
  }
  if (e.key === 'Enter') { ustaw(poEnter()); doPola(); }
});
$('podp').addEventListener('mousedown', (e) => {
  e.preventDefault();
  const k = (e.target as HTMLElement).closest<HTMLElement>('[data-wybierz]')?.dataset.wybierz;
  if (k) { ustaw(poWyborze(s.kier, k)); doPola(); }
});
app.addEventListener('input', (e) => {
  const f = e.target as HTMLInputElement;
  if (f.id !== 'f') return;
  s = { ...s, filtr: f.value };
  const m = widokPozycji(cele().slice(1));
  $('male').innerHTML = m.html;
  $('ile-filtr').textContent = m.ile;
});
app.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.id === 'czysc') czysc();
  else if (d.kier === '2007' || d.kier === '2025') {
    if (d.kier !== s.kier) ustaw(poWpisaniu(d.kier, s.q));
    if (!b.isConnected || s.lista) doPola();
  } else if (d.wpisz) { ustaw(poWpisaniu(s.kier, d.wpisz)); doPola(); }
  else if ('kopiujWszystko' in d && s.kod) void skopiuj(b, wynikTekst(DANE, s.kier, s.kod));
  else if (d.kopiuj) void skopiuj(b, d.kopiuj);
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f') { e.preventDefault(); doPola(); }
  if (e.key === 'Escape') {
    const f = e.target as HTMLInputElement;
    if (f.id === 'f' && f.value) { f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); }
    else czysc();
  }
});

rysuj();
doPola();
