import { expect, test } from 'vitest';
import { jakKod, norm, zapis } from '../src/lib/code';

test.each(['62.01.Z', '6201Z', '6201z', ' 62 01 z ', '62-01-Z'])('%s to ten sam symbol', (t) => {
  expect(norm(t)).toBe('6201Z');
  expect(zapis(t)).toBe('62.01.Z');
});

test('niepełny symbol dostaje kropki', () => {
  expect(zapis('6201')).toBe('62.01');
  expect(zapis('62')).toBe('62');
});

test('rozróżnia symbol od słowa', () => {
  expect(jakKod(' 62')).toBe(true);
  expect(jakKod('oprogramowanie')).toBe(false);
});
