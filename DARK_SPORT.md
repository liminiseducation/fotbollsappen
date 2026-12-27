# Dark Sport – integration

Designen är integrerad i den befintliga React-appen: välkomstsida, hem,
matchkort, matchdetaljer, skapa match, karta, mina matcher och profil.
Nästan svart bakgrund, grafitgrå kort och lime `#CEFF38` används genomgående.
Fotbollsplanen är CSS-grafik. Ingen genererad bild eller extern font behövs.

## Data och funktioner

- Befintlig MatchContext och Supabase-anrop används för matchlistor, skapa,
  anmälan, avanmälan och radering. Inga demomatcher läggs in i appen.
- Hem filtrerar på datum. Mina matcher visar tillgängliga matcher i vald stad.
- Profilen visar befintligt användarnamn och låter användaren ändra hemstad.
- Kartan använder sparade koordinater och OpenStreetMap. Saknas koordinater
  visas det tydligt. Avstånd och kartpositioner uppskattas inte.
- Demons lokala chatt har inte kopplats in: projektet saknar en verifierad
  meddelandetjänst. Ingen låtsaschatt visas som en verklig funktion.

## Underhållsläge och återöppning

Den befintliga underhållssidan är standard. `src/bootstrap.ts` startar appen
endast om byggvariabeln `VITE_MAINTENANCE_MODE` uttryckligen är `false`.
I standardbygget laddas varken React-appen eller Supabase-klienten.

Den äldre inloggningen jämför fortfarande lösenordsdata i klienten och
återställer en lokal användarprofil. Den ersätts inte av denna designändring.
Innan återöppning behöver autentisering och serverns behörighetskontroller
vara verifierade. Inga databasmigreringar ingår i denna ändring.

Lokal förhandsvisning med separata testinställningar:

```sh
VITE_MAINTENANCE_MODE=false VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=local-ui-test npm run dev
```

## Verifiering

`npm run build` kontrollerar TypeScript och bygger underhållsversionen.
Samma kommando med `VITE_MAINTENANCE_MODE=false` bygger appversionen.

`tests/dark-sport-smoke.cjs` kör Chromium via Playwright med samtliga externa
anrop ersatta av testdata. Playwright och en Chromium-installation behövs i
testmiljön. Skriptet startar själv Vite på port 4173:

```sh
VITE_MAINTENANCE_MODE=false VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=local-ui-test node tests/dark-sport-smoke.cjs
```

Ange vid behov `CHROMIUM_EXECUTABLE_PATH` till en installerad Chromium.
Testet täcker navigation, datumfilter, anmälan/avanmälan, privata matcher,
fullbokad match, kartval, profilens fel/spara-flöde, skapa match samt
horisontell överströmning i nio vyer vid 320, 390 och 430 pixlars bredd.
Det verifierar inte produktionsdatabasens policyer, riktiga konton,
OpenStreetMaps nätverkstjänst eller Safari på fysisk iPhone.
