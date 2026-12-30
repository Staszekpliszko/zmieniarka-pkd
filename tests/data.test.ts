import { expect, test } from 'vitest';
import raw from '../data/pkd.json?raw';
import type { Dane } from '../src/lib/types';

const d = JSON.parse(raw) as Dane;

test('komplet kodów', () => {
  expect(Object.keys(d.k07)).toHaveLength(656);
  expect(Object.keys(d.k25)).toHaveLength(728);
  expect(Object.keys(d.p07).sort()).toEqual(Object.keys(d.k07).sort());
  expect(Object.keys(d.k25).filter((k) => !d.p25[k])).toEqual(Object.keys(d.uwagi25));
});

test('każdy cel istnieje, a przy podziale domyślny jest jeden i pierwszy', () => {
  for (const [p, cele] of [[d.p07, d.k25], [d.p25, d.k07]] as const) {
    for (const lista of Object.values(p)) {
      expect(lista.every(([k]) => k in cele)).toBe(true);
      expect(lista.map((c) => c[1]).filter(Boolean)).toHaveLength(lista.length > 1 ? 1 : 0);
      if (lista.length > 1) expect(lista[0]?.[1]).toBe(1);
    }
  }
});

test('znane przypadki', () => {
  expect(d.p07['62.01.Z']?.map((c) => c[0])).toEqual(['62.10.B', '62.10.A']);
  expect(d.p07['47.91.Z']).toHaveLength(37);
  expect(d.p07['61.30.Z']?.[0]?.[0]).toBe('61.10.B');
  expect(d.p25['62.10.B']?.map((c) => c[0])).toEqual(['62.01.Z']);
});

test('wyłączenia nie są pokazane jako „Obejmuje”', () => {
  for (const k of [d.k07, d.k25]) {
    for (const w of Object.values(k)) {
      expect(w.ob.filter(([, t]) => /(^|\. )Pod\w+( ta)? .{0,25}nie obejmuje/.test(t))).toEqual([]);
    }
  }
  // GUS pisze tu „Podklasa nie obejmuje” bez słowa „ta”
  for (const w of [d.k07['01.29.Z'], d.k07['28.41.Z'], d.k07['61.20.Z'], d.k25['01.29.Z'], d.k25['24.54.B'], d.k25['28.41.Z'], d.k25['33.18.Z']]) {
    expect(w?.no.length).toBeGreaterThan(1);
  }
});
