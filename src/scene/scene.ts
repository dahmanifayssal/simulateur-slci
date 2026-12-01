/* Scène animée de l'écran de salle : coupe d'un bâtiment R+2 et sa rue, dessinée en SVG
 * et pilotée par l'état du scénario (voir SceneState dans src/types.ts).
 * API : mount(el), update(vue), resetScene(), avatar(opts), listDecors().
 */
import { NS, W, H, FLOOR, TOP, STAIR, STAIR_MID, floorOf, rnd, type Floor, type Point } from './geometry';
import { figure } from './figure';
import { decor } from './shell';
import { DECORS } from './decors';
import { esc } from '../ui/util';
import type { Decor, Ent, Pose, SceneState, SceneView } from './types';
export { avatar } from './figure';

let svg: SVGSVGElement | null = null;
let layers: Record<string, SVGGElement> = {};
let ents: Record<string, Ent> = {};
let raf: number | null = null, last = 0;
let D: Decor = DECORS.bureaux, curDecor = 'bureaux';

function build(): void {
  const el = svg!;
  var names = ['soot', 'glow', 'door', 'fire', 'alarm', 'people', 'smoke', 'dark', 'plume', 'front'];
  el.innerHTML = decor(D) + names.map(function (k) { return '<g data-layer="' + k + '"></g>'; }).join('');
  names.forEach(function (k) { layers[k] = el.querySelector('[data-layer="' + k + '"]') as SVGGElement; });
}
export function mount(el: HTMLElement): void {
  if (svg && svg.parentNode === el) return;
  if (!svg) {
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'scene-svg');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Vue en coupe du bâtiment');
    build();
  }
  el.appendChild(svg);
  if (!raf) raf = requestAnimationFrame(loop);
}

function flames(cx: number, base: number, scale: number, n: number, seed: number): string {
  var hw = ((n - 1) / 2 * 14 + 16) * scale;
  cx = Math.max(46 + hw, Math.min(508 - hw, cx));
  var s = '<g transform="translate(' + cx + ',' + base + ') scale(' + scale.toFixed(2) + ')">'
    + '<g filter="url(#sc-fire)">';
  for (var i = 0; i < n; i++) {
    var x = (i - (n - 1) / 2) * 14, h = 40 + rnd(seed + i) * 26, d = (0.42 + rnd(seed * 3 + i) * 0.3).toFixed(2), w = 11 + rnd(i + seed * 7) * 6;
    s += '<path class="flame" style="animation-duration:' + d + 's" d="M' + (x - w) + ',0 C' + (x - w - 2) + ',-' + (h * 0.4) + ' ' + (x - 4) + ',-' + (h * 0.62) + ' ' + (x + 1) + ',-' + h + ' C' + (x + 4) + ',-' + (h * 0.6) + ' ' + (x + w + 2) + ',-' + (h * 0.38) + ' ' + (x + w) + ',0Z" fill="url(#sc-flame)"/>';
  }
  for (var j = 0; j < Math.max(1, n - 2); j++) {
    var x2 = (j - (n - 3) / 2) * 14, h2 = 22 + rnd(seed + j + 11) * 12;
    s += '<path class="flame" style="animation-duration:' + (0.35 + j * 0.07).toFixed(2) + 's" d="M' + (x2 - 6) + ',0 C' + (x2 - 7) + ',-' + (h2 * 0.5) + ' ' + (x2 - 1) + ',-' + (h2 * 0.7) + ' ' + x2 + ',-' + h2 + ' C' + (x2 + 2) + ',-' + (h2 * 0.7) + ' ' + (x2 + 7) + ',-' + (h2 * 0.5) + ' ' + (x2 + 6) + ',0Z" fill="url(#sc-flame2)"/>';
  }
  s += '</g>';
  for (var k = 0; k < n * 2; k++) {
    s += '<circle class="ember" cx="' + ((rnd(seed + k * 5) - 0.5) * n * 16).toFixed(1) + '" cy="-' + (10 + rnd(k + seed) * 20).toFixed(0) + '" r="' + (0.8 + rnd(k * 9) * 1.2).toFixed(1) + '" fill="#FDBA74" style="animation-delay:-' + (rnd(k * 13 + seed) * 2).toFixed(2) + 's;animation-duration:' + (1.4 + rnd(k * 17) * 1.2).toFixed(2) + 's"/>';
  }
  return s + '</g>';
}
function smokeLayer(x: number, ty: number, w: number, thick: number, op: number): string {
  // couche de fumée qui descend du plafond
  return '<g filter="url(#sc-smk)" opacity="' + Math.min(0.95, op).toFixed(2) + '" class="smoke"><rect x="' + x + '" y="' + (ty - 6) + '" width="' + w + '" height="' + (thick + 10).toFixed(0) + '" rx="12" fill="url(#sc-smoke)"/></g>';
}

function drawStatic(st: SceneState, g: number): void {
  var F = D.fire.f, fx = D.fire.x, fy = FLOOR[F], ty = TOP[F], px = D.porteX || 506;
  var burning = st.feu === true || st.feu === 'propage';
  var roomX1 = fx < 242 ? 42 : 247, roomX2 = fx < 242 ? 242 : 510;
  // porte coupe-feu de l'étage du feu
  layers.door.innerHTML = st.porte === 'calee'
    ? '<rect x="' + (px - 1) + '" y="' + (ty + 48) + '" width="5" height="76" fill="#57534E" opacity=".4"/><path d="M' + px + ',' + fy + ' L' + px + ',' + (ty + 48) + ' L' + (px - 22) + ',' + (ty + 56) + ' L' + (px - 22) + ',' + fy + 'Z" fill="#A16207" stroke="#78350F" stroke-width="1"/><path d="M' + (px - 28) + ',' + fy + ' l12,-6 v6z" fill="#EF4444"/>'
      + '<rect x="' + (px - 68) + '" y="' + (ty + 54) + '" width="58" height="13" rx="6.5" fill="#FEE2E2" stroke="#DC2626"/><text x="' + (px - 39) + '" y="' + (ty + 63.5) + '" font-size="8" fill="#B91C1C" text-anchor="middle" font-weight="700">porte calée !</text>'
    : '<rect x="' + (px - 3) + '" y="' + (ty + 48) + '" width="9" height="76" fill="#A16207" stroke="#78350F" stroke-width="1"/><rect x="' + (px - 2) + '" y="' + (ty + 82) + '" width="2" height="8" fill="#E5E7EB"/>' + (px !== 506 ? '<rect x="' + (px - 3) + '" y="' + ty + '" width="8" height="48" fill="#A8A29E"/>' : '');
  // suie et lueur
  var soot = '';
  if (burning || st.feu === 'eteint') soot += '<rect x="' + roomX1 + '" y="' + ty + '" width="' + (roomX2 - roomX1) + '" height="122" fill="#1C1917" opacity="' + Math.min(.45, g / 220).toFixed(2) + '"/>';
  if (st.feu === 'propage' || g >= 80) soot += '<rect x="42" y="' + ty + '" width="468" height="70" fill="#1C1917" opacity="' + Math.min(.3, g / 320).toFixed(2) + '"/>';
  layers.soot.innerHTML = soot;
  var glow = '';
  if (st.feu === 'couve') glow += '<ellipse cx="' + (fx + 30) + '" cy="' + (fy - 12) + '" rx="40" ry="16" fill="url(#sc-glow)" class="glow"/>';
  var prop = D.propage || [[fx + 180, F, 0.8], [fx + 300, F, 0.55]];
  if (burning) {
    glow += '<ellipse cx="' + (fx + 10) + '" cy="' + (fy - 38) + '" rx="' + (90 + g) + '" ry="' + (50 + g * 0.5) + '" fill="url(#sc-glow)" class="glow"/>';
    if (st.feu === 'propage' || g >= 80) prop.forEach(function (p) { glow += '<ellipse cx="' + p[0] + '" cy="' + (FLOOR[p[1]] - 38) + '" rx="' + (60 + g * 0.5) + '" ry="50" fill="url(#sc-glow)" class="glow"/>'; });
    if (g >= 90 && F < 2) glow += '<ellipse cx="' + fx + '" cy="' + (FLOOR[F + 1] - 38) + '" rx="90" ry="45" fill="url(#sc-glow)" class="glow"/>';
  }
  layers.glow.innerHTML = glow;
  // flammes
  var f = '', fs = (0.6 + g / 100 * 1.15) * (D.fireScale || 1);
  if (burning) {
    f += flames(fx, fy, fs, 6, 1);
    if (st.feu === 'propage' || g >= 80) prop.forEach(function (p, i) { f += flames(p[0], FLOOR[p[1]], fs * p[2], 5 - i, 2 + i); });
    if (g >= 90 && F < 2) f += flames(fx, FLOOR[F + 1], fs * 0.6, 4, 7);
    if (g >= 60) f += '<rect x="60" y="' + (ty + 18) + '" width="40" height="42" fill="#FB923C" opacity=".55" class="glow"/>';
  }
  if (st.feu === 'eteint') f += '<ellipse cx="' + (fx + 10) + '" cy="' + (fy - 2) + '" rx="60" ry="5" fill="#1C1917" opacity=".7"/><g opacity=".55"><path class="wisp" d="M' + (fx - 10) + ',' + (fy - 18) + ' q8,-10 0,-20 q-8,-10 0,-20" stroke="#9CA3AF" stroke-width="4" fill="none"/><path class="wisp" style="animation-delay:-1s" d="M' + (fx + 30) + ',' + (fy - 20) + ' q8,-10 0,-20 q-8,-10 0,-20" stroke="#9CA3AF" stroke-width="4" fill="none"/></g>';
  layers.fire.innerHTML = f;
  // fumée
  var k = 0.55 + g / 220, th = 18 + g * 0.75, sm = '';
  if (st.fumee === 'leger') sm += smokeLayer(roomX1 + 4, ty, roomX2 - roomX1 - 8, 16, 0.35);
  if (st.fumee === 'local' || st.fumee === 'couloir' || st.fumee === 'etage') sm += smokeLayer(roomX1 + 2, ty, roomX2 - roomX1 - 2, th, k);
  if (st.fumee === 'couloir' || st.fumee === 'etage') {
    var cx1 = fx < 242 ? 246 : 44, cw = fx < 242 ? (st.porte === 'calee' ? 354 : 262) : 200;
    if (px !== 506 && st.porte !== 'calee') cw = Math.min(cw, px - cx1);
    sm += smokeLayer(cx1, ty, cw, th * 0.8, k * 0.9);
  }
  if (st.fumee === 'etage') {
    sm += smokeLayer(512, TOP[Math.min(2, F + 1)] , 88, 120 + (F < 2 ? 140 : 0), k * 0.75);
    if (F < 2) { sm += smokeLayer(246, TOP[F + 1], 354, th * 0.6, k * 0.75); sm += smokeLayer(44, TOP[F + 1], 200, th * 0.45, k * 0.6); }
    if (F < 1) sm += smokeLayer(44, TOP[2], 556, th * 0.3, k * 0.45);
  }
  // gaz
  if (st.gaz && D.gaz) {
    var gx = D.gaz.x, gy = FLOOR[D.gaz.f], r = 26 + g * 0.9;
    var cloudG = function (cx: number, cy: number, rx: number, ry: number, d: number): string { return '<g class="gas" style="animation-delay:-' + d + 's"><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#A3E635" opacity=".42"/><ellipse cx="' + (cx - rx * 0.35) + '" cy="' + (cy - ry * 0.3) + '" rx="' + (rx * 0.55) + '" ry="' + (ry * 0.6) + '" fill="#D9F99D" opacity=".45"/><ellipse cx="' + (cx + rx * 0.4) + '" cy="' + (cy + ry * 0.1) + '" rx="' + (rx * 0.5) + '" ry="' + (ry * 0.55) + '" fill="#BEF264" opacity=".4"/></g>'; };
    sm += '<g filter="url(#sc-soft)">' + cloudG(gx, gy - 34, r, r * 0.5, 0)
      + (g >= 35 ? cloudG(gx - 100, gy - 30, r * 0.8, r * 0.42, 1.5) : '')
      + (g >= 60 ? cloudG(gx - 210, gy - 28, r * 0.75, r * 0.4, 3) : '') + '</g>'
      + '<rect x="' + (gx - 38) + '" y="' + (gy - 104) + '" width="76" height="15" rx="7.5" fill="#ECFCCB" stroke="#4D7C0F"/><text x="' + gx + '" y="' + (gy - 93) + '" font-size="9" fill="#3F6212" text-anchor="middle" font-weight="800">odeur de gaz</text>';
  }
  layers.smoke.innerHTML = sm;
  // panache / exutoires
  var pl = '';
  if (burning && g >= 45) for (var i = 0; i < 7; i++) pl += '<circle class="puff" cx="' + (300 + (i % 3) * 22) + '" cy="60" r="' + (16 + i * 2) + '" fill="#374151" opacity=".7" style="animation-delay:-' + (i * 0.9).toFixed(1) + 's"/>';
  if (D.exutoires) {
    [180, 380].forEach(function (x) {
      pl += st.exutoires ? '<path d="M' + (x - 20) + ',44 l6,-22 l4,1 l-6,21z" fill="#94A3B8"/>' : '';
      if (st.exutoires && (st.fumee === 'local' || st.fumee === 'couloir' || st.fumee === 'etage')) for (var j = 0; j < 4; j++) pl += '<circle class="puff" cx="' + x + '" cy="40" r="' + (12 + j * 3) + '" fill="#4B5563" opacity=".7" style="animation-delay:-' + (j * 1.3).toFixed(1) + 's"/>';
    });
  }
  layers.plume.innerHTML = '<g filter="url(#sc-soft)">' + pl + '</g>';
  // assombrissement + éclairage de secours
  var dark = '', dk = 0;
  if (st.fumee === 'couloir') dk = 0.12 + g / 600; else if (st.fumee === 'etage') dk = 0.2 + g / 400; else if (burning && g >= 60) dk = 0.1;
  if (dk > 0) {
    dark += '<rect x="42" y="84" width="616" height="384" fill="#0B1220" opacity="' + dk.toFixed(2) + '"/>';
    [2, 1, 0].forEach(function (fl) { dark += '<circle cx="500" cy="' + (TOP[fl] + 22) + '" r="14" fill="url(#sc-emerg)" opacity=".9"/><circle cx="345" cy="' + (TOP[fl] + 6) + '" r="9" fill="url(#sc-emerg)" opacity=".7"/>'; });
  }
  layers.dark.innerHTML = dark;
  // alarme
  var a = '';
  if (st.alarme) {
    var col = st.alarme === 'gen' ? '#EF4444' : '#F59E0B';
    (st.alarme === 'gen' ? [2, 1, 0] : [F]).forEach(function (fl) {
      var y = TOP[fl] + 34;
      a += '<rect x="463" y="' + (y - 6) + '" width="12" height="12" rx="2" fill="#7F1D1D"/><circle cx="469" cy="' + y + '" r="4.5" fill="' + col + '" class="blink"/><circle cx="469" cy="' + y + '" r="14" fill="none" stroke="' + col + '" stroke-width="2" class="ring"/>';
    });
  }
  layers.alarm.innerHTML = a;
  // avant-plan : vanne de gaz, périmètre, camion, comptage
  var fr = '';
  if (D.gaz) fr += '<g><rect x="668" y="430" width="30" height="36" rx="2" fill="#FDE68A" stroke="#A16207"/><path d="M672,466 v-20 h22 v20" stroke="#CA8A04" stroke-width="3" fill="none"/><circle cx="683" cy="444" r="6" fill="none" stroke="' + (st.vanne === 'fermee' ? '#16A34A' : '#DC2626') + '" stroke-width="2.5"/><path d="M677,444 h12" stroke="' + (st.vanne === 'fermee' ? '#16A34A' : '#DC2626') + '" stroke-width="2.5" transform="rotate(' + (st.vanne === 'fermee' ? 90 : 0) + ' 683 444)"/><text x="683" y="426" font-size="6.5" fill="#fff" text-anchor="middle" font-weight="700" stroke="#000" stroke-width="2" paint-order="stroke">VANNE GAZ</text></g>';
  if (st.perimetre) fr += '<path d="M704,476 H836" stroke="#DC2626" stroke-width="4" stroke-dasharray="10 8"/><path d="M704,476 H836" stroke="#fff" stroke-width="4" stroke-dasharray="8 10" stroke-dashoffset="10"/>' + [704, 770, 836].map(function (x) { return '<rect x="' + (x - 2) + '" y="468" width="4" height="18" fill="#F97316"/>'; }).join('');
  fr += '<g class="truck" style="transform:translateX(' + (st.pompiers ? 0 : 460) + 'px)"><g transform="translate(676,500) scale(.8) translate(-672,-500)">'
    + '<ellipse cx="755" cy="500" rx="90" ry="5" fill="#000" opacity=".25"/>'
    + '<rect x="672" y="436" width="128" height="52" rx="4" fill="#DC2626"/><rect x="672" y="436" width="128" height="8" fill="#B91C1C"/>'
    + '<path d="M800,488 V430 h22 q12,0 18,16 l6,18 v24z" fill="#DC2626"/><path d="M806,436 h15 q8,0 12,12 l3,10 h-30z" fill="#BFDBFE" stroke="#1E3A8A" stroke-width="1"/>'
    + '<rect x="672" y="466" width="174" height="5" fill="#F8FAFC"/><rect x="672" y="472" width="174" height="2.5" fill="#FDE047"/>'
    + '<g fill="#9CA3AF"><rect x="680" y="446" width="34" height="16" rx="1"/><rect x="718" y="446" width="34" height="16" rx="1"/><rect x="756" y="446" width="34" height="16" rx="1"/></g>'
    + '<path d="M676,428 L796,422 M676,432 L796,426" stroke="#E5E7EB" stroke-width="2.5"/><path d="M690,429 v-5 M710,428 v-5 M730,427 v-5 M750,426 v-5 M770,425 v-5" stroke="#E5E7EB" stroke-width="1.5"/>'
    + '<text x="736" y="482" font-size="8" fill="#fff" text-anchor="middle" font-weight="800" letter-spacing="1">POMPIERS</text>'
    + '<g><circle cx="702" cy="490" r="11" fill="#111827"/><circle cx="702" cy="490" r="5" fill="#9CA3AF"/><circle cx="818" cy="490" r="11" fill="#111827"/><circle cx="818" cy="490" r="5" fill="#9CA3AF"/></g>'
    + (st.pompiers ? '<rect x="804" y="424" width="8" height="5" rx="1.5" fill="#2563EB"/><rect x="822" y="424" width="8" height="5" rx="1.5" fill="#2563EB"/><circle cx="808" cy="426" r="16" fill="url(#sc-blue)" class="blink"/><circle cx="826" cy="426" r="16" fill="url(#sc-blue)" class="blink2"/>' : '')
    + '</g></g>';
  if (st.manquant || st.comptage) {
    fr += '<rect x="838" y="368" width="74" height="24" rx="4" fill="#F8FAFC" stroke="' + (st.manquant ? '#DC2626' : '#16A34A') + '" stroke-width="1.5"/>'
      + '<text x="875" y="384" font-size="10" text-anchor="middle" font-weight="800" fill="' + (st.manquant ? '#B91C1C' : '#166534') + '">' + (st.manquant ? '1 manquant' : 'Tous présents') + '</text>';
  }
  layers.front.innerHTML = fr;
}


/* entités animées */
function ent(id: string, html: string, x: number, y: number, sc?: number): Ent {
  var e = ents[id];
  if (!e) {
    var g = document.createElementNS(NS, 'g');
    g.innerHTML = '<ellipse cx="0" cy="0.5" rx="' + (11 * (sc || 1)).toFixed(1) + '" ry="2.6" fill="#000" opacity=".2"/><g class="flip"><g class="bob"></g></g><g class="lab"></g>';
    layers.people.appendChild(g);
    e = ents[id] = { g: g, x: x, y: y, q: [], tx: x, ty: y, html: null, delay: 0, speed: 120 };
    place(e);
  }
  if (e.html !== html) { (e.g.querySelector('.bob') as Element).innerHTML = html; e.html = html; }
  e.seen = true;
  return e;
}
function place(e: Ent): void { e.g.setAttribute('transform', 'translate(' + e.x.toFixed(1) + ',' + e.y.toFixed(1) + ')'); }
function route(from: Point, to: Point): Point[] {
  var f1 = floorOf(from[1]), f2 = floorOf(to[1]), pts: Point[] = [];
  if (f1 !== f2) {
    pts.push([STAIR[f1][0], FLOOR[f1]]);
    var step = f2 < f1 ? -1 : 1;
    for (var f = f1; f !== f2; f += step) {
      var key = step < 0 ? f + '-' + (f - 1) : (f + 1) + '-' + f;
      pts.push(STAIR_MID[key]); pts.push(STAIR[f + step]);
    }
  }
  pts.push(to);
  return pts;
}
function goTo(e: Ent, to: Point, delay: number, instant?: boolean): void {
  if (e.tx === to[0] && e.ty === to[1]) return;
  e.tx = to[0]; e.ty = to[1];
  if (instant) { e.x = to[0]; e.y = to[1]; e.q = []; place(e); return; }
  e.q = route([e.x, e.y], to); e.delay = delay || 0;
}
function loop(t: number): void {
  var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
  Object.keys(ents).forEach(function (id) {
    var e = ents[id];
    if (!e.q.length) { e.g.classList.remove('walking'); return; }
    if (e.delay > 0) { e.delay -= dt * 1000; return; }
    var p = e.q[0], dx = p[0] - e.x, dy = p[1] - e.y, d = Math.hypot(dx, dy), step = e.speed * dt;
    e.g.classList.add('walking');
    if (Math.abs(dx) > 0.5) (e.g.querySelector('.flip') as Element).setAttribute('transform', dx < 0 ? 'scale(-1,1)' : '');
    if (d <= step) { e.x = p[0]; e.y = p[1]; e.q.shift(); } else { e.x += dx / d * step; e.y += dy / d * step; }
    place(e);
  });
  raf = requestAnimationFrame(loop);
}
function posFor(name: string): Point {
  var F = D.fire.f, fx = D.fire.x, hF = D.hFloor != null ? D.hFloor : F;
  var base: Record<string, Point> = {
    tableau: [92, 468], accueil: [175, 468], entree: [636, 468], escalier: [560, 468],
    feu: [fx + 40, FLOOR[F]], 'feu-porte': [Math.min(fx + 120, 480), FLOOR[F]], couloir: [400, FLOOR[F]],
    etage2: [330, 208], refuge: [570, 208], rassemblement: [900, 502], victime: [960, 502], pompiers: [700, 494], dehors: [720, 470],
    vanne: [712, 470], compartiment: [400, FLOOR[hF]], chaufferie: D.gaz ? [425, FLOOR[D.gaz.f]] : [425, 468]
  };
  base.archives = base.feu; base['archives-porte'] = base['feu-porte']; base.couloir1 = base.couloir;
  var o = (D.pos || {})[name] || base[name];
  return o || (D.pos || {}).accueil || base.accueil;
}
function slot(base: Point, i: number, n: number): Point { var spread = n > 3 ? 34 : 42; return [base[0] + (i - (n - 1) / 2) * spread, base[1]]; }
function assembly(i: number): Point { return [846 + (i % 8) * 17, 468 + Math.floor(i / 8) * 9]; }

let first = true;
export function update(v: SceneView): void {
  if (!svg) return;
  if ((v.decor || 'bureaux') !== curDecor) setDecor(v.decor || 'bureaux');
  var st = v.scene || {}, g = v.gravite || 0, instant = first; first = false;
  drawStatic(st, g);
  Object.keys(ents).forEach(function (k) { ents[k].seen = false; });
  var evac = st.evac || 'aucune', F = D.fire.f, hF = D.hFloor != null ? D.hFloor : F, px = D.porteX || 506;
  var slots = D.compSlots || [], nOut = 0, nComp = 0;
  D.people.forEach(function (p, i) {
    var home: Point = [p.x, FLOOR[p.f]], lit = p.pose === 'lit', target = home;
    var toComp = function (): Point { var k = nComp++; return [k < slots.length ? slots[k] : (slots[slots.length - 1] || 440) + (k - slots.length + 1) * 22, FLOOR[hF]]; };
    if (evac === 'total') target = lit ? (p.f === hF && p.x < px && slots.length ? toComp() : home) : assembly(nOut++);
    else if (evac === 'partiel') { if (!lit && (i % 2 === 0 || p.f === F)) target = assembly(nOut++); }
    else if (evac === 'horizontale') { if (p.f === hF && p.x < px && slots.length) target = toComp(); }
    var moved = target !== home;
    var pose: Pose = lit ? 'lit' : p.pose === 'fauteuil' ? 'fauteuil' : (moved ? null : p.pose);
    var sc = 0.95;
    var e = ent('w' + i, figure({ seed: 'w' + i + curDecor, pose: pose, vest: p.vest, stripe: p.stripe, old: p.old, gown: p.gown, scale: sc, mood: g > 60 && evac !== 'total' ? 'ko' : null }), home[0], home[1], sc);
    e.speed = lit ? 55 : p.pose === 'fauteuil' ? 70 : 120;
    goTo(e, target, i * 220, instant);
  });
  if (D.pmr) {
    var pm = ent('pmr', figure({ seed: 'pmr-z', pose: 'fauteuil', scale: 0.95 }), D.pmr.x, FLOOR[D.pmr.f], 0.95);
    pm.speed = 70;
    goTo(pm, st.pmr === 'refuge' ? [570, 206] : st.pmr === 'sortie' ? [990, 492] : [D.pmr.x, FLOOR[D.pmr.f]], 800, instant);
  }
  if (st.victime) { var vi = ent('vic', figure({ seed: 'vic', pose: 'assis', scale: 0.95, mood: 'ko' }) + '<g class="cough"><circle cx="17" cy="-30" r="2.5" fill="#CBD5E1"/><circle cx="22" cy="-34" r="1.8" fill="#CBD5E1"/></g>', 975, 502, 0.9); goTo(vi, [975, 502], 0, true); }
  if (st.pompiers) {
    [0, 1].forEach(function (i) { var p = ent('pomp' + i, figure({ seed: 'pomp' + i, vest: '#1E3A5F', role: 'pompier', stripe: true, scale: 1.1 }), 860 + i * 30, 496, 1.1); goTo(p, [700 - i * 24, 470], 1600 + i * 400, false); });
  }
  var byPos: Record<string, NonNullable<SceneView['players']>> = {};
  (v.players || []).forEach(function (p) { var av = st.avatars || {}, pos = av[p.role] || (p.role === 'tech' ? av.chef : null) || 'accueil'; (byPos[pos] = byPos[pos] || []).push(p); });
  Object.keys(byPos).forEach(function (pos) {
    var list = byPos[pos], base = posFor(pos);
    list.forEach(function (p, i) {
      var sc = 1.25, html = figure({ seed: p.name, vest: p.couleur, role: p.role, mood: p.mood, stripe: true, scale: sc });
      var e = ent('p:' + p.pid, html, base[0], base[1], sc);
      e.speed = 150;
      e.g.classList.toggle('fail', !!p.fail);
      e.g.classList.toggle('win', !!p.win);
      var lab = e.g.querySelector('.lab') as Element, nm = String(p.name).slice(0, 9), w = nm.length * 6.6 + 14;
      var bubble = p.mood === 'ok' ? '<circle cx="14" cy="-70" r="8.5" fill="#16A34A" stroke="#fff" stroke-width="1.5"/><path d="M10,-70 l3,3 l5,-6" stroke="#fff" stroke-width="2" fill="none"/>'
        : p.mood === 'ko' ? '<circle cx="14" cy="-70" r="8.5" fill="#DC2626" stroke="#fff" stroke-width="1.5"/><text x="14" y="-66" font-size="12" fill="#fff" text-anchor="middle" font-weight="800">!</text>'
        : p.mood === 'mid' ? '<circle cx="14" cy="-70" r="8.5" fill="#F59E0B" stroke="#fff" stroke-width="1.5"/><text x="14" y="-66" font-size="11" fill="#fff" text-anchor="middle" font-weight="800">~</text>' : '';
      var off = list.length > 1 && i % 2 ? 19 : 0;
      lab.innerHTML = '<rect x="' + (-w / 2) + '" y="' + (-94 - off) + '" width="' + w + '" height="16" rx="8" fill="' + p.couleur + '" stroke="#fff" stroke-width="1.2"/><text x="0" y="' + (-82.5 - off) + '" font-size="10.5" fill="#fff" text-anchor="middle" font-weight="700">' + esc(nm) + '</text>' + (p.fail ? '<text class="go" x="0" y="' + (-112 - off) + '" font-size="15" text-anchor="middle" fill="#EF4444" stroke="#000" stroke-width="3.5" paint-order="stroke" font-weight="800">GAME OVER</text>' : bubble) + (p.points ? '<text class="pop" x="0" y="-104" font-size="15" text-anchor="middle" fill="#FDE047" stroke="#7C2D12" stroke-width="3" paint-order="stroke" font-weight="800">+' + p.points + '</text>' : '');
      if (!p.fail) goTo(e, slot(base, i, list.length), 300 + i * 150, false);
      else { e.q = []; e.g.classList.remove('walking'); }
    });
  });
  Object.keys(ents).forEach(function (k) { if (!ents[k].seen) { ents[k].g.remove(); delete ents[k]; } });
}

function setDecor(id: string): void {
  if (!DECORS[id]) id = 'bureaux';
  if (id === curDecor && svg && svg.childNodes.length) return;
  curDecor = id; D = DECORS[id];
  if (svg) { build(); ents = {}; first = true; }
}

export function resetScene(): void { first = true; }
export function listDecors(): { id: string; nom: string }[] { return Object.keys(DECORS).map(function (k) { return { id: k, nom: DECORS[k].nom }; }); }
