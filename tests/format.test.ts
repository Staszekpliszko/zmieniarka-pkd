import { expect, test } from 'vitest';
import raw from '../data/pkd.json?raw';
import { odpowiednik, wynikTekst } from '../src/lib/format';
import type { Dane } from '../src/lib/types';

const d = JSON.parse(raw) as Dane;

test('odmiana słowa odpowiednik', () => {
  expect([1, 2, 5, 12, 22, 37].map(odpowiednik)).toEqual([
    'odpowiednik', 'odpowiedniki', 'odpowiedników', 'odpowiedników', 'odpowiedniki', 'odpowiedników',
  ]);
});

test('wynik do schowka', () => {
  expect(wynikTekst(d, '2007', '62.01.Z')).toBe(
    'PKD 2007 62.01.Z Działalność związana z oprogramowaniem\r\n' +
      '→ PKD 2025 62.10.B Pozostała działalność w zakresie programowania (domyślny wg GUS)\r\n' +
      '→ PKD 2025 62.10.A Działalność w zakresie programowania gier komputerowych',
  );
  expect(wynikTekst(d, '2025', '62.10.B')).toBe(
    'PKD 2025 62.10.B Pozostała działalność w zakresie programowania\r\n→ PKD 2007 62.01.Z Działalność związana z oprogramowaniem',
  );
  expect(wynikTekst(d, '2007', '00.00.Z')).toBe('');
});
