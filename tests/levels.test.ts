import { expect, test } from 'vitest';
import raw from '../data/pkd.json?raw';
import { wynikTekst } from '../src/lib/format';
import { nazwa, podklasy, przejsciaPoziomu } from '../src/lib/levels';
import { trafPoziom } from '../src/lib/search';
import type { Dane } from '../src/lib/types';

const d = JSON.parse(raw) as Dane;
const cele = (kod: string) => przejsciaPoziomu(d, '2007', kod).map((c) => c.k);

test('działy z odpisu', () => {
  expect(cele('59')).toEqual(['59']);
  expect(cele('63')).toEqual(['60', '63']);
  expect(cele('74')).toEqual(['18', '74', '80']);
  expect(cele('47')).toEqual(['47', '60']);
});

test('każdy poziom ma nazwę i odpowiednik, a żadna podklasa nie ginie', () => {
  for (const [rok, n, p] of [['2007', d.n07, d.p07], ['2025', d.n25, d.p25]] as const) {
    for (const kod of Object.keys(n)) {
      const c = przejsciaPoziomu(d, rok, kod);
      const wPrzejsciach = new Set(c.flatMap((x) => x.z.map((z) => z.k)));
      expect(podklasy(d, rok, kod).filter((k) => p[k] && !wPrzejsciach.has(k))).toEqual([]);
      expect(c.length).toBeGreaterThan(0);
      expect(c.every((x) => x.n && x.k.length === kod.length)).toBe(true);
      expect(nazwa(d, rok, kod)).not.toBe('');
      expect(trafPoziom(d, rok, kod)).toBe(kod);
    }
  }
});

test('co jest poziomem, a co nie', () => {
  expect(trafPoziom(d, '2007', '59')).toBe('59');
  expect(trafPoziom(d, '2007', '63.1')).toBe('63.1');
  expect(trafPoziom(d, '2007', '8559')).toBe('85.59');
  for (const t of ['6', '85.60', '62.01.Z', '04', 'handel', '']) expect(trafPoziom(d, '2007', t)).toBeNull();
  expect(nazwa(d, '2007', '85.60')).toBe('Działalność wspomagająca edukację');
});

test('wynik poziomu do schowka', () => {
  const l = wynikTekst(d, '2007', '63').split('\r\n');
  expect(l).toHaveLength(3);
  expect(l[0]).toBe('PKD 2007 dział 63 Działalność usługowa w zakresie informacji');
  expect(l[1]).toMatch(/^→ PKD 2025 dział 60 /);
});
