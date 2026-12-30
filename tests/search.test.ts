import { expect, test } from 'vitest';
import raw from '../data/pkd.json?raw';
import { listaKodow } from '../src/lib/format';
import { podswietl, szukaj, uprosc } from '../src/lib/search';
import type { Dane } from '../src/lib/types';

const d = JSON.parse(raw) as Dane;
const k07 = listaKodow(d, '2007');
const k25 = listaKodow(d, '2025');
const kody = (l: typeof k07, t: string) => szukaj(l, t).map((w) => w.k);

test.each(['62.01.Z', '6201Z', '62.01', '6201', ' 62.01.z '])('%s znajduje 62.01.Z', (t) => {
  expect(kody(k07, t)).toEqual(['62.01.Z']);
});

test('ogonki nie mają znaczenia', () => {
  expect(kody(k07, 'księgowość')).toContain('69.20.Z');
  expect(kody(k07, 'ksiegowosc')).toEqual(kody(k07, 'księgowość'));
});

test('odmiana słowa nie przeszkadza', () => {
  expect(kody(k07, 'książki')).toContain('47.61.Z');
  expect(kody(k25, 'odzież')).toContain('47.71.Z');
  expect(kody(k07, 'fryzjer')).toContain('96.02.Z');
  expect(kody(k07, 'oprogramowanie')[0]).toBe('62.01.Z');
});

test('kilka słów musi wystąpić razem', () => {
  const h = szukaj(k07, 'roboty budowlane');
  expect(h.length).toBeGreaterThan(0);
  expect(h.every((w) => uprosc(w.n).includes('robo'))).toBe(true);
});

test('puste i nieistniejące nie dają wyników', () => {
  expect(szukaj(k07, '  ')).toEqual([]);
  expect(szukaj(k07, '62.99.Z')).toEqual([]);
  expect(szukaj(k07, 'xyzabc')).toEqual([]);
});

test('podświetlenie składa się z powrotem w oryginał', () => {
  for (const t of ['620', 'dzialalnosc', 'księgowość', 'roboty budowlane']) {
    for (const w of szukaj(k07, t)) {
      const p = podswietl(w, t);
      expect(p.k.join('')).toBe(w.k);
      expect(p.n.join('')).toBe(w.n);
      expect(p.k[1] || p.n[1]).not.toBe('');
    }
  }
  expect(podswietl({ k: '62.01.Z', n: 'x' }, '620').k).toEqual(['', '62.0', '1.Z']);
});
