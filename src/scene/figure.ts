/* Fichier généré à partir de scene.js lors de la restructuration (voir ARCHITECTURE.md). */
import { hash } from './geometry';
import type { FigureOpts, AvatarOpts } from './types';

const SKIN = ['#F1C7A5', '#E0AC80', '#C68B59', '#8D5A3B', '#5C3A24'];
const HAIR = ['#2B1D14', '#5A3825', '#A0522D', '#D6B370', '#1C1C1C'];
const SHIRT = ['#1D4ED8', '#B45309', '#334155', '#BE185D', '#047857', '#6D28D9', '#0E7490', '#9F1239', '#E5E7EB'];
const PANTS = ['#1F2937', '#1E3A8A', '#3F3F46', '#44403C', '#111827'];

export function figure(o: FigureOpts): string {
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
  var helmet = function (c: string, s: string): string { return '<path d="M-8,-43.6 A8.2,8.2 0 0 1 8.4,-43.6 L10.5,-42.2 L-8.6,-42.2Z" fill="' + c + '" stroke="' + s + '" stroke-width=".6"/><path d="M-3,-50 q3,-1.6 6,0" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/>'; };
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
    var leg = function (cls: string, x: number): string { return '<g class="' + cls + '"><rect x="' + x + '" y="-16.5" width="5.6" height="15.5" rx="2.3" fill="' + pants + '"/><rect x="' + (x - 0.5) + '" y="-2.6" width="8" height="3" rx="1.4" fill="#111827"/></g>'; };
    var arm = function (cls: string, x: number, back?: boolean): string { return '<g class="' + cls + '"><rect x="' + x + '" y="-33" width="4.6" height="14.5" rx="2.3" fill="' + v + '"' + (back ? ' opacity=".85"' : '') + '/><circle cx="' + (x + 2.3) + '" cy="-18" r="2.4" fill="' + skin + '"/></g>'; };
    body = arm('armR', 6.5, true) + leg('legR', 0.6) + leg('legL', -6.2)
      + '<rect x="-9.5" y="-34.5" width="19" height="21" rx="6.5" fill="' + v + '"/><rect x="3.5" y="-34" width="6" height="20" rx="3" fill="#000" opacity=".13"/>'
      + stripe + head + arm('armL', -11.5, false);
  }
  return '<g transform="scale(' + (o.scale || 1) + ')">' + body + acc + '</g>';
}
export function avatar(opts: AvatarOpts): string {
  var s = opts.size || 56;
  return '<svg viewBox="-24 -58 48 62" width="' + s + '" height="' + Math.round(s * 62 / 48) + '" aria-hidden="true">' + figure({ seed: opts.seed, vest: opts.vest, role: opts.role, mood: opts.mood, stripe: true }) + '</svg>';
}
