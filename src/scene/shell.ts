/* Fichier généré à partir de scene.js lors de la restructuration (voir ARCHITECTURE.md). */
import { W, H, TOP, FLOOR, rnd } from './geometry';
import { windowBack, lamp, exitSign, extinguisher, tree, cloud, stairs, partition } from './draw';
import type { Decor } from './types';

export function decor(D: Decor): string {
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
  ([['2e', TOP[2]], ['1er', TOP[1]], ['Rez', TOP[0]]] as [string, number][]).forEach(function (l) { s += '<rect x="36" y="' + (l[1] + 4) + '" width="22" height="13" rx="3" fill="#334155" opacity=".75"/><text x="47" y="' + (l[1] + 13.5) + '" font-size="8" fill="#fff" text-anchor="middle" font-weight="700">' + l[0] + '</text>'; });
  s += '<rect x="965" y="392" width="4" height="80" fill="#9CA3AF"/><rect x="920" y="364" width="74" height="36" rx="4" fill="#16A34A" stroke="#fff" stroke-width="1.5"/>'
    + '<g fill="#fff"><circle cx="957" cy="376" r="2.2"/><path d="M955,379 h4 v6 h-4z"/><path d="M944,382 l6,0 M948,379 l3,3 l-3,3 M970,382 l-6,0 M966,379 l-3,3 l3,3" stroke="#fff" stroke-width="1.4" fill="none"/></g>'
    + '<text x="957" y="396" font-size="6.5" fill="#fff" text-anchor="middle" font-weight="700">RASSEMBLEMENT</text>';
  return s;
}

