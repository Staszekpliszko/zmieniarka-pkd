/** „62.01.z”, „ 6201 Z”, „62-01-Z” → „6201Z” */
export const norm = (t: string): string => t.toUpperCase().replace(/[^0-9A-Z]/g, '');

/** Tekst zaczynający się cyfrą traktujemy jak symbol, resztę jak słowo z nazwy. */
export const jakKod = (t: string): boolean => /^\s*\d/.test(t);

/** Zapis z kropkami, także dla niepełnego symbolu. */
export function zapis(t: string): string {
  const c = norm(t);
  return [c.slice(0, 2), c.slice(2, 4), c.slice(4)].filter(Boolean).join('.');
}
