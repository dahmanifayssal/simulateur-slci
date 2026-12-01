/* Décor « bureaux » (voir ARCHITECTURE.md pour le format des décors). */
import { FLOOR, TOP } from '../geometry';
import { offices, plant, desk, centrale, counter, partition, cfDoor, table, chair, nightstand, roomLabel } from '../draw';
import type { Decor } from '../types';

export const bureaux: Decor = {
  nom: 'Bâtiment de bureaux R+2', fire: { x: 150, f: 1 }, porteX: 506, gaz: { x: 470, f: 0 },
  pmr: { x: 232, f: 2 },
  people: [[90, 2], [150, 2], [205, 2], [300, 2], [370, 2], [440, 2], [300, 1], [370, 1], [440, 1], [262, 0], [335, 0], [420, 0]].map(function (d) { return { x: d[0], f: d[1], desk: true }; }),
  pos: {},
  furnish(D) {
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
};
