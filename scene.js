/* Scène animée de l'écran de salle : coupe d'un bâtiment de bureaux R+2, de jour, et la rue.
 * Tout est dessiné en SVG par le programme et suit l'état du scénario :
 *   alarme : null | 'pre' | 'gen'
 *   feu    : false | 'couve' | true | 'propage' | 'eteint'   (taille des flammes = gravité)
 *   fumee  : null | 'leger' | 'local' | 'couloir' | 'etage'   (épaisseur de la couche de fumée = gravité)
 *   porte  : 'fermee' | 'calee'          (porte coupe-feu du 1er étage)
 *   evac   : 'aucune' | 'partiel' | 'total'
 *   pmr    : 'bureau' | 'refuge' | 'sortie'   (collègue en fauteuil roulant, 2e étage)
 *   pompiers, victime, manquant, comptage : booléens
 *   avatars : { idRole: nomDePosition }  (voir POS)
 * Expose window.SLCI_SCENE = { mount(el), update(vue), avatar(opts), reset() }.
 */
(function () {
'use strict';
var NS = 'http://www.w3.org/2000/svg';
var W = 1000, H = 520;
var FLOOR = { 0: 468, 1: 338, 2: 208 };          // niveau des pieds
var TOP = { 0: 344, 1: 214, 2: 84 };             // plafond de chaque niveau
var STAIR = { 2: [535, 208], 1: [535, 338], 0: [560, 468] };
var STAIR_MID = { '2-1': [592, 273], '1-0': [592, 403] };
var POS = {
  tableau: [92, 468], accueil: [175, 468], entree: [636, 468], escalier: [560, 468],
  archives: [175, 338], 'archives-porte': [266, 338], couloir1: [400, 338],
  etage2: [330, 208], refuge: [570, 208],
  rassemblement: [900, 502], victime: [960, 502], pompiers: [700, 494], dehors: [720, 470]
};
var DESKS = [[90, 2], [150, 2], [205, 2], [300, 2], [370, 2], [440, 2], [300, 1], [370, 1], [440, 1], [262, 0], [335, 0], [420, 0]];
var SKIN = ['#F1C7A5', '#E0AC80', '#C68B59', '#8D5A3B', '#5C3A24'];
var HAIR = ['#2B1D14', '#5A3825', '#A0522D', '#D6B370', '#1C1C1C'];
var SHIRT = ['#1D4ED8', '#B45309', '#334155', '#BE185D', '#047857', '#6D28D9', '#0E7490', '#9F1239', '#E5E7EB'];
var PANTS = ['#1F2937', '#1E3A8A', '#3F3F46', '#44403C', '#111827'];

function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function floorOf(y) { return y > 400 ? 0 : y > 270 ? 1 : 2; }
function rnd(seed) { var x = Math.sin(seed * 999) * 10000; return x - Math.floor(x); }

/* =====================================================================
   PERSONNAGES
   ===================================================================== */
function figure(o) {
  // o: { seed, vest, role, mood, scale, stripe, pose: 'debout'|'fauteuil'|'assis' }
  var r = hash(o.seed), skin = SKIN[r % 5], hair = HAIR[(r >> 3) % 5], style = (r >> 6) % 3;
  var v = o.vest || SHIRT[r % SHIRT.length], pants = PANTS[(r >> 4) % 5];
  var mouth = o.mood === 'ok' ? 'M0.8,-38.4 q2,1.9 4,0' : o.mood === 'ko' ? 'M0.8,-37.3 q2,-1.9 4,0' : 'M1,-37.9 h3.3';
  var head = '<rect x="-2.2" y="-36" width="4.4" height="3.5" fill="' + skin + '"/>'
    + '<circle cx="0" cy="-41" r="7" fill="' + skin + '"/>'
    + '<path d="M-7,-41 a7,7 0 0 0 7,7 a7,7 0 0 1 -4,-7z" fill="#000" opacity=".08"/>'
    + '<circle cx="-5.6" cy="-40.5" r="1.6" fill="' + skin + '"/>'
    + (style === 1 ? '<path d="M-7.3,-43 Q-9,-36 -6,-31 L-3.5,-33 Q-5.5,-37 -5,-42z" fill="' + hair + '"/>' : '')
    + '<path d="M-7.3,-41.5 A7.3,7.3 0 0 1 7.2,-42.5 Q3,-46 -2,-44.5 Q-5,-43.5 -5.2,-40 Z" fill="' + hair + '"/>'
    + (style === 2 ? '<circle cx="-6" cy="-47.5" r="3" fill="' + hair + '"/>' : '')
    + '<circle cx="2" cy="-41.8" r=".95" fill="#1E293B"/><circle cx="5.1" cy="-41.8" r=".95" fill="#1E293B"/>'
    + '<path d="M6.6,-40.5 l1.2,1.6 l-1.4,.3" stroke="#000" stroke-opacity=".25" stroke-width=".7" fill="none"/>'
    + '<path d="' + mouth + '" stroke="#7F1D1D" stroke-width="1" fill="none" stroke-linecap="round"/>';
  var acc = '';
  var helmet = function (c, s) { return '<path d="M-8,-43.6 A8.2,8.2 0 0 1 8.4,-43.6 L10.5,-42.2 L-8.6,-42.2Z" fill="' + c + '" stroke="' + s + '" stroke-width=".6"/><path d="M-3,-50 q3,-1.6 6,0" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/>'; };
  if (o.role === 'chef') acc = helmet('#F8FAFC', '#94A3B8') + '<rect x="-9" y="-30.5" width="18" height="4.2" fill="#0F172A" opacity=".8"/><text x="0" y="-27.2" font-size="3.6" fill="#fff" text-anchor="middle" font-weight="700">CHEF</text>';
  else if (o.role === 'epi') acc = helmet('#B91C1C', '#7F1D1D') + '<rect x="10.5" y="-27" width="6" height="13" rx="2.6" fill="#DC2626" stroke="#7F1D1D" stroke-width=".6"/><rect x="11.5" y="-25" width="1.4" height="9" fill="#fff" opacity=".35"/><path d="M13.5,-27 v-3 h4.5 l2,2" stroke="#1F2937" stroke-width="1.3" fill="none"/>';
  else if (o.role === 'sf') acc = '<path d="M12.5,-24 V-54" stroke="#334155" stroke-width="1.4"/><path d="M12.5,-54 L24,-50 L12.5,-46Z" fill="' + v + '" stroke="#0F172A" stroke-opacity=".3" stroke-width=".5"/>';
  else if (o.role === 'acc') acc = '<rect x="9.5" y="-30" width="7.5" height="10" rx="1" fill="#F1F5F9" stroke="#64748B" stroke-width=".6"/><path d="M11,-27.5h4.5M11,-25.5h4.5M11,-23.5h3" stroke="#64748B" stroke-width=".6"/>';
  else if (o.role === 'sec') acc = '<rect x="-4.8" y="-31" width="9.6" height="9.6" rx="1.6" fill="#fff"/><path d="M0,-29.4 v6.4 M-3.2,-26.2 h6.4" stroke="#16A34A" stroke-width="2.3"/>';
  else if (o.role === 'pompier') acc = helmet('#FACC15', '#A16207') + '<rect x="-12.5" y="-33" width="5" height="15" rx="2" fill="#9CA3AF" stroke="#4B5563" stroke-width=".6"/>';
  var stripe = o.stripe ? '<rect x="-9.5" y="-22.5" width="19" height="2.6" fill="#F8FAFC" opacity=".9"/><rect x="-9.5" y="-19" width="19" height="1.3" fill="#FDE047" opacity=".75"/>' : '';
  var body;
  if (o.pose === 'fauteuil') {
    body = '<circle cx="-2" cy="-9" r="8.5" fill="none" stroke="#334155" stroke-width="2.6"/><circle cx="-2" cy="-9" r="1.4" fill="#334155"/><circle cx="9" cy="-2.5" r="2.4" fill="#334155"/>'
      + '<path d="M-9,-17 h14 v-15" stroke="#334155" stroke-width="2" fill="none"/>'
      + '<rect x="-5" y="-20" width="15" height="5" rx="2.5" fill="' + pants + '"/><rect x="7" y="-20" width="4.5" height="13" rx="2" fill="' + pants + '"/><rect x="7" y="-8" width="7" height="3" rx="1.5" fill="#111827"/>'
      + '<rect x="-8" y="-37" width="14" height="19" rx="6" fill="' + v + '"/><rect x="2" y="-36" width="4" height="17" rx="2" fill="#000" opacity=".12"/>'
      + '<g transform="translate(-1,5)">' + head + '</g>';
  } else if (o.pose === 'assis') {
    body = '<rect x="-2" y="-8" width="20" height="5.5" rx="2.5" fill="' + pants + '"/><rect x="15" y="-7" width="6" height="4" rx="1.5" fill="#111827"/>'
      + '<rect x="-9" y="-28" width="16" height="21" rx="6" fill="' + v + '"/><rect x="3" y="-27" width="4" height="19" rx="2" fill="#000" opacity=".12"/>'
      + '<g transform="translate(-1,12)">' + head + '</g>';
  } else {
    var leg = function (cls, x) { return '<g class="' + cls + '"><rect x="' + x + '" y="-16.5" width="5.6" height="15.5" rx="2.3" fill="' + pants + '"/><rect x="' + (x - 0.5) + '" y="-2.6" width="8" height="3" rx="1.4" fill="#111827"/></g>'; };
    var arm = function (cls, x, back) { return '<g class="' + cls + '"><rect x="' + x + '" y="-33" width="4.6" height="14.5" rx="2.3" fill="' + v + '"' + (back ? ' opacity=".85"' : '') + '/><circle cx="' + (x + 2.3) + '" cy="-18" r="2.4" fill="' + skin + '"/></g>'; };
    body = arm('armR', 6.5, true) + leg('legR', 0.6) + leg('legL', -6.2)
      + '<rect x="-9.5" y="-34.5" width="19" height="21" rx="6.5" fill="' + v + '"/><rect x="3.5" y="-34" width="6" height="20" rx="3" fill="#000" opacity=".13"/>'
      + stripe + head + arm('armL', -11.5, false);
  }
  return '<g transform="scale(' + (o.scale || 1) + ')">' + body + acc + '</g>';
}
function avatar(opts) {
  var s = opts.size || 56;
  return '<svg viewBox="-24 -58 48 62" width="' + s + '" height="' + Math.round(s * 62 / 48) + '" aria-hidden="true">' + figure({ seed: opts.seed, vest: opts.vest, role: opts.role, mood: opts.mood, stripe: true }) + '</svg>';
}

/* =====================================================================
   DÉCOR FIXE
   ===================================================================== */
function stairs(x1, y1, x2, y2, n) {
  var dx = (x2 - x1) / n, dy = (y2 - y1) / n, d = 'M' + x1 + ',' + y1;
  for (var i = 0; i < n; i++) d += ' v' + dy.toFixed(1) + ' h' + dx.toFixed(1);
  return d;
}
function desk(x, fy, seed) {
  var on = rnd(seed) > 0.3;
  return '<rect x="' + (x + 2) + '" y="' + (fy - 22) + '" width="34" height="4" rx="1" fill="#A16207"/>'
    + '<rect x="' + (x + 4) + '" y="' + (fy - 18) + '" width="3" height="18" fill="#78350F"/><rect x="' + (x + 31) + '" y="' + (fy - 18) + '" width="3" height="18" fill="#78350F"/>'
    + '<rect x="' + (x + 14) + '" y="' + (fy - 37) + '" width="17" height="12" rx="1.2" fill="#1F2937"/><rect x="' + (x + 15.5) + '" y="' + (fy - 35.5) + '" width="14" height="9" fill="' + (on ? '#7DD3FC' : '#334155') + '" opacity=".85"/>'
    + '<rect x="' + (x + 21) + '" y="' + (fy - 25) + '" width="3" height="3" fill="#1F2937"/>'
    + '<rect x="' + (x - 6) + '" y="' + (fy - 16) + '" width="11" height="3" rx="1.5" fill="#374151"/><rect x="' + (x - 1.5) + '" y="' + (fy - 13) + '" width="2" height="10" fill="#4B5563"/><rect x="' + (x - 5) + '" y="' + (fy - 3) + '" width="9" height="2" fill="#4B5563"/><rect x="' + (x - 7) + '" y="' + (fy - 30) + '" width="3" height="15" rx="1.5" fill="#374151"/>';
}
function plant(x, fy) {
  return '<path d="M' + (x - 6) + ',' + (fy - 12) + ' h12 l-2,12 h-8z" fill="#9A3412"/>'
    + '<circle cx="' + x + '" cy="' + (fy - 20) + '" r="7" fill="#15803D"/><circle cx="' + (x - 5) + '" cy="' + (fy - 16) + '" r="5" fill="#166534"/><circle cx="' + (x + 5) + '" cy="' + (fy - 17) + '" r="5" fill="#22C55E" opacity=".8"/>';
}
function windowBack(x, ty, w) {
  return '<rect x="' + x + '" y="' + (ty + 18) + '" width="' + w + '" height="42" fill="url(#sc-win)"/>'
    + '<rect x="' + x + '" y="' + (ty + 18) + '" width="' + w + '" height="42" fill="none" stroke="#94A3B8" stroke-width="2.5"/>'
    + '<path d="M' + (x + w / 2) + ',' + (ty + 18) + ' v42 M' + x + ',' + (ty + 40) + ' h' + w + '" stroke="#94A3B8" stroke-width="1.5"/>'
    + '<path d="M' + (x + 4) + ',' + (ty + 56) + ' l12,-34" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>';
}
function lamp(x, ty) {
  return '<path d="M' + (x - 30) + ',' + (ty + 100) + ' L' + (x - 9) + ',' + (ty + 5) + ' h18 L' + (x + 30) + ',' + (ty + 100) + 'Z" fill="url(#sc-cone)" class="lamp-cone"/>'
    + '<rect x="' + (x - 12) + '" y="' + ty + '" width="24" height="4" rx="1.5" fill="#E5E7EB" stroke="#9CA3AF" stroke-width=".5"/>';
}
function exitSign(x, ty) {
  return '<rect x="' + (x - 13) + '" y="' + (ty + 8) + '" width="26" height="11" rx="1.5" fill="#16A34A"/>'
    + '<circle cx="' + (x - 6) + '" cy="' + (ty + 11) + '" r="1.4" fill="#fff"/><path d="M' + (x - 6) + ',' + (ty + 12.5) + ' l-2,4 M' + (x - 6) + ',' + (ty + 13) + ' l2.5,3.5 M' + (x - 9) + ',' + (ty + 14) + ' h5" stroke="#fff" stroke-width="1.1" fill="none"/>'
    + '<path d="M' + (x + 1) + ',' + (ty + 13.5) + ' h8 m-3,-3 l3,3 l-3,3" stroke="#fff" stroke-width="1.4" fill="none"/>';
}
function extinguisher(x, fy) {
  return '<rect x="' + (x - 4) + '" y="' + (fy - 44) + '" width="8" height="15" rx="3" fill="#DC2626" stroke="#7F1D1D" stroke-width=".5"/><rect x="' + (x - 2) + '" y="' + (fy - 47) + '" width="4" height="3" fill="#111827"/>'
    + '<rect x="' + (x - 6) + '" y="' + (fy - 62) + '" width="12" height="12" rx="1" fill="#DC2626"/><path d="M' + (x - 2) + ',' + (fy - 52) + ' l2,-8 l2,8z" fill="#fff"/>';
}
function tree(x, gy, s) {
  return '<g transform="translate(' + x + ',' + gy + ') scale(' + s + ')"><ellipse cx="0" cy="0" rx="22" ry="4" fill="#000" opacity=".15"/><rect x="-3.5" y="-40" width="7" height="40" fill="#78350F"/>'
    + '<circle cx="0" cy="-58" r="26" fill="#166534"/><circle cx="-15" cy="-46" r="17" fill="#15803D"/><circle cx="15" cy="-48" r="18" fill="#15803D"/><circle cx="6" cy="-66" r="15" fill="#22C55E" opacity=".55"/></g>';
}
function cloud(x, y, s, d) {
  return '<g class="cloud" style="animation-duration:' + d + 's"><g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="#fff" opacity=".85"><ellipse cx="0" cy="0" rx="34" ry="12"/><circle cx="-12" cy="-8" r="13"/><circle cx="10" cy="-11" r="16"/><circle cx="26" cy="-3" r="10"/></g></g>';
}

function decor() {
  var s = '<defs>'
    + '<linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FA8E8"/><stop offset=".7" stop-color="#B9DDF7"/><stop offset="1" stop-color="#E3F1FB"/></linearGradient>'
    + '<linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF8F2"/><stop offset="1" stop-color="#E9E2D5"/></linearGradient>'
    + '<linearGradient id="sc-stairwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7E5E4"/><stop offset="1" stop-color="#D6D3D1"/></linearGradient>'
    + '<linearGradient id="sc-win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93C5FD"/><stop offset="1" stop-color="#DBEAFE"/></linearGradient>'
    + '<linearGradient id="sc-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FEF9C3" stop-opacity=".55"/><stop offset="1" stop-color="#FEF9C3" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="sc-slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8A29E"/><stop offset="1" stop-color="#78716C"/></linearGradient>'
    + '<linearGradient id="sc-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#B91C1C"/><stop offset=".3" stop-color="#EA580C"/><stop offset=".65" stop-color="#F59E0B"/><stop offset="1" stop-color="#FEF08A" stop-opacity=".9"/></linearGradient>'
    + '<linearGradient id="sc-flame2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F97316"/><stop offset=".6" stop-color="#FDE047"/><stop offset="1" stop-color="#FFFBEB"/></linearGradient>'
    + '<linearGradient id="sc-smoke" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2937"/><stop offset=".7" stop-color="#4B5563"/><stop offset="1" stop-color="#6B7280" stop-opacity="0"/></linearGradient>'
    + '<radialGradient id="sc-glow"><stop offset="0" stop-color="#FF7A1A" stop-opacity=".75"/><stop offset=".5" stop-color="#F97316" stop-opacity=".3"/><stop offset="1" stop-color="#F97316" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="sc-blue"><stop offset="0" stop-color="#60A5FA" stop-opacity=".9"/><stop offset="1" stop-color="#3B82F6" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="sc-emerg"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>'
    + '<filter id="sc-fire" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".035 .09" numOctaves="2" seed="3" result="n"><animate attributeName="baseFrequency" values=".035 .09;.04 .12;.035 .09" dur="1.6s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>'
    + '<filter id="sc-smk" x="-20%" y="-40%" width="140%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="8" result="n"><animate attributeName="baseFrequency" values=".012 .03;.016 .036;.012 .03" dur="9s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="38" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="5"/></filter>'
    + '<filter id="sc-soft"><feGaussianBlur stdDeviation="2"/></filter>'
    + '</defs>';
  // ciel, nuages, rue
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#sc-sky)"/>';
  s += '<g id="sc-clouds">' + cloud(720, 70, 1.1, 70) + cloud(880, 120, .8, 90) + cloud(300, 30, .9, 110) + '</g>';
  s += '<path d="M666,470 L1000,470 L1000,520 L666,520Z" fill="#6B7280"/>';
  s += '<rect x="0" y="470" width="' + W + '" height="15" fill="#A8A29E"/><rect x="0" y="484" width="' + W + '" height="3" fill="#78716C"/>';
  s += '<rect x="0" y="487" width="' + W + '" height="33" fill="#3F3F46"/><path d="M0,505 H1000" stroke="#F8FAFC" stroke-width="2" stroke-dasharray="22 18" opacity=".7"/>';
  s += '<path d="M830,470 h170 v15 h-170z" fill="#65A30D"/><path d="M830,470 h170" stroke="#4D7C0F" stroke-width="2"/>';
  s += tree(760, 470, 1) + tree(985, 470, 1.15);
  s += '<g><rect x="690" y="380" width="3" height="90" fill="#4B5563"/><path d="M691,382 q0,-8 14,-8" stroke="#4B5563" stroke-width="3" fill="none"/><rect x="700" y="372" width="14" height="5" rx="2" fill="#374151"/></g>';
  // structure du bâtiment
  s += '<rect x="34" y="50" width="632" height="16" fill="#57534E"/><rect x="28" y="46" width="644" height="6" fill="#78716C"/>';
  s += '<rect x="90" y="30" width="60" height="20" fill="#A8A29E" stroke="#78716C"/><path d="M96,36 h48 M96,42 h48" stroke="#78716C"/><rect x="420" y="20" width="3" height="30" fill="#57534E"/>';
  s += '<rect x="34" y="66" width="632" height="18" fill="url(#sc-slab)"/>';
  [2, 1, 0].forEach(function (f) {
    var ty = TOP[f];
    s += '<rect x="42" y="' + ty + '" width="616" height="122" fill="url(#sc-wall)"/>';
    s += '<rect x="512" y="' + ty + '" width="88" height="122" fill="url(#sc-stairwall)"/>';
    s += '<rect x="42" y="' + (ty + 104) + '" width="616" height="18" fill="#000" opacity=".035"/>';   // plinthe/ombre
    s += '<rect x="34" y="' + (ty + 122) + '" width="632" height="' + (f === 0 ? 6 : 8) + '" fill="url(#sc-slab)"/>';
  });
  // murs extérieurs (coupe)
  s += '<rect x="34" y="66" width="8" height="404" fill="#78716C"/><rect x="658" y="66" width="8" height="338" fill="#78716C"/>';
  // fenêtres du mur du fond
  [[60, 2, 46], [140, 2, 46], [270, 2, 46], [360, 2, 46], [440, 2, 40], [270, 1, 46], [360, 1, 46], [440, 1, 40], [60, 0, 46], [270, 0, 46], [360, 0, 46]].forEach(function (w) { s += windowBack(w[0], TOP[w[1]], w[2]); });
  s += '<g id="sc-archwin">' + windowBack(60, TOP[1], 40) + '</g>';
  // cloisons avec baies de porte
  [2, 1, 0].forEach(function (f) {
    var ty = TOP[f];
    s += '<rect x="242" y="' + ty + '" width="5" height="44" fill="#D6D3D1"/><rect x="242" y="' + (ty + 44) + '" width="5" height="78" fill="#D6D3D1" opacity=".0"/>';
    s += '<path d="M247,' + (ty + 44) + ' l16,6 v72 l-16,-2z" fill="#B45309" opacity=".75"/>';
    s += '<rect x="510" y="' + ty + '" width="4" height="40" fill="#A8A29E"/><rect x="598" y="' + ty + '" width="4" height="122" fill="#A8A29E"/>';
    s += exitSign(500, ty) + lamp(150, ty) + lamp(345, ty);
    s += extinguisher(488, FLOOR[f]);
  });
  // escalier à marches + rampe
  s += '<path d="' + stairs(520, 206, 596, 272, 9) + ' L596,276 L520,212Z" fill="#A8A29E"/><path d="' + stairs(520, 206, 596, 272, 9) + '" stroke="#78716C" stroke-width="1.5" fill="none"/>';
  s += '<path d="' + stairs(596, 276, 520, 336, 9).replace(/h-/g, 'h-') + ' L520,340 L596,282Z" fill="#A8A29E" opacity=".9"/>';
  s += '<path d="M520,336 L596,276 M596,406 L520,466 M520,336 L596,402" stroke="#78716C" stroke-width="3" fill="none"/>';
  s += '<path d="M520,192 L596,258 M596,262 L520,322 M520,322 L596,388 M596,392 L548,452" stroke="#57534E" stroke-width="1.6" fill="none" opacity=".7"/>';
  s += '<path d="M520,206 L596,272 M596,276 L520,336 M520,340 L596,404 M596,408 L548,466" stroke="#78716C" stroke-width="6" stroke-linecap="round" opacity=".55"/>';
  // espace d'attente sécurisé (2e)
  s += '<rect x="546" y="168" width="48" height="38" fill="#86EFAC" opacity=".5" rx="3"/><rect x="548" y="152" width="44" height="12" rx="2" fill="#16A34A"/><text x="570" y="161" font-size="7" fill="#fff" text-anchor="middle" font-weight="700">ATTENTE</text>';
  // mobilier
  DESKS.forEach(function (d, i) { s += desk(d[0] - 10, FLOOR[d[1]], i + 1); });
  s += plant(230, 208) + plant(495, 208) + plant(225, 468) + plant(495, 338);
  s += '<rect x="455" y="' + (FLOOR[0] - 34) + '" width="26" height="34" fill="#E5E7EB" stroke="#9CA3AF"/><rect x="458" y="' + (FLOOR[0] - 30) + '" width="20" height="5" fill="#9CA3AF"/>';   // imprimante
  // archives : rayonnages chargés
  [56, 102, 148, 194].forEach(function (x, k) {
    s += '<rect x="' + x + '" y="250" width="34" height="88" fill="#78716C"/><rect x="' + (x + 2) + '" y="252" width="30" height="86" fill="#A8A29E"/>';
    [256, 276, 296, 316].forEach(function (y, j) {
      s += '<rect x="' + (x + 2) + '" y="' + (y + 16) + '" width="30" height="3" fill="#57534E"/>';
      for (var b = 0; b < 3; b++) s += '<rect x="' + (x + 3 + b * 10) + '" y="' + (y + 2 + ((b + j + k) % 2) * 2) + '" width="9" height="' + (14 - ((b + j + k) % 2) * 2) + '" fill="' + ['#D6B370', '#C9A66B', '#E2C58E'][(b + j) % 3] + '" stroke="#A16207" stroke-width=".4"/>';
    });
  });
  // accueil : comptoir, centrale incendie, porte vitrée
  s += '<rect x="118" y="432" width="104" height="36" rx="2" fill="#475569"/><rect x="114" y="428" width="112" height="6" rx="2" fill="#334155"/><text x="170" y="455" font-size="9" fill="#CBD5E1" text-anchor="middle" font-weight="700" letter-spacing="1">ACCUEIL</text>';
  s += '<rect x="54" y="400" width="26" height="34" fill="#B91C1C" rx="2"/><rect x="57" y="404" width="20" height="10" fill="#111827"/><text x="67" y="412" font-size="5" fill="#FCA5A5" text-anchor="middle">CENTRALE</text><circle cx="61" cy="420" r="1.6" fill="#22C55E"/>';
  s += '<rect x="658" y="404" width="8" height="66" fill="#BAE6FD" opacity=".7"/><rect x="638" y="388" width="20" height="10" rx="1" fill="#16A34A"/><text x="648" y="396" font-size="6" fill="#fff" text-anchor="middle" font-weight="700">SORTIE</text>';
  s += '<rect x="666" y="398" width="36" height="5" fill="#57534E"/>';
  // étiquettes discrètes
  [['ARCHIVES', 140, TOP[1] + 12], ['BUREAUX', 380, TOP[2] + 12], ['BUREAUX', 380, TOP[1] + 12], ['BUREAUX', 140, TOP[2] + 12], ['ESCALIER', 556, TOP[2] + 12]].forEach(function (l) {
    s += '<text x="' + l[1] + '" y="' + l[2] + '" font-size="9" fill="#78716C" text-anchor="middle" font-weight="700" letter-spacing="1.5">' + l[0] + '</text>';
  });
  [['2e', TOP[2]], ['1er', TOP[1]], ['Rez', TOP[0]]].forEach(function (l) { s += '<rect x="36" y="' + (l[1] + 4) + '" width="22" height="13" rx="3" fill="#334155" opacity=".75"/><text x="47" y="' + (l[1] + 13.5) + '" font-size="8" fill="#fff" text-anchor="middle" font-weight="700">' + l[0] + '</text>'; });
  // point de rassemblement
  s += '<rect x="965" y="392" width="4" height="80" fill="#9CA3AF"/><rect x="920" y="364" width="74" height="36" rx="4" fill="#16A34A" stroke="#fff" stroke-width="1.5"/>'
    + '<g fill="#fff"><circle cx="957" cy="376" r="2.2"/><path d="M955,379 h4 v6 h-4z"/><path d="M944,382 l6,0 M948,379 l3,3 l-3,3 M970,382 l-6,0 M966,379 l-3,3 l3,3" stroke="#fff" stroke-width="1.4" fill="none"/></g>'
    + '<text x="957" y="396" font-size="6.5" fill="#fff" text-anchor="middle" font-weight="700">RASSEMBLEMENT</text>';
  return s;
}

/* =====================================================================
   ÉTAT DYNAMIQUE
   ===================================================================== */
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
    var names = ['soot', 'glow', 'door', 'fire', 'alarm', 'people', 'smoke', 'dark', 'plume', 'front'];
    svg.innerHTML = decor() + names.map(function (k) { return '<g data-layer="' + k + '"></g>'; }).join('');
    names.forEach(function (k) { layers[k] = svg.querySelector('[data-layer="' + k + '"]'); });
  }
  el.appendChild(svg);
  if (!raf) raf = requestAnimationFrame(loop);
}

function flames(cx, base, scale, n, seed) {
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
function smokeLayer(x, ty, w, thick, op) {
  // couche de fumée qui descend du plafond
  return '<g filter="url(#sc-smk)" opacity="' + Math.min(0.95, op).toFixed(2) + '" class="smoke"><rect x="' + x + '" y="' + (ty - 6) + '" width="' + w + '" height="' + (thick + 10).toFixed(0) + '" rx="12" fill="url(#sc-smoke)"/></g>';
}

function drawStatic(st, g) {
  var burning = st.feu === true || st.feu === 'propage';
  // porte coupe-feu du 1er étage
  layers.door.innerHTML = st.porte === 'calee'
    ? '<rect x="505" y="262" width="5" height="76" fill="#57534E" opacity=".4"/><path d="M506,338 L506,262 L484,270 L484,338Z" fill="#A16207" stroke="#78350F" stroke-width="1"/><rect x="487" y="292" width="4" height="10" rx="1" fill="#E5E7EB"/><path d="M478,338 l12,-6 v6z" fill="#EF4444"/>'
      + '<rect x="438" y="268" width="58" height="13" rx="6.5" fill="#FEE2E2" stroke="#DC2626"/><text x="467" y="277.5" font-size="8" fill="#B91C1C" text-anchor="middle" font-weight="700">porte calée !</text>'
    : '<rect x="503" y="262" width="9" height="76" fill="#A16207" stroke="#78350F" stroke-width="1"/><rect x="504" y="296" width="2" height="8" fill="#E5E7EB"/>';
  // suie et lueur
  var soot = '';
  if (burning || st.feu === 'eteint') soot += '<rect x="42" y="214" width="200" height="122" fill="#1C1917" opacity="' + Math.min(.45, g / 220).toFixed(2) + '"/>';
  if (st.feu === 'propage' || g >= 80) soot += '<rect x="247" y="214" width="263" height="70" fill="#1C1917" opacity="' + Math.min(.35, g / 300).toFixed(2) + '"/>';
  layers.soot.innerHTML = soot;
  var glow = '';
  if (st.feu === 'couve') glow += '<ellipse cx="190" cy="326" rx="40" ry="16" fill="url(#sc-glow)" class="glow"/>';
  if (burning) {
    glow += '<ellipse cx="160" cy="300" rx="' + (90 + g) + '" ry="' + (50 + g * 0.5) + '" fill="url(#sc-glow)" class="glow"/>';
    if (st.feu === 'propage' || g >= 80) glow += '<ellipse cx="380" cy="300" rx="' + (70 + g * 0.6) + '" ry="55" fill="url(#sc-glow)" class="glow"/>';
    if (g >= 90) glow += '<ellipse cx="150" cy="170" rx="90" ry="45" fill="url(#sc-glow)" class="glow"/>';
  }
  layers.glow.innerHTML = glow;
  // flammes
  var f = '', fs = 0.6 + g / 100 * 1.15;
  if (burning) {
    f += flames(150, 338, fs, 6, 1);
    if (st.feu === 'propage' || g >= 80) { f += flames(330, 338, fs * 0.8, 5, 2); f += flames(455, 338, fs * 0.55, 3, 3); }
    if (g >= 90) f += flames(140, 208, fs * 0.6, 4, 4);
    if (g >= 60) f += '<rect x="60" y="232" width="40" height="42" fill="#FB923C" opacity=".55" class="glow"/>';
  }
  if (st.feu === 'eteint') f += '<ellipse cx="160" cy="336" rx="70" ry="5" fill="#1C1917" opacity=".7"/><g opacity=".55"><path class="wisp" d="M140,320 q8,-10 0,-20 q-8,-10 0,-20" stroke="#9CA3AF" stroke-width="4" fill="none"/><path class="wisp" style="animation-delay:-1s" d="M180,318 q8,-10 0,-20 q-8,-10 0,-20" stroke="#9CA3AF" stroke-width="4" fill="none"/></g>';
  layers.fire.innerHTML = f;
  // fumée : couche sous plafond dont l'épaisseur dépend de la gravité
  var k = 0.55 + g / 220, th = 18 + g * 0.75, sm = '';
  if (st.fumee === 'leger') sm += smokeLayer(46, TOP[1], 190, 16, 0.35);
  if (st.fumee === 'local' || st.fumee === 'couloir' || st.fumee === 'etage') sm += smokeLayer(44, TOP[1], 200, th, k);
  if (st.fumee === 'couloir' || st.fumee === 'etage') sm += smokeLayer(246, TOP[1], st.porte === 'calee' ? 354 : 262, th * 0.8, k * 0.9);
  if (st.fumee === 'etage') { sm += smokeLayer(512, TOP[2], 88, 260, k * 0.75); sm += smokeLayer(246, TOP[2], 354, th * 0.6, k * 0.75); sm += smokeLayer(44, TOP[2], 200, th * 0.45, k * 0.6); }
  layers.smoke.innerHTML = sm;
  // panache au-dessus du toit
  var pl = '';
  if (burning && g >= 45) {
    for (var i = 0; i < 7; i++) pl += '<circle class="puff" cx="' + (300 + (i % 3) * 22) + '" cy="60" r="' + (16 + i * 2) + '" fill="#374151" opacity=".7" style="animation-delay:-' + (i * 0.9).toFixed(1) + 's"/>';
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
  // alarme : flashs à chaque étage
  var a = '';
  if (st.alarme) {
    var col = st.alarme === 'gen' ? '#EF4444' : '#F59E0B';
    (st.alarme === 'gen' ? [2, 1, 0] : [1]).forEach(function (fl) {
      var y = TOP[fl] + 34;
      a += '<rect x="463" y="' + (y - 6) + '" width="12" height="12" rx="2" fill="#7F1D1D"/><circle cx="469" cy="' + y + '" r="4.5" fill="' + col + '" class="blink"/><circle cx="469" cy="' + y + '" r="14" fill="none" stroke="' + col + '" stroke-width="2" class="ring"/>';
    });
    a += '<circle cx="74" cy="420" r="2.2" fill="' + col + '" class="blink"/>';
  }
  layers.alarm.innerHTML = a;
  // avant-plan : camion, comptage
  var fr = '<g class="truck" style="transform:translateX(' + (st.pompiers ? 0 : 460) + 'px)"><g transform="translate(676,500) scale(.8) translate(-672,-500)">'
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
function ent(id, html, x, y, sc) {
  var e = ents[id];
  if (!e) {
    var g = document.createElementNS(NS, 'g');
    g.innerHTML = '<ellipse cx="0" cy="0.5" rx="' + (11 * (sc || 1)).toFixed(1) + '" ry="2.6" fill="#000" opacity=".2"/><g class="flip"><g class="bob"></g></g><g class="lab"></g>';
    layers.people.appendChild(g);
    e = ents[id] = { g: g, x: x, y: y, q: [], tx: x, ty: y, html: null, delay: 0, speed: 120 };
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
function slot(base, i, n) { var spread = n > 3 ? 34 : 42; return [base[0] + (i - (n - 1) / 2) * spread, base[1]]; }
function assembly(i) { return [852 + (i % 6) * 20, i < 6 ? 470 : 480]; }

var first = true;
function update(v) {
  if (!svg) return;
  var st = v.scene || {}, g = v.gravite || 0, instant = first; first = false;
  drawStatic(st, g);
  Object.keys(ents).forEach(function (k) { ents[k].seen = false; });
  var evac = st.evac || 'aucune';
  DESKS.forEach(function (d, i) {
    var sc = 0.95;
    var e = ent('w' + i, figure({ seed: 'w' + i + 'x', scale: sc, mood: g > 60 && evac !== 'total' ? 'ko' : null }), d[0], FLOOR[d[1]], sc);
    var out = evac === 'total' || (evac === 'partiel' && (i % 2 === 0 || d[1] === 1));
    goTo(e, out ? assembly(i) : [d[0], FLOOR[d[1]]], i * 260, instant);
  });
  var pm = ent('pmr', figure({ seed: 'pmr-z', pose: 'fauteuil', scale: 0.95 }), 232, 208, 0.95);
  pm.speed = 70;
  goTo(pm, st.pmr === 'refuge' ? [570, 206] : st.pmr === 'sortie' ? [990, 492] : [232, 208], 800, instant);
  if (st.victime) { var vi = ent('vic', figure({ seed: 'vic', pose: 'assis', scale: 0.95, mood: 'ko' }) + '<g class="cough"><circle cx="17" cy="-30" r="2.5" fill="#CBD5E1"/><circle cx="22" cy="-34" r="1.8" fill="#CBD5E1"/></g>', 975, 502, 0.9); goTo(vi, [975, 502], 0, true); }
  if (st.pompiers) {
    [0, 1].forEach(function (i) { var p = ent('pomp' + i, figure({ seed: 'pomp' + i, vest: '#1E3A5F', role: 'pompier', stripe: true, scale: 1.1 }), 860 + i * 30, 496, 1.1); goTo(p, [700 - i * 24, 470], 1600 + i * 400, false); });
  }
  var byPos = {};
  (v.players || []).forEach(function (p) { var pos = (st.avatars || {})[p.role] || 'accueil'; (byPos[pos] = byPos[pos] || []).push(p); });
  Object.keys(byPos).forEach(function (pos) {
    var list = byPos[pos], base = POS[pos] || POS.accueil;
    list.forEach(function (p, i) {
      var sc = 1.25, html = figure({ seed: p.name, vest: p.couleur, role: p.role, mood: p.mood, stripe: true, scale: sc });
      var e = ent('p:' + p.pid, html, base[0], base[1], sc);
      e.speed = 150;
      e.g.classList.toggle('fail', !!p.fail);
      e.g.classList.toggle('win', !!p.win);
      var lab = e.g.querySelector('.lab'), nm = String(p.name).slice(0, 9), w = nm.length * 6.6 + 14;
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

window.SLCI_SCENE = { mount: mount, update: update, avatar: avatar, reset: function () { first = true; } };
})();
