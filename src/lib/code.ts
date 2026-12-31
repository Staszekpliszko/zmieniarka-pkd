import type { Poziom } from './types';

/** „62.01.z”, „ 6201 Z”, „62-01-Z” → „6201Z” */
export const norm = (t: string): string => t.toUpperCase().replace(/[^0-9A-Z]/g, '');

/** Tekst zaczynający się cyfrą traktujemy jak symbol, resztę jak słowo z nazwy. */
export const jakKod = (t: string): boolean => /^\s*\d/.test(t);

/** Zapis z kropkami, także dla niepełnego symbolu. */
export function zapis(t: string): string {
  const c = norm(t);
  return [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join('.');
}

const POZIOMY: Record<number, Poziom> = { 2: 'dział', 4: 'grupa', 5: 'klasa', 7: 'podklasa' };
export const poziom = (kod: string): Poziom => POZIOMY[kod.length] ?? 'podklasa';

/** Zapis z KRS w tekście: „59, 11, Z,”, „59, ---, ---,”, „63, 1, ---,”. */
export const KRS = String.raw`(\d{2})\s*,\s*(?:(\d{2})\s*,\s*([A-Z])|(\d{1,2}|[-–—]{1,3})\s*,\s*[-–—]{1,3})`;

export const kodKrs = (m: RegExpMatchArray): string =>
  [m[1], m[2] ?? (/\d/.test(m[4] ?? '') ? m[4] : ''), m[3]].filter(Boolean).join('.');

/** Kod z zapisu KRS wpisanego w pole albo null, gdy to zwykły zapis. */
export function zapisKrs(t: string): string | null {
  const m = t.toUpperCase().match(new RegExp(String.raw`^\s*${KRS}(?![\w-])`));
  return m ? kodKrs(m) : null;
}
