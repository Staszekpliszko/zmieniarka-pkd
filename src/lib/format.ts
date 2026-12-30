import type { Dane, Pozycja, Przejscie, Rok } from './types';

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
  const z = opisy(d, rok)[kod];
  if (!z) return '';
  const cel = drugiRok(rok);
  const linie = przejscia(d, rok, kod).map(
    ([k, dom]) => `→ PKD ${cel} ${k} ${opisy(d, cel)[k]?.n ?? ''}${dom ? ' (domyślny wg GUS)' : ''}`,
  );
  return [`PKD ${rok} ${kod} ${z.n}`, ...linie].join('\r\n');
}
