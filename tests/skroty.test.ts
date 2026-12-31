import { expect, test } from 'vitest';
import { czySzukaj, napisSkrotu } from '../src/lib/skroty';

const f = (zmiany = {}) => ({ key: 'f', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...zmiany });

test('na Windows szuka Ctrl+F', () => {
  expect(czySzukaj(f({ ctrlKey: true }), false)).toBe(true);
  expect(czySzukaj(f({ ctrlKey: true, key: 'F' }), false)).toBe(true);
  expect(czySzukaj(f({ metaKey: true }), false)).toBe(false);
});

test('na Macu szuka Cmd+F, a Ctrl+F zostaje systemowi', () => {
  expect(czySzukaj(f({ metaKey: true }), true)).toBe(true);
  expect(czySzukaj(f({ ctrlKey: true }), true)).toBe(false);
  expect(czySzukaj(f({ ctrlKey: true, metaKey: true }), true)).toBe(false);
});

test.each([true, false])('samo F i F z dodatkowym klawiszem nie szuka (mac: %s)', (mac) => {
  const glowny = { ctrlKey: !mac, metaKey: mac };
  expect(czySzukaj(f(), mac)).toBe(false);
  expect(czySzukaj(f({ ...glowny, shiftKey: true }), mac)).toBe(false);
  expect(czySzukaj(f({ ...glowny, altKey: true }), mac)).toBe(false);
  expect(czySzukaj(f({ ...glowny, key: 'g' }), mac)).toBe(false);
});

test('napisy skrótów', () => {
  expect(napisSkrotu('V', true)).toBe('⌘V');
  expect(napisSkrotu('V', false)).toBe('Ctrl+V');
});
