# Dark Sport – integration

Designen är integrerad i den befintliga React-appen: välkomstsida, hem,
matchkort, matchdetaljer, skapa match, karta, mina matcher och profil.
Nästan svart bakgrund, grafitgrå kort och lime `#CEFF38` används genomgående.
Fotbollsplanen är CSS-grafik. Ingen genererad bild eller extern font behövs.

## Data och funktioner

- Befintlig MatchContext och Supabase-anrop används för matchlistor, skapa,
  anmälan, avanmälan och radering. Inga demomatcher läggs in i appen.
- Hem filtrerar på datum. Mina matcher visar matcher i alla orter.
- Profilen visar befintligt användarnamn och låter användaren ändra hemstad.
- Kartan använder sparade koordinater och OpenStreetMap. Saknas koordinater
  visas det tydligt. Avstånd och kartpositioner uppskattas inte.
- Demons lokala chatt har inte kopplats in: projektet saknar en verifierad
  meddelandetjänst. Ingen låtsaschatt visas som en verklig funktion.

## Underhållsläge och återöppning

Den befintliga underhållssidan är standard. `src/bootstrap.ts` startar appen
endast om byggvariabeln `VITE_MAINTENANCE_MODE` uttryckligen är `false`.
I standardbygget laddas varken React-appen eller Supabase-klienten.

Inloggning, databasregler, tester och produktionssättning beskrivs i `HANDOVER.md`.
