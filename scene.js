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
  var r = hash(o.seed), skin = SKIN[r % 5], hair = o.old ? ['#E5E7EB', '#D1D5DB', '#F3F4F6'][r % 3] : HAIR[(r >> 3) % 5], style = (r >> 6) % 3;
  var v = o.gown ? '#BFDBFE' : o.vest || SHIRT[r % SHIRT.length], pants = o.gown ? '#BFDBFE' : PANTS[(r >> 4) % 5];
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
  else if (o.role === 'tech') acc = helmet('#F97316', '#9A3412') + '<g transform="translate(14,-24) rotate(-35)"><rect x="-1.2" y="-9" width="2.4" height="12" rx="1" fill="#6B7280"/><path d="M-3.5,-9 a3.5,3.5 0 1 1 7,0 l-1.6,0 l0,-2 l-3.8,0 l0,2z" fill="#6B7280"/></g>';
  else if (o.role === 'pompier') acc = helmet('#FACC15', '#A16207') + '<rect x="-12.5" y="-33" width="5" height="15" rx="2" fill="#9CA3AF" stroke="#4B5563" stroke-width=".6"/>';
  var stripe = o.stripe ? '<rect x="-9.5" y="-22.5" width="19" height="2.6" fill="#F8FAFC" opacity=".9"/><rect x="-9.5" y="-19" width="19" height="1.3" fill="#FDE047" opacity=".75"/>' : '';
  var body;
  if (o.pose === 'fauteuil') {
    body = '<circle cx="-2" cy="-9" r="8.5" fill="none" stroke="#334155" stroke-width="2.6"/><circle cx="-2" cy="-9" r="1.4" fill="#334155"/><circle cx="9" cy="-2.5" r="2.4" fill="#334155"/>'
      + '<path d="M-9,-17 h14 v-15" stroke="#334155" stroke-width="2" fill="none"/>'
      + '<rect x="-5" y="-20" width="15" height="5" rx="2.5" fill="' + pants + '"/><rect x="7" y="-20" width="4.5" height="13" rx="2" fill="' + pants + '"/><rect x="7" y="-8" width="7" height="3" rx="1.5" fill="#111827"/>'
      + '<rect x="-8" y="-37" width="14" height="19" rx="6" fill="' + v + '"/><rect x="2" y="-36" width="4" height="17" rx="2" fill="#000" opacity=".12"/>'
      + '<g transform="translate(-1,5)">' + head + '</g>';
  } else if (o.pose === 'lit') {
    var hd = '<circle cx="-15" cy="-27" r="5" fill="' + skin + '"/><path d="M-20.2,-27.5 a5.2,5.2 0 0 1 9,-3.2 q-3,0 -5,3z" fill="' + hair + '"/>';
    return '<g transform="scale(' + (o.scale || 1) + ')"><rect x="-27" y="-32" width="4" height="28" rx="1" fill="#94A3B8"/><rect x="23" y="-24" width="3" height="20" rx="1" fill="#94A3B8"/>'
      + '<rect x="-24" y="-16" width="48" height="5" rx="1" fill="#94A3B8"/><rect x="-21" y="-11" width="3" height="8" fill="#64748B"/><rect x="18" y="-11" width="3" height="8" fill="#64748B"/>'
      + '<circle cx="-19.5" cy="-2" r="2.2" fill="#334155"/><circle cx="19.5" cy="-2" r="2.2" fill="#334155"/>'
      + '<rect x="-23" y="-21" width="46" height="5" rx="2" fill="#F8FAFC"/><ellipse cx="-16" cy="-22.5" rx="6.5" ry="3" fill="#fff" stroke="#E5E7EB" stroke-width=".5"/>'
      + hd + '<rect x="-10" y="-26" width="32" height="7" rx="3" fill="' + (o.gown ? '#93C5FD' : '#C4B5FD') + '"/>' + (o.mood === 'ko' ? '<text x="-6" y="-34" font-size="8" fill="#DC2626" font-weight="800">!</text>' : '') + '</g>';
  } else if (o.pose === 'chaise') {
    body = '<rect x="-11" y="-30" width="3" height="16" fill="#475569"/><rect x="-11" y="-15" width="18" height="3" fill="#475569"/><rect x="-10" y="-12" width="2" height="12" fill="#475569"/><rect x="4" y="-12" width="2" height="12" fill="#475569"/>'
      + '<rect x="-5" y="-20" width="16" height="5.5" rx="2.5" fill="' + pants + '"/><rect x="7" y="-17" width="5" height="15" rx="2" fill="' + pants + '"/><rect x="6.5" y="-3" width="8" height="3" rx="1.4" fill="#111827"/>'
      + '<rect x="-8" y="-38" width="16" height="20" rx="6" fill="' + v + '"/><rect x="2" y="-37" width="5" height="18" rx="2.5" fill="#000" opacity=".12"/>'
      + '<g transform="translate(0,-3)">' + head + '</g>';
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

/* ---------- éléments de mobilier supplémentaires ---------- */
function centrale(x) { return '<rect x="' + x + '" y="400" width="26" height="34" fill="#B91C1C" rx="2"/><rect x="' + (x + 3) + '" y="404" width="20" height="10" fill="#111827"/><text x="' + (x + 13) + '" y="412" font-size="5" fill="#FCA5A5" text-anchor="middle">CENTRALE</text><circle cx="' + (x + 7) + '" cy="420" r="1.6" fill="#22C55E"/>'; }
function counter(x1, x2, fy, label, col) { return '<rect x="' + x1 + '" y="' + (fy - 36) + '" width="' + (x2 - x1) + '" height="36" rx="2" fill="' + (col || '#475569') + '"/><rect x="' + (x1 - 4) + '" y="' + (fy - 40) + '" width="' + (x2 - x1 + 8) + '" height="6" rx="2" fill="#334155"/>' + (label ? '<text x="' + ((x1 + x2) / 2) + '" y="' + (fy - 13) + '" font-size="9" fill="#CBD5E1" text-anchor="middle" font-weight="700" letter-spacing="1">' + label + '</text>' : ''); }
function partition(x, f) { var ty = TOP[f]; return '<rect x="' + x + '" y="' + ty + '" width="5" height="44" fill="#D6D3D1"/><path d="M' + (x + 5) + ',' + (ty + 44) + ' l14,6 v72 l-14,-2z" fill="#B45309" opacity=".7"/>'; }
function cfDoor(x, f, label) { var ty = TOP[f]; return '<rect x="' + (x - 3) + '" y="' + ty + '" width="8" height="48" fill="#A8A29E"/><path d="M' + (x - 2) + ',' + (ty + 48) + ' l-20,8 v66 l20,0z" fill="#A16207" opacity=".85"/><rect x="' + (x - 6) + '" y="' + (ty + 50) + '" width="5" height="5" fill="#6B7280"/>' + (label ? '<text x="' + x + '" y="' + (ty + 46) + '" font-size="6.5" fill="#78716C" text-anchor="middle">' + label + '</text>' : ''); }
function table(x, fy) { return '<rect x="' + (x - 22) + '" y="' + (fy - 20) + '" width="44" height="4" fill="#A16207"/><rect x="' + (x - 2) + '" y="' + (fy - 16) + '" width="4" height="16" fill="#78350F"/><rect x="' + (x - 10) + '" y="' + (fy - 2) + '" width="20" height="2" fill="#78350F"/>'; }
function chair(x, fy) { return '<rect x="' + (x - 7) + '" y="' + (fy - 14) + '" width="14" height="3" fill="#475569"/><rect x="' + (x - 6) + '" y="' + (fy - 11) + '" width="2" height="11" fill="#475569"/><rect x="' + (x + 4) + '" y="' + (fy - 11) + '" width="2" height="11" fill="#475569"/><rect x="' + (x - 7) + '" y="' + (fy - 28) + '" width="3" height="16" fill="#475569"/>'; }
function nightstand(x, fy) { return '<rect x="' + x + '" y="' + (fy - 18) + '" width="14" height="18" fill="#D6B370" stroke="#A16207" stroke-width=".6"/><rect x="' + (x + 2) + '" y="' + (fy - 30) + '" width="10" height="12" fill="#FDE68A" opacity=".8"/>'; }
function roomLabel(t, x, f) { return '<text x="' + x + '" y="' + (TOP[f] + 12) + '" font-size="9" fill="#78716C" text-anchor="middle" font-weight="700" letter-spacing="1.5">' + t + '</text>'; }
function offices(list) { return list.map(function (p, i) { return desk(p.x - 10, FLOOR[p.f], i + 1); }).join(''); }

/* ---------- décors ---------- */
var DECORS = {
  bureaux: {
    nom: 'Bâtiment de bureaux R+2', fire: { x: 150, f: 1 }, porteX: 506, gaz: { x: 470, f: 0 },
    pmr: { x: 232, f: 2 },
    people: [[90, 2], [150, 2], [205, 2], [300, 2], [370, 2], [440, 2], [300, 1], [370, 1], [440, 1], [262, 0], [335, 0], [420, 0]].map(function (d) { return { x: d[0], f: d[1], desk: true }; }),
    pos: {},
    furnish: function (D) {
      var s = offices(D.people) + plant(230, 208) + plant(495, 208) + plant(225, 468) + plant(495, 338);
      s += '<rect x="452" y="' + (FLOOR[0] - 70) + '" width="40" height="70" fill="#9CA3AF" stroke="#6B7280"/><rect x="456" y="' + (FLOOR[0] - 66) + '" width="32" height="62" fill="#D1D5DB"/><circle cx="484" cy="' + (FLOOR[0] - 34) + '" r="2" fill="#374151"/>'
        + '<path d="M466,' + (FLOOR[0] - 60) + ' l6,-10 l6,10z" fill="#FACC15" stroke="#000" stroke-width=".6"/><text x="472" y="' + (FLOOR[0] - 61.5) + '" font-size="6" text-anchor="middle" font-weight="800">!</text><text x="472" y="' + (FLOOR[0] - 44) + '" font-size="5.5" fill="#374151" text-anchor="middle" font-weight="700">CHAUFFERIE</text>';
      [56, 102, 148, 194].forEach(function (x, k) {
        s += '<rect x="' + x + '" y="250" width="34" height="88" fill="#78716C"/><rect x="' + (x + 2) + '" y="252" width="30" height="86" fill="#A8A29E"/>';
        [256, 276, 296, 316].forEach(function (y, j) {
          s += '<rect x="' + (x + 2) + '" y="' + (y + 16) + '" width="30" height="3" fill="#57534E"/>';
          for (var b = 0; b < 3; b++) s += '<rect x="' + (x + 3 + b * 10) + '" y="' + (y + 2 + ((b + j + k) % 2) * 2) + '" width="9" height="' + (14 - ((b + j + k) % 2) * 2) + '" fill="' + ['#D6B370', '#C9A66B', '#E2C58E'][(b + j) % 3] + '" stroke="#A16207" stroke-width=".4"/>';
        });
      });
      s += counter(118, 222, 468, 'ACCUEIL') + centrale(54);
      return s + roomLabel('ARCHIVES', 140, 1) + roomLabel('BUREAUX', 380, 2) + roomLabel('BUREAUX', 380, 1) + roomLabel('BUREAUX', 140, 2) + roomLabel('ESCALIER', 556, 2);
    }
  },
  cuisine: {
    nom: "Restaurant d'entreprise", fire: { x: 150, f: 0 }, porteX: 506,
    propage: [[205, 1, 0.55], [205, 2, 0.45], [300, 0, 0.7]],
    people: [{ x: 95, f: 0, vest: '#F8FAFC' }, { x: 190, f: 0, vest: '#F8FAFC' },
      { x: 270, f: 0, pose: 'chaise' }, { x: 300, f: 0, pose: 'chaise' }, { x: 340, f: 0, pose: 'chaise' }, { x: 370, f: 0, pose: 'chaise' }, { x: 410, f: 0, pose: 'chaise' }, { x: 440, f: 0, pose: 'chaise' },
      { x: 300, f: 1, desk: true }, { x: 370, f: 1, desk: true }, { x: 440, f: 1, desk: true }, { x: 90, f: 2, desk: true }, { x: 300, f: 2, desk: true }, { x: 400, f: 2, desk: true }],
    pos: { accueil: [478, 468], tableau: [478, 468], cuisine: [110, 468] },
    furnish: function (D) {
      var s = offices(D.people.filter(function (p) { return p.desk; })) + plant(495, 208) + plant(495, 338);
      // cuisine
      s += '<rect x="48" y="428" width="190" height="40" fill="#CBD5E1" stroke="#94A3B8"/><path d="M80,432 v32 M112,432 v32 M175,432 v32 M207,432 v32" stroke="#94A3B8"/>'
        + '<rect x="56" y="420" width="50" height="8" fill="#334155"/><rect x="62" y="408" width="16" height="12" rx="2" fill="#6B7280"/><rect x="84" y="410" width="18" height="10" rx="2" fill="#9CA3AF"/>'
        + '<rect x="128" y="410" width="40" height="18" fill="#9CA3AF" stroke="#4B5563"/><rect x="132" y="412" width="32" height="7" fill="#EAB308"/><path d="M140,410 v-8 h16 v8" stroke="#374151" stroke-width="1.5" fill="none"/><text x="148" y="426" font-size="5.5" fill="#1F2937" text-anchor="middle" font-weight="700">FRITEUSE</text>'
        + '<path d="M52,352 h180 l-16,22 h-148z" fill="#9CA3AF" stroke="#6B7280"/><rect x="197" y="66" width="16" height="286" fill="#A8A29E" stroke="#78716C" stroke-width=".8"/><text x="205" y="300" font-size="6" fill="#57534E" text-anchor="middle" transform="rotate(-90 205 300)">GAINE D\'EXTRACTION</text>'
        + '<rect x="220" y="392" width="16" height="20" fill="#DC2626"/><text x="228" y="404" font-size="4.5" fill="#fff" text-anchor="middle" font-weight="700">COUV.</text>'
        + '<rect x="224" y="420" width="8" height="15" rx="3" fill="#DC2626"/><rect x="224" y="425" width="8" height="3" fill="#FACC15"/><text x="228" y="444" font-size="5" text-anchor="middle" font-weight="800" fill="#1F2937">F</text>';
      // restaurant
      [285, 355, 425].forEach(function (x) { s += table(x, 468); });
      s += '<rect x="462" y="430" width="44" height="38" fill="#64748B"/><rect x="458" y="426" width="52" height="5" fill="#334155"/><text x="484" y="452" font-size="6" fill="#E2E8F0" text-anchor="middle" font-weight="700">CAISSE</text>';
      s += '<rect x="465" y="394" width="26" height="30" fill="#B91C1C" rx="2"/><rect x="468" y="398" width="20" height="9" fill="#111827"/><text x="478" y="405" font-size="5" fill="#FCA5A5" text-anchor="middle">CENTRALE</text>';
      return s + roomLabel('CUISINE', 140, 0) + roomLabel('RESTAURANT', 380, 0) + roomLabel('BUREAUX', 380, 1) + roomLabel('BUREAUX', 380, 2) + roomLabel('BUREAUX', 110, 1) + roomLabel('BUREAUX', 110, 2) + roomLabel('ESCALIER', 556, 2);
    }
  },
  entrepot: {
    nom: 'Bâtiment logistique', fire: { x: 95, f: 0 }, porteX: 506, exutoires: true,
    propage: [[200, 0, 0.9], [330, 0, 0.9], [450, 0, 0.75]],
    people: [{ x: 120, f: 0, vest: '#F97316', stripe: true }, { x: 290, f: 0, vest: '#F97316', stripe: true }, { x: 365, f: 0, vest: '#F97316', stripe: true }, { x: 440, f: 0, vest: '#F97316', stripe: true },
      { x: 110, f: 1, vest: '#1E40AF' }, { x: 300, f: 1, vest: '#1E40AF' }, { x: 410, f: 1, vest: '#1E40AF' },
      { x: 90, f: 2, desk: true }, { x: 160, f: 2, desk: true }, { x: 330, f: 2 }],
    pos: { accueil: [445, 468], tableau: [478, 468], quai: [600, 468] },
    furnish: function (D) {
      var s = offices(D.people.filter(function (p) { return p.desk; }));
      // zone de charge
      [52, 76, 100].forEach(function (x) { s += '<rect x="' + x + '" y="392" width="18" height="30" rx="2" fill="#475569"/><circle cx="' + (x + 5) + '" cy="398" r="1.8" fill="#22C55E"/><circle cx="' + (x + 12) + '" cy="398" r="1.8" fill="#F59E0B"/><path d="M' + (x + 9) + ',422 q4,24 20,40" stroke="#111827" stroke-width="1.6" fill="none"/>'; });
      s += '<rect x="62" y="448" width="54" height="20" rx="2" fill="#57534E"/><rect x="66" y="451" width="10" height="14" fill="#9CA3AF"/><rect x="80" y="451" width="10" height="14" fill="#9CA3AF"/><rect x="94" y="451" width="10" height="14" fill="#9CA3AF"/><text x="89" y="446" font-size="5.5" fill="#374151" text-anchor="middle" font-weight="700">BATTERIES</text>';
      s += '<g><rect x="150" y="438" width="42" height="22" rx="3" fill="#FACC15" stroke="#A16207"/><rect x="156" y="420" width="22" height="18" fill="none" stroke="#1F2937" stroke-width="2"/><rect x="192" y="400" width="5" height="62" fill="#374151"/><rect x="197" y="458" width="26" height="3" fill="#374151"/><circle cx="160" cy="463" r="6" fill="#111827"/><circle cx="185" cy="463" r="6" fill="#111827"/></g>';
      s += '<rect x="214" y="414" width="24" height="54" fill="none" stroke="#9CA3AF" stroke-width="1.5"/><path d="M214,428 h24 M214,442 h24 M214,456 h24" stroke="#9CA3AF"/>' + [218, 226].map(function (x) { return '<rect x="' + x + '" y="430" width="7" height="34" rx="3" fill="#E5E7EB" stroke="#6B7280"/>'; }).join('') + '<text x="226" y="410" font-size="5.5" fill="#374151" text-anchor="middle" font-weight="700">GPL</text>';
      // rayonnages
      [262, 342, 422].forEach(function (x) {
        s += '<rect x="' + x + '" y="348" width="4" height="120" fill="#EA580C"/><rect x="' + (x + 76) + '" y="348" width="4" height="120" fill="#EA580C"/>';
        [372, 410, 448].forEach(function (y) {
          s += '<rect x="' + x + '" y="' + y + '" width="80" height="4" fill="#1D4ED8"/>';
          s += '<rect x="' + (x + 6) + '" y="' + (y - 3) + '" width="30" height="3" fill="#A16207"/><rect x="' + (x + 44) + '" y="' + (y - 3) + '" width="30" height="3" fill="#A16207"/>';
          s += '<rect x="' + (x + 8) + '" y="' + (y - 22) + '" width="26" height="19" fill="#D6B370" stroke="#A16207" stroke-width=".5"/><rect x="' + (x + 46) + '" y="' + (y - 18) + '" width="26" height="15" fill="#C9A66B" stroke="#A16207" stroke-width=".5"/>';
        });
      });
      // atelier
      s += '<rect x="70" y="300" width="30" height="38" fill="#475569"/><rect x="80" y="258" width="8" height="42" fill="#6B7280"/><rect x="72" y="256" width="34" height="10" fill="#374151"/>'
        + '<rect x="150" y="312" width="40" height="26" rx="4" fill="#2563EB"/><circle cx="160" cy="336" r="3" fill="#111827"/><circle cx="182" cy="336" r="3" fill="#111827"/>'
        + [280, 390].map(function (x) { return '<rect x="' + x + '" y="310" width="60" height="5" fill="#78716C"/><rect x="' + (x + 4) + '" y="315" width="4" height="23" fill="#57534E"/><rect x="' + (x + 52) + '" y="315" width="4" height="23" fill="#57534E"/><rect x="' + (x + 10) + '" y="300" width="12" height="10" fill="#374151"/><rect x="' + x + '" y="272" width="60" height="22" fill="#E7E5E4" stroke="#A8A29E"/>'; }).join('');
      // vestiaires
      for (var i = 0; i < 8; i++) s += '<rect x="' + (262 + i * 28) + '" y="138" width="26" height="70" fill="#94A3B8" stroke="#64748B"/><rect x="' + (266 + i * 28) + '" y="146" width="10" height="3" fill="#475569"/>';
      s += centrale(470 - 20).replace('y="400"', 'y="396"');
      return s + roomLabel('ZONE DE CHARGE', 140, 0) + roomLabel('STOCKAGE', 380, 0) + roomLabel('ATELIER', 140, 1) + roomLabel('ATELIER', 380, 1) + roomLabel('BUREAUX', 140, 2) + roomLabel('VESTIAIRES', 380, 2) + roomLabel('ESCALIER', 556, 2);
    }
  },
  mrs: {
    nom: 'Maison de repos (nuit)', night: true, fire: { x: 72, f: 1 }, porteX: 300, compDoors: [[300, 2]], hFloor: 1,
    compSlots: [330, 372, 414],
    propage: [[205, 1, 0.8]],
    people: [{ x: 120, f: 1, pose: 'lit', old: true }, { x: 235, f: 1, pose: 'lit', old: true }, { x: 455, f: 1, pose: 'lit', old: true },
      { x: 120, f: 2, pose: 'lit', old: true }, { x: 235, f: 2, pose: 'lit', old: true }, { x: 455, f: 2, pose: 'lit', old: true },
      { x: 350, f: 1, pose: 'fauteuil', old: true }],
    pos: { accueil: [150, 468], tableau: [70, 468], couloir: [265, 338], compartiment: [380, 338], etage2: [240, 208], poste: [150, 468] },
    furnish: function () {
      var s = counter(100, 210, 468, 'POSTE DE NUIT') + centrale(54);
      [310, 400].forEach(function (x) { s += table(x, 468) + chair(x - 26, 468) + chair(x + 28, 468); });
      [1, 2].forEach(function (f) {
        s += partition(150, f) + partition(400, f);
        s += nightstand(160, FLOOR[f]) + nightstand(410, FLOOR[f]) + nightstand(52, FLOOR[f]);
        s += roomLabel('CH. ' + f + '01', 96, f) + roomLabel('CH. ' + f + '02', 225, f) + roomLabel('SALON', 350, f) + roomLabel('CH. ' + f + '04', 455, f);
      });
      s += '<rect x="60" y="300" width="30" height="20" rx="5" fill="#9D174D"/><rect x="56" y="300" width="6" height="32" rx="3" fill="#831843"/><rect x="88" y="300" width="6" height="32" rx="3" fill="#831843"/><rect x="60" y="320" width="30" height="10" fill="#831843"/>';
      s += cfDoor(300, 2, 'C.F.');
      return s + roomLabel('ACCUEIL', 155, 0) + roomLabel('RÉFECTOIRE', 360, 0) + roomLabel('ESCALIER', 556, 2);
    }
  },
  labo: {
    nom: 'Hôpital : laboratoire et hospitalisation', fire: { x: 95, f: 1 }, fireScale: 0.75, porteX: 506, compDoors: [[300, 2]], hFloor: 2,
    compSlots: [330, 372, 414],
    propage: [[180, 1, 0.8], [330, 1, 0.7]],
    people: [{ x: 160, f: 0 }, { x: 290, f: 0, pose: 'chaise' }, { x: 340, f: 0, pose: 'chaise' }, { x: 390, f: 0, pose: 'chaise' },
      { x: 170, f: 1, vest: '#F8FAFC' }, { x: 300, f: 1, vest: '#F8FAFC' }, { x: 380, f: 1, vest: '#F8FAFC' }, { x: 460, f: 1, vest: '#F8FAFC' },
      { x: 120, f: 2, pose: 'lit', gown: true }, { x: 235, f: 2, pose: 'lit', gown: true }, { x: 455, f: 2, pose: 'lit', gown: true }],
    pos: { accueil: [130, 468], tableau: [70, 468], labo: [150, 338], couloir: [400, 338], etage2: [265, 208], compartiment: [380, 208], hospitalisation: [265, 208] },
    furnish: function () {
      var s = counter(90, 200, 468, 'ACCUEIL') + centrale(54);
      [290, 340, 390].forEach(function (x) { s += chair(x - 8, 468); });
      s += roomLabel("SALLE D'ATTENTE", 350, 0);
      // laboratoire
      s += '<rect x="52" y="250" width="86" height="88" fill="#CBD5E1" stroke="#64748B"/><rect x="58" y="262" width="74" height="46" fill="#E0F2FE" stroke="#94A3B8"/><rect x="58" y="262" width="74" height="16" fill="#BAE6FD" opacity=".8"/>'
        + '<rect x="70" y="292" width="5" height="14" fill="#A78BFA"/><rect x="80" y="288" width="6" height="18" fill="#FCD34D"/><rect x="110" y="294" width="5" height="12" fill="#86EFAC"/><text x="95" y="258" font-size="6" fill="#334155" text-anchor="middle" font-weight="700">SORBONNE</text>';
      s += '<rect x="146" y="272" width="36" height="66" fill="#FACC15" stroke="#A16207"/><path d="M164,282 l7,12 h-14z" fill="#DC2626"/><text x="164" y="292" font-size="6" fill="#fff" text-anchor="middle" font-weight="800">!</text><text x="164" y="306" font-size="5" fill="#713F12" text-anchor="middle" font-weight="700">INFLAMMABLES</text>';
      [200, 212, 224].forEach(function (x, i) { s += '<rect x="' + x + '" y="290" width="9" height="48" rx="4" fill="' + ['#9CA3AF', '#3B82F6', '#22C55E'][i] + '" stroke="#374151" stroke-width=".6"/><rect x="' + (x + 2) + '" y="284" width="5" height="6" fill="#374151"/>'; });
      s += '<path d="M198,310 h36" stroke="#111827" stroke-width="1.4"/><text x="216" y="278" font-size="5.5" fill="#374151" text-anchor="middle" font-weight="700">GAZ</text>';
      s += '<rect x="262" y="306" width="240" height="6" fill="#E5E7EB" stroke="#94A3B8"/><rect x="262" y="312" width="240" height="26" fill="#CBD5E1"/>';
      [280, 340, 410, 470].forEach(function (x, i) { s += '<rect x="' + (x - 14) + '" y="' + (282 - (i % 2) * 6) + '" width="28" height="' + (24 + (i % 2) * 6) + '" rx="2" fill="#F8FAFC" stroke="#94A3B8"/><rect x="' + (x - 9) + '" y="' + (287 - (i % 2) * 6) + '" width="12" height="8" fill="#0EA5E9" opacity=".7"/>'; });
      // hospitalisation
      s += partition(150, 2) + partition(400, 2) + cfDoor(300, 2, 'C.F.') + nightstand(160, 208) + nightstand(410, 208) + nightstand(52, 208);
      s += '<rect x="330" y="176" width="44" height="32" fill="#E0F2FE" stroke="#94A3B8"/><text x="352" y="196" font-size="6" fill="#0369A1" text-anchor="middle" font-weight="700">INFIRMERIE</text>';
      return s + roomLabel('LABORATOIRE', 300, 1) + roomLabel('CH. 201', 96, 2) + roomLabel('CH. 202', 225, 2) + roomLabel('CH. 204', 455, 2) + roomLabel('ACCUEIL', 145, 0) + roomLabel('ESCALIER', 556, 2);
    }
  }
};
var D = DECORS.bureaux, curDecor = 'bureaux';

function decor() {
  var night = !!D.night;
  var s = '<defs>'
    + '<linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">' + (night ? '<stop offset="0" stop-color="#020617"/><stop offset=".7" stop-color="#0F1E3D"/><stop offset="1" stop-color="#1E2F55"/>' : '<stop offset="0" stop-color="#5FA8E8"/><stop offset=".7" stop-color="#B9DDF7"/><stop offset="1" stop-color="#E3F1FB"/>') + '</linearGradient>'
    + '<linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (night ? '#E8E0CF' : '#FBF8F2') + '"/><stop offset="1" stop-color="' + (night ? '#CFC6B4' : '#E9E2D5') + '"/></linearGradient>'
    + '<linearGradient id="sc-stairwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7E5E4"/><stop offset="1" stop-color="#D6D3D1"/></linearGradient>'
    + '<linearGradient id="sc-win" x1="0" y1="0" x2="0" y2="1">' + (night ? '<stop offset="0" stop-color="#0B1430"/><stop offset="1" stop-color="#1E2F55"/>' : '<stop offset="0" stop-color="#93C5FD"/><stop offset="1" stop-color="#DBEAFE"/>') + '</linearGradient>'
    + '<linearGradient id="sc-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FEF9C3" stop-opacity="' + (night ? '.35' : '.55') + '"/><stop offset="1" stop-color="#FEF9C3" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="sc-slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8A29E"/><stop offset="1" stop-color="#78716C"/></linearGradient>'
    + '<linearGradient id="sc-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#B91C1C"/><stop offset=".3" stop-color="#EA580C"/><stop offset=".65" stop-color="#F59E0B"/><stop offset="1" stop-color="#FEF08A" stop-opacity=".9"/></linearGradient>'
    + '<linearGradient id="sc-flame2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F97316"/><stop offset=".6" stop-color="#FDE047"/><stop offset="1" stop-color="#FFFBEB"/></linearGradient>'
    + '<linearGradient id="sc-smoke" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2937"/><stop offset=".7" stop-color="#4B5563"/><stop offset="1" stop-color="#6B7280" stop-opacity="0"/></linearGradient>'
    + '<radialGradient id="sc-glow"><stop offset="0" stop-color="#FF7A1A" stop-opacity=".75"/><stop offset=".5" stop-color="#F97316" stop-opacity=".3"/><stop offset="1" stop-color="#F97316" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="sc-blue"><stop offset="0" stop-color="#60A5FA" stop-opacity=".9"/><stop offset="1" stop-color="#3B82F6" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="sc-emerg"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="sc-gas"><stop offset="0" stop-color="#D9F99D" stop-opacity=".75"/><stop offset="1" stop-color="#A3E635" stop-opacity="0"/></radialGradient>'
    + '<filter id="sc-fire" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".035 .09" numOctaves="2" seed="3" result="n"><animate attributeName="baseFrequency" values=".035 .09;.04 .12;.035 .09" dur="1.6s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>'
    + '<filter id="sc-smk" x="-20%" y="-40%" width="140%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="8" result="n"><animate attributeName="baseFrequency" values=".012 .03;.016 .036;.012 .03" dur="9s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="38" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="5"/></filter>'
    + '<filter id="sc-soft"><feGaussianBlur stdDeviation="2"/></filter>'
    + '</defs>';
  s += '<rect width="' + W + '" height="' + H + '" fill="url(#sc-sky)"/>';
  if (night) {
    for (var i = 0; i < 40; i++) s += '<circle cx="' + (rnd(i * 7 + 1) * 1000).toFixed(0) + '" cy="' + (rnd(i * 3 + 2) * 300).toFixed(0) + '" r="' + (0.6 + rnd(i) * 1.1).toFixed(1) + '" fill="#fff" opacity="' + (0.4 + rnd(i * 5) * 0.6).toFixed(2) + '"/>';
    s += '<circle cx="860" cy="80" r="26" fill="#FEF3C7"/><circle cx="872" cy="72" r="24" fill="#0F1E3D"/>';
  } else s += '<g>' + cloud(720, 70, 1.1, 70) + cloud(880, 120, .8, 90) + cloud(300, 30, .9, 110) + '</g>';
  s += '<path d="M666,470 L1000,470 L1000,520 L666,520Z" fill="#6B7280"/>';
  s += '<rect x="0" y="470" width="' + W + '" height="15" fill="#A8A29E"/><rect x="0" y="484" width="' + W + '" height="3" fill="#78716C"/>';
  s += '<rect x="0" y="487" width="' + W + '" height="33" fill="#3F3F46"/><path d="M0,505 H1000" stroke="#F8FAFC" stroke-width="2" stroke-dasharray="22 18" opacity=".7"/>';
  s += '<path d="M830,470 h170 v15 h-170z" fill="#65A30D"/><path d="M830,470 h170" stroke="#4D7C0F" stroke-width="2"/>';
  s += tree(760, 470, 1) + tree(985, 470, 1.15);
  s += '<g><rect x="690" y="380" width="3" height="90" fill="#4B5563"/><path d="M691,382 q0,-8 14,-8" stroke="#4B5563" stroke-width="3" fill="none"/><rect x="700" y="372" width="14" height="5" rx="2" fill="#374151"/>' + (night ? '<path d="M700,377 l-24,93 h62z" fill="#FEF3C7" opacity=".18"/>' : '') + '</g>';
  // structure
  s += '<rect x="34" y="50" width="632" height="16" fill="#57534E"/><rect x="28" y="46" width="644" height="6" fill="#78716C"/>';
  s += '<rect x="90" y="30" width="60" height="20" fill="#A8A29E" stroke="#78716C"/><path d="M96,36 h48 M96,42 h48" stroke="#78716C"/><rect x="420" y="20" width="3" height="30" fill="#57534E"/>';
  s += '<rect x="34" y="66" width="632" height="18" fill="url(#sc-slab)"/>';
  [2, 1, 0].forEach(function (f) {
    var ty = TOP[f];
    s += '<rect x="42" y="' + ty + '" width="616" height="122" fill="url(#sc-wall)"/>';
    s += '<rect x="512" y="' + ty + '" width="88" height="122" fill="url(#sc-stairwall)"/>';
    s += '<rect x="42" y="' + (ty + 104) + '" width="616" height="18" fill="#000" opacity=".035"/>';
    s += '<rect x="34" y="' + (ty + 122) + '" width="632" height="' + (f === 0 ? 6 : 8) + '" fill="url(#sc-slab)"/>';
  });
  s += '<rect x="34" y="66" width="8" height="404" fill="#78716C"/><rect x="658" y="66" width="8" height="338" fill="#78716C"/>';
  [[60, 2, 46], [140, 2, 46], [270, 2, 46], [360, 2, 46], [440, 2, 40], [60, 1, 40], [270, 1, 46], [360, 1, 46], [440, 1, 40], [60, 0, 46], [270, 0, 46], [360, 0, 46]].forEach(function (w) { s += windowBack(w[0], TOP[w[1]], w[2]); });
  if (D.exutoires) [180, 380].forEach(function (x) { s += '<rect x="' + (x - 20) + '" y="44" width="40" height="6" fill="#57534E"/>'; });
  [2, 1, 0].forEach(function (f) {
    var ty = TOP[f];
    s += partition(242, f);
    s += '<rect x="510" y="' + ty + '" width="4" height="40" fill="#A8A29E"/><rect x="598" y="' + ty + '" width="4" height="122" fill="#A8A29E"/>';
    s += exitSign(500, ty) + lamp(150, ty) + lamp(345, ty);
    s += extinguisher(488, FLOOR[f]);
  });
  // escalier
  s += '<path d="' + stairs(520, 206, 596, 272, 9) + ' L596,276 L520,212Z" fill="#A8A29E"/><path d="' + stairs(520, 206, 596, 272, 9) + '" stroke="#78716C" stroke-width="1.5" fill="none"/>';
  s += '<path d="M520,336 L596,276 M596,406 L520,466 M520,336 L596,402" stroke="#78716C" stroke-width="3" fill="none"/>';
  s += '<path d="M520,192 L596,258 M596,262 L520,322 M520,322 L596,388 M596,392 L548,452" stroke="#57534E" stroke-width="1.6" fill="none" opacity=".7"/>';
  s += '<path d="M520,206 L596,272 M596,276 L520,336 M520,340 L596,404 M596,408 L548,466" stroke="#78716C" stroke-width="6" stroke-linecap="round" opacity=".55"/>';
  s += '<rect x="546" y="168" width="48" height="38" fill="#86EFAC" opacity=".5" rx="3"/><rect x="548" y="152" width="44" height="12" rx="2" fill="#16A34A"/><text x="570" y="161" font-size="7" fill="#fff" text-anchor="middle" font-weight="700">ATTENTE</text>';
  s += D.furnish(D);
  s += '<rect x="658" y="404" width="8" height="66" fill="#BAE6FD" opacity=".7"/><rect x="638" y="388" width="20" height="10" rx="1" fill="#16A34A"/><text x="648" y="396" font-size="6" fill="#fff" text-anchor="middle" font-weight="700">SORTIE</text>';
  s += '<rect x="666" y="398" width="36" height="5" fill="#57534E"/>';
  if (night) s += '<rect x="42" y="84" width="616" height="384" fill="#0B1220" opacity=".18"/>';
  [['2e', TOP[2]], ['1er', TOP[1]], ['Rez', TOP[0]]].forEach(function (l) { s += '<rect x="36" y="' + (l[1] + 4) + '" width="22" height="13" rx="3" fill="#334155" opacity=".75"/><text x="47" y="' + (l[1] + 13.5) + '" font-size="8" fill="#fff" text-anchor="middle" font-weight="700">' + l[0] + '</text>'; });
  s += '<rect x="965" y="392" width="4" height="80" fill="#9CA3AF"/><rect x="920" y="364" width="74" height="36" rx="4" fill="#16A34A" stroke="#fff" stroke-width="1.5"/>'
    + '<g fill="#fff"><circle cx="957" cy="376" r="2.2"/><path d="M955,379 h4 v6 h-4z"/><path d="M944,382 l6,0 M948,379 l3,3 l-3,3 M970,382 l-6,0 M966,379 l-3,3 l3,3" stroke="#fff" stroke-width="1.4" fill="none"/></g>'
    + '<text x="957" y="396" font-size="6.5" fill="#fff" text-anchor="middle" font-weight="700">RASSEMBLEMENT</text>';
  return s;
}


/* =====================================================================
   ÉTAT DYNAMIQUE
   ===================================================================== */
var svg, layers = {}, ents = {}, raf = null, last = 0;

function build() {
  var names = ['soot', 'glow', 'door', 'fire', 'alarm', 'people', 'smoke', 'dark', 'plume', 'front'];
  svg.innerHTML = decor() + names.map(function (k) { return '<g data-layer="' + k + '"></g>'; }).join('');
  names.forEach(function (k) { layers[k] = svg.querySelector('[data-layer="' + k + '"]'); });
}
function mount(el) {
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

function flames(cx, base, scale, n, seed) {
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
function smokeLayer(x, ty, w, thick, op) {
  // couche de fumée qui descend du plafond
  return '<g filter="url(#sc-smk)" opacity="' + Math.min(0.95, op).toFixed(2) + '" class="smoke"><rect x="' + x + '" y="' + (ty - 6) + '" width="' + w + '" height="' + (thick + 10).toFixed(0) + '" rx="12" fill="url(#sc-smoke)"/></g>';
}

function drawStatic(st, g) {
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
    var cloudG = function (cx, cy, rx, ry, d) { return '<g class="gas" style="animation-delay:-' + d + 's"><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#A3E635" opacity=".42"/><ellipse cx="' + (cx - rx * 0.35) + '" cy="' + (cy - ry * 0.3) + '" rx="' + (rx * 0.55) + '" ry="' + (ry * 0.6) + '" fill="#D9F99D" opacity=".45"/><ellipse cx="' + (cx + rx * 0.4) + '" cy="' + (cy + ry * 0.1) + '" rx="' + (rx * 0.5) + '" ry="' + (ry * 0.55) + '" fill="#BEF264" opacity=".4"/></g>'; };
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
function posFor(name) {
  var F = D.fire.f, fx = D.fire.x, hF = D.hFloor != null ? D.hFloor : F;
  var base = {
    tableau: [92, 468], accueil: [175, 468], entree: [636, 468], escalier: [560, 468],
    feu: [fx + 40, FLOOR[F]], 'feu-porte': [Math.min(fx + 120, 480), FLOOR[F]], couloir: [400, FLOOR[F]],
    etage2: [330, 208], refuge: [570, 208], rassemblement: [900, 502], victime: [960, 502], pompiers: [700, 494], dehors: [720, 470],
    vanne: [712, 470], compartiment: [400, FLOOR[hF]], chaufferie: D.gaz ? [425, FLOOR[D.gaz.f]] : [425, 468]
  };
  base.archives = base.feu; base['archives-porte'] = base['feu-porte']; base.couloir1 = base.couloir;
  var o = (D.pos || {})[name] || base[name];
  return o || (D.pos || {}).accueil || base.accueil;
}
function slot(base, i, n) { var spread = n > 3 ? 34 : 42; return [base[0] + (i - (n - 1) / 2) * spread, base[1]]; }
function assembly(i) { return [846 + (i % 8) * 17, 468 + Math.floor(i / 8) * 9]; }

var first = true;
function update(v) {
  if (!svg) return;
  if ((v.decor || 'bureaux') !== curDecor) setDecor(v.decor || 'bureaux');
  var st = v.scene || {}, g = v.gravite || 0, instant = first; first = false;
  drawStatic(st, g);
  Object.keys(ents).forEach(function (k) { ents[k].seen = false; });
  var evac = st.evac || 'aucune', F = D.fire.f, hF = D.hFloor != null ? D.hFloor : F, px = D.porteX || 506;
  var slots = D.compSlots || [], nOut = 0, nComp = 0;
  D.people.forEach(function (p, i) {
    var home = [p.x, FLOOR[p.f]], lit = p.pose === 'lit', target = home;
    var toComp = function () { var k = nComp++; return [k < slots.length ? slots[k] : (slots[slots.length - 1] || 440) + (k - slots.length + 1) * 22, FLOOR[hF]]; };
    if (evac === 'total') target = lit ? (p.f === hF && p.x < px && slots.length ? toComp() : home) : assembly(nOut++);
    else if (evac === 'partiel') { if (!lit && (i % 2 === 0 || p.f === F)) target = assembly(nOut++); }
    else if (evac === 'horizontale') { if (p.f === hF && p.x < px && slots.length) target = toComp(); }
    var moved = target !== home;
    var pose = lit ? 'lit' : p.pose === 'fauteuil' ? 'fauteuil' : (moved ? null : p.pose);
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
  var byPos = {};
  (v.players || []).forEach(function (p) { var av = st.avatars || {}, pos = av[p.role] || (p.role === 'tech' ? av.chef : null) || 'accueil'; (byPos[pos] = byPos[pos] || []).push(p); });
  Object.keys(byPos).forEach(function (pos) {
    var list = byPos[pos], base = posFor(pos);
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

function setDecor(id) {
  if (!DECORS[id]) id = 'bureaux';
  if (id === curDecor && svg && svg.childNodes.length) return;
  curDecor = id; D = DECORS[id];
  if (svg) { build(); ents = {}; first = true; }
}
window.SLCI_SCENE = { mount: mount, update: update, avatar: avatar, reset: function () { first = true; }, decors: function () { return Object.keys(DECORS).map(function (k) { return { id: k, nom: DECORS[k].nom }; }); } };
})();
