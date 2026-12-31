import { KRS, kodKrs, norm, zapis } from './code';
import { nazwa, podklasy } from './levels';
import { uprosc } from './search';
import type { Dane, Rok, Wpis } from './types';

export const MAX_ZNAKOW = 200_000;
export const MAX_POZYCJI = 1000;
const LATA: Rok[] = ['2007', '2025'];

/** Zapis KRS (zawsze z przecinkiem i nazwą), zwykły kod z kropkami albo „6201Z”. */
const ZNAJDZ = new RegExp(
  String.raw`(?<![\d.,])(?:${KRS}(?=\s*,|\s*$|\s*\n)|(\d{2}\.\d{2}\.?[A-Za-z]|\d{4}[A-Z])(?![\p{L}\d]))`,
  'gu',
);

/** Długość nazwy, od której zaczyna się tekst, albo 0. Tekst za nazwą nie może być jej dalszym ciągiem. */
function zgodnosc(tekst: string, n: string): number {
  const slowa = n.match(/[\p{L}\d]+/gu) ?? [];
  if (!slowa.length) return 0;
  const m = uprosc(tekst).match(new RegExp(String.raw`^[^\p{L}\d]*${slowa.map(uprosc).join(String.raw`[^\p{L}\d]+`)}(?![\p{L}\d])`, 'u'));
  if (!m) return 0;
  const reszta = tekst.slice(m[0].length);
  const wielkie = !/\p{Ll}/u.test(m[0].length ? tekst.slice(0, m[0].length) : '');
  const ciag = wielkie ? /^[\s,;()-]*\p{Lu}{2}|^[\s,;()-]*\p{Lu}\s/u : /^[ ,;()-]*\p{L}/u;
  return ciag.test(reszta) ? 0 : slowa.join('').length;
}

const jest = (d: Dane, rok: Rok, kod: string): boolean => podklasy(d, rok, kod).length > 0;

function rozpoznajRok(d: Dane, kod: string, tekst: string): Rok | null {
  const lata = LATA.filter((r) => jest(d, r, kod));
  if (lata.length === 1) return lata[0] ?? null;
  const [a = 0, b = 0] = LATA.map((r) => zgodnosc(tekst, nazwa(d, r, kod)));
  return a === b ? null : a > b ? '2007' : '2025';
}

/** Kolumny „nr kolejny”, „wprow.” i „wykr.” stojące tuż przed kodem. */
function kolumny(przed: string, poprzedniNr: number): { nr: number; stan: Wpis['wykreslony'] } | null {
  const m = przed.match(/(?:^|\s)(\d{1,3})\s+(\d{1,4})\s+(\d{1,4}|[-–—])\s*$/);
  if (!m) return null;
  const nr = Number(m[1]);
  if (nr !== 1 && nr !== poprzedniNr + 1) return null; // cyfry spoza tabeli, np. numer strony
  if (!/\d/.test(m[3] ?? '')) return { nr, stan: 'nie' };
  // wykreślenie zawsze następuje w późniejszym wpisie niż wprowadzenie
  return Number(m[3]) > Number(m[2]) ? { nr, stan: 'tak' } : null;
}

export interface Odczyt {
  wpisy: Wpis[];
  /** Czy w tekście widać kolumnę z numerem wykreślenia. */
  saKolumny: boolean;
}

/** Wyszukuje kody w dowolnym tekście, np. skopiowanym z odpisu KRS. */
export function odczytaj(d: Dane, tekst: string): Odczyt {
  const trafienia = [...tekst.matchAll(ZNAJDZ)].flatMap((m) => {
    const krs = m[1] !== undefined;
    const kod = krs ? kodKrs(m) : zapis(norm(m[5] ?? ''));
    const znany = LATA.some((r) => jest(d, r, kod));
    // „1234A” bez kropek bywa numerem lokalu albo dokumentu
    if (!znany && !krs && !(m[5] ?? '').includes('.')) return [];
    return [{ kod, znany, krs, od: m.index, do: m.index + m[0].length }];
  });
  let nr = 0;
  const kol = trafienia.map((t, i) => {
    const k = t.krs ? kolumny(tekst.slice(trafienia[i - 1]?.do ?? 0, t.od), nr) : null;
    nr = k?.nr ?? nr + 1;
    return k;
  });
  const saKolumny = kol.some(Boolean);
  return {
    saKolumny,
    wpisy: trafienia.map((t, i) => ({
      kod: t.kod,
      znany: t.znany,
      rok: t.znany ? rozpoznajRok(d, t.kod, tekst.slice(t.do, Math.min(trafienia[i + 1]?.od ?? tekst.length, t.do + 600))) : null,
      wykreslony: kol[i]?.stan ?? (t.krs && saKolumny ? 'sprawdź' : 'nie'),
    })),
  };
}
