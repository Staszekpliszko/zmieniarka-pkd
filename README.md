# Zmieniarka PKD

Program zamienia kody PKD 2007 na PKD 2025 i odwrotnie, z opisami GUS. Działa bez internetu.

- Wpisz kod (`62.01.Z`, `6201`), dział (`59`), grupę (`63.1`) albo słowo z nazwy.
- Wklej listę z odpisu KRS, a dostaniesz tabelę „stary → nowy” do skopiowania.

Dane pochodzą z publikacji GUS (Dz.U. 2024 poz. 1936). Źródła: `data/zrodla.json`, kontrole: `data/raport.md`.
Program nie jest produktem GUS. Przed zmianą wpisu w KRS lub CEIDG sprawdź kod w oficjalnej klasyfikacji.

## Uruchomienie

```
npm ci
npm test
npm start
```

Wersję dla Windows buduje `npm run dist` (wymaga danych do podpisu, patrz `.env.example`).
Prace nad wersją na Maca: `docs/MAC.md`.
