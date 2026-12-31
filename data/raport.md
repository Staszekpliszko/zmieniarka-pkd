# Raport z danych PKD

Plik tworzy `tools/data/check.py`.

## Kontrole

- PASS — 656 kodów PKD 2007 (liczba podawana przez GUS)
- PASS — 728 kodów PKD 2025 (liczba podawana przez GUS)
- PASS — Każdy kod PKD 2007 ma odpowiednik
- PASS — Każdy kod PKD 2025 ma odpowiednik, poza opisanymi wyjątkami (wyjątek: 46.89.Z)
- PASS — 2007→2025: liczba odpowiedników równa liczbie podanej przez GUS (1084 powiązań)
- PASS — 2007→2025: przy podziale dokładnie jeden kod domyślny (185 podziałów)
- PASS — 2007→2025: zakres pusty tylko tam, gdzie pusty jest w PDF (68 bez zakresu)
- PASS — 2025→2007: liczba odpowiedników równa liczbie podanej przez GUS (1084 powiązań)
- PASS — 2025→2007: przy podziale dokładnie jeden kod domyślny (180 podziałów)
- PASS — 2025→2007: zakres pusty tylko tam, gdzie pusty jest w PDF (53 bez zakresu)
- PASS — Oba kierunki są lustrzane
- PASS — Żaden zakres nie urywa się w pół zdania
- PASS — Żaden opis nie urywa się w pół zdania
- PASS — Zgodność z osobnym plikiem kluczy GUS, poza opisanymi rozbieżnościami (rozbieżność: 61.30.Z)
- PASS — PKD 2007: każdy kod ma nazwę
- PASS — PKD 2025: każdy kod ma nazwę
- PASS — Brak śmieci po odczycie PDF (20095 tekstów)
- PASS — Wyłączenia nie trafiły do części „Obejmuje”
- PASS — PKD 2007: komplet nazw działów, grup i klas (383 nazw)
- PASS — PKD 2007: schemat ma te same podklasy co opisy (93.29.A i 93.29.B doszły w 2020 r.)
- PASS — PKD 2007: nazwy działów, grup i klas nie są ucięte
- PASS — PKD 2007: przejścia działów wyliczone z podklas zgodne z tabelą GUS (88 działów)
- PASS — PKD 2007: liczba odpowiedników działu zgodna z podaną przez GUS
- PASS — PKD 2025: komplet nazw działów, grup i klas (423 nazw)
- PASS — PKD 2025: schemat ma te same podklasy co opisy
- PASS — PKD 2025: nazwy działów, grup i klas nie są ucięte
- PASS — PKD 2025: przejścia działów wyliczone z podklas zgodne z tabelą GUS (87 działów)
- PASS — PKD 2025: liczba odpowiedników działu zgodna z podaną przez GUS

## Poprawki i wyjątki

- `93.29.A` (PKD 2007): opis z Dz.U. 2020 poz. 1249, s. 2
- `93.29.B` (PKD 2007): opis z Dz.U. 2020 poz. 1249, s. 2-3
- `93.29.Z` (PKD 2007): zastąpione przez 93.29.A i 93.29.B, Dz.U. 2020 poz. 1249
- `62` (PKD 2007): poprawiona literówka w nazwie ze schematu GUS
- `62.0` (PKD 2007): poprawiona literówka w nazwie ze schematu GUS
- odwołania do `93.29.Z` w opisach 52.22.A, 52.22.B, 56.30.Z, 77.21.Z, 93.11.Z, 93.19.Z: Dz.U. 2020 poz. 1249, s. 1-2
- `46.89.Z` (PKD 2025): GUS nie powiązał tego kodu z PKD 2007, ponieważ nie było możliwe przypisanie go do żadnej podklasy działu 46 PKD 2007.
- `61.30.Z`: Osobny plik kluczy GUS oznacza jako domyślny 61.10.A. Rozporządzenie (Dz.U. 2024 poz. 1936, s. 607 pliku PDF) wskazuje 61.10.B i ta wersja jest użyta.

## Nazwy różniące się między opisem a tabelą kluczy

Program pokazuje nazwę z opisu.

- `73.12.D` PKD 2007: „Pośrednictwo w sprzedaży czasu i miejsca na cele reklamowe w pozostałych mediach” / w tabeli „Pośrednictwo w sprzedaży miejsca na cele reklamowe w pozostałych mediach”

## Nazwy w schemacie różniące się od tabeli kluczy (działy) lub opisów (podklasy)

- `62` PKD 2007: „Działalność związana z oprogramowaniem i doradztwem w zakresie informatyki oraz działalność powiązana” / „Działalność związana z oprogramowaniem i doradztwem w zakresie”
- `84` PKD 2007: „Administracja publiczna i obrona narodowa; obowiązkowe zabezpieczenia społeczne” / „Administracja publiczna i obrona narodowa; obowiązkowe”
- `73.12.D` PKD 2007: „Pośrednictwo w sprzedaży miejsca na cele reklamowe w pozostałych mediach” / „Pośrednictwo w sprzedaży czasu i miejsca na cele reklamowe w pozostałych mediach”
- `62` PKD 2025: „Działalność związana z programowaniem, doradztwem w zakresie informatyki i działalności powiązane” / „Działalność związana z programowaniem, doradztwem w zakresie”

## Kody bez opisu w źródle GUS

GUS podaje dla nich tylko nazwę.

- PKD 2007 (26): 01.12.Z, 01.14.Z, 11.06.Z, 31.02.Z, 45.31.Z, 46.23.Z, 46.24.Z, 46.32.Z, 46.34.B, 46.35.Z, 46.36.Z, 46.37.Z, 46.39.Z, 46.44.Z, 46.48.Z, 46.63.Z, 47.24.Z, 47.26.Z, 47.42.Z, 47.74.Z, 47.76.Z, 47.77.Z, 47.82.Z, 77.22.Z, 79.90.B, 85.59.A
- PKD 2025 (1): 24.54.A
