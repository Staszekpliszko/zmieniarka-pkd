import { jakKod, norm } from './code';
import type { Dane, Pozycja, Rok } from './types';

const OGONKI: Record<string, string> = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };

/** Bez wielkości liter i ogonków; długość się nie zmienia, więc pozycje pasują do oryginału. */
export const uprosc = (t: string): string => t.toLowerCase().replace(/[ąćęłńóśźż]/g, (z) => OGONKI[z] ?? z);

/** Obcina końcówkę, żeby „książki” znalazły „książek”, a „księgowość” – „księgowa”. */
export function rdzen(slowo: string): string {
  const s = uprosc(slowo);
  return s.slice(0, s.length - (s.length >= 9 ? 3 : s.length >= 7 ? 2 : s.length === 6 ? 1 : 0));
}

const slowa = (t: string): string[] => t.trim().split(/[\s,;]+/).filter(Boolean);

export function pasuje(w: Pozycja, t: string): boolean {
  if (!t.trim()) return true;
  if (jakKod(t)) return norm(w.k).startsWith(norm(t));
  const n = uprosc(w.n);
  return slowa(t).every((s) => n.includes(rdzen(s)));
}

/** Kody po kolei; po słowie najpierw dokładne trafienia, potem najkrótsze nazwy. */
export function szukaj(lista: readonly Pozycja[], t: string): Pozycja[] {
  if (!t.trim()) return [];
  const h = lista.filter((w) => pasuje(w, t));
  if (jakKod(t)) return h;
  const calosc = uprosc(t.trim());
  const ranga = (w: Pozycja) => (uprosc(w.n).includes(calosc) ? 0 : 1);
  return h.sort((a, b) => ranga(a) - ranga(b) || a.n.length - b.n.length || a.k.localeCompare(b.k));
}

/** Dział, grupa albo klasa wpisana samymi cyframi; klasa z jedną podklasą to po prostu ta podklasa. */
export function trafPoziom(d: Dane, rok: Rok, t: string): string | null {
  const c = norm(t);
  if (!jakKod(t) || !/^\d{2,4}$/.test(c)) return null;
  const kod = c.length === 2 ? c : `${c.slice(0, 2)}.${c.slice(2)}`;
  return kod in (rok === '2007' ? d.n07 : d.n25) ? kod : null;
}

export type Kawalki = [string, string, string];
const tnij = (s: string, od: number, ile: number): Kawalki => [s.slice(0, od), s.slice(od, od + ile), s.slice(od + ile)];

/** Dzieli kod i nazwę na: przed trafieniem, trafienie, po trafieniu. */
export function podswietl(w: Pozycja, t: string): { k: Kawalki; n: Kawalki } {
  if (jakKod(t)) {
    let i = 0;
    let ile = norm(t).length;
    while (i < w.k.length && ile > 0) {
      if (w.k[i] !== '.') ile--;
      i++;
    }
    return { k: tnij(w.k, 0, i), n: [w.n, '', ''] };
  }
  const n = uprosc(w.n);
  const calosc = uprosc(t.trim());
  const r = calosc && n.includes(calosc) ? calosc : rdzen(slowa(t)[0] ?? '');
  const od = n.indexOf(r);
  return { k: [w.k, '', ''], n: od < 0 ? [w.n, '', ''] : tnij(w.n, od, r.length) };
}
