/* Skapar butiksbilderna för Google Play.
   1. Startar appen lokalt i testläge och fotograferar den med Playwright.
   2. Lägger skärmbilderna i en gemensam layout och sparar PNG i mappen ovanför.
   Appens kod ändras inte och ingen riktig databas nås. Alla namn är påhittade.
   Kör: npm i --no-save playwright && node marketing/google-play/source/generate.cjs
   Kräver typsnittet Inter. CHROMIUM_EXECUTABLE_PATH kan peka ut en egen Chrome. */
const { chromium } = require('playwright');
const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../../..');
const out = path.resolve(__dirname, '..');
process.chdir(root);
process.env.VITE_MAINTENANCE_MODE = 'false';
process.env.VITE_DEMO_MODE = 'true';

const LIME = '#ceff38', DARK = '#090a0b';
const base = 'http://127.0.0.1:4174';
const VIEW = { width: 390, height: 780 };

// ---- Testdata ------------------------------------------------------------
const me = { id: 'me', email: 'alex@fotbollsappen.invalid', username: 'Alex', role: 'user', home_city: 'Stockholm' };
const names = ['Elin', 'Amir', 'Jonas', 'Sara', 'Leo', 'Nora', 'Viktor', 'Maja', 'Samir', 'Ida', 'Oskar', 'Tove', 'Emil', 'Linnea', 'Yusuf'];
function state() {
  const common = { area: 'Stockholm', city: 'Stockholm', city_key: 'stockholm', surface: 'Konstgräs', has_ball: true, requires_football_shoes: false, play_style: 'spontanspel', age_group: '18_plus', referee_status: 'none', is_private: false, created_by: 'Elin', creator_name: 'Elin' };
  const list = [
    [{ id: 'kvall', title: 'Kvällslir på Zinken', date: '2027-05-12', time: '18:30', max_players: 18, description: 'Avslappnat spel i lagom tempo. Alla nivåer är välkomna.' }, 15],
    [{ id: 'femman', title: 'Femmanna på Gärdet', date: '2027-05-12', time: '19:00', max_players: 10, surface: 'Naturgräs', created_by: 'Amir', creator_name: 'Amir' }, 7],
    [{ id: 'sen', title: 'Sen match i Hammarby', date: '2027-05-12', time: '20:30', max_players: 12, created_by: 'Sara', creator_name: 'Sara' }, 5],
    [{ id: 'kompis', title: 'Kompisgänget', date: '2027-05-13', time: '19:00', max_players: 10, is_private: true, description: 'Vår fasta torsdagsmatch. Lösenordet finns i gruppchatten.', created_by: 'Jonas', creator_name: 'Jonas' }, 6],
    [{ id: 'mina1', title: 'Torsdagsfotboll', date: '2027-05-13', time: '18:00', max_players: 14 }, 10, true],
    [{ id: 'mina2', title: 'Lördagsmatchen', date: '2027-05-15', time: '11:00', max_players: 22, play_style: 'match', surface: 'Naturgräs', created_by: 'me', creator_name: 'Alex' }, 12, true],
    [{ id: 'mina3', title: 'Söndagsträning', date: '2027-05-16', time: '10:00', max_players: 16, play_style: 'träning' }, 8, true],
  ];
  const players = list.flatMap(([m, n, joined]) => [...(joined ? [['me', 'Alex']] : []), ...names.slice(0, joined ? n - 1 : n).map(x => [x, x])]
    .map(([player_id, player_name]) => ({ id: `${m.id}-${player_id}`, match_id: m.id, player_id, player_name })));
  return { users: [me], current: 'me', matches: list.map(([m]) => ({ ...common, ...m })), players };
}

// ---- Skärmbilder ur appen --------------------------------------------------
async function capture(browser) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE', timezoneId: 'Europe/Stockholm' });
  await context.route(url => !url.href.startsWith(base), route => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date('2027-05-12T13:00:00Z'));
  await page.goto(base);
  await page.evaluate(data => localStorage.setItem('fotbollsappen-demo', data), JSON.stringify(state()));
  await page.goto(base + '/?start#/auth/login');
  // Logga in som den påhittade spelaren. Adressen räknas fram ur namnet.
  await page.evaluate(async () => {
    const { loginId } = await import('/src/utils/loginId.ts');
    const data = JSON.parse(localStorage.getItem('fotbollsappen-demo'));
    data.users[0].email = await loginId('Alex'); data.current = null;
    localStorage.setItem('fotbollsappen-demo', JSON.stringify(data));
  });
  await page.reload();
  await page.getByLabel('Användarnamn').fill('Alex');
  await page.getByLabel('Lösenord').fill('testtesttest');
  await page.getByRole('button', { name: 'Logga in' }).click();
  await page.getByRole('heading', { name: 'Redo att lira?' }).waitFor();
  // Bara i fotot: dölj testversionens banderoll och rullningslisten.
  const clean = () => page.addStyleTag({ content: '.sport-demo{display:none!important}::-webkit-scrollbar{display:none}*{caret-color:transparent!important}' });
  const shots = {};
  const shoot = async (name, scrollTo) => {
    await clean();
    await page.evaluate(() => { document.activeElement?.blur?.(); });
    await page.waitForTimeout(400);
    await page.evaluate(sel => { const el = sel && document.querySelectorAll(sel[0])[sel[1]]; window.scrollTo(0, el ? el.getBoundingClientRect().top + scrollY - sel[2] : 0); }, scrollTo || null);
    await page.waitForTimeout(300);
    shots[name] = (await page.screenshot()).toString('base64');
  };
  const nav = name => page.getByRole('navigation').getByRole('link', { name, exact: true }).click();

  await page.getByRole('heading', { name: 'Kvällslir på Zinken' }).waitFor(); await shoot('hem');
  await page.goto(base + '/#/match/kvall'); await page.getByRole('button', { name: 'Gå med i match' }).waitFor(); await shoot('match');
  await page.getByRole('button', { name: 'Gå med i match' }).click(); await page.getByRole('button', { name: 'Lämna match' }).waitFor(); await shoot('spelare', ['.sport-panel', 1, 28]);
  await page.goto(base + '/#/matches'); await page.getByRole('heading', { name: 'Lördagsmatchen' }).waitFor(); await shoot('mina');
  await page.goto(base + '/#/match/kompis'); await page.getByRole('button', { name: 'Gå med i match' }).click();
  await page.getByLabel('Matchens lösenord').fill('hemligt');
  // Mindre skärm ger en större dialogruta i bilden.
  await page.setViewportSize({ width: 320, height: 640 }); await shoot('privat'); await page.setViewportSize(VIEW);
  await page.goto(base + '/#/'); await nav('Skapa match');
  await page.locator('#area').fill('Stockholm'); await page.locator('#title').fill('Fredagsfotboll på Zinken');
  await page.locator('#date').fill('2027-05-14'); await page.locator('#time').fill('18:00'); await shoot('skapa');
  await context.close();
  return shots;
}

// ---- Grafisk profil --------------------------------------------------------
const css = `*{box-sizing:border-box;margin:0;padding:0}html,body{background:${DARK}}body{font-family:Inter,sans-serif;color:#f7f8f8;overflow:hidden;position:relative;-webkit-font-smoothing:antialiased}
.brand{font-weight:900;letter-spacing:-.035em}.brand b{color:${LIME};font-weight:900}`;
const spots = (...list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="${LIME}" opacity=".14"/><circle cx="${x}" cy="${y}" r="${r}" fill="${LIME}"/>`).join('');
// En enda plan löper genom alla sex bilderna när de visas bredvid varandra.
const pitch = index => `<svg style="position:absolute;inset:0" width="1080" height="1920" viewBox="${index * 1080} 0 1080 1920">
  <defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${index * 1080 + (index % 2 ? 80 : 1000)}" cy="560" r="1050"><stop offset="0" stop-color="#3b4d17"/><stop offset=".55" stop-color="#171d0f"/><stop offset="1" stop-color="${DARK}"/></radialGradient></defs>
  <rect x="${index * 1080}" width="1080" height="1920" fill="url(#g)"/>
  <g transform="rotate(-6 3240 960)" fill="none" stroke="${LIME}" stroke-opacity=".3" stroke-width="5">
    ${Array.from({ length: 14 }, (_, i) => i % 2 ? '' : `<rect x="${-120 + i * 480}" y="150" width="480" height="1620" fill="${LIME}" fill-opacity=".028" stroke="none"/>`).join('')}
    <rect x="-120" y="150" width="6720" height="1620"/><path d="M3240 150V1770"/><circle cx="3240" cy="960" r="430"/>
    <rect x="-120" y="480" width="900" height="960"/><rect x="5700" y="480" width="900" height="960"/>
    <path d="M780 700a330 330 0 0 1 0 520M5700 700a330 330 0 0 0 0 520"/>
  </g></svg>`;
const screens = [
  ['01-hitta-matcher', 'hem', 'Hitta match.<br><b>Spela i dag.</b>', 'Se spontanmatcher i din stad'],
  ['02-ga-med', 'match', 'Gå med<br><b>direkt i appen.</b>', 'Tid, plats och underlag på ett ställe'],
  ['03-se-spelarna', 'spelare', 'Se vilka<br><b>som kommer.</b>', 'Håll koll på laget och lediga platser'],
  ['04-skapa-match', 'skapa', 'Skapa din<br><b>egen match.</b>', 'Välj plats, tid och spelform'],
  ['05-mina-matcher', 'mina', 'Alla dina<br><b>matcher samlade.</b>', 'Kommande matcher och historik'],
  ['06-privat-match', 'privat', 'Spela med<br><b>kompisgänget.</b>', 'Skydda matchen med ett lösenord'],
];
const storeHtml = ([, , title, sub], image, index) => `<style>${css}
h1{position:absolute;left:72px;right:40px;top:92px;font-size:110px;line-height:1.02;font-weight:900;letter-spacing:-.038em}h1 b{color:${LIME};font-weight:900}
p{position:absolute;left:76px;right:60px;top:350px;font-size:41px;font-weight:550;color:#d3d8de;letter-spacing:-.015em}
.phone{position:absolute;left:174px;top:450px;width:732px;padding:14px;border-radius:78px;background:#1d2024;border:2px solid #4a5058;box-shadow:0 50px 110px #000c,0 0 0 9px #0c0d0f}
.screen{position:relative;border-radius:64px;overflow:hidden;background:${DARK};border-top:18px solid ${DARK}}.screen img{display:block;width:100%}</style>
${pitch(index)}<h1>${title}</h1><p>${sub}</p><div class="phone"><div class="screen"><img src="data:image/png;base64,${image}"></div></div>`;

// En riktig fotboll: 12 femhörningar och sömmar från en stympad ikosaeder.
function ball(cx, cy, R, light = LIME, dark = DARK, seam = 0.05) {
  const p = (1 + Math.sqrt(5)) / 2, norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const V = []; for (const a of [-1, 1]) for (const b of [-p, p]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
  // Vrid en femhörning mot betraktaren och sedan lite snett.
  const f = norm(V[5]), yaw = Math.atan2(f[0], f[2]), rot = (v, a, i, j) => { const w = [...v]; w[i] = v[i] * Math.cos(a) - v[j] * Math.sin(a); w[j] = v[i] * Math.sin(a) + v[j] * Math.cos(a); return w; };
  const pitchA = Math.asin(f[1]);
  const turn = v => rot(rot(rot(rot(rot(norm(v), yaw, 0, 2), pitchA, 1, 2), 0.2, 0, 2), 0.17, 1, 2), 0.28, 0, 1);
  const W = V.map(turn), pt = v => `${(cx + v[0] * R).toFixed(2)},${(cy - v[1] * R).toFixed(2)}`;
  const near = (i, j) => i !== j && Math.abs(Math.hypot(...V[i].map((x, k) => x - V[j][k])) - 2) < 1e-6;
  const cut = (i, j) => norm(W[i].map((x, k) => x * 2 / 3 + W[j][k] / 3));
  const arc = (a, b) => Array.from({ length: 13 }, (_, t) => norm(a.map((x, k) => x * (1 - t / 12) + b[k] * t / 12)));
  let shapes = '';
  W.forEach((c, i) => {
    const ax = norm(Math.abs(c[2]) < 0.9 ? [c[1], -c[0], 0] : [0, c[2], -c[1]]), ay = [c[1] * ax[2] - c[2] * ax[1], c[2] * ax[0] - c[0] * ax[2], c[0] * ax[1] - c[1] * ax[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const pts = W.map((_, j) => j).filter(j => near(i, j)).map(j => cut(i, j)).sort((a, b) => Math.atan2(dot(a, ay), dot(a, ax)) - Math.atan2(dot(b, ay), dot(b, ax)));
    const edge = pts.flatMap((q, k) => arc(q, pts[(k + 1) % 5]));
    if (edge.some(v => v[2] > 0.01)) shapes += `<polygon points="${edge.map(v => v[2] >= 0 ? pt(v) : pt(norm([v[0], v[1], 0]))).join(' ')}" fill="${dark}" stroke="${dark}" stroke-width="${R * seam}" stroke-linejoin="round"/>`;
    W.forEach((_, j) => { if (j > i && near(i, j)) { const line = arc(cut(i, j), cut(j, i)).filter(v => v[2] > 0); if (line.length > 1) shapes += `<polyline points="${line.map(pt).join(' ')}" fill="none" stroke="${dark}" stroke-width="${R * seam}" stroke-linecap="round"/>`; } });
  });
  const id = `c${Math.round(cx)}`;
  return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${R}" fill="${light}"/><g clip-path="url(#${id})">${shapes}</g><circle cx="${cx}" cy="${cy}" r="${R * 0.98}" fill="none" stroke="${light}" stroke-width="${R * 0.04}"/>`;
}
const iconHtml = `<style>${css}</style><svg width="512" height="512" style="display:block"><defs><radialGradient id="i" cx=".78" cy=".2" r=".95"><stop offset="0" stop-color="#435a16"/><stop offset=".6" stop-color="#151b0d"/><stop offset="1" stop-color="${DARK}"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#i)"/><g transform="rotate(-12 256 256)" fill="none" stroke="${LIME}" stroke-opacity=".34" stroke-width="7"><path d="M256 -100V612"/><circle cx="256" cy="256" r="222"/></g>${ball(256, 256, 174)}</svg>`;
const featureHtml = `<style>${css}h1{position:absolute;left:64px;top:168px;font-size:76px;line-height:1;font-weight:900;letter-spacing:-.038em}h1 b{color:${LIME};font-weight:900}.brand{position:absolute;left:66px;top:104px;font-size:34px}p{position:absolute;left:67px;top:342px;font-size:27px;font-weight:550;color:#d3d8de}</style>
<svg width="1024" height="500" style="position:absolute"><defs><radialGradient id="f" cx=".82" cy=".35" r=".8"><stop offset="0" stop-color="#4a6218"/><stop offset=".6" stop-color="#161c0e"/><stop offset="1" stop-color="${DARK}"/></radialGradient></defs><rect width="1024" height="500" fill="url(#f)"/>
<g transform="rotate(-12 780 250)" fill="none" stroke="${LIME}" stroke-opacity=".36" stroke-width="3">${[0, 2, 4, 6].map(i => `<rect x="${430 + i * 100}" y="-40" width="100" height="580" fill="${LIME}" fill-opacity=".035" stroke="none"/>`).join('')}<rect x="430" y="-40" width="700" height="580"/><path d="M780 -40V540"/><circle cx="780" cy="250" r="186"/></g>
${spots([598, 92, 9], [962, 398, 9], [640, 424, 9])}${ball(780, 250, 136)}</svg><div class="brand">FOTBOLLS<b>APPEN</b></div><h1>Hitta match.<br><b>Spela boll.</b></h1><p>Spontanfotboll nära dig</p>`;

(async () => {
  const { createServer } = await import('vite');
  const server = await createServer({ root, server: { host: '127.0.0.1', port: 4174, strictPort: true } });
  await server.listen();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', '--lang=sv-SE'], env: { ...process.env, LANGUAGE: 'sv_SE', LANG: 'sv_SE.UTF-8' } });
  try {
    const shots = await capture(browser);
    const render = async (html, width, height, file) => {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.setContent('<!doctype html><meta charset="utf-8">' + html); await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150); const image = sharp(await page.screenshot()); await page.close();
      // Google vill ha ikonen som 32-bitars PNG. Övriga bilder sparas utan alfakanal.
      await (file.startsWith('appikon') ? image.ensureAlpha() : image.removeAlpha()).toColourspace('srgb').png({ compressionLevel: 9 }).toFile(path.join(out, file));
      console.log(file);
    };
    fs.mkdirSync(out, { recursive: true });
    for (const [index, screen] of screens.entries()) await render(storeHtml(screen, shots[screen[1]], index), 1080, 1920, screen[0] + '.png');
    await render(featureHtml, 1024, 500, 'presentationsbild-1024x500.png');
    await render(iconHtml, 512, 512, 'appikon-512x512.png');
  } finally { await browser.close(); await server.close(); }
})().catch(error => { console.error(error); process.exit(1); });
