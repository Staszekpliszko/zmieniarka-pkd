import { poziom } from './code';
import { nazwa, przejsciaPoziomu } from './levels';
import type { Dane, Pozycja, Przejscie, Rok, Wpis } from './types';

const ZNAKI: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (t: string): string => t.replace(/[&<>"]/g, (z) => ZNAKI[z] ?? z);
export const znakRoku = (r: Rok, kl = ''): string => `<span class="rok ${kl}" data-r="${r}">PKD ${r}</span>`;

export const drugiRok = (rok: Rok): Rok => (rok === '2007' ? '2025' : '2007');
export const opisy = (d: Dane, rok: Rok) => (rok === '2007' ? d.k07 : d.k25);
export const przejscia = (d: Dane, rok: Rok, kod: string): Przejscie[] => (rok === '2007' ? d.p07 : d.p25)[kod] ?? [];
export const listaKodow = (d: Dane, rok: Rok): Pozycja[] => Object.entries(opisy(d, rok)).map(([k, w]) => ({ k, n: w.n }));

export function odpowiednik(n: number): string {
  if (n === 1) return 'odpowiednik';
  return n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'odpowiedniki' : 'odpowiedników';
}

/** Cały wynik jako tekst do schowka. */
export function wynikTekst(d: Dane, rok: Rok, kod: string): string {
  const cel = drugiRok(rok);
  if (poziom(kod) !== 'podklasa') {
    const l = przejsciaPoziomu(d, rok, kod).map((c) => `→ PKD ${cel} ${poziom(c.k)} ${c.k} ${c.n}`);
    return l.length ? [`PKD ${rok} ${poziom(kod)} ${kod} ${nazwa(d, rok, kod)}`, ...l].join('\r\n') : '';
  }
  const z = opisy(d, rok)[kod];
  if (!z) return '';
  const linie = przejscia(d, rok, kod).map(
    ([k, dom]) => `→ PKD ${cel} ${k} ${opisy(d, cel)[k]?.n ?? ''}${dom ? ' (domyślny wg GUS)' : ''}`,
  );
  return [`PKD ${rok} ${kod} ${z.n}`, ...linie].join('\r\n');
}

/** Rok, w którym czytamy pozycję: rozpoznany albo zgodny z wybranym kierunkiem. */
export const rokWpisu = (w: Wpis, kier: Rok): Rok => w.rok ?? kier;

/** Poziom przed kodem („grupa 10.1”) nie pozwala Excelowi zamienić go w datę. */
export const kodDoTabeli = (kod: string): string => (poziom(kod) === 'podklasa' ? kod : `${poziom(kod)} ${kod}`);

/** Lista jako tekst z tabulatorami: jeden wiersz na każdy odpowiednik. */
export function tabelaTekst(d: Dane, wpisy: readonly Wpis[], kier: Rok): string {
  const cel = drugiRok(kier);
  const wiersze = [[`PKD ${kier}`, 'Nazwa', `PKD ${cel}`, 'Nazwa', 'Uwagi']];
  for (const w of wpisy) {
    const stan = w.wykreslony === 'tak' ? ['wykreślony'] : w.wykreslony === 'sprawdź' ? ['sprawdź, czy nie wykreślony'] : [];
    const dodaj = (z: string[], ...uwagi: string[]) => wiersze.push([...z, [...uwagi, ...stan].join('; ')]);
    const kod = kodDoTabeli(w.kod);
    const n = nazwa(d, rokWpisu(w, kier), w.kod);
    if (!w.znany) dodaj([kod, '', '', ''], 'nie rozpoznano kodu');
    else if (rokWpisu(w, kier) === cel) dodaj(['', '', kod, n], `już w PKD ${cel}`);
    else if (poziom(w.kod) !== 'podklasa') for (const c of przejsciaPoziomu(d, kier, w.kod)) dodaj([kod, n, kodDoTabeli(c.k), c.n]);
    else {
      const p = przejscia(d, kier, w.kod);
      for (const [k, dom] of p) dodaj([kod, n, k, nazwa(d, cel, k)], ...(dom ? ['domyślny wg GUS'] : []));
      if (!p.length) dodaj([kod, n, '', ''], 'brak odpowiednika');
    }
  }
  return wiersze.map((x) => x.join('\t')).join('\r\n');
}
