/* Fichier généré à partir de scene.js lors de la restructuration (voir ARCHITECTURE.md). */
import { FLOOR, TOP, rnd, type Floor } from './geometry';
import type { Occupant } from './types';

export function stairs(x1: number, y1: number, x2: number, y2: number, n: number): string {
  var dx = (x2 - x1) / n, dy = (y2 - y1) / n, d = 'M' + x1 + ',' + y1;
  for (var i = 0; i < n; i++) d += ' v' + dy.toFixed(1) + ' h' + dx.toFixed(1);
  return d;
}
export function desk(x: number, fy: number, seed: number): string {
  var on = rnd(seed) > 0.3;
  return '<rect x="' + (x + 2) + '" y="' + (fy - 22) + '" width="34" height="4" rx="1" fill="#A16207"/>'
    + '<rect x="' + (x + 4) + '" y="' + (fy - 18) + '" width="3" height="18" fill="#78350F"/><rect x="' + (x + 31) + '" y="' + (fy - 18) + '" width="3" height="18" fill="#78350F"/>'
    + '<rect x="' + (x + 14) + '" y="' + (fy - 37) + '" width="17" height="12" rx="1.2" fill="#1F2937"/><rect x="' + (x + 15.5) + '" y="' + (fy - 35.5) + '" width="14" height="9" fill="' + (on ? '#7DD3FC' : '#334155') + '" opacity=".85"/>'
    + '<rect x="' + (x + 21) + '" y="' + (fy - 25) + '" width="3" height="3" fill="#1F2937"/>'
    + '<rect x="' + (x - 6) + '" y="' + (fy - 16) + '" width="11" height="3" rx="1.5" fill="#374151"/><rect x="' + (x - 1.5) + '" y="' + (fy - 13) + '" width="2" height="10" fill="#4B5563"/><rect x="' + (x - 5) + '" y="' + (fy - 3) + '" width="9" height="2" fill="#4B5563"/><rect x="' + (x - 7) + '" y="' + (fy - 30) + '" width="3" height="15" rx="1.5" fill="#374151"/>';
}
export function plant(x: number, fy: number): string {
  return '<path d="M' + (x - 6) + ',' + (fy - 12) + ' h12 l-2,12 h-8z" fill="#9A3412"/>'
    + '<circle cx="' + x + '" cy="' + (fy - 20) + '" r="7" fill="#15803D"/><circle cx="' + (x - 5) + '" cy="' + (fy - 16) + '" r="5" fill="#166534"/><circle cx="' + (x + 5) + '" cy="' + (fy - 17) + '" r="5" fill="#22C55E" opacity=".8"/>';
}
export function windowBack(x: number, ty: number, w: number): string {
  return '<rect x="' + x + '" y="' + (ty + 18) + '" width="' + w + '" height="42" fill="url(#sc-win)"/>'
    + '<rect x="' + x + '" y="' + (ty + 18) + '" width="' + w + '" height="42" fill="none" stroke="#94A3B8" stroke-width="2.5"/>'
    + '<path d="M' + (x + w / 2) + ',' + (ty + 18) + ' v42 M' + x + ',' + (ty + 40) + ' h' + w + '" stroke="#94A3B8" stroke-width="1.5"/>'
    + '<path d="M' + (x + 4) + ',' + (ty + 56) + ' l12,-34" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>';
}
export function lamp(x: number, ty: number): string {
  return '<path d="M' + (x - 30) + ',' + (ty + 100) + ' L' + (x - 9) + ',' + (ty + 5) + ' h18 L' + (x + 30) + ',' + (ty + 100) + 'Z" fill="url(#sc-cone)" class="lamp-cone"/>'
    + '<rect x="' + (x - 12) + '" y="' + ty + '" width="24" height="4" rx="1.5" fill="#E5E7EB" stroke="#9CA3AF" stroke-width=".5"/>';
}
export function exitSign(x: number, ty: number): string {
  return '<rect x="' + (x - 13) + '" y="' + (ty + 8) + '" width="26" height="11" rx="1.5" fill="#16A34A"/>'
    + '<circle cx="' + (x - 6) + '" cy="' + (ty + 11) + '" r="1.4" fill="#fff"/><path d="M' + (x - 6) + ',' + (ty + 12.5) + ' l-2,4 M' + (x - 6) + ',' + (ty + 13) + ' l2.5,3.5 M' + (x - 9) + ',' + (ty + 14) + ' h5" stroke="#fff" stroke-width="1.1" fill="none"/>'
    + '<path d="M' + (x + 1) + ',' + (ty + 13.5) + ' h8 m-3,-3 l3,3 l-3,3" stroke="#fff" stroke-width="1.4" fill="none"/>';
}
export function extinguisher(x: number, fy: number): string {
  return '<rect x="' + (x - 4) + '" y="' + (fy - 44) + '" width="8" height="15" rx="3" fill="#DC2626" stroke="#7F1D1D" stroke-width=".5"/><rect x="' + (x - 2) + '" y="' + (fy - 47) + '" width="4" height="3" fill="#111827"/>'
    + '<rect x="' + (x - 6) + '" y="' + (fy - 62) + '" width="12" height="12" rx="1" fill="#DC2626"/><path d="M' + (x - 2) + ',' + (fy - 52) + ' l2,-8 l2,8z" fill="#fff"/>';
}
export function tree(x: number, gy: number, s: number): string {
  return '<g transform="translate(' + x + ',' + gy + ') scale(' + s + ')"><ellipse cx="0" cy="0" rx="22" ry="4" fill="#000" opacity=".15"/><rect x="-3.5" y="-40" width="7" height="40" fill="#78350F"/>'
    + '<circle cx="0" cy="-58" r="26" fill="#166534"/><circle cx="-15" cy="-46" r="17" fill="#15803D"/><circle cx="15" cy="-48" r="18" fill="#15803D"/><circle cx="6" cy="-66" r="15" fill="#22C55E" opacity=".55"/></g>';
}
export function cloud(x: number, y: number, s: number, d: number): string {
  return '<g class="cloud" style="animation-duration:' + d + 's"><g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="#fff" opacity=".85"><ellipse cx="0" cy="0" rx="34" ry="12"/><circle cx="-12" cy="-8" r="13"/><circle cx="10" cy="-11" r="16"/><circle cx="26" cy="-3" r="10"/></g></g>';
}
export function centrale(x: number): string { return '<rect x="' + x + '" y="400" width="26" height="34" fill="#B91C1C" rx="2"/><rect x="' + (x + 3) + '" y="404" width="20" height="10" fill="#111827"/><text x="' + (x + 13) + '" y="412" font-size="5" fill="#FCA5A5" text-anchor="middle">CENTRALE</text><circle cx="' + (x + 7) + '" cy="420" r="1.6" fill="#22C55E"/>'; }
export function counter(x1: number, x2: number, fy: number, label?: string, col?: string): string { return '<rect x="' + x1 + '" y="' + (fy - 36) + '" width="' + (x2 - x1) + '" height="36" rx="2" fill="' + (col || '#475569') + '"/><rect x="' + (x1 - 4) + '" y="' + (fy - 40) + '" width="' + (x2 - x1 + 8) + '" height="6" rx="2" fill="#334155"/>' + (label ? '<text x="' + ((x1 + x2) / 2) + '" y="' + (fy - 13) + '" font-size="9" fill="#CBD5E1" text-anchor="middle" font-weight="700" letter-spacing="1">' + label + '</text>' : ''); }
export function partition(x: number, f: Floor): string { var ty = TOP[f]; return '<rect x="' + x + '" y="' + ty + '" width="5" height="44" fill="#D6D3D1"/><path d="M' + (x + 5) + ',' + (ty + 44) + ' l14,6 v72 l-14,-2z" fill="#B45309" opacity=".7"/>'; }
export function cfDoor(x: number, f: Floor, label?: string): string { var ty = TOP[f]; return '<rect x="' + (x - 3) + '" y="' + ty + '" width="8" height="48" fill="#A8A29E"/><path d="M' + (x - 2) + ',' + (ty + 48) + ' l-20,8 v66 l20,0z" fill="#A16207" opacity=".85"/><rect x="' + (x - 6) + '" y="' + (ty + 50) + '" width="5" height="5" fill="#6B7280"/>' + (label ? '<text x="' + x + '" y="' + (ty + 46) + '" font-size="6.5" fill="#78716C" text-anchor="middle">' + label + '</text>' : ''); }
export function table(x: number, fy: number): string { return '<rect x="' + (x - 22) + '" y="' + (fy - 20) + '" width="44" height="4" fill="#A16207"/><rect x="' + (x - 2) + '" y="' + (fy - 16) + '" width="4" height="16" fill="#78350F"/><rect x="' + (x - 10) + '" y="' + (fy - 2) + '" width="20" height="2" fill="#78350F"/>'; }
export function chair(x: number, fy: number): string { return '<rect x="' + (x - 7) + '" y="' + (fy - 14) + '" width="14" height="3" fill="#475569"/><rect x="' + (x - 6) + '" y="' + (fy - 11) + '" width="2" height="11" fill="#475569"/><rect x="' + (x + 4) + '" y="' + (fy - 11) + '" width="2" height="11" fill="#475569"/><rect x="' + (x - 7) + '" y="' + (fy - 28) + '" width="3" height="16" fill="#475569"/>'; }
export function nightstand(x: number, fy: number): string { return '<rect x="' + x + '" y="' + (fy - 18) + '" width="14" height="18" fill="#D6B370" stroke="#A16207" stroke-width=".6"/><rect x="' + (x + 2) + '" y="' + (fy - 30) + '" width="10" height="12" fill="#FDE68A" opacity=".8"/>'; }
export function roomLabel(t: string, x: number, f: Floor): string { return '<text x="' + x + '" y="' + (TOP[f] + 12) + '" font-size="9" fill="#78716C" text-anchor="middle" font-weight="700" letter-spacing="1.5">' + t + '</text>'; }
export function offices(list: Occupant[]): string { return list.map(function (p, i) { return desk(p.x - 10, FLOOR[p.f], i + 1); }).join(''); }
