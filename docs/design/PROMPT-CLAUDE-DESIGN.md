# Prompt do Claude Design

Skopiuj wszystko poniżej linii.

---

Zaprojektuj interfejs programu na Windows „Zmieniarka PKD”. Cały tekst w interfejsie po polsku.

## Do czego służy

Polskie firmy mają w rejestrach kody działalności PKD 2007, które zastępuje PKD 2025. Użytkownik wpisuje stary kod i od razu widzi, jaki jest nowy, z opisem obu. Korzystają z tego przedsiębiorcy i księgowe, które sprawdzają wiele kodów pod rząd, często czytając je z wydruku.

Najważniejsze zadanie ekranu: w dwie sekundy odpowiedzieć „jaki jest mój nowy kod”. Opisy są ważne, ale drugie w kolejności.

## Format

- Jedno okno programu na komputer, 1120 × 760, minimum 860 × 600. Tylko myszka i klawiatura.
- Jeden ekran, bez menu bocznego, logowania i strony startowej.
- Wynik: jeden plik HTML z CSS i minimalnym JS do przełączania stanów. Bez frameworków, zewnętrznych bibliotek i zasobów z sieci. Fonty systemowe albo osadzone w pliku, z pełnymi polskimi znakami.
- Kolory, odstępy i rozmiary jako zmienne CSS. Wersja jasna i ciemna.

## Elementy

1. **Pole wyszukiwania**, aktywne od startu. Przyjmuje `62.01.Z`, `6201Z`, `6201` albo słowo, np. „oprogramowanie”. Pod nim lista podpowiedzi: kod i nazwa, obsługa strzałkami i Enterem.
2. **Przełącznik kierunku**: „2007 → 2025” (domyślny) i „2025 → 2007”.
3. **Stary kod**: symbol, rok klasyfikacji, nazwa, opis z częściami „Obejmuje” i „Nie obejmuje”.
4. **Nowe kody**: jeden lub wiele. Każdy ma symbol, rok, nazwę, „Co tu przechodzi” (zakres), rozwijany pełny opis i przycisk „Kopiuj”.
5. **Kod domyślny**: przy kilku nowych kodach jeden jest oznaczony „Domyślny wg GUS”. Musi być rozpoznawalny także bez koloru. Obok krótka uwaga: „GUS przypisze ten kod automatycznie. Sprawdź, czy pasuje do Twojej działalności.”
6. **„Kopiuj wynik”** dla całości, z potwierdzeniem „Skopiowano”.
7. Drobna informacja o źródle: „Dane: GUS, Dz.U. 2024 poz. 1936”.

Rok musi być zawsze widoczny przy kodzie, bo ten sam symbol może występować w obu klasyfikacjach.

## Stany do pokazania

Dodaj pod makietą, poza oknem programu, prosty przełącznik stanów:

1. **Start**: puste pole i przykład, co można wpisać.
2. **Podpowiedzi** podczas pisania.
3. **Jeden odpowiednik** (1 → 1).
4. **Dwa odpowiedniki** z domyślnym: główny stan, dopracuj go najbardziej.
5. **37 odpowiedników** (`47.91.Z`): kod domyślny widoczny od razu, reszta w zwartej liście, którą da się szybko przejrzeć i przefiltrować.
6. **Kierunek odwrotny**.
7. **Brak kodu**: „Nie ma kodu 62.99.Z w PKD 2007. Sprawdź, czy nie chodzi o PKD 2025.” z przyciskiem zmiany kierunku.

## Prawdziwe dane do makiety

Dwa odpowiedniki:

- PKD 2007 `62.01.Z` Działalność związana z oprogramowaniem
  - Obejmuje: pisanie, modyfikowanie, badanie, dokumentowanie i wspomaganie oprogramowania, włączając pisanie zleceń sterujących programami dla użytkowników; projektowanie stron internetowych.
  - Nie obejmuje: publikowania pakietów oprogramowania, sklasyfikowanego w 58.29.Z.
- PKD 2025 `62.10.B` Pozostała działalność w zakresie programowania — **domyślny wg GUS**
  - Co tu przechodzi: oprogramowanie systemowe, aplikacje biznesowe i finansowe, aplikacje sztucznej inteligencji, bazy danych i strony internetowe.
- PKD 2025 `62.10.A` Działalność w zakresie programowania gier komputerowych
  - Co tu przechodzi: oprogramowanie i aplikacje do gier komputerowych, oprogramowanie pośredniczące do gier.

Jeden odpowiednik: PKD 2007 `01.12.Z` Uprawa ryżu → PKD 2025 `01.12.Z` Uprawa ryżu.

37 odpowiedników: PKD 2007 `47.91.Z` Sprzedaż detaliczna prowadzona przez domy sprzedaży wysyłkowej lub Internet. Część nowych kodów:
- `47.12.Z` Pozostała sprzedaż detaliczna niewyspecjalizowana
- `47.21.Z` Sprzedaż detaliczna owoców i warzyw
- `47.22.Z` Sprzedaż detaliczna mięsa i wyrobów z mięsa
- `47.23.Z` Sprzedaż detaliczna ryb, skorupiaków i mięczaków
- `47.51.Z` Sprzedaż detaliczna wyrobów tekstylnych
- `47.71.Z` Sprzedaż detaliczna odzieży
- `47.61.Z` Sprzedaż detaliczna książek

Pozostałe wiersze wypełnij oznaczeniem „przykład”, nie wymyślaj kodów. W tym stanie jako domyślny pokaż wiersz z dopiskiem „przykład”.

Kierunek odwrotny: PKD 2025 `62.10.B` → PKD 2007 `62.01.Z`.

## Charakter

Precyzyjne narzędzie do codziennej pracy: spokojne, szybkie, czytelne. Kod jest bohaterem ekranu, więc zaprojektuj go tak, by dało się go bezbłędnie przepisać: duży, z cyframi równej szerokości, z wyraźnie odróżnionymi 0/O i 1/I. Relację stary → nowy pokaż układem, tak by podział jednego kodu na kilka był widoczny od razu.

Zaproponuj własny, konkretny kierunek wizualny wynikający z tematu: rejestry, symbole, tabele przejścia. Unikaj wyglądu urzędowej strony oraz typowego szablonu SaaS: fioletowych gradientów, siatki jednakowych kart z cieniem, ozdobnych ikon i emoji. Bez logo GUS, godła i elementów sugerujących, że to program urzędowy.

## Dostępność

- Kontrast co najmniej WCAG AA w obu motywach i widoczny fokus.
- Pełna obsługa klawiaturą: `Ctrl+F` wraca do pola i zaznacza tekst, `Esc` czyści, `Enter` wybiera. „Kopiuj” dostępne przez Tab.
- Długie nazwy zawijają się, nigdy nie są ucinane. Opisy mogą mieć kilkanaście punktów.
- Animacje krótkie i wyłączone przy `prefers-reduced-motion`.

Zacznij od stanu 4, potem dopasuj do niego pozostałe.
