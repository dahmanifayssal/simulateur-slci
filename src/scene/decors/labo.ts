/* Décor « labo » (voir ARCHITECTURE.md pour le format des décors). */
import { FLOOR, TOP } from '../geometry';
import { offices, plant, desk, centrale, counter, partition, cfDoor, table, chair, nightstand, roomLabel } from '../draw';
import type { Decor } from '../types';

export const labo: Decor = {
  nom: 'Hôpital : laboratoire et hospitalisation', fire: { x: 95, f: 1 }, fireScale: 0.75, porteX: 506, compDoors: [[300, 2]], hFloor: 2,
  compSlots: [330, 372, 414],
  propage: [[180, 1, 0.8], [330, 1, 0.7]],
  people: [{ x: 160, f: 0 }, { x: 290, f: 0, pose: 'chaise' }, { x: 340, f: 0, pose: 'chaise' }, { x: 390, f: 0, pose: 'chaise' },
    { x: 170, f: 1, vest: '#F8FAFC' }, { x: 300, f: 1, vest: '#F8FAFC' }, { x: 380, f: 1, vest: '#F8FAFC' }, { x: 460, f: 1, vest: '#F8FAFC' },
    { x: 120, f: 2, pose: 'lit', gown: true }, { x: 235, f: 2, pose: 'lit', gown: true }, { x: 455, f: 2, pose: 'lit', gown: true }],
  pos: { accueil: [130, 468], tableau: [70, 468], labo: [150, 338], couloir: [400, 338], etage2: [265, 208], compartiment: [380, 208], hospitalisation: [265, 208] },
  furnish() {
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
};
