# Överlämning – Fotbollsappen 2.0

Uppdaterad 2026-12-27. Gren: `design/dark-sport-integration`. Gäller inte Sideline.

## Läge

- Dark Sport är integrerad och appen är klickbar i förhandsversionen (testdata).
- Produktion visar fortfarande underhållssidan. Ingenting är ändrat där.
- Produktionsdatabasen är inte ändrad. Migreringen nedan är skriven och testad lokalt, men **inte körd**.
- **Inte redo för produktion** förrän stegen under Produktionssättning är gjorda.

## Varför inloggningen byggdes om

Den gamla inloggningen hämtade lösenordshashar till webbläsaren, jämförde dem där och
litade på en sparad användare i `localStorage`. Vem som helst kunde utge sig för att vara admin.
Databasen låstes därför 2026-12-26 (`pause_client_access_during_fotbollsappen_maintenance`):
webbläsaren har inga rättigheter till `users`, `matches` eller `match_players`. Den gamla appen
kan alltså inte fungera mot produktion. Tabellerna var tomma 2026-12-27, så inga konton går förlorade.

Nu gäller:

- Supabase Auth med e-post och lösenord. Användarnamnet är visningsnamn.
- `profiles` ersätter `users`. Rollen kan bara ändras av databasens ägare.
- `create_match` och `join_match_secure` kontrollerar inloggning, lösenord och antal platser i databasen.
- Matchlösenord lagras hashade i ett schema som webbläsaren inte når.

## Ändrat i appen

- Matchen skapas i den ort som anges i formuläret. Tidigare användes alltid hemstaden.
- Mina matcher visar alla orter, inte bara hemstaden.
- Listan blinkar inte längre till "Laddar" var 40:e sekund.
- Fel vid hämtning visas med "Försök igen". Tidigare såg listan bara tom ut.
- Stad kan bytas direkt från sidhuvudet. Privat match kräver lösenord.
- Glömt lösenord och bekräftelse via e-post är nytt.
- Utvecklingskod som automatiskt raderade matcher i lokalt läge är borttagen.

## Tester

| Test | Kommando | Resultat 2026-12-27 |
| --- | --- | --- |
| Typkontroll och bygge | `npm run build` | Godkänt |
| Lint på `src` | `npx eslint src` | 0 fel (var 121 fel i hela repot) |
| 31 databasregler, lokal Postgres 16 | `npm run test:db` | Godkänt |
| 16 klickflöden, mobil Chromium, testdata | `npm run test:ui` | Godkänt, tre körningar i rad |

**Inte testat:** appen mot riktig Supabase, mejl för bekräftelse och nytt lösenord,
Safari på fysisk iPhone, adminsidan i webbläsare och kartbilden från OpenStreetMap.

## Byggvarianter

| Miljö | Visar | Databas |
| --- | --- | --- |
| Vercel production | Underhållssidan | Ingen |
| Vercel preview | Appen | Testdata i webbläsaren, aldrig den riktiga |
| `npm run demo` | Appen | Testdata |
| `VITE_MAINTENANCE_MODE=false` | Appen | Riktig Supabase |

Förhandsläget styrs av `VERCEL_ENV` i `vite.config.ts`. Lösenordet till den privata testmatchen är `boll`.

## Produktionssättning

1. Tommy granskar och godkänner förhandsversionen.
2. Ta en säkerhetskopia av databasen. Kör `supabase/migrations/20261227160000_secure_accounts_and_matches.sql`.
   Den stoppar om `users` eller `matches` inte är tomma. Konsekvens: de öppna reglerna på `matches` och
   kolumnerna `players` och `private_password` tas bort, och inloggade får läsa matcher.
3. Supabase → Authentication: sätt Site URL och Redirect URLs till appens adress, slå på bekräftelse via
   e-post, minst 8 tecken i lösenord och skydd mot läckta lösenord. Koppla en egen SMTP-tjänst,
   eftersom den inbyggda bara skickar ett fåtal mejl.
4. Skapa ett konto i appen och gör det till admin: `update public.profiles set role='admin' where username='…';`
5. Testa registrering, mejl, nytt lösenord, skapa, gå med, lämna och radera mot riktig databas på en iPhone.
6. Slå ihop grenen med `main`. Underhållssidan är kvar.
7. Sätt `VITE_MAINTENANCE_MODE=false` för Production i Vercel och bygg om.

**Återställning:** sätt `VITE_MAINTENANCE_MODE=true` och bygg om, eller välj föregående deployment i Vercel
(Instant Rollback). Lås databasen igen med:

```sql
revoke all on public.profiles, public.matches, public.match_players from anon, authenticated;
revoke execute on function public.create_match(jsonb,text), public.join_match_secure(uuid,text),
  public.admin_delete_user(uuid), public.username_available(text) from anon, authenticated;
```

## Kvar

- Kartan: matcher som skapas i appen får ingen position, så kartbilden visas inte för dem. Länken "Öppna karta" fungerar.
- `api/keep-alive.js` läser låsta tabeller och får därför fel tills migreringen är körd.
- `.env` och `dist/` ligger i det publika repot. `.env` innehåller adress och publik nyckel, inga hemligheter,
  men bygget kan bero på filen. Flytta värdena till Vercel innan den tas bort.
- `sharp` (valfritt, bara för ikonskriptet) har en känd sårbarhet. Ingår inte i appen.
- Användare kan inte radera sitt eget konto i appen. Det behövs för Google Play och App Store.
- Åldersgrupper börjar på 6 år. Bestäm åldersgräns och samtycke, och skriv en integritetspolicy före lansering.
- Kör inte de gamla `supabase-*.sql` i rotmappen. De öppnar databasen för alla.
