# PIV-3: Zmieniarka PKD na macOS

- Data: 2026-12-31
- status: zwalidowany na macOS (2026-12-31); przed scaleniem brakuje sprawdzenia na Windows
- Poprzednie etapy: `docs/piv/PIV-1.md`, `docs/piv/PIV-2.md`
- Gałąź: `mac`

## Co budujemy

Ten sam program w wersji 1.1.0, podpisany i notaryzowany dla macOS:

- `ZmieniarkaPKD-1.1.0-mac.dmg` — okno z przeciąganiem do Aplikacji,
- `ZmieniarkaPKD-1.1.0-mac.zip` — sam program `.app`, do uruchomienia z dowolnego folderu.

Funkcje i dane zostają takie jak na Windows. Zmienia się obsługa klawiatury, menu, ikona i budowanie.

## Decyzje użytkownika (2026-12-31)

| Pytanie | Odpowiedź |
|---|---|
| Konto Apple Developer i certyfikat | są; certyfikat „Developer ID Application” jest na Macu, profil notaryzacji odpowiada |
| Procesor | wersja uniwersalna: Apple Silicon i Intel w jednym pliku |
| Postać | `.dmg` i `.zip` |
| Publikacja | lokalnie w `release/` oraz w Releases na GitHubie |

## Stan sprawdzony przed planem

Mac: macOS 26.2, Apple M4 Max, Node 22.23.3.

- `npm ci`, `npm test` (36 z 36), typecheck, lint i `npm run build`: bez błędów.
- `npm start`: okno się otwiera, `62.01.Z` daje `62.10.B` i `62.10.A`. Electron pobiera swój plik dopiero przy pierwszym uruchomieniu, nie w `npm ci`.
- W działającym oknie `Ctrl+F` wraca do pola, a `Cmd+F` nie robi nic.
- Electron 45.8.3 wymaga macOS 13 lub nowszego.
- `electron-builder` 26: `notarize` przyjmuje tylko `true` albo `false`. Gdy brakuje danych Apple, **tylko ostrzega i buduje dalej**, więc potrzebna jest własna kontrola.
- `electronLanguages` (`pl`, `en-US`) działa też dla nazw folderów z macOS.

Nie sprawdzono: `Cmd+C`, `Cmd+V`, `Cmd+A` i `Cmd+Q` prawdziwą klawiaturą, działania na Intelu.

## Rozwiązanie

### 1. Menu

Na macOS zamiast pustego menu: „Zmieniarka PKD” (o programie, ukryj, zakończ), „Edycja” (cofnij, ponów, wytnij, kopiuj, wklej, zaznacz wszystko) i „Okno” (minimalizuj, zamknij). Polskie nazwy, standardowe role systemowe. Bez przeładowania strony i narzędzi programisty. Na Windows zostaje `Menu.setApplicationMenu(null)`.

Zamknięcie okna kończy program, jak na Windows.

### 2. Skróty i napisy

- Na Macu działa `Cmd+F`, na Windows `Ctrl+F`. `Ctrl+F` na Macu zostaje systemowi (ruch kursora w polu).
- Napisy na Macu: `⌘V` i `⌘F`. Na Windows bez zmian.
- System rozpoznajemy w `preload.ts` przez `process.platform` i przekazujemy oknu jako jedną wartość `mac: true/false`.

### 3. Ikona i tło .dmg

- Źródło: `B.svg`, a dla 16 i 32 px `B-maly.svg`. Grafika bez zmian, dopasowane marginesy i zaokrąglenie do kształtu ikon macOS.
- Skrypt renderuje przez Electrona, z fontem zapisanym w `src/styles.css`, i składa `.icns` systemowym `iconutil`. Font nie musi być zainstalowany i **nie ma nowych zależności**. KONDUKTO używa do tego `sharp`, tutaj nie jest potrzebny.
- Tło `.dmg` w kolorach ikony, ze strzałką do Aplikacji.
- `build/icon.ico` zostaje nietknięte.

### 4. Budowanie, podpis i notaryzacja

Wzorzec z KONDUKTO, z różnicami wynikającymi z nowszego `electron-builder`:

- `npm run dist:mac`: kontrola wstępna → typecheck → lint → testy → build → `electron-builder --mac --universal --publish never`.
- Kontrola wstępna zatrzymuje budowanie, gdy system to nie macOS, brakuje certyfikatu albo profil notaryzacji nie odpowiada.
- `forceCodeSigning: true` tylko w sekcji `mac`. Niepodpisany plik nie powstanie.
- Dane Apple wyłącznie z Pęku kluczy (profil notarytool). Skrypt usuwa hasło ze zmiennych przekazywanych do budowania, żeby nie trafiło do argumentów poleceń ani logów.
- Notaryzacja i bilet (staple) dla `.app` oraz osobno dla `.dmg`. Błąd zatrzymuje budowanie.
- Uprawnienia: tylko `allow-jit`, którego potrzebuje Electron. Bez uprawnień sieciowych, bo program nie łączy się z internetem.

Nazwa i numer certyfikatu nie trafiają do repo (issue #1). Kontrola wstępna odczytuje certyfikat z Pęku kluczy i przekazuje go do budowania; ma być dokładnie jeden ważny „Developer ID Application”, inaczej budowanie się zatrzymuje. W repo nie będzie też haseł ani Apple ID.

### 5. Publikacja

1. Pull request `mac` → `main`, scalenie po zgodzie użytkownika.
2. Wydanie `v1.1.0` z plikami `.dmg` i `.zip` oraz ich sumami SHA-256. **Osobna zgoda tuż przed wysłaniem**, bo repo jest publiczne.
3. Przed utworzeniem sprawdzamy, czy sesja na Windows nie założyła już tego wydania. Jeśli tak, tylko dodajemy pliki.

## Pliki które zostaną zmienione

- `electron/main.ts` — menu dla macOS
- `electron/preload.ts` — informacja o systemie
- `src/main.ts` — `Cmd+F`, typ `window.pkd`, napisy w stopce
- `src/index.html` — identyfikatory przy skrótach w stopce
- `src/lista.ts` — napis `Ctrl+V` / `⌘V`
- `package.json` — `dist:mac`, `icons:mac`, sekcje `mac` i `dmg`, `afterAllArtifactBuild`; bez zmian w `dist`, `win` i `portable`
- `README.md` — budowanie na Macu
- `docs/MAC.md`, `docs/piv/PIV-3.md` — dziennik i wynik walidacji

`package-lock.json` i `data/` bez zmian.

## Pliki które zostaną stworzone

- `src/lib/skroty.ts` — rozpoznanie skrótu i napisy dla obu systemów
- `tests/skroty.test.ts`
- `build/entitlements.mac.plist`
- `build/icon.icns`, `build/background.png`, `build/background@2x.png`
- `scripts/icons-mac.cjs` — ikona i tło
- `scripts/dist-mac.cjs` — kontrola wstępna i budowanie
- `scripts/notarize-dmg.cjs` — notaryzacja `.dmg`; na Windows nic nie robi

## Kroki implementacji

1. `skroty.ts` z testami, potem `preload.ts`, `main.ts`, `lista.ts` i `index.html`.
2. Menu w `electron/main.ts`.
3. Ikona i tło. **Punkt stopu:** pokazuję je użytkownikowi.
4. Konfiguracja i skrypty budowania.
5. Budowanie, podpis i notaryzacja (pliki trafiają do Apple).
6. Po walidacji: commit, push, pull request, a za osobną zgodą wydanie.

## Testy

Program:
- [ ] prawdziwa klawiatura: `Cmd+C`, `Cmd+V`, `Cmd+X`, `Cmd+A`, `Cmd+Z`, `Cmd+F`, `Cmd+W`, `Cmd+Q`
- [ ] `Cmd+V` z listą kodów otwiera widok listy, także gdy kursor nie jest w polu
- [ ] „Kopiuj”, „Kopiuj wynik” i „Kopiuj tabelę” wklejają się w TextEdit z polskimi znakami; tabela w Numbers lub Excelu układa się w kolumny
- [ ] napisy `⌘V` i `⌘F` na Macu
- [ ] jasny i ciemny motyw, najmniejszy rozmiar okna, pełny ekran
- [ ] program uruchomiony z Aplikacji i z folderu ze spacją i polskimi znakami w nazwie
- [ ] bez połączeń z siecią
- [ ] wersja Intel przez Rosettę, jeśli jest zainstalowana; na prawdziwym Intelu, jeśli użytkownik go ma

Paczka:
- [ ] `lipo -archs` → `x86_64 arm64`
- [ ] `codesign --verify --deep --strict` bez błędów, podpis AS LIVE MEDIA
- [ ] `spctl` → `accepted`, `Notarized Developer ID`
- [ ] `stapler validate` dla `.dmg` i `.app`, także `.app` z `.zip`
- [ ] plik z atrybutem kwarantanny otwiera się bez blokady
- [ ] brak certyfikatu albo profilu zatrzymuje budowanie
- [ ] w `.app`, repo i logach nie ma haseł ani Apple ID

Wspólne:
- [ ] 36 dotychczasowych testów, nowe testy, typecheck i lint bez błędów
- [ ] sekcje Windows w `package.json` i `build/icon.ico` identyczne jak na `main`
- [ ] na Windows (sesja Windows, przed scaleniem): `npm test`, `npm start`, `Ctrl+F`, `Ctrl+V`, napisy, `npm run dist`

## Ryzyka

- Kod okna jest wspólny z Windows → przed scaleniem potrzebne sprawdzenie na Windows; proszę o nie w `docs/MAC.md`.
- Wersja uniwersalna zawiera dwa Electrony → pliki będą mniej więcej dwa razy większe niż dla jednego procesora.
- Notaryzacja zależy od serwerów Apple → może trwać dłużej albo wymagać powtórzenia.
- macOS 26 może po swojemu przyciąć ikonę `.icns` → sprawdzenie w Docku i Finderze w punkcie stopu.
- `npm audit` zgłasza 8 podatności (1 wysoka, 7 średnich); wszystkie zależności projektu są deweloperskie. Aktualizacja dotyczy też Windows, więc to osobna decyzja, poza tym etapem.

## NIE robimy

- Mac App Store, automatycznych aktualizacji i instalatora `.pkg`
- macOS 12 i starszych
- zmian w danych i działaniu wersji Windows
- przerabiania `npm run data` na Maca

## Wynik walidacji na macOS (2026-12-31)

- PASS: 41 testów (36 dotychczasowych i 5 nowych), typecheck, lint, build
- PASS: `.app`, `.dmg` i `.app` z `.zip` podpisane, z biletem Apple; `spctl` → `Notarized Developer ID`; `lipo` → `x86_64 arm64`; `.dmg` z atrybutem kwarantanny zaakceptowany przez `spctl`
- PASS: klawisze wysłane do gotowego programu: `Cmd` + `A`, `C`, `X`, `V`, `F`, `W`, `Q`; lista wklejona bez kursora w polu
- PASS: „Kopiuj tabelę” daje 5 kolumn z polskimi znakami (sprawdzone w schowku)
- PASS: Apple Silicon oraz wersja Intel przez Rosettę; folder ze spacją i polskimi znakami; jasny i ciemny motyw; małe okno
- PASS: brak połączeń z siecią poza lokalnym portem użytym do testu; brak haseł i Apple ID w paczce, logu budowania i repo
- PASS: brak certyfikatu albo profilu zatrzymuje budowanie
- PASS: `dist`, `win`, `portable`, wersje zależności, `icon.ico`, `package-lock.json` i `data/` identyczne jak na `main`
- CZĘŚCIOWO: `Cmd+Z` cofa zwykłe pisanie, ale po wklejeniu kodu skleja tekst (`62.01.Z6201Z`). Przyczyna: wspólny kod sam ustawia wartość pola. Na Windows niesprawdzone, zapewne tak samo. Osobna decyzja.
- NIE SPRAWDZONO: prawdziwy Mac z Intelem, macOS 13–15, kliknięcie pierwszego uruchomienia po pobraniu z internetu, instalacja w Aplikacjach, pełny ekran, przyciski „Kopiuj” i „Kopiuj wynik” na Macu, wklejanie do TextEdit i Numbers, cała część na Windows
- Naprawione w walidacji: ucięty napis na dole okna `.dmg`, tytuł „1.1.0-universal”, zbędne pliki automatycznych aktualizacji
- Odstępstwa: `.claude/specs/macos/` (wymaga ich `/implement`), podpisany także sam `.dmg`
