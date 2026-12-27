# Google Play-paket för Fotbollsappen 2.0

| Fil | Storlek | Fält i Play Console |
| --- | --- | --- |
| `appikon-512x512.png` | 512 × 512 | App icon |
| `presentationsbild-1024x500.png` | 1024 × 500 | Feature graphic |
| `01-hitta-matcher.png` till `06-privat-match.png` | 1080 × 1920 | Phone screenshots, i nummerordning |
| `butikstexter.md` | – | Namn, beskrivningar och alt-texter |

Skärmbilderna är tagna i den riktiga appen med Playwright och påhittade spelare. Testversionens banderoll är
dold i fotona. Ikonen är en hel kvadrat eftersom Google själv rundar hörnen.

Skapa om bilderna: `npm i --no-save playwright && node marketing/google-play/source/generate.cjs`
(kräver typsnittet Inter). Rubriker, färger och testdata ändras i samma fil.
