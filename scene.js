/* Scène animée de l'écran de salle : coupe d'un bâtiment R+2 et son extérieur.
 * Tout est dessiné en SVG par le programme et suit l'état du scénario :
 *   alarme : null | 'pre' | 'gen'
 *   feu    : false | 'couve' | true | 'propage' | 'eteint'   (taille des flammes = gravité)
 *   fumee  : null | 'leger' | 'local' | 'couloir' | 'etage'   (densité = gravité)
 *   porte  : 'fermee' | 'calee'          (porte coupe-feu du 1er étage)
 *   evac   : 'aucune' | 'partiel' | 'total'
 *   pmr    : 'bureau' | 'refuge' | 'sortie'   (collègue en fauteuil roulant, 2e étage)
 *   pompiers, victime, manquant, comptage : booléens
 *   avatars : { idRole: nomDePosition }  (voir POS)
 * Expose window.SLCI_SCENE = { mount(el), update(vue), avatar(opts) }.
 */
(function () {
'use strict';
var NS = 'http://www.w3.org/2000/svg';
var W = 1000, H = 520;
var FLOOR = { 0: 468, 1: 338, 2: 208 };
var STAIR = { 2: [535, 208], 1: [535, 338], 0: [560, 468] };
var STAIR_MID = { '2-1': [592, 273], '1-0': [592, 403] };
var POS = {
  tableau: [95, 468], accueil: [175, 468], entree: [640, 468], escalier: [560, 468],
  archives: [175, 338], 'archives-porte': [262, 338], couloir1: [400, 338],
  etage2: [330, 208], refuge: [570, 208],
  rassemblement: [878, 500], victime: [940, 498], pompiers: [700, 492], dehors: [720, 468]
};
var DESKS = [[90, 2], [150, 2], [210, 2], [300, 2], [370, 2], [440, 2], [300, 1], [370, 1], [440, 1], [250, 0], [330, 0], [420, 0]];
var SKIN = ['#F1C7A5', '#E0AC80', '#C68B59', '#8D5A3B', '#5C3A24'];
var HAIR = ['#2B1D14', '#5A3825', '#A0522D', '#D6B370', '#1C1C1C'];
var SHIRT = ['#64748B', '#7C8DA6', '#475569', '#8B9BB4', '#5B6B82'];

function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function floorOf(y) { return y > 400 ? 0 : y > 270 ? 1 : 2; }

/* ---------- personnages ---------- */
function figure(o) {
  // o: { seed, vest, role, mood, scale, stripe, pose: 'debout'|'fauteuil'|'assis' }
  var r = hash(o.seed), skin = SKIN[r % 5], hair = HAIR[(r >> 3) % 5], style = (r >> 6) % 3, v = o.vest || SHIRT[r % 5];
  var mouth = o.mood === 'ok' ? 'M0.6,-38.6 q2.1,1.8 4.2,0' : o.mood === 'ko' ? 'M0.6,-37.4 q2.1,-1.8 4.2,0' : 'M0.8,-38 h3.6';
  var head = '<circle cx="0" cy="-41" r="7.2" fill="' + skin + '"/>'
    + (style === 1 ? '<rect x="-7.6" y="-43" width="3.2" height="11" rx="1.5" fill="' + hair + '"/>' : '')
    + '<path d="M-7.4,-41 A7.4,7.4 0 0 1 7.4,-41 Q1,-45.5 -7.4,-41Z" fill="' + hair + '"/>'
    + (style === 2 ? '<circle cx="-5.5" cy="-47" r="3.2" fill="' + hair + '"/>' : '')
    + '<circle cx="1.4" cy="-41.6" r="0.95" fill="#1E293B"/><circle cx="4.6" cy="-41.6" r="0.95" fill="#1E293B"/>'
    + '<path d="' + mouth + '" stroke="#7F1D1D" stroke-width="1" fill="none" stroke-linecap="round"/>';
  var acc = '';
  if (o.role === 'chef') acc = '<path d="M-8.2,-43.5 A8.2,8.2 0 0 1 8.2,-43.5 L9.5,-42.3 L-9.5,-42.3Z" fill="#F8FAFC" stroke="#CBD5E1" stroke-width=".6"/><rect x="-8.5" y="-31" width="17" height="4" fill="#0F172A" opacity=".75"/><text x="0" y="-27.8" font-size="3.6" fill="#fff" text-anchor="middle" font-weight="700">CHEF</text>';
  else if (o.role === 'epi') acc = '<path d="M-8.2,-43.5 A8.2,8.2 0 0 1 8.2,-43.5 L9.5,-42.3 L-9.5,-42.3Z" fill="#B91C1C"/><rect x="11" y="-29" width="5.5" height="12" rx="2.2" fill="#DC2626" stroke="#7F1D1D" stroke-width=".6"/><path d="M13.7,-29 v-3 h4" stroke="#1F2937" stroke-width="1.3" fill="none"/>';
  else if (o.role === 'sf') acc = '<path d="M13,-26 V-52" stroke="#334155" stroke-width="1.4"/><path d="M13,-52 L23,-48.5 L13,-45Z" fill="' + v + '"/>';
  else if (o.role === 'acc') acc = '<rect x="10" y="-31" width="7" height="9" rx="1" fill="#E2E8F0" stroke="#64748B" stroke-width=".6"/><path d="M11.5,-28.5h4M11.5,-26.5h4M11.5,-24.5h3" stroke="#64748B" stroke-width=".6"/>';
  else if (o.role === 'sec') acc = '<rect x="-4.5" y="-31" width="9" height="9" rx="1.5" fill="#fff"/><path d="M0,-29.5 v6 M-3,-26.5 h6" stroke="#16A34A" stroke-width="2.2"/>';
  else if (o.role === 'pompier') acc = '<path d="M-8.5,-43.5 A8.5,8.5 0 0 1 8.5,-43.5 L11,-42 L-11,-42Z" fill="#FACC15" stroke="#A16207" stroke-width=".6"/>';
  var stripe = o.stripe ? '<rect x="-9" y="-23" width="18" height="2.6" fill="#F8FAFC" opacity=".85"/><rect x="-9" y="-19.5" width="18" height="1.4" fill="#FDE047" opacity=".7"/>' : '';
  var body;
  if (o.pose === 'fauteuil') {
    body = '<circle cx="-2" cy="-9" r="8.5" fill="none" stroke="#334155" stroke-width="2.6"/><circle cx="-2" cy="-9" r="1.4" fill="#334155"/>'
      + '<path d="M-9,-17 h13 v-14" stroke="#334155" stroke-width="2" fill="none"/>'
      + '<rect x="-5" y="-20" width="15" height="5" rx="2.5" fill="#1F2937"/><rect x="7" y="-20" width="4.5" height="13" rx="2" fill="#1F2937"/>'
      + '<rect x="-8" y="-37" width="14" height="19" rx="6" fill="' + v + '"/>'
      + '<g transform="translate(-1,6)">' + head + '</g>';
  } else if (o.pose === 'assis') {
    body = '<rect x="-2" y="-8" width="20" height="5.5" rx="2.5" fill="#1F2937"/>'
      + '<rect x="-9" y="-28" width="16" height="21" rx="6" fill="' + v + '"/>'
      + '<g transform="translate(-1,12)">' + head + '</g>';
  } else {
    body = '<rect x="-6.5" y="-16" width="5.5" height="16" rx="2.2" fill="#1F2937"/><rect x="1" y="-16" width="5.5" height="16" rx="2.2" fill="#1F2937"/>'
      + '<rect x="-12.5" y="-32" width="4.5" height="14" rx="2.2" fill="' + v + '"/><rect x="8" y="-32" width="4.5" height="14" rx="2.2" fill="' + v + '"/>'
      + '<rect x="-9.5" y="-34.5" width="19" height="21" rx="6.5" fill="' + v + '"/>' + stripe + head;
  }
  return '<g transform="scale(' + (o.scale || 1) + ')">' + body + acc + '</g>';
}
function avatar(opts) {
  // vignette autonome (téléphone) : opts = { seed, vest, role, mood, size }
  var s = opts.size || 56;
  return '<svg viewBox="-24 -58 48 62" width="' + s + '" height="' + Math.round(s * 62 / 48) + '" aria-hidden="true">' + figure({ seed: opts.seed, vest: opts.vest, role: opts.role, mood: opts.mood, stripe: true }) + '</svg>';
}

/* ---------- décor fixe ---------- */
function decor() {
  var s = '';
  s += '<defs><filter id="sc-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>'
    + '<linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E2238"/><stop offset="1" stop-color="#173452"/></linearGradient>'
    + '<radialGradient id="sc-glow"><stop offset="0" stop-color="#FB923C" stop-opacity=".55"/><stop offset="1" stop-color="#FB923C" stop-opacity="0"/></radialGradient></defs>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#sc-sky)"/>';
  s += '<rect y="470" width="' + W + '" height="50" fill="#1E293B"/><rect y="470" width="' + W + '" height="3" fill="#334155"/>';
  // arbres en fond
  s += '<g opacity=".5"><circle cx="760" cy="430" r="26" fill="#14532D"/><rect x="757" y="440" width="6" height="30" fill="#3F2A1D"/><circle cx="985" cy="425" r="30" fill="#14532D"/><rect x="982" y="440" width="6" height="30" fill="#3F2A1D"/></g>';
  // bâtiment
  s += '<rect x="34" y="62" width="632" height="408" fill="#2A3B52" rx="4"/>';
  s += '<rect x="34" y="56" width="632" height="10" fill="#1E2B3D"/>';
  [[80, 2], [210, 1], [340, 0]].forEach(function (f) {
    var y = f[0];
    s += '<rect x="42" y="' + (y + 4) + '" width="616" height="' + 122 + '" fill="#E6EDF5"/>';          // intérieur
    s += '<rect x="42" y="' + (y + 126) + '" width="616" height="4" fill="#94A3B8"/>';                  // plancher
  });
  // cloisons et cage d'escalier
  s += '<rect x="242" y="84" width="4" height="384" fill="#94A3B8"/>';
  s += '<rect x="512" y="84" width="88" height="384" fill="#CBD5E1"/>';
  s += '<path d="M520,206 L596,276 M596,280 L520,336 M520,340 L596,404 M596,408 L548,466" stroke="#94A3B8" stroke-width="5" stroke-linecap="round"/>';
  // espace d'attente sécurisé (2e)
  s += '<rect x="548" y="172" width="44" height="36" fill="#BBF7D0" opacity=".55" rx="3"/><text x="570" y="168" font-size="9" fill="#166534" text-anchor="middle" font-weight="700">refuge</text>';
  // fenêtres
  [100, 160, 300, 380, 450].forEach(function (x) { [100, 230, 360].forEach(function (y) { s += '<rect x="' + x + '" y="' + y + '" width="34" height="26" fill="#BFDBFE" opacity=".45" rx="2"/>'; }); });
  // mobilier
  [[60, 2], [120, 2], [180, 2], [280, 2], [350, 2], [420, 2], [280, 1], [350, 1], [420, 1], [230 + 0, 0], [310, 0], [400, 0]].forEach(function (d, i) {
    var y = FLOOR[d[1]]; s += '<rect x="' + (d[0] + 8) + '" y="' + (y - 20) + '" width="26" height="4" fill="#94A3B8"/><rect x="' + (d[0] + 10) + '" y="' + (y - 16) + '" width="3" height="16" fill="#94A3B8"/><rect x="' + (d[0] + 29) + '" y="' + (y - 16) + '" width="3" height="16" fill="#94A3B8"/>';
  });
  // archives : étagères
  [60, 110, 160, 205].forEach(function (x) { s += '<rect x="' + x + '" y="252" width="28" height="86" fill="#A8A29E"/>'; [262, 282, 302, 322].forEach(function (y) { s += '<rect x="' + (x + 3) + '" y="' + y + '" width="22" height="12" fill="#D6B370"/>'; }); });
  // accueil : comptoir + centrale incendie
  s += '<rect x="120" y="440" width="100" height="28" fill="#64748B" rx="2"/><rect x="58" y="410" width="22" height="30" fill="#B91C1C" rx="2"/><rect x="61" y="414" width="16" height="8" fill="#FECACA"/>';
  // porte de sortie
  s += '<rect x="640" y="400" width="26" height="68" fill="#16A34A"/><rect x="646" y="388" width="16" height="9" fill="#22C55E" rx="1"/><text x="654" y="395" font-size="6" fill="#fff" text-anchor="middle">EXIT</text>';
  // étiquettes
  [['ARCHIVES', 140, 98 + 130], ['BUREAUX', 140, 98], ['ACCUEIL', 140, 358], ['BUREAUX', 380, 98], ['BUREAUX', 380, 228], ['BUREAUX', 380, 358], ['ESCALIER', 556, 98]].forEach(function (l) {
    s += '<text x="' + l[1] + '" y="' + l[2] + '" font-size="11" fill="#64748B" text-anchor="middle" font-weight="700" letter-spacing="1">' + l[0] + '</text>';
  });
  s += '<text x="22" y="148" font-size="11" fill="#94A3B8" text-anchor="middle" transform="rotate(-90 22 148)">2e étage</text>';
  s += '<text x="22" y="278" font-size="11" fill="#94A3B8" text-anchor="middle" transform="rotate(-90 22 278)">1er étage</text>';
  s += '<text x="22" y="408" font-size="11" fill="#94A3B8" text-anchor="middle" transform="rotate(-90 22 408)">Rez</text>';
  // point de rassemblement
  s += '<rect x="955" y="388" width="4" height="82" fill="#CBD5E1"/><rect x="900" y="370" width="72" height="34" rx="4" fill="#16A34A"/>'
    + '<text x="936" y="384" font-size="9" fill="#fff" text-anchor="middle" font-weight="700">POINT DE</text><text x="936" y="396" font-size="9" fill="#fff" text-anchor="middle" font-weight="700">RASSEMBLEMENT</text>';
  return s;
}

/* ---------- état et rendu dynamique ---------- */
var svg, layers = {}, ents = {}, raf = null, last = 0;

function mount(el) {
  if (svg && svg.parentNode === el) return;
  if (!svg) {
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'scene-svg');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Vue en coupe du bâtiment');
    svg.innerHTML = decor() + '<g id="sc-door"></g><g id="sc-fire"></g><g id="sc-alarm"></g><g id="sc-people"></g><g id="sc-smoke"></g><g id="sc-front"></g><g id="sc-labels"></g>';
    ['door', 'fire', 'alarm', 'people', 'smoke', 'front', 'labels'].forEach(function (k) { layers[k] = svg.querySelector('#sc-' + k); });
  }
  el.appendChild(svg);
  if (!raf) raf = requestAnimationFrame(loop);
}

function flames(cx, base, scale, n) {
  var s = '<g transform="translate(' + cx + ',' + base + ') scale(' + scale.toFixed(2) + ')">'
    + '<ellipse cx="0" cy="-10" rx="70" ry="40" fill="url(#sc-glow)"/>';
  for (var i = 0; i < n; i++) {
    var x = (i - (n - 1) / 2) * 15, h = 34 + ((i * 37) % 20), d = (0.45 + (i % 3) * 0.13).toFixed(2);
    s += '<path class="flame" style="animation-duration:' + d + 's" d="M' + x + ',0 C' + (x - 13) + ',-' + (h * 0.45) + ' ' + (x - 3) + ',-' + (h * 0.7) + ' ' + x + ',-' + h + ' C' + (x + 4) + ',-' + (h * 0.68) + ' ' + (x + 14) + ',-' + (h * 0.42) + ' ' + x + ',0Z" fill="#F97316"/>'
      + '<path class="flame" style="animation-duration:' + (d * 0.8).toFixed(2) + 's" d="M' + x + ',0 C' + (x - 7) + ',-' + (h * 0.3) + ' ' + (x - 2) + ',-' + (h * 0.45) + ' ' + x + ',-' + (h * 0.62) + ' C' + (x + 2) + ',-' + (h * 0.45) + ' ' + (x + 7) + ',-' + (h * 0.3) + ' ' + x + ',0Z" fill="#FDE047"/>';
  }
  return s + '</g>';
}
function smokeRect(x, y, w, h, op) { return '<rect class="smoke" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="20" fill="#475569" opacity="' + op.toFixed(2) + '" filter="url(#sc-blur)"/>'; }

function drawStatic(st, g) {
  // porte coupe-feu du 1er étage (x = 506)
  layers.door.innerHTML = st.porte === 'calee'
    ? '<path d="M508,338 L508,262 L488,272 L488,338Z" fill="#A16207" opacity=".9"/><path d="M482,338 l12,-6 v6z" fill="#EF4444"/><text x="498" y="254" font-size="9" fill="#B91C1C" text-anchor="middle" font-weight="700">porte calée !</text>'
    : '<rect x="504" y="262" width="8" height="76" fill="#A16207"/><text x="508" y="254" font-size="8" fill="#64748B" text-anchor="middle">porte coupe-feu</text>';
  // feu
  var f = '', fs = 0.55 + g / 100 * 1.25;
  if (st.feu === 'couve') f += '<ellipse cx="190" cy="334" rx="26" ry="6" fill="#FB923C" opacity=".5" class="glow"/>';
  if (st.feu === true || st.feu === 'propage') {
    f += flames(170, 338, fs, 5);
    if (st.feu === 'propage' || g >= 80) { f += flames(330, 338, fs * 0.85, 4); f += flames(440, 338, fs * 0.6, 3); }
    if (g >= 90) f += flames(150, 208, fs * 0.6, 4);
  }
  if (st.feu === 'eteint') f += '<ellipse cx="175" cy="336" rx="60" ry="5" fill="#1F2937" opacity=".6"/><path d="M150,300 q8,-10 0,-20 M180,295 q8,-10 0,-20" stroke="#94A3B8" stroke-width="3" fill="none" opacity=".5" class="wisp"/>';
  layers.fire.innerHTML = f;
  // fumée
  var k = 0.35 + g / 180, sm = '';
  if (st.fumee === 'leger') sm += smokeRect(50, 220, 180, 40, 0.25);
  if (st.fumee === 'local' || st.fumee === 'couloir' || st.fumee === 'etage') sm += smokeRect(46, 216, 194, 60 + g * 0.6, k);
  if (st.fumee === 'couloir' || st.fumee === 'etage') sm += smokeRect(246, 216, st.porte === 'calee' ? 340 : 258, 40 + g * 0.5, k * 0.85);
  if (st.fumee === 'etage') { sm += smokeRect(512, 90, 88, 300, k * 0.7); sm += smokeRect(246, 86, 340, 40 + g * 0.4, k * 0.7); sm += smokeRect(46, 86, 194, 30 + g * 0.3, k * 0.5); }
  layers.smoke.innerHTML = sm;
  // alarme : flashs à chaque étage
  var a = '';
  if (st.alarme) {
    var col = st.alarme === 'gen' ? '#EF4444' : '#F59E0B';
    (st.alarme === 'gen' ? [2, 1, 0] : [1]).forEach(function (fl) {
      var y = FLOOR[fl] - 112;
      a += '<circle cx="478" cy="' + y + '" r="6" fill="' + col + '" class="blink"/><circle cx="478" cy="' + y + '" r="14" fill="none" stroke="' + col + '" stroke-width="2" class="ring"/>';
    });
    a += '<circle cx="69" cy="418" r="4" fill="' + col + '" class="blink"/>';
  }
  layers.alarm.innerHTML = a;
  // avant-plan : camion, comptage
  var fr = '<g class="truck" style="transform:translateX(' + (st.pompiers ? 0 : 420) + 'px)">'
    + '<rect x="680" y="440" width="120" height="44" rx="5" fill="#DC2626"/><rect x="770" y="426" width="44" height="58" rx="5" fill="#DC2626"/><rect x="778" y="434" width="28" height="18" rx="2" fill="#BFDBFE"/>'
    + '<rect x="686" y="432" width="76" height="6" fill="#E5E7EB"/><path d="M690,435 h70" stroke="#9CA3AF" stroke-width="1" stroke-dasharray="4 3"/>'
    + '<rect x="680" y="462" width="134" height="4" fill="#F8FAFC"/><circle cx="710" cy="486" r="10" fill="#111827"/><circle cx="790" cy="486" r="10" fill="#111827"/>'
    + (st.pompiers ? '<circle cx="792" cy="424" r="4" fill="#3B82F6" class="blink"/>' : '') + '</g>';
  if (st.manquant || st.comptage) {
    fr += '<rect x="818" y="372" width="76" height="24" rx="4" fill="#F8FAFC" stroke="#CBD5E1"/>'
      + '<text x="856" y="388" font-size="10" text-anchor="middle" font-weight="700" fill="' + (st.manquant ? '#B91C1C' : '#166534') + '">' + (st.manquant ? '1 manquant' : 'Tous présents') + '</text>';
  }
  layers.front.innerHTML = fr;
}

/* entités animées : collègues, collègue en fauteuil, victime, pompiers, avatars des joueurs */
function ent(id, html, x, y) {
  var e = ents[id];
  if (!e) {
    var g = document.createElementNS(NS, 'g');
    g.innerHTML = '<g class="flip"><g class="bob"></g></g><g class="lab"></g>';
    layers.people.appendChild(g);
    e = ents[id] = { g: g, x: x, y: y, q: [], tx: x, ty: y, html: null, delay: 0, speed: 150 };
    place(e);
  }
  if (e.html !== html) { e.g.querySelector('.bob').innerHTML = html; e.html = html; }
  e.seen = true;
  return e;
}
function place(e) { e.g.setAttribute('transform', 'translate(' + e.x.toFixed(1) + ',' + e.y.toFixed(1) + ')'); }
function route(from, to) {
  var f1 = floorOf(from[1]), f2 = floorOf(to[1]), pts = [];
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
function goTo(e, to, delay, instant) {
  if (e.tx === to[0] && e.ty === to[1]) return;
  e.tx = to[0]; e.ty = to[1];
  if (instant) { e.x = to[0]; e.y = to[1]; e.q = []; place(e); return; }
  e.q = route([e.x, e.y], to); e.delay = delay || 0;
}
function loop(t) {
  var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
  Object.keys(ents).forEach(function (id) {
    var e = ents[id];
    if (!e.q.length) { e.g.classList.remove('walking'); return; }
    if (e.delay > 0) { e.delay -= dt * 1000; return; }
    var p = e.q[0], dx = p[0] - e.x, dy = p[1] - e.y, d = Math.hypot(dx, dy), step = e.speed * dt;
    e.g.classList.add('walking');
    if (Math.abs(dx) > 0.5) e.g.querySelector('.flip').setAttribute('transform', dx < 0 ? 'scale(-1,1)' : '');
    if (d <= step) { e.x = p[0]; e.y = p[1]; e.q.shift(); } else { e.x += dx / d * step; e.y += dy / d * step; }
    place(e);
  });
  raf = requestAnimationFrame(loop);
}
function slot(base, i, n) { var spread = n > 3 ? 36 : 46; return [base[0] + (i - (n - 1) / 2) * spread, base[1]]; }
function assembly(i) { return [850 + (i % 6) * 19, i < 6 ? 468 : 478]; }

var first = true;
function update(v) {
  // v = { scene, gravite, players: [{ pid, name, role, couleur, mood }] }
  if (!svg) return;
  var st = v.scene || {}, g = v.gravite || 0, instant = first; first = false;
  drawStatic(st, g);
  Object.keys(ents).forEach(function (k) { ents[k].seen = false; });
  // collègues
  var evac = st.evac || 'aucune';
  DESKS.forEach(function (d, i) {
    var e = ent('w' + i, figure({ seed: 'w' + i + 'x', scale: 0.82, mood: g > 60 && evac !== 'total' ? 'ko' : null }), d[0], FLOOR[d[1]]);
    var out = evac === 'total' || (evac === 'partiel' && (i % 2 === 0 || d[1] === 1));
    goTo(e, out ? assembly(i) : [d[0], FLOOR[d[1]]], i * 260, instant);
  });
  // collègue en fauteuil roulant (2e)
  var pm = ent('pmr', figure({ seed: 'pmr-z', pose: 'fauteuil', scale: 0.82 }), 232, 208);
  pm.speed = 90;
  goTo(pm, st.pmr === 'refuge' ? [568, 208] : st.pmr === 'sortie' ? [990, 490] : [232, 208], 800, instant);
  // victime au point de rassemblement
  if (st.victime) { var vi = ent('vic', figure({ seed: 'vic', pose: 'assis', scale: 0.85, mood: 'ko' }) + '<g class="cough"><circle cx="16" cy="-32" r="2.5" fill="#CBD5E1"/><circle cx="21" cy="-36" r="1.8" fill="#CBD5E1"/></g>', 975, 500); goTo(vi, [975, 500], 0, true); }
  // pompiers
  if (st.pompiers) {
    [0, 1].forEach(function (i) { var p = ent('pomp' + i, figure({ seed: 'pomp' + i, vest: '#1E3A5F', role: 'pompier', stripe: true, scale: 0.95 }), 760 + i * 30, 492); goTo(p, [690 - i * 26, 468], 1200 + i * 400, false); });
  }
  // avatars des joueurs
  var byPos = {};
  (v.players || []).forEach(function (p) { var pos = (st.avatars || {})[p.role] || 'accueil'; (byPos[pos] = byPos[pos] || []).push(p); });
  Object.keys(byPos).forEach(function (pos) {
    var list = byPos[pos], base = POS[pos] || POS.accueil;
    list.forEach(function (p, i) {
      var html = figure({ seed: p.name, vest: p.couleur, role: p.role, mood: p.mood, stripe: true, scale: 1.12 });
      var e = ent('p:' + p.pid, html, base[0], base[1]);
      e.speed = 190;
      var lab = e.g.querySelector('.lab'), nm = String(p.name).slice(0, 9), w = nm.length * 6.4 + 12;
      var bubble = p.mood === 'ok' ? '<circle cx="12" cy="-60" r="8" fill="#16A34A"/><path d="M8,-60 l3,3 l5,-6" stroke="#fff" stroke-width="2" fill="none"/>'
        : p.mood === 'ko' ? '<circle cx="12" cy="-60" r="8" fill="#DC2626"/><text x="12" y="-56" font-size="12" fill="#fff" text-anchor="middle" font-weight="800">!</text>'
        : p.mood === 'mid' ? '<circle cx="12" cy="-60" r="8" fill="#F59E0B"/><text x="12" y="-56" font-size="11" fill="#fff" text-anchor="middle" font-weight="800">~</text>' : '';
      lab.innerHTML = '<rect x="' + (-w / 2) + '" y="-82" width="' + w + '" height="15" rx="7.5" fill="' + p.couleur + '"/><text x="0" y="-71.5" font-size="10" fill="#fff" text-anchor="middle" font-weight="700">' + esc(nm) + '</text>' + bubble;
      goTo(e, slot(base, i, list.length), 300 + i * 150, false);
    });
  });
  // retirer ce qui n'existe plus
  Object.keys(ents).forEach(function (k) { if (!ents[k].seen) { ents[k].g.remove(); delete ents[k]; } });
}

window.SLCI_SCENE = { mount: mount, update: update, avatar: avatar, reset: function () { first = true; } };
})();
