/* Décor « mrs » (voir ARCHITECTURE.md pour le format des décors). */
import { FLOOR, TOP } from '../geometry';
import { offices, plant, desk, centrale, counter, partition, cfDoor, table, chair, nightstand, roomLabel } from '../draw';
import type { Decor } from '../types';

export const mrs: Decor = {
  nom: 'Maison de repos (nuit)', night: true, fire: { x: 72, f: 1 }, porteX: 300, compDoors: [[300, 2]], hFloor: 1,
  compSlots: [330, 372, 414],
  propage: [[205, 1, 0.8]],
  people: [{ x: 120, f: 1, pose: 'lit', old: true }, { x: 235, f: 1, pose: 'lit', old: true }, { x: 455, f: 1, pose: 'lit', old: true },
    { x: 120, f: 2, pose: 'lit', old: true }, { x: 235, f: 2, pose: 'lit', old: true }, { x: 455, f: 2, pose: 'lit', old: true },
    { x: 350, f: 1, pose: 'fauteuil', old: true }],
  pos: { accueil: [150, 468], tableau: [70, 468], couloir: [265, 338], compartiment: [380, 338], etage2: [240, 208], poste: [150, 468] },
  furnish() {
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
};
