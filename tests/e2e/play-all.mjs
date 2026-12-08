/* Test de bout en bout : joue chaque scénario avec des joueurs virtuels et un vrai « téléphone »,
 * en mode démo (sans serveur), et vérifie qu'aucune erreur ne survient.
 *
 *   node tests/e2e/play-all.mjs                 joue la version construite (dist/, après npm run build)
 *   node tests/e2e/play-all.mjs --root DIR      joue une autre copie du site (ex. l'ancienne version)
 *   node tests/e2e/play-all.mjs --out DIR       enregistre captures d'écran et textes affichés (comparaison)
 *   node tests/e2e/play-all.mjs --only 2        un seul scénario (index du menu)
 *
 * Le hasard est rendu reproductible (Math.random à graine fixe) pour pouvoir comparer deux versions.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(here, '../../dist')));
const OUT = arg('--out', null);
const ONLY = arg('--only', null);
if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.error('Introuvable : ' + ROOT + '/index.html (lancez npm run build)'); process.exit(2); }
if (OUT) fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/config.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end('window.SLCI_CONFIG={};'); }
  let p = path.join(ROOT, u); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = 'http://localhost:' + server.address().port + '/';

const SEED = `(() => { let s = 42; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();`;
const browser = await chromium.launch();
const errors = [];
const texts = {};
let failures = 0;

async function snap(page, name) {
  if (!OUT) return;
  await page.screenshot({ path: path.join(OUT, name + '.png') });
  texts[name] = await page.evaluate(() => {
    const el = document.querySelector('#app');
    const c = el.cloneNode(true);
    c.querySelectorAll('[data-chrono],[data-cd],[data-tl],svg,.lvl').forEach((x) => x.remove());
    return c.innerText.replace(/\s+/g, ' ').trim();
  });
}
function check(cond, msg) { if (!cond) { failures++; console.error('ÉCHEC : ' + msg); } }

const count = await (async () => { const c = await browser.newContext(); const p = await c.newPage(); await p.goto(base); const k = await p.$$eval('#hScen option', (o) => o.length); await c.close(); return k; })();
check(count === 6, 'six scénarios au menu (' + count + ')');

for (let si = 0; si < count; si++) {
  if (ONLY !== null && si !== +ONLY) continue;
  const ctx = await browser.newContext();
  await ctx.addInitScript(SEED);
  const host = await ctx.newPage(); await host.setViewportSize({ width: 1600, height: 900 });
  host.on('pageerror', (e) => errors.push('s' + si + ' écran : ' + e.message));
  host.on('dialog', (d) => d.accept());
  await host.goto(base); await host.selectOption('#hScen', String(si)); await host.click('#hGo');
  const code = (await host.textContent('.qr-box .code')).trim();
  check(/^[A-Z0-9]{4}$/.test(code), 's' + si + ' code de partie');

  // un vrai téléphone, dans un onglet du même navigateur
  const phone = await ctx.newPage(); await phone.setViewportSize({ width: 390, height: 780 });
  phone.on('pageerror', (e) => errors.push('s' + si + ' téléphone : ' + e.message));
  await phone.goto(base + '?join=' + code); await phone.fill('#jName', 'Alex'); await phone.click('#jGo');
  await host.waitForSelector('.pchip', { timeout: 5000 });
  for (let k = 0; k < 5; k++) await host.click('#bBot');
  // pause courte (3 s + 4 s) pour garder un test rapide ; elle est quand même vérifiée à chaque étape
  await host.selectOption('#selLook', '1');
  await host.waitForTimeout(400); await snap(host, `s${si}-lobby`);
  await phone.waitForSelector('#pReady', { timeout: 5000 }); await snap(phone, `s${si}-ph-role`);
  await host.click('#bStart'); await phone.click('#pReady');
  await host.waitForTimeout(1500); await snap(host, `s${si}-intro`);
  check((await host.textContent('.host-main')).includes('6 / 6 prêts'), 's' + si + ' tout le monde prêt');
  await host.click('#bFirst');
  let step = 0;
  while (true) {
    step++;
    await phone.waitForSelector('[data-opt]', { timeout: 8000 });
    await host.waitForTimeout(2600); await snap(host, `s${si}-q${step}`); await snap(phone, `s${si}-ph-q${step}`);
    await phone.click('[data-opt="0"]');
    await host.waitForTimeout(300);
    await host.click('#bClose').catch(() => {});
    // pause « Regardez l'écran » : compte à rebours sur l'écran de salle, « Levez la tête » sur le téléphone
    await phone.waitForSelector('.lookup', { timeout: 5000 });
    if (step === 1) {
      check(await host.$('.look-n'), 's' + si + ' compte à rebours sur l\'écran de salle');
      check(!(await phone.$('[data-opt]')), 's' + si + ' plus de réponse possible pendant la pause');
    }
    await host.waitForSelector('#bNext', { timeout: 6000 });
    if (step === 1) {
      await phone.waitForTimeout(800);
      check(await phone.$('.lookup'), 's' + si + ' le téléphone attend avant le résultat personnel');
    }
    await phone.waitForSelector('.res, .big-ic', { timeout: 8000 });
    await host.waitForTimeout(2600); await snap(host, `s${si}-r${step}`); await snap(phone, `s${si}-ph-r${step}`);
    await host.click('#bNext'); await host.waitForTimeout(600);
    if (await host.$('#bDebrief')) break;
    if (step > 12) { check(false, 's' + si + ' trop d\'étapes'); break; }
  }
  await host.waitForTimeout(1500); await snap(host, `s${si}-finale`); await snap(phone, `s${si}-ph-finale`);
  await host.click('#bDebrief'); await host.waitForTimeout(600); await snap(host, `s${si}-debrief`);
  check(await host.$('.debrief'), 's' + si + ' débriefing affiché');
  await host.click('#bAgain');
  // recommencer : le téléphone revient à sa fiche de rôle et doit la reconfirmer
  await phone.waitForSelector('#pReady', { timeout: 5000 });
  console.log('scénario ' + si + ' : ' + step + ' étapes, OK');
  await ctx.close();
}
if (OUT) fs.writeFileSync(path.join(OUT, 'texts.json'), JSON.stringify(texts, null, 1));
await browser.close(); server.close();
errors.forEach((e) => console.error('Erreur JS : ' + e));
if (errors.length || failures) { console.error((errors.length + failures) + ' problème(s)'); process.exit(1); }
console.log('Tous les scénarios ont été joués sans erreur.');
