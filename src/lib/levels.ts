import type { CelPoziomu, Dane, Rok } from './types';

/** Podklasy należące do działu, grupy lub klasy. */
export const podklasy = (d: Dane, rok: Rok, kod: string): string[] =>
  Object.keys(rok === '2007' ? d.k07 : d.k25).filter((k) => k.startsWith(kod));

/** Nazwa na dowolnym poziomie; klasa z jedną podklasą nazywa się tak jak ona. */
export function nazwa(d: Dane, rok: Rok, kod: string): string {
  const [k, n] = rok === '2007' ? [d.k07, d.n07] : [d.k25, d.n25];
  return k[kod]?.n ?? n[kod] ?? (kod.length === 5 ? k[podklasy(d, rok, kod)[0] ?? '']?.n : undefined) ?? '';
}

/** Odpowiedniki działu, grupy lub klasy na tym samym poziomie, wyliczone z przejść podklas. */
export function przejsciaPoziomu(d: Dane, rok: Rok, kod: string): CelPoziomu[] {
  const cel: Rok = rok === '2007' ? '2025' : '2007';
  const p = rok === '2007' ? d.p07 : d.p25;
  const wyn = new Map<string, CelPoziomu>();
  for (const k of podklasy(d, rok, kod)) {
    for (const [c] of p[k] ?? []) {
      const kc = c.slice(0, kod.length);
      const w = wyn.get(kc) ?? { k: kc, n: nazwa(d, cel, kc), z: [] };
      wyn.set(kc, w);
      const ost = w.z.at(-1);
      if (ost?.k === k) ost.do.push(c);
      else w.z.push({ k, n: nazwa(d, rok, k), do: [c] });
    }
  }
  for (const w of wyn.values()) for (const x of w.z) x.do.sort();
  return [...wyn.values()].sort((a, b) => a.k.localeCompare(b.k));
}
