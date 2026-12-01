/* Décor « entrepot » (voir ARCHITECTURE.md pour le format des décors). */
import { FLOOR, TOP } from '../geometry';
import { offices, plant, desk, centrale, counter, partition, cfDoor, table, chair, nightstand, roomLabel } from '../draw';
import type { Decor } from '../types';

export const entrepot: Decor = {
  nom: 'Bâtiment logistique', fire: { x: 95, f: 0 }, porteX: 506, exutoires: true,
  propage: [[200, 0, 0.9], [330, 0, 0.9], [450, 0, 0.75]],
  people: [{ x: 120, f: 0, vest: '#F97316', stripe: true }, { x: 290, f: 0, vest: '#F97316', stripe: true }, { x: 365, f: 0, vest: '#F97316', stripe: true }, { x: 440, f: 0, vest: '#F97316', stripe: true },
    { x: 110, f: 1, vest: '#1E40AF' }, { x: 300, f: 1, vest: '#1E40AF' }, { x: 410, f: 1, vest: '#1E40AF' },
    { x: 90, f: 2, desk: true }, { x: 160, f: 2, desk: true }, { x: 330, f: 2 }],
  pos: { accueil: [445, 468], tableau: [478, 468], quai: [600, 468] },
  furnish(D) {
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
};
