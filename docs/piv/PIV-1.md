# PIV-1: Zmieniarka PKD — program Windows portable

- Data: 2026-12-30
- status: validated (2026-12-31)
- Projekt UI: `docs/design/PROMPT-CLAUDE-DESIGN.md`

## Co budujemy

Jeden plik `ZmieniarkaPKD-1.0.0.exe` (Electron, portable, podpisany, bez instalacji, działa offline).

1. Wpisujesz stary kod PKD 2007 (`62.01.Z`, `6201Z`, `62.01`, `6201`) albo fragment nazwy.
2. Widzisz stary kod: nazwę i pełny opis (obejmuje / nie obejmuje).
3. Widzisz wszystkie odpowiedniki PKD 2025: nazwę, opis oraz **zakres**, czyli która część starej działalności tam przechodzi.
4. Przy podziale 1 → n wyróżniony jest **kod domyślny GUS**.
5. Przełącznik kierunku: PKD 2007 → 2025 oraz PKD 2025 → 2007.
6. Kopiowanie samego kodu, kodu z nazwą albo całego wyniku.

## Skąd dane

**Nie znaleziono publicznego API GUS z kluczami PKD.** Dane są stałe (załącznik do rozporządzenia, Dz.U. 2024 poz. 1936),
więc zapisujemy je w programie. Program nie łączy się z internetem.

| Plik GUS | Co z niego bierzemy |
|---|---|
| `KlasyfikacjaPKD2025.pdf` (767 s.) | nazwy i opisy PKD 2025; sekcja IV (2007→2025) i V (2025→2007) z kolumną „Zakres”, liczbą odpowiedników i znacznikiem domyślnego |
| `klucze_powiazan_pkd_2007_pkd_2025_-01.2025.pdf` (92 s.) | drugie, niezależne źródło powiązań do kontroli krzyżowej |
| `3_PKD-2007-wyjasnienia-tekst_ujednolicony_zm2017.pdf` | nazwy i opisy PKD 2007 |

Adresy:
- https://klasyfikacje.stat.gov.pl/static/pkd_25/pdf/KlasyfikacjaPKD2025.pdf
- https://bip.stat.gov.pl/download/gfx/bip/pl/defaultstronaopisowa/1843/1/1/klucze_powiazan_pkd_2007_pkd_2025_-01.2025.pdf
- https://klasyfikacje.stat.gov.pl/static/pkd_07/pdf/3_PKD-2007-wyjasnienia-tekst_ujednolicony_zm2017.pdf

Aktualizacja w przyszłości: skrypt `npm run data` pobiera PDF-y, buduje JSON od nowa i uruchamia kontrole. To narzędzie dla nas, nie funkcja programu.

### Co sprawdzono w próbie (przed planem)

- Zwykły odczyt tekstu przesuwa nazwy względem kodów i **nie nadaje się**. Odczyt po siatce tabeli działa.
- Próba na 92-stronicowym pliku: 727 kodów PKD 2025 oraz 634 z 656 kodów PKD 2007. Brakujące 22 to wiersze przecięte końcem strony.
- Sekcje IV i V powtarzają kod w każdym wierszu, dlatego są źródłem głównym. Sprawdzono je na próbce działu 62, **nie na całości**.
- `62.01.Z` → `62.10.A` i `62.10.B` (domyślny): oba źródła zgodne.
- Prezentacja GUS podaje 656 podklas PKD 2007 i 728 podklas PKD 2025. Klucz zawiera 727, więc jeden kod 2025 trzeba wyjaśnić.

## Dlaczego tak

- **JSON w programie, nie baza:** ok. 1400 kodów mieści się w pamięci, wyszukiwanie jest natychmiastowe.
- **Vite + TypeScript bez frameworka:** jeden ekran, mniej zależności.
- **Python tylko do przygotowania danych:** `pdfplumber` czyta siatkę tabel; nie trafia do programu.
- **Podpis:** ten sam mechanizm co w Kondukto (`sign-azure.cjs`).

## Pliki które zostaną zmienione

Żadne — projekt jest pusty.

## Pliki które zostaną stworzone

Dane:
- `tools/data/requirements.txt` — `pdfplumber` z przypiętą wersją
- `tools/data/fetch.py` — pobranie trzech PDF-ów do `data/source/` (gitignore) i zapis sum SHA-256
- `tools/data/build.py` — ekstrakcja do JSON
- `tools/data/check.py` — kontrole kompletności; błąd zatrzymuje budowanie
- `tools/data/overrides.json` — ręczne poprawki, każda z numerem strony źródła
- `data/pkd.json` — wynik, w repo
- `data/raport.md` — liczby, rozbieżności, poprawki

Program:
- `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.gitignore`, `.env.example`
- `electron/main.ts` — okno i zabezpieczenia
- `electron/preload.ts` — jedyna funkcja: kopiowanie do schowka
- `src/index.html`, `src/main.ts`, `src/styles.css` — interfejs według projektu z Claude Design
- `src/lib/types.ts` — typy danych
- `src/lib/code.ts` — normalizacja wpisanego kodu
- `src/lib/search.ts` — wyszukiwanie po kodzie i nazwie, z polskimi znakami i bez
- `src/lib/format.ts` — tekst do schowka
- `tests/code.test.ts`, `tests/search.test.ts`, `tests/format.test.ts`, `tests/data.test.ts`
- `build/icon.ico`

Podpis (kopie z `D:\PROGRAMOWANIE\sign-windows`):
- `scripts/sign-azure.cjs`, `tools/signing/install-trusted-signing.ps1`, `tools/signing/metadata.json` (`CorrelationId: zmieniarka-pkd-build`)

Zależności deweloperskie: `electron`, `electron-builder` (linia 26), `vite`, `typescript`, `vitest`, `eslint`, `typescript-eslint`, `dotenv`.
Zależności w programie: brak. Wersje dobieramy zgodne ze sobą i przypinamy.

## Kroki implementacji

1. Szkielet projektu, `git init`, `.gitignore`.
2. Pobranie PDF-ów i ekstrakcja: powiązania z sekcji IV i V, opisy 2025, opisy 2007.
3. Kontrole danych i `raport.md`. **Punkt stopu:** raport pokazuję użytkownikowi, zanim powstanie interfejs.
4. Logika: normalizacja kodu, wyszukiwanie, formatowanie, razem z testami.
5. Okno Electron: `contextIsolation`, `sandbox`, bez `nodeIntegration`, CSP bez połączeń sieciowych, blokada nawigacji.
6. Interfejs według projektu z Claude Design.
7. Budowanie portable x64 i podpis `.exe`.
8. Prywatne repo na GitHubie, commit i push po walidacji.

## Testy

Dane (automatycznie):
- [ ] każdy z 656 kodów PKD 2007 ma co najmniej jeden odpowiednik
- [ ] liczba odpowiedników zgadza się z liczbą podaną przez GUS w wierszu
- [ ] każdy podział 1 → n ma dokładnie jeden kod domyślny; wyjątki wypisane i sprawdzone w PDF
- [ ] sekcja IV zgadza się z osobnym plikiem kluczy oraz z sekcją V czytaną odwrotnie
- [ ] każdy kod ma niepustą nazwę; braki opisów wypisane w raporcie
- [ ] brakujący 728. kod PKD 2025 wyjaśniony
- [ ] ręczne porównanie 30 losowych kodów z PDF

Program:
- [ ] `62.01.Z`, `6201Z`, `62.01`, `6201`, małe litery i spacje dają ten sam wynik
- [ ] `62.01.Z` pokazuje dwa kody z domyślnym `62.10.B`
- [ ] `47.91.Z` pokazuje wszystkie 37 odpowiedników i pozostaje czytelne
- [ ] wyszukiwanie `ksiegowosc` i `księgowość` daje to samo
- [ ] kierunek odwrotny: `62.10.B` → `62.01.Z`
- [ ] kod nieistniejący daje jasny komunikat
- [ ] kopiowanie wkleja się poprawnie do Notatnika
- [ ] działa z odłączonym internetem, bez uprawnień administratora, z pendrive'a
- [ ] `Get-AuthenticodeSignature` → `Valid`, AS LIVE MEDIA
- [ ] typecheck, lint i testy bez błędów

## Ryzyka i edge case'y

- Wiersze przecięte końcem strony → sklejanie, a liczba odpowiedników GUS jako suma kontrolna.
- W dokumencie PKD 2025 symbole w wyjaśnieniach stoją w osobnej kolumnie, czasem dalej od tekstu → dopasowanie po nazwie, nie po położeniu; niepewne przypadki do raportu.
- Brak opisów `93.29.A` i `93.29.B` w wyjaśnieniach 2017 → uzupełnienie z nowelizacji Dz.U. 2020 poz. 1249, z adnotacją źródła.
- Ten sam kod w obu wersjach może znaczyć co innego → rok zawsze widoczny przy kodzie.
- Kod domyślny nie musi pasować do faktycznej działalności → krótka uwaga przy podziałach 1 → n.
- Portable rozpakowuje się przy starcie → pierwsze uruchomienie może trwać kilka sekund.
- Podpis wymaga lokalnego `.env` z sekretami Azure → uzupełnia użytkownik; nie trafiają do repo ani czatu.

## NIE robimy

- Zmiany wpisów w CEIDG lub KRS ani integracji z REGON
- PKD 2004 i starszych
- Automatycznych aktualizacji, kont, telemetrii
- Instalatora, wersji macOS i Linux
- Przeliczania listy wielu kodów naraz (możliwe jako PIV-2)

## Wynik walidacji (2026-12-31, wersja 1.0.1)

- PASS — 18 kontroli danych, 23 testy, typecheck, lint, 30 sprawdzeń w oknie programu (w tym otwarcie każdego z 1384 kodów)
- PASS — wszystkie zakresy oraz opisy PKD 2025 porównane z Dz.U. 2024 poz. 1936 (zamiast 30 losowych kodów)
- PASS — podpis `Valid`, program nie otwiera połączeń z siecią
- NIE SPRAWDZONO — inny komputer, konto bez uprawnień administratora, pendrive, fizycznie odłączony internet, wklejanie do Notatnika (schowek sprawdzony programowo)
- Naprawione w walidacji: „Podklasa nie obejmuje” bez słowa „ta” (7 kodów miało wyłączenia w części „Obejmuje”), akapity doklejone do punktów, `npm run data` na polskiej konsoli
- Odstępstwa: dodatkowo `data/zrodla.json` i `package-lock.json`; przycisk „Kopiuj z nazwą”; biblioteka podpisu w wersji .NET 8
- Znane ograniczenie: kody wyższego poziomu z KRS (`59`, `63.1`, `85.60`) nie mają własnego wyniku → propozycja PIV-2
