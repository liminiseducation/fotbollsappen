/* Local UI smoke test. All remote requests are intercepted; no real user data. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const baseURL = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173';
(async () => {
  const { createServer } = await import('vite');
  const server = await createServer({ server: { host: '127.0.0.1', port: 4173, strictPort: true } });
  await server.listen();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'], headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'));
    const player = { id: 'test-user', player_id: 'test-user', player_name: 'Testspelare' };
    let rows = [
      { id: 'zinken', title: 'Kvällslir på Zinken', date: '2026-12-27', time: '18:00', max_players: 14, surface: 'Konstgräs', has_ball: true, area: 'Stockholm', city: 'Stockholm', created_by: 'host', match_players: [], latitude: 59.317, longitude: 18.05 },
      { id: 'tomorrow', title: 'Måndagslir', date: '2026-12-28', time: '18:00', max_players: 10, surface: 'Grus', area: 'Stockholm', city: 'Stockholm', match_players: [] },
      { id: 'private', title: 'Privat kvällslir', date: '2026-12-27', time: '19:00', max_players: 10, surface: 'Konstgräs', area: 'Stockholm', city: 'Stockholm', is_private: true, match_players: [] },
      { id: 'full', title: 'Fullbokad match', date: '2026-12-27', time: '20:00', max_players: 2, surface: 'Grus', area: 'Stockholm', city: 'Stockholm', match_players: [{id:'a',player_name:'A'},{id:'b',player_name:'B'}] },
    ];
    let joins = 0, creates = 0, cityWrites = 0;
    let failCity = true;
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === new URL(baseURL).origin) return route.continue();
      if (url.hostname !== 'example.supabase.co') return route.fulfill({ status: 200, body: '' });
      const payload = request.postDataJSON();
      let data = [], status = 200;
      if (url.pathname.endsWith('/rpc/join_match_secure')) {
        joins++;
        const row = rows.find(m => m.id === payload.p_match_id);
        if (row.is_private && payload.p_password !== 'testpass') { status = 400; data = {message:'invalid password'}; }
        else { row.match_players.push(player); data = true; }
      } else if (url.pathname.endsWith('/matches')) {
        if (request.method() === 'POST') { creates++; const input = Array.isArray(payload) ? payload[0] : payload; data = { ...input, id: 'created', match_players: [] }; rows.push(data); }
        else { const id = url.searchParams.get('id')?.replace('eq.',''); data = id ? rows.find(m=>m.id===id) || null : rows; }
      } else if (url.pathname.endsWith('/match_players')) {
        if (request.method() === 'DELETE') { const id = url.searchParams.get('match_id')?.replace('eq.',''); rows.find(m=>m.id===id).match_players = []; data = null; }
        else if (request.method() === 'POST') { const input = Array.isArray(payload) ? payload[0] : payload; rows.find(m=>m.id===input.match_id)?.match_players.push(player); data = input; }
      } else if (url.pathname.endsWith('/users') && request.method() === 'PATCH') {
        cityWrites++;
        if (failCity) { status = 500; data = { message: 'Test network error' }; } else data = null;
      }
      await route.fulfill({ status, contentType:'application/json', body: JSON.stringify(data) });
    });
    await page.goto(baseURL);
    await page.getByRole('link', {name:'Logga in',exact:true}).click();
    await page.locator('#username').waitFor();
    await page.evaluate(() => { localStorage.setItem('grus-gras-user',JSON.stringify({id:'test-user',username:'Testspelare',homeCity:'Stockholm',role:'user'})); localStorage.setItem('grus-gras-selected-area','stockholm'); });
    await page.goto(baseURL + '/?ui-test=1#/');
    await page.getByRole('heading',{name:'Kvällslir på Zinken'}).waitFor();
    await page.getByRole('button',{name:'Imorgon',exact:true}).click();
    await page.getByRole('heading',{name:'Måndagslir'}).waitFor();
    assert.equal(await page.getByRole('heading',{name:'Kvällslir på Zinken'}).count(),0);
    await page.getByRole('button',{name:'Idag',exact:true}).click();
    await page.getByRole('heading',{name:'Kvällslir på Zinken'}).click();
    await page.getByRole('button',{name:'Gå med i match',exact:true}).click();
    await page.getByRole('button',{name:'Lämna match'}).waitFor();
    assert.equal(joins,1);
    await page.getByRole('button',{name:'Lämna match'}).click();
    await page.getByRole('button',{name:'Gå med i match',exact:true}).waitFor();
    await page.goto(baseURL + '/#/match/private');
    await page.getByRole('button',{name:'Gå med i match',exact:true}).click();
    await page.getByPlaceholder('Lösenord').fill('wrong');
    await page.getByRole('button',{name:'Gå med',exact:true}).click();
    await page.getByRole('alert').filter({hasText:'Fel lösenord'}).waitFor();
    await page.getByPlaceholder('Lösenord').fill('testpass');
    await page.getByRole('button',{name:'Gå med',exact:true}).click();
    await page.getByRole('button',{name:'Lämna match'}).waitFor();
    await page.goto(baseURL + '/#/match/full');
    assert.equal(await page.getByRole('button',{name:'Matchen är full',exact:true}).isDisabled(),true);
    await page.getByRole('link',{name:'Matcher',exact:true}).click();
    await page.getByRole('heading',{name:'Privat kvällslir'}).waitFor();
    await page.getByRole('link',{name:'Karta',exact:true}).click();
    await page.getByTitle('Karta över Kvällslir på Zinken').waitFor();
    await page.getByRole('button',{name:'Måndagslir'}).click();
    await page.getByRole('heading',{name:'Välj var du vill lira'}).waitFor();
    await page.getByRole('link',{name:'Profil',exact:true}).click();
    await page.getByRole('button',{name:'Ändra hemstad'}).click();
    await page.getByRole('textbox',{name:'Hemstad'}).fill('Malmö');
    await page.getByRole('button',{name:'Spara',exact:true}).click();
    await page.getByRole('dialog').getByRole('alert').waitFor();
    failCity = false;
    await page.getByRole('button',{name:'Spara',exact:true}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    assert.equal(cityWrites,2);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('grus-gras-user')).homeCity),'Malmö');
    await page.getByRole('link',{name:'Skapa match',exact:true}).click();
    await page.locator('#title').fill('Testmatch skapad');
    await page.locator('#date').fill('2026-12-28');
    await page.locator('#time').fill('18:30');
    await page.locator('#playStyle').selectOption('spontanspel');
    await page.locator('#ageGroup').selectOption('all');
    await page.getByRole('button',{name:'Publicera match'}).click();
    await page.getByRole('heading',{name:'Testmatch skapad',exact:true}).waitFor();
    assert.equal(creates,1);
    const layouts = [];
    for (const width of [320,390,430]) {
      await page.setViewportSize({width,height:844});
      for (const path of ['/', '/map','/matches','/profile','/create','/match/zinken','/auth','/auth/login','/auth/register']) {
        await page.goto(baseURL + '/#' + path);
        await page.locator('h1,h2,input').first().waitFor();
        const overflow = await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth);
        assert.equal(overflow,false,'Horizontal overflow: '+width+' '+path);
        layouts.push(width+' '+path);
      }
    }
    await page.setViewportSize({width:390,height:844});
    await page.goto(baseURL + '/#/');
    await page.getByRole('heading',{name:'Kvällslir på Zinken'}).waitFor();
    await page.screenshot({path:'/tmp/fotboll-home.png',fullPage:true});
    await page.getByRole('link',{name:'Skapa match',exact:true}).click();
    await page.getByRole('button',{name:'Publicera match'}).waitFor();
    assert.equal(await page.locator('.sport-create-link').evaluate(el=>getComputedStyle(el).color),'rgb(16, 18, 11)');
    await page.screenshot({path:'/tmp/fotboll-create.png',fullPage:true});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({passed:true,checks:['welcome/login navigation','day filters','join/leave','private password error/success','full match disabled','my matches','map selection','profile error/success','create match','27 mobile layout checks','no browser exceptions'],joins,creates,cityWrites,layouts:layouts.length}));
  } finally { await browser.close(); await server.close(); }
})().catch(error=>{console.error(error);process.exit(1);});
