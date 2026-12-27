/* Klickar igenom appen i mobilstorlek mot testdata (src/demo). Ingen riktig
   databas nås. Kör: npm run test:ui (kräver Playwright och Chromium). */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const shots = process.env.SCREENSHOT_DIR;
process.env.VITE_MAINTENANCE_MODE = 'false';
process.env.VITE_DEMO_MODE = 'true';
(async () => {
  const { createServer } = await import('vite');
  const server = await createServer({ server: { host: '127.0.0.1', port: 4173, strictPort: true } });
  await server.listen();
  const baseURL = 'http://127.0.0.1:4173';
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  const checks = [];
  const check = async (name, run) => { await run(); checks.push(name); };
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'sv-SE', timezoneId: 'Europe/Stockholm' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [], outside = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'));
    await context.route(url => !url.href.startsWith(baseURL), route => { outside.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'text/html', body: '' }); });
    const shot = async name => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); } };
    const button = name => page.getByRole('button', { name, exact: true });
    const link = name => page.getByRole('link', { name, exact: true });
    const heading = name => page.getByRole('heading', { name, exact: true });
    const nav = name => page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
    const alertText = text => page.getByRole('alert').filter({ hasText: text }).waitFor();
    const offline = value => page.evaluate(v => { window.__demoOffline = v; }, value);

    await check('skyddade sidor kräver inloggning', async () => {
      // Den gamla versionen litade på en sparad användare i webbläsaren.
      await page.goto(baseURL);
      await page.evaluate(() => localStorage.setItem('grus-gras-user', JSON.stringify({ id: 'x', username: 'Falsk', homeCity: 'Stockholm', role: 'admin' })));
      await page.goto(baseURL + '/?gammal=1#/admin');
      await link('Skapa konto').waitFor(); await shot('01-valkommen');
      assert.equal(await page.evaluate(() => localStorage.getItem('grus-gras-user')), null);
    });
    await check('registrering: upptaget namn och val av stad', async () => {
      await link('Skapa konto').click(); await heading('Skapa konto').waitFor(); await shot('02-skapa-konto');
      await page.getByLabel('Användarnamn').fill('Elin');
      await page.getByLabel('Lösenord').fill('langtlosen');
      await page.getByLabel('Jag är minst 18 år').check();
      await button('Skapa konto').click(); await alertText('upptaget');
      await page.getByLabel('Användarnamn').fill('Nykomling');
      await button('Skapa konto').click();
      await heading('Vilken stad eller ort bor du i?').waitFor(); await shot('03-valj-stad');
      await page.getByLabel('Stad eller ort').fill('Kiruna'); await button('Fortsätt').click();
      await heading('Planen väntar.').waitFor(); await shot('04-tom-lista');
    });
    await check('utloggning och fel lösenord', async () => {
      await nav('Profil'); await button('Logga ut').click();
      await link('Logga in').click(); await heading('Logga in').waitFor();
      await page.getByLabel('Användarnamn').fill('Testspelare'); await page.getByLabel('Lösenord').fill('fel');
      await button('Logga in').click(); await alertText('Fel användarnamn eller lösenord'); await shot('05-fel-losenord');
      await page.getByLabel('Lösenord').fill('langtlosen'); await button('Logga in').click();
      await heading('Kvällslir på Zinken').waitFor(); await shot('06-hem');
    });
    await check('inloggningen finns kvar efter omladdning', async () => { await page.reload(); await heading('Kvällslir på Zinken').waitFor(); });
    await check('datumfilter', async () => {
      await button('Imorgon').click(); await heading('Gärdet plan 3').waitFor();
      assert.equal(await heading('Kvällslir på Zinken').count(), 0);
      await button('Alla').click(); await heading('Torsdagsträning').waitFor();
      assert.equal(await heading('Gårdagens match').count(), 0);
      await button('Idag').click();
    });
    await check('gå med och lämna', async () => {
      await heading('Kvällslir på Zinken').click(); await button('Gå med i match').click();
      await button('Lämna match').waitFor(); await page.getByText('Testspelare · du').waitFor(); await shot('07-anmald');
      await button('Lämna match').click(); await button('Gå med i match').waitFor();
      await button('Gå med i match').click(); await button('Lämna match').waitFor();
      assert.equal(await button('Radera match').count(), 0, 'Bara arrangören får radera');
    });
    await check('privat match: fel och rätt lösenord', async () => {
      await page.goto(baseURL + '/#/match/privat'); await button('Gå med i match').click();
      await page.getByLabel('Matchens lösenord').fill('nej'); await button('Gå med').click();
      await alertText('Fel lösenord'); await shot('08-privat');
      await page.getByLabel('Matchens lösenord').fill('boll'); await button('Gå med').click(); await button('Lämna match').waitFor();
    });
    await check('full, spelad och okänd match', async () => {
      await page.goto(baseURL + '/#/match/full'); assert.equal(await button('Matchen är full').isDisabled(), true);
      await page.goto(baseURL + '/#/match/historik'); assert.equal(await button('Matchen är spelad').isDisabled(), true);
      await page.goto(baseURL + '/#/match/finns-inte'); await heading('Matchen hittades inte').waitFor();
    });
    await check('karta', async () => {
      await nav('Karta'); await page.getByTitle('Karta över Kvällslir på Zinken').waitFor();
      await page.getByRole('button', { name: 'Torsdagsträning' }).click(); await heading('Välj var du vill lira').waitFor(); await shot('09-karta');
    });
    await check('skapa privat match i en annan stad', async () => {
      await nav('Skapa match'); await shot('10-skapa');
      await page.locator('#area').fill('Göteborg'); await page.locator('#title').fill('Heden plan 2');
      await page.getByLabel('Privat match').check(); await page.getByLabel('Lösenord för privat match').fill('hemligt');
      await button('Hitta platsen på kartan').click(); await page.getByRole('button', { name: /^Heden plan 2, Göteborg/ }).click(); await page.getByText('Vald plats:').waitFor(); await shot('10b-plats');
      await page.locator('#date').fill('2026-12-29'); await page.locator('#time').fill('10:00');
      await page.locator('#ageGroup').selectOption('10_12'); await button('Publicera match').click();
      await alertText('Tiden har redan passerat');
      assert.equal(await page.evaluate(() => sessionStorage.getItem('createMatchForm').includes('hemligt')), false);
      await page.locator('#date').fill('2027-01-02'); await button('Publicera match').click();
      await heading('Heden plan 2').waitFor(); await button('Lämna match').waitFor(); await page.getByText('Åldersgrupp: 10–12 år').waitFor();
      await page.getByText('Göteborg').first().waitFor();
    });
    await check('integritetspolicy', async () => { await page.goto(baseURL + '/#/privacy'); await heading('Integritetspolicy').waitFor(); await shot('14-integritet'); await button('Tillbaka').click(); });
    await check('mina matcher visar alla städer', async () => { await nav('Matcher'); await heading('Heden plan 2').waitFor(); await heading('Privat kvällslir').waitFor(); await shot('11-mina-matcher'); await button('Historik').click(); await heading('Ingen historik här ännu').waitFor(); });
    await check('radera egen match', async () => {
      await button('Kommande').click(); await heading('Heden plan 2').click();
      page.once('dialog', dialog => dialog.accept()); await button('Radera match').click();
      await heading('Redo att lira?').waitFor(); await nav('Matcher'); await heading('Privat kvällslir').waitFor();
      assert.equal(await heading('Heden plan 2').count(), 0);
    });
    await check('byt stad från startsidan, med och utan anslutning', async () => {
      await nav('Hem'); await page.getByRole('link', { name: /^Byt stad/ }).click();
      await page.getByLabel('Hemstad').fill('Malmö'); await offline(true); await button('Spara').click(); await alertText('Kunde inte spara din stad');
      await offline(false); await button('Spara').click(); await page.getByRole('dialog').waitFor({ state: 'hidden' }); await shot('12-profil');
      await nav('Hem'); await heading('Planen väntar.').waitFor();
      await page.goto(baseURL + '/#/profile?stad=byt'); await page.getByLabel('Hemstad').fill('stockholm'); await button('Spara').click();
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      await nav('Hem'); await heading('Kvällslir på Zinken').waitFor();
    });
    await check('tappad anslutning vid start ger felmeddelande', async () => {
      await page.addInitScript(() => { if (sessionStorage.getItem('offline')) window.__demoOffline = true; });
      await page.evaluate(() => sessionStorage.setItem('offline', '1')); await page.reload();
      await heading('Kunde inte hämta din profil').waitFor(); await shot('13-ingen-anslutning');
      await page.evaluate(() => sessionStorage.removeItem('offline')); await offline(false); await button('Försök igen').click();
      await heading('Kvällslir på Zinken').waitFor();
    });
    await check('administration är stängd för spelare', async () => { await page.goto(baseURL + '/#/admin'); await page.getByText('Endast administratörer').waitFor(); });
    await check('ny roll syns utan omstart och adminsidan öppnas', async () => {
      await nav('Hem'); await page.evaluate(() => { window.__demoRole = 'admin'; }); await nav('Profil');
      await link('Administration').click(); await heading('Administration').waitFor(); await page.getByRole('heading', { name: 'Användare' }).waitFor(); await shot('15-admin');
      await page.evaluate(() => { window.__demoRole = 'user'; }); await nav('Profil'); await link('Administration').waitFor({ state: 'detached' });
    });
    await check('radera eget konto', async () => {
      await nav('Profil'); page.once('dialog', dialog => dialog.accept()); await button('Radera konto').click(); await link('Skapa konto').waitFor();
      await link('Logga in').click(); await heading('Logga in').waitFor(); await page.getByLabel('Användarnamn').fill('Testspelare'); await page.getByLabel('Lösenord').fill('langtlosen'); await button('Logga in').click();
      await heading('Kvällslir på Zinken').click(); await button('Gå med i match').waitFor();
    });
    await check('inget sticker ut eller göms i 320, 390 och 430 px', async () => {
      const measure = async label => {
        const problems = await page.evaluate(() => {
          const out = [];
          if (document.documentElement.scrollWidth > innerWidth) out.push('sidan är för bred');
          for (const el of document.querySelectorAll('button, .sport-button, .sport-nav a')) {
            const r = el.getBoundingClientRect();
            if (r.width && (r.height < 43.5 || r.left < 0 || r.right > innerWidth + 1)) out.push(`${el.textContent.trim() || el.getAttribute('aria-label')} ${Math.round(r.width)}x${Math.round(r.height)}`);
          }
          return out;
        });
        assert.deepEqual(problems, [], label);
      };
      const sizes = async paths => { for (const width of [320, 390, 430]) { await page.setViewportSize({ width, height: 844 }); for (const path of paths) { await page.goto(baseURL + '/#' + path); await page.locator('h1,h2').first().waitFor(); await page.waitForTimeout(200); await measure(width + ' ' + path); } } };
      await sizes(['/', '/map', '/matches', '/profile', '/create', '/match/zinken']);
      await page.setViewportSize({ width: 390, height: 844 }); await nav('Profil'); await button('Logga ut').click(); await link('Logga in').waitFor();
      await sizes(['/auth', '/auth/login', '/auth/register', '/privacy']);
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(outside.filter(url => !url.startsWith('https://www.openstreetmap.org/')), [], 'Testdata får inte nå nätet');
    console.log(checks.map(name => 'ok   ' + name).join('\n'));
  } catch (error) { console.log(checks.map(name => 'ok   ' + name).join('\n')); throw error; }
  finally { await browser.close(); await server.close(); }
})().catch(error => { console.error(error); process.exit(1); });
