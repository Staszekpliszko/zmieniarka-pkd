import { poziom } from './lib/code';
import { drugiRok, esc, przejscia, rokWpisu, znakRoku } from './lib/format';
import type { Odczyt } from './lib/krs';
import { nazwa, przejsciaPoziomu } from './lib/levels';
import { napisSkrotu } from './lib/skroty';
import type { Dane, Rok, Wpis } from './lib/types';

/** Wklejony odpis; żyje tylko w pamięci okna. */
export interface Odpis extends Odczyt {
  kier: Rok;
  zWykreslonymi: boolean;
}

const WIDOCZNE_CELE = 4;

export const widoczne = (o: Odpis): Wpis[] => o.wpisy.filter((w) => o.zWykreslonymi || w.wykreslony !== 'tak');

const symbol = (kod: string) => `${poziom(kod) === 'podklasa' ? '' : `<span class="poziom">${poziom(kod)}</span>`}<span class="kod">${esc(kod)}</span>`;
const cel = (kod: string, n: string, dom: boolean) => `<li>${symbol(kod)}<span>${esc(n)}${dom ? ' <b class="dom-l">domyślny wg GUS</b>' : ''}</span></li>`;

function cele(d: Dane, w: Wpis, kier: Rok): string {
  const inny = drugiRok(kier);
  if (rokWpisu(w, kier) === inny) return `<p class="juz"><b>Już PKD ${inny}</b> Nie wymaga zmiany.</p>`;
  const l =
    poziom(w.kod) === 'podklasa'
      ? przejscia(d, kier, w.kod).map(([k, dom]) => cel(k, nazwa(d, inny, k), !!dom))
      : przejsciaPoziomu(d, kier, w.kod).map((c) => cel(c.k, c.n, false));
  if (!l.length) return '<p class="juz">GUS nie podaje odpowiednika tego kodu.</p>';
  const reszta = l.length > WIDOCZNE_CELE + 1 ? l.splice(WIDOCZNE_CELE).length : 0;
  return `<ul>${l.join('')}</ul>${reszta ? `<p class="juz">i jeszcze ${reszta}. Otwórz kod, żeby zobaczyć wszystkie.</p>` : ''}`;
}

function wiersz(d: Dane, w: Wpis, kier: Rok): string {
  const r = rokWpisu(w, kier);
  const stan =
    w.wykreslony === 'tak' ? '<span class="stan">Wykreślony</span>'
    : w.wykreslony === 'sprawdź' ? '<span class="stan">Sprawdź w odpisie, czy nie jest wykreślony</span>'
    : '';
  return `
  <tr${w.wykreslony === 'tak' ? ' class="wykreslony"' : ''}>
    <td><button type="button" class="otworz" data-otworz="${esc(w.kod)}" data-rok="${r}">${symbol(w.kod)}<span class="n">${esc(nazwa(d, r, w.kod))}</span></button>${stan}</td>
    <td>${cele(d, w, kier)}</td>
  </tr>`;
}

export function widokListy(d: Dane, o: Odpis): string {
  const w = widoczne(o);
  const znane = w.filter((x) => x.znany);
  const nieznane = w.filter((x) => !x.znany).map((x) => x.kod);
  const wykreslone = o.wpisy.filter((x) => x.wykreslony === 'tak').length;
  const krsBezKolumn = !o.saKolumny && o.wpisy.some((x) => poziom(x.kod) !== 'podklasa');
  return `
  <div class="wynik lista">
    <div class="glowka-l">
      <h2>Kody z wklejonego tekstu <span class="ile">${znane.length}</span></h2>
      ${wykreslone ? `<label><input type="checkbox" id="wykr"${o.zWykreslonymi ? ' checked' : ''}> Pokaż wykreślone (${wykreslone})</label>` : ''}
      <button class="btn" type="button" data-wklej>Wklej inny tekst</button>
      <button class="btn gl" type="button" data-kopiuj-tabele data-tekst="Kopiuj tabelę">Kopiuj tabelę</button>
    </div>
    ${nieznane.length ? `<p class="info" role="status"><b>Nie rozpoznano:</b> ${esc(nieznane.join(', '))}. Tych kodów nie ma w PKD 2007 ani w PKD 2025.</p>` : ''}
    ${krsBezKolumn ? '<p class="info">We wklejonym tekście nie widać kolumny „wykr.”. Sprawdź w odpisie, które pozycje są wykreślone.</p>' : ''}
    <table>
      <thead><tr><th scope="col">${znakRoku(o.kier)}</th><th scope="col">${znakRoku(drugiRok(o.kier))}</th></tr></thead>
      <tbody>${znane.map((x) => wiersz(d, x, o.kier)).join('')}</tbody>
    </table>
  </div>`;
}

export const widokWklejania = (komunikat: string, mac: boolean): string => `
  <div class="start wklejanie">
    <h2><label for="odpis">Wklej listę kodów z KRS</label></h2>
    <p>Zaznacz przedmiot działalności w odpisie, skopiuj i wklej tutaj (${napisSkrotu('V', mac)}). Możesz też wkleić cały odpis.</p>
    <textarea id="odpis" spellcheck="false" aria-describedby="odpis-info" placeholder="1 1 - 59, 11, Z, DZIAŁALNOŚĆ ZWIĄZANA Z…"></textarea>
    <div class="pod"><button class="btn gl" type="button" data-zamien>Zamień kody</button><button class="btn" type="button" data-anuluj>Wróć</button>
    <p id="odpis-info" role="status">${esc(komunikat)}</p></div>
    <p class="drobne">Tekst zostaje na tym komputerze. Program go nie zapisuje.</p>
  </div>`;
