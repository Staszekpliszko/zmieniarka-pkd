import { expect, test } from 'vitest';
import raw from '../data/pkd.json?raw';
import { zapisKrs } from '../src/lib/code';
import { tabelaTekst } from '../src/lib/format';
import { odczytaj } from '../src/lib/krs';
import type { Dane } from '../src/lib/types';

const d = JSON.parse(raw) as Dane;

/** Rubryka przepisana ze zrzutu odpisu KRS. */
const ODPIS = `Rubryka 1 - Przedmiot działalności
Numer i nazwa pola Nr kolejny w polu Nr wpisu Zawartość
wprow. wykr.
1.Przedmiot przeważającej
działalności przedsiębiorcy
1 1 - 59, 11, Z, DZIAŁALNOŚĆ ZWIĄZANA Z PRODUKCJĄ FILMÓW, NAGRAŃ WIDEO I
PROGRAMÓW TELEWIZYJNYCH
2.Przedmiot pozostałej działalności
przedsiębiorcy
1 1 - 59, ---, ---, DZIAŁALNOŚĆ ZWIĄZANA Z PRODUKCJĄ FILMÓW, NAGRAŃ WIDEO,
PROGRAMÓW TELEWIZYJNYCH, NAGRAŃ DŹWIĘKOWYCH I MUZYCZNYCH
2 1 4 63, 1, ---, PRZETWARZANIE DANYCH; ZARZĄDZANIE STRONAMI INTERNETOWYMI
(HOSTING) I PODOBNA DZIAŁALNOŚĆ; DZIAŁALNOŚĆ PORTALI INTERNETOWYCH
3 1 4 74, 2, ---, DZIAŁALNOŚĆ FOTOGRAFICZNA
4 1 - 85, 60, ---, DZIAŁALNOŚĆ WSPOMAGAJĄCA EDUKACJĘ
5 4 - 63, ---, ---, DZIAŁALNOŚĆ USŁUGOWA W ZAKRESIE INFORMACJI
6 4 - 74, ---, ---, POZOSTAŁA DZIAŁALNOŚĆ PROFESJONALNA, NAUKOWA I TECHNICZNA
7 4 - 46, ---, ---, HANDEL HURTOWY, Z WYŁĄCZENIEM HANDLU POJAZDAMI
SAMOCHODOWYMI
8 4 - 47, ---, ---, HANDEL DETALICZNY, Z WYŁĄCZENIEM HANDLU DETALICZNEGO
POJAZDAMI SAMOCHODOWYMI
9 4 8 66, ---, ---, DZIAŁALNOŚĆ WSPOMAGAJĄCA USŁUGI FINANSOWE ORAZ
UBEZPIECZENIA I FUNDUSZE EMERYTALNE
10 4 8 68, ---, ---, DZIAŁALNOŚĆ ZWIĄZANA Z OBSŁUGĄ RYNKU NIERUCHOMOŚCI
11 4 - 85, 59, B, POZOSTAŁE POZASZKOLNE FORMY EDUKACJI, GDZIE INDZIEJ
NIESKLASYFIKOWANE
12 8 - 58, ---, ---, DZIAŁALNOŚĆ WYDAWNICZA
13 8 - 62, ---, ---, DZIAŁALNOŚĆ ZWIĄZANA Z PROGRAMOWANIEM, DORADZTWEM W
ZAKRESIE INFORMATYKI I DZIAŁALNOŚCI POWIĄZANE
Rubryka 2 - Wzmianki o złożonych dokumentach
1.Wzmianka o złożeniu rocznego sprawozdania finansowego 1 2 - data złożenia 12.07.2019 okres OD 01.01.2018 DO 31.12.2018
Numer KRS 0000123456, NIP 525-000-11-22, REGON 123456785, kapitał 5 000,00 ZŁ`;

const KODY = ['59.11.Z', '59', '63.1', '74.2', '85.60', '63', '74', '46', '47', '66', '68', '85.59.B', '58', '62'];
const wykr = (t: string) => odczytaj(d, t).wpisy.filter((w) => w.wykreslony === 'tak').map((w) => w.kod);

test('zapis KRS w polu', () => {
  expect(zapisKrs('59, 11, Z')).toBe('59.11.Z');
  expect(zapisKrs(' 59,11,z, działalność')).toBe('59.11.Z');
  expect(zapisKrs('59, ---, ---')).toBe('59');
  expect(zapisKrs('59, –, –, X')).toBe('59');
  expect(zapisKrs('63, 1, ---, PRZETWARZANIE')).toBe('63.1');
  expect(zapisKrs('85, 60, ---')).toBe('85.60');
  for (const t of ['59', '59.11.Z', '59, 11', 'handel, 11, Z', '59, 11, Zakład']) expect(zapisKrs(t)).toBeNull();
});

test('cała rubryka z odpisu', () => {
  const { wpisy, saKolumny } = odczytaj(d, ODPIS);
  expect(wpisy.map((w) => w.kod)).toEqual(KODY);
  expect(wpisy.every((w) => w.znany)).toBe(true);
  expect(saKolumny).toBe(true);
  expect(wykr(ODPIS)).toEqual(['63.1', '74.2', '66', '68']);
  expect(wpisy.some((w) => w.wykreslony === 'sprawdź')).toBe(false);
  expect(wpisy.filter((w) => w.rok === '2025').map((w) => w.kod)).toEqual(['62']);
  expect(wpisy.find((w) => w.kod === '63')?.rok).toBe('2007');
});

test('układ wierszy nie ma znaczenia', () => {
  const jednaLinia = ODPIS.replace(/\n/g, ' ');
  const kazdePoleOsobno = ODPIS.replace(/^(\d{1,2}) (\d) (\d|-) /gm, '$1\n$2\n$3\n');
  for (const t of [jednaLinia, kazdePoleOsobno, ODPIS.replace(/\n/g, '\r\n'), ODPIS.replace(/ /g, '\u00a0')]) {
    expect(odczytaj(d, t).wpisy.map((w) => w.kod)).toEqual(KODY);
    expect(wykr(t)).toEqual(['63.1', '74.2', '66', '68']);
  }
});

test('niepewne wykreślenie nigdy nie ukrywa pozycji', () => {
  // zgubiony myślnik: numer strony i kolumny wyglądają jak wykreślenie
  const t = '1 1 - 59, ---, ---, A\n2 1 63, 1, ---, B\n5 3 1 74, 2, ---, C';
  expect(odczytaj(d, t).wpisy.map((w) => w.wykreslony)).toEqual(['nie', 'sprawdź', 'sprawdź']);
  // sama kolumna z treścią
  const same = odczytaj(d, '59, ---, ---, A\n63, 1, ---, B');
  expect(same.saKolumny).toBe(false);
  expect(same.wpisy.map((w) => w.wykreslony)).toEqual(['nie', 'nie']);
});

test('zwykłe kody i kody nieznane', () => {
  const w = odczytaj(d, 'PKD: 62.01.Z, 63.11.z; 4791Z\n62.10.B oraz 99.99.Z').wpisy;
  expect(w.map((x) => x.kod)).toEqual(['62.01.Z', '63.11.Z', '47.91.Z', '62.10.B', '99.99.Z']);
  // 47.91.Z istnieje w obu klasyfikacjach
  expect(w.map((x) => x.rok)).toEqual(['2007', '2007', null, '2025', null]);
  expect(w.map((x) => x.znany)).toEqual([true, true, true, true, false]);
});

test('daty, numery i kwoty nie są kodami', () => {
  const t = '12.05.2024 r., 01.01.2018, KRS 0000123456, NIP 525-000-11-22, 5 000,00 ZŁ, 12, 15 i 18, lokal 1234A, 00-950 Warszawa, 2024R, 10, 20, 30';
  expect(odczytaj(d, t).wpisy).toEqual([]);
  expect(odczytaj(d, '').wpisy).toEqual([]);
});

test('rok po nazwie tylko przy pełnej zgodności', () => {
  const rok = (t: string) => odczytaj(d, t).wpisy[0]?.rok;
  expect(rok('62, ---, ---, DZIAŁALNOŚĆ ZWIĄZANA Z PROGRAMOWANIEM')).toBeNull();
  expect(rok('62, ---, ---, DZIAŁALNOŚĆ ZWIĄZANA Z OPROGRAMOWANIEM I DORADZTWEM W ZAKRESIE INFORMATYKI ORAZ DZIAŁALNOŚĆ POWIĄZANA')).toBe('2007');
  expect(rok('59, ---, ---')).toBeNull();
  expect(rok('60, ---, ---, NADAWANIE PROGRAMÓW OGÓLNODOSTĘPNYCH I ABONAMENTOWYCH, DZIAŁALNOŚĆ AGENCJI INFORMACYJNYCH I POZOSTAŁA DZIAŁALNOŚĆ ZWIĄZANA Z DYSTRYBUCJĄ TREŚCI')).toBe('2025');
});

test('duży tekst nie blokuje programu', () => {
  const t0 = performance.now();
  odczytaj(d, '1 '.repeat(100_000));
  odczytaj(d, '59, '.repeat(50_000));
  odczytaj(d, ' '.repeat(200_000));
  odczytaj(d, `59, ---, ---,${' '.repeat(100_000)}1`);
  expect(performance.now() - t0).toBeLessThan(2000);
});

test('tabela do schowka', () => {
  const w = odczytaj(d, ODPIS).wpisy.filter((x) => x.wykreslony !== 'tak');
  const wiersze = tabelaTekst(d, [...w, { kod: '99.99.Z', rok: null, znany: false, wykreslony: 'nie' }], '2007').split('\r\n').map((x) => x.split('\t'));
  expect(wiersze.every((x) => x.length === 5)).toBe(true);
  expect(wiersze.filter((x) => x[0] === 'dział 74').map((x) => x[2])).toEqual(['dział 18', 'dział 74', 'dział 80']);
  expect(wiersze.find((x) => x[2] === 'dział 62')?.[4]).toBe('już w PKD 2025');
  expect(wiersze.at(-1)).toEqual(['99.99.Z', '', '', '', 'nie rozpoznano kodu']);
});
