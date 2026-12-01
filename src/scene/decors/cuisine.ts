/* Décor « cuisine » (voir ARCHITECTURE.md pour le format des décors). */
import { FLOOR, TOP } from '../geometry';
import { offices, plant, desk, centrale, counter, partition, cfDoor, table, chair, nightstand, roomLabel } from '../draw';
import type { Decor } from '../types';

export const cuisine: Decor = {
  nom: "Restaurant d'entreprise", fire: { x: 150, f: 0 }, porteX: 506,
  propage: [[205, 1, 0.55], [205, 2, 0.45], [300, 0, 0.7]],
  people: [{ x: 95, f: 0, vest: '#F8FAFC' }, { x: 190, f: 0, vest: '#F8FAFC' },
    { x: 270, f: 0, pose: 'chaise' }, { x: 300, f: 0, pose: 'chaise' }, { x: 340, f: 0, pose: 'chaise' }, { x: 370, f: 0, pose: 'chaise' }, { x: 410, f: 0, pose: 'chaise' }, { x: 440, f: 0, pose: 'chaise' },
    { x: 300, f: 1, desk: true }, { x: 370, f: 1, desk: true }, { x: 440, f: 1, desk: true }, { x: 90, f: 2, desk: true }, { x: 300, f: 2, desk: true }, { x: 400, f: 2, desk: true }],
  pos: { accueil: [478, 468], tableau: [478, 468], cuisine: [110, 468] },
  furnish(D) {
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
};
