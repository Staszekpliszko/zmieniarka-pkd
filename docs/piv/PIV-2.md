# PIV-2: Kody wyższego poziomu i wklejanie z KRS (wersja 1.1.0)

- Data: 2026-12-31
- status: approved (2026-12-31, komenda /implement)
- Poprzedni etap: `docs/piv/PIV-1.md`

## Problem

W KRS przedmiot działalności bywa wpisany jako cały dział (`59, ---, ---`), grupa (`63, 1, ---`) albo klasa (`85, 60, ---`).
Program zna tylko podklasy (`59.11.Z`), więc `59` pokazuje listę podpowiedzi zamiast wyniku.

## Co budujemy

### 1. Wynik dla działu, grupy i klasy

Wpisanie `59` albo `63.1` pokazuje w obecnym układzie „stary → nowy”:
- po lewej: symbol, poziom (dział / grupa / klasa), nazwa i lista zawartych w nim podklas,
- po prawej: odpowiedniki **na tym samym poziomie**, np. `63` → `60` i `63`; `74` → `18`, `74` i `80`,
- przy każdym odpowiedniku rozwijana lista podklas, które tam przechodzą; kliknięcie podklasy otwiera jej zwykły wynik,
- gdy odpowiedników jest kilka: „GUS nie wskazuje kodu domyślnego dla działów. Wybierz te, które pasują do Twojej działalności.”

Wpisanie `59` otwiera wynik działu, a podpowiedzi podklas nadal są widoczne pod polem. Klasa z jedną podklasą (`85.60`) działa jak dotąd i otwiera podklasę.

### 2. Zapis z KRS w polu wyszukiwania

`59, 11, Z`, `59, ---, ---`, `63, 1, ---` oraz cały wiersz z nazwą, np. `59, 11, Z, DZIAŁALNOŚĆ ZWIĄZANA Z…`.

### 3. Lista: wklejenie całego odpisu

- Wklejenie tekstu z co najmniej dwoma kodami (`Ctrl+V`) otwiera widok listy. Na ekranie startowym jest też przycisk „Wklej listę z KRS”.
- Rozpoznawane są zapisy KRS oraz zwykłe kody (`62.01.Z`), także pomieszane z innym tekstem odpisu.
- Tabela: stary kod i nazwa → nowe kody i nazwy, z oznaczeniem domyślnego. Kliknięcie wiersza otwiera pełny wynik, „Wróć do listy” wraca.
- **Pozycje wykreślone** (numer w kolumnie „wykr.”) są oznaczone i domyślnie ukryte; przełącznik je pokazuje.
- **Rozpoznanie roku po nazwie**: gdy nazwa z odpisu pasuje tylko do PKD 2025, wiersz dostaje oznaczenie „już PKD 2025” i nie jest przeliczany. Przykład: `62 … PROGRAMOWANIEM, DORADZTWEM W ZAKRESIE INFORMATYKI I DZIAŁALNOŚCI POWIĄZANE`.
- Gdy nazwa jest taka sama w obu klasyfikacjach albo jej brak, obowiązuje wybrany kierunek.
- Kody nierozpoznane są wypisane osobno; nic nie znika po cichu.
- „Kopiuj tabelę”: tekst z tabulatorami, który wkleja się w kolumny Excela i Worda.

## Skąd dane

| Dane | Źródło | Stan sprawdzony przed planem |
|---|---|---|
| Nazwy działów, grup i klas 2007 | `2_PKD-2007-schemat-tekst_ujednolicony_zm2017.pdf` (nowe, 28 s.) | 88/88 działów, 271/272 grup, 615/615 klas; do wyjaśnienia grupa `90.0` |
| Nazwy działów, grup i klas 2025 | `KlasyfikacjaPKD2025.pdf`, „Struktura klasyfikacji” | 87/87, 287/287, 651/651 |
| Przejścia działów | wyliczone z podklas | zgodne z tabelą GUS w 86 z 86 działów, które udało się odczytać; `98` i `99` do sprawdzenia |
| Przejścia grup i klas | wyliczone z podklas | GUS nie publikuje takiej tabeli; program podpisze je „wyliczone z kluczy GUS” |

Adres: https://klasyfikacje.stat.gov.pl/static/pkd_07/pdf/2_PKD-2007-schemat-tekst_ujednolicony_zm2017.pdf

## Dlaczego tak

- Przejścia wyższych poziomów **liczymy z podklas**, zamiast dodawać drugą bazę: jedno źródło prawdy, a tabela GUS służy do kontroli.
- Do `pkd.json` dochodzą tylko nazwy poziomów.
- Lista otwiera się z wklejenia, więc główny ekran zostaje taki, jaki jest.
- Widok listy korzysta z istniejących stylów (`poz`, `rok`, `btn`), bez nowego projektu graficznego.
- Bez nowych zależności.

## Pliki które zostaną zmienione

- `tools/data/fetch.py` — czwarty PDF (schemat 2007)
- `tools/data/build.py` — nazwy działów, grup i klas → `n07`, `n25` w `pkd.json`; odczyt tabeli działów do kontroli
- `tools/data/check.py` — komplet nazw, zgodność przejść działów z tabelą GUS
- `tools/data/overrides.json` — ewentualne poprawki nazw z numerem strony
- `data/pkd.json`, `data/raport.md`, `data/zrodla.json` — przebudowane
- `src/lib/types.ts` — typy poziomów i pozycji listy
- `src/lib/code.ts` — poziom kodu, zapis KRS
- `src/lib/search.ts` — trafienie działu, grupy i klasy
- `src/lib/format.ts` — przejścia poziomów, tekst tabeli do schowka
- `src/main.ts` — wynik poziomu, obsługa wklejania
- `src/index.html`, `src/styles.css` — przycisk i style listy
- `tests/code.test.ts`, `tests/search.test.ts`, `tests/format.test.ts`, `tests/data.test.ts`
- `package.json`, `package-lock.json` — wersja 1.1.0

## Pliki które zostaną stworzone

- `src/lib/levels.ts` — wyliczanie przejść dla działu, grupy i klasy
- `src/lib/krs.ts` — odczyt wklejonego tekstu
- `src/lista.ts` — widok listy, osobno, żeby nie rozdymać `main.ts`
- `tests/levels.test.ts`, `tests/krs.test.ts`

## Kroki implementacji

1. Dane: nazwy poziomów i kontrole. Wyjaśnienie `90.0`, `98` i `99`.
2. `levels.ts` i testy.
3. `krs.ts` i testy na wierszach z odpisu pokazanego przez użytkownika.
4. Wynik działu, grupy i klasy w oknie.
5. Widok listy, wklejanie, kopiowanie tabeli.
6. Testy w działającym oknie, zrzuty w obu motywach.
7. Budowanie i podpis `ZmieniarkaPKD-1.1.0.exe`. **Pliki 1.0.0 i 1.0.1 zostają nietknięte** (kontrola sum przed i po).

## Testy

- [ ] `59` → dział `59`; `63` → `60`, `63`; `74` → `18`, `74`, `80`; `47` → `47`, `60`
- [ ] `63.1`, `63, 1, ---`, `74.2` dają wynik grupy; `85, 60, ---` otwiera `85.60.Z`
- [ ] `59, 11, Z, DZIAŁALNOŚĆ…` otwiera `59.11.Z`
- [ ] przejścia wszystkich 88 działów zgodne z tabelą GUS
- [ ] każdy dział, grupa i klasa w obu klasyfikacjach otwiera się bez błędu
- [ ] każda podklasa działu pojawia się pod co najmniej jednym odpowiednikiem
- [ ] odpis ze zrzutu użytkownika: 14 pozycji, w tym 4 wykreślone (`63.1`, `74.2`, `66`, `68`)
- [ ] pozycja `62` z odpisu rozpoznana jako PKD 2025
- [ ] tekst bez kodów, daty, numery KRS, NIP i kwoty nie dają fałszywych pozycji
- [ ] wklejony HTML nie wykonuje się; tekst ponad 200 000 znaków jest odrzucany z komunikatem
- [ ] „Kopiuj tabelę” układa się w kolumny
- [ ] wszystkie testy PIV-1 nadal przechodzą
- [ ] podpis `Valid`, sumy starych `.exe` bez zmian

## Ryzyka i edge case'y

- **Mamy tylko zrzut odpisu, nie tekst.** Kolejność i łamanie wierszy przy kopiowaniu z PDF może być inne → odczyt nie zakłada jednego układu, a ostateczny test wymaga prawdziwego PDF-a od użytkownika.
- Numery kolumn „wprow.” i „wykr.” mogą się rozsypać przy kopiowaniu → gdy nie da się pewnie ustalić wykreślenia, pozycja jest pokazywana ze znakiem „sprawdź”, nigdy ukrywana.
- Liczby w tekście podobne do kodów → sam dwucyfrowy numer jest kodem tylko w zapisie KRS (`59, ---, ---`), nie w luźnym tekście.
- Działy `46` i `47` mają po kilkadziesiąt podklas → listy zwinięte.
- Nazwa sprzed nowelizacji albo z literówką → rok uznajemy za rozpoznany tylko przy pełnej zgodności, z pominięciem wielkości liter i interpunkcji.
- Odpis zawiera dane firmy → tekst pozostaje w pamięci programu, nie jest zapisywany ani wysyłany.

## NIE robimy

- Odczytu plików PDF ani zrzutów ekranu (OCR)
- Pobierania danych z KRS, CEIDG lub REGON
- Podpowiadania, które kody wybrać, ani sprawdzania limitów wpisów w KRS
- Wypełniania wniosków

## Uwagi z implementacji

- `59` od razu pokazuje wynik działu, a podklasy są wypisane pod nim jako klikalna lista. Rozwijane podpowiedzi zasłaniałyby wynik, więc otwiera je dopiero strzałka w dół.
- Przycisk „Wklej listę z KRS” otwiera pole tekstowe; program nie czyta schowka sam.
- Kody wyższych poziomów trafiają do schowka jako „dział 59”, „grupa 10.1”, bo Excel zamieniłby samo `10.1` w datę.
- `90.0`, `98` i `99` wyjaśnione: przejścia działów zgodne z GUS w 88 z 88 (2007) i 87 z 87 (2025).
