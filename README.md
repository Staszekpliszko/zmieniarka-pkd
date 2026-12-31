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

Wersję dla macOS (`.dmg` i `.zip`, Apple Silicon i Intel) buduje `npm run dist:mac`. Potrzebne są certyfikat Developer ID Application i profil `notarytool` w Pęku kluczy; bez nich budowanie się zatrzyma. Ikonę i tło okna `.dmg` odtwarza `npm run icons:mac`.
Program na Macu wymaga macOS 13 lub nowszego. Uzgodnienia między Windows a Makiem: `docs/MAC.md`.
