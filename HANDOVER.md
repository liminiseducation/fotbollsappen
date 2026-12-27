# Överlämning – Fotbollsappen 2.0

Uppdaterad 2026-12-27. Gren: `main`. Gäller inte Sideline.

## Läge

- Appen är öppen på https://fotbollsappen.vercel.app med Dark Sport och riktig databas.
- Inloggning sker med användarnamn och lösenord, utan e-post.
- Migreringarna i `supabase/migrations` och funktionen `register` ligger i Supabase-projektet Football-app.

## Varför inloggningen byggdes om

Den gamla inloggningen hämtade lösenordshashar till webbläsaren, jämförde dem där och
litade på en sparad användare i `localStorage`. Vem som helst kunde utge sig för att vara admin.
Databasen låstes därför 2026-12-26 (`pause_client_access_during_fotbollsappen_maintenance`):
webbläsaren hade inga rättigheter till `users`, `matches` eller `match_players`. Den gamla appen
kan alltså inte fungera mot produktion. Tabellerna var tomma 2026-12-27, så inga konton går förlorade.

Nu gäller:

- Supabase Auth sköter lösenorden. Auth kräver en adress, så den räknas fram ur användarnamnet
  (`src/utils/loginId.ts`), slutar på `.invalid` och kan inte ta emot mejl.
- Konton skapas av Edge Function `register`. Den saknar JWT-kontroll eftersom besökaren inte har något konto,
  men kontrollerar uppgifterna och släpper högst 10 konton per timme och uppkoppling, 500 per dygn.
- Ett glömt lösenord går inte att återställa i appen.
- `profiles` ersätter `users`. Rollen kan bara ändras av databasens ägare.
- `create_match` och `join_match_secure` kontrollerar inloggning, lösenord och antal platser i databasen.
- Matchlösenord lagras hashade i ett schema som webbläsaren inte når.

## Ändrat i appen

- Matchen skapas i den ort som anges i formuläret. Tidigare användes alltid hemstaden.
- Mina matcher visar alla orter, inte bara hemstaden.
- Listan blinkar inte längre till "Laddar" var 40:e sekund.
- Fel vid hämtning visas med "Försök igen". Tidigare såg listan bara tom ut.
- Stad kan bytas direkt från sidhuvudet. Privat match kräver lösenord.
- Platsen kan sökas fram på kartan när en match skapas (OpenStreetMap, en sökning per tryck).
- Användaren kan radera sitt konto under Profil. Integritetspolicy finns på `/#/privacy`.
- Konto kräver att man intygar 18 år. Barngrupperna är stängda i formuläret och i databasen.
- Utvecklingskod som automatiskt raderade matcher i lokalt läge är borttagen.

## Tester

| Test | Kommando | Resultat 2026-12-27 |
| --- | --- | --- |
| Typkontroll och bygge | `npm run build` | Godkänt |
| Lint på `src` | `npx eslint src` | 0 fel (var 121 fel i hela repot) |
| 40 databasregler, lokal Postgres 16 | `npm run test:db` | Godkänt |
| 18 klickflöden, mobil Chromium, testdata | `npm run test:ui` | Godkänt |

I produktion är det kontrollerat att utloggade nekas läsa `matches` och `profiles` och att `username_available` svarar.
Kedjan skapa, gå med, lämna och radera konto är **inte** provkörd där.

**Inte testat:** registrering med ett riktigt konto, platssökningen mot OpenStreetMap, Safari på fysisk iPhone,
adminsidan i webbläsare och kartbilden från OpenStreetMap.

## Byggvarianter

| Miljö | Visar | Databas |
| --- | --- | --- |
| Vercel production | Appen | Riktig Supabase |
| Vercel preview | Appen | Testdata i webbläsaren, aldrig den riktiga |
| `npm run demo` | Appen | Testdata |
| `VITE_MAINTENANCE_MODE=true` | Underhållssidan | Ingen |

Förhandsläget styrs av `VERCEL_ENV` i `vite.config.ts`. Lösenordet till den privata testmatchen är `boll`.

## Admin och återställning

Gör ett konto till admin i Supabase SQL Editor: `update public.profiles set role='admin' where username='…';`

**Återställning:** sätt `VITE_MAINTENANCE_MODE=true` och bygg om, eller välj föregående deployment i Vercel
(Instant Rollback). Lås databasen igen med:

```sql
revoke all on public.profiles, public.matches, public.match_players from anon, authenticated;
revoke execute on function public.create_match(jsonb,text), public.join_match_secure(uuid,text),
  public.admin_delete_user(uuid), public.username_available(text), public.delete_my_account() from anon, authenticated;
```

## Kvar

- `.env` ligger i det publika repot. Den innehåller adress och publik nyckel, inga hemligheter, men bygget kan
  bero på filen. Flytta värdena till Vercel innan den tas bort.
- Barngrupper kräver beslut om vårdnadshavares samtycke innan de öppnas (kontrollen finns i `create_match`).
- Integritetspolicyn är ett utkast och bör granskas av någon med juridisk kunskap.
- Den tomma tabellen `public.users` kan tas bort.
- Kör inte de gamla `supabase-*.sql` i rotmappen. De öppnar databasen för alla.
