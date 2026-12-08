import { describe, it, expect } from 'vitest';
import { SCENARIOS } from '../../src/scenarios';
import { lintScenario, validateScenario } from '../../src/engine/validate';
import {
  newGame, startGame, startNode, beginQuestion, recordAnswer, reveal, goNext, resetGame, publicState, closeAnswers, LOOK,
  botChoice, pointsFor, nextOf, mergeScene, allAnswered, shuffled, replaceScenario
} from '../../src/engine/game';
import { addPlayer, autoRole, playersOf, obsOf, rebalance, emptyRoles, setPlayerRole } from '../../src/engine/roles';
import { ranking, roleStats, rework, gravityCurve } from '../../src/engine/stats';
import type { GameState, Scenario } from '../../src/types';

/** générateur pseudo-aléatoire déterministe */
function seeded(seed = 1): () => number { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function gameWith(scen: Scenario, n: number): GameState {
  const H = newGame(clone(scen), 'TEST');
  for (let i = 0; i < n; i++) addPlayer(H, 'p' + i, 'Joueur ' + i);
  return H;
}

describe('scénarios fournis', () => {
  it('sont au nombre de six, avec des identifiants uniques', () => {
    expect(SCENARIOS.length).toBe(6);
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(6);
  });
  for (const s of SCENARIOS) {
    it(s.id + ' est valide (une seule bonne réponse par question, suites existantes)', () => {
      expect(lintScenario(s)).toEqual([]);
    });
    it(s.id + ' a les six rôles du SLCI et une question par rôle à chaque étape', () => {
      expect(s.roles.map((r) => r.id).sort()).toEqual(['acc', 'chef', 'epi', 'sec', 'sf', 'tech']);
      for (const id in s.noeuds) expect(Object.keys(s.noeuds[id].questions).sort()).toEqual(['acc', 'chef', 'epi', 'sec', 'sf', 'tech']);
    });
  }
  it('validateScenario signale une suite introuvable', () => {
    const s = clone(SCENARIOS[0]);
    s.noeuds[s.debut].suite = 'nulle-part';
    expect(validateScenario(s)).toMatch(/introuvable/);
    expect(validateScenario({})).toBe('aucun rôle');
  });
});

describe('rôles', () => {
  it('répartit les arrivants sur les rôles vides, puis en observateurs au-delà du plafond', () => {
    const H = gameWith(SCENARIOS[0], 6);
    expect(emptyRoles(H)).toEqual([]);
    H.scen.roles.forEach((r) => expect(playersOf(H, r.id).length).toBe(1));
    H.maxPerRole = 1;
    addPlayer(H, 'x', 'En trop');
    expect(H.players.x.obs).toBe(true);
  });
  it('rebalance fait passer les titulaires en trop en observateurs et comble les rôles libres', () => {
    const H = gameWith(SCENARIOS[0], 3);
    H.order.forEach((pid) => setPlayerRole(H, pid, 'chef'));
    H.maxPerRole = 1; rebalance(H);
    expect(playersOf(H, 'chef').length).toBe(1);
    expect(H.order.filter((p) => !H.players[p].obs).length).toBe(3);
    expect(autoRole(H).obs).toBe(false);
  });
  it('setPlayerRole avec obs: rend observateur', () => {
    const H = gameWith(SCENARIOS[0], 1);
    setPlayerRole(H, 'p0', 'obs:' + H.players.p0.role);
    expect(obsOf(H, H.players.p0.role)).toEqual(['p0']);
  });
});

describe('moteur', () => {
  it('pointsFor : bonus de rapidité, partielle à 40, mauvaise à 0', () => {
    expect(pointsFor(1, 0, 30)).toBe(150);
    expect(pointsFor(1, 30000, 30)).toBe(100);
    expect(pointsFor(0.5, 1000, 30)).toBe(40);
    expect(pointsFor(0, 1000, 30)).toBe(0);
  });
  it('shuffled renvoie une permutation', () => {
    expect(shuffled(4, seeded(3)).slice().sort()).toEqual([0, 1, 2, 3]);
  });
  it('mergeScene cumule les avatars rôle par rôle', () => {
    const m = mergeScene({ alarme: 'pre', avatars: { chef: 'tableau' } }, { avatars: { epi: 'feu' }, feu: true });
    expect(m).toEqual({ alarme: 'pre', feu: true, avatars: { chef: 'tableau', epi: 'feu' } });
  });
  it('nextOf suit les seuils de gravité', () => {
    const n = { suite: [{ siGraviteMax: 40, va: 'a' }, { siGraviteMin: 70, va: 'b' }, { va: 'c' }] } as never;
    expect(nextOf(n, 30)).toBe('a'); expect(nextOf(n, 80)).toBe('b'); expect(nextOf(n, 55)).toBe('c');
  });
  it('une étape : réponses via options mélangées, score et gravité', () => {
    const H = gameWith(SCENARIOS[0], 6), rng = seeded(7);
    startGame(H, 1000);
    expect(H.phase).toBe('intro');
    startNode(H, H.scen.debut, rng);
    beginQuestion(H, 2000);
    const n = H.scen.noeuds[H.scen.debut];
    // tout le monde répond juste, à t + 3 s
    H.order.forEach((pid) => {
      const role = H.players[pid].role, good = n.questions[role].options.findIndex((o) => o.ok === 1);
      expect(recordAnswer(H, pid, H.nodeId, H.perm[role].indexOf(good), 5000)).toBe(true);
    });
    expect(recordAnswer(H, 'p0', H.nodeId, 0, 5000)).toBe(false); // pas deux fois
    expect(allAnswered(H)).toBe(true);
    const pub = publicState(H, 5000);
    expect(JSON.stringify(pub)).not.toMatch(/"ok"/); // aucune bonne réponse divulguée avant la révélation
    const r = reveal(H, 6000)!;
    expect(r.entry.results.every((x) => x.ok === 1)).toBe(true);
    expect(H.players.p0.score).toBe(pointsFor(1, 3000, n.duree));
    const expected = Math.max(0, Math.min(100, Math.round(H.scen.graviteInitiale + (n.evolution || 0)
      + H.scen.roles.reduce((s, ro) => s + n.questions[ro.id].options.find((o) => o.ok === 1)!.g, 0))));
    expect(H.gravite).toBe(expected);
    expect(publicState(H, 6000).reveal!.p0.ok).toBe(1);
  });
  it('pause « Regardez l\'écran » : réponses verrouillées, compte à rebours, puis délai du retour sur le téléphone', () => {
    const H = gameWith(SCENARIOS[0], 6), rng = seeded(3);
    startGame(H, 0); startNode(H, H.scen.debut, rng); beginQuestion(H, 1000);
    const look = LOOK[H.look];
    expect(look.pause).toBeGreaterThan(0);
    expect(recordAnswer(H, 'p0', H.nodeId, 0, 4000)).toBe(true);
    expect(closeAnswers(H, 5000)).toBe('suspense');
    expect(H.phase).toBe('suspense');
    expect(recordAnswer(H, 'p1', H.nodeId, 0, 5500)).toBe(false); // plus de réponse pendant la pause
    const pub = publicState(H, 6000);
    expect(pub.countdown).toBe(look.pause * 1000 - 1000);
    expect(pub.node).not.toBeNull();
    expect(pub.reveal).toBeNull();
    expect(JSON.stringify(pub)).not.toMatch(/"ok"/);
    const r = reveal(H, 5000 + look.pause * 1000)!;
    expect(r.entry.ms).toBe(4000); // durée de l'étape arrêtée à la clôture, pas à la fin de la pause
    expect(publicState(H, 5000 + look.pause * 1000).holdMs).toBe(look.hold * 1000);
    expect(publicState(H, 5000 + look.pause * 1000 + look.hold * 1000 + 1).holdMs).toBe(0);
  });
  it('réglage « Aucun » : résultat immédiat, sans attente sur le téléphone', () => {
    const H = gameWith(SCENARIOS[0], 6);
    H.look = 0;
    startGame(H, 0); startNode(H, H.scen.debut, seeded()); beginQuestion(H, 0);
    expect(closeAnswers(H, 2000)).toBe('reveal');
    expect(H.phase).toBe('question');
    reveal(H, 2000);
    expect(publicState(H, 2000).holdMs).toBe(0);
    expect(closeAnswers(H, 3000)).toBeNull();
  });
  it('sans réponse : effet sansReponse et zéro point', () => {
    const H = gameWith(SCENARIOS[1], 6);
    startGame(H, 0); startNode(H, H.scen.debut, seeded()); beginQuestion(H, 0);
    const n = H.scen.noeuds[H.scen.debut];
    reveal(H, 99999);
    expect(H.gravite).toBe(Math.max(0, Math.min(100, Math.round(H.scen.graviteInitiale + (n.evolution || 0) + 6 * H.scen.sansReponse))));
    expect(H.order.every((p) => H.players[p].score === 0)).toBe(true);
  });
  it('les observateurs marquent des points sans changer la gravité', () => {
    const H = gameWith(SCENARIOS[0], 6);
    addPlayer(H, 'o', 'Obs'); setPlayerRole(H, 'o', 'obs:chef');
    startGame(H, 0); startNode(H, H.scen.debut, seeded()); beginQuestion(H, 0);
    const q = H.scen.noeuds[H.scen.debut].questions.chef, bad = q.options.findIndex((o) => o.ok === 0), good = q.options.findIndex((o) => o.ok === 1);
    const chef = playersOf(H, 'chef')[0];
    recordAnswer(H, chef, H.nodeId, H.perm.chef.indexOf(good), 1000);
    recordAnswer(H, 'o', H.nodeId, H.perm.chef.indexOf(good), 1000);
    const H2 = clone(H); delete H2.answers.o;
    reveal(H, 2000); reveal(H2, 2000);
    expect(H.gravite).toBe(H2.gravite);
    expect(H.players.o.score).toBeGreaterThan(0);
    expect(bad).toBeGreaterThanOrEqual(0);
  });
  for (const s of SCENARIOS) {
    it(s.id + ' : une partie complète avec joueurs virtuels arrive à une fin', () => {
      const H = gameWith(s, 0), rng = seeded(11);
      for (let i = 1; i <= 8; i++) { H.botN++; addPlayer(H, 'bot-' + i, 'V' + i, true); }
      startGame(H, 0);
      expect(Object.keys(H.ready).length).toBe(8);
      let r = startNode(H, H.scen.debut, rng), t = 0, steps = 0;
      while (true) {
        if (r.video) H.phase = 'pending';
        beginQuestion(H, t);
        H.order.forEach((pid) => { const c = botChoice(H, pid, rng); if (c != null) recordAnswer(H, pid, H.nodeId, c, t + 4000); });
        expect(allAnswered(H)).toBe(true);
        reveal(H, t + 5000); t += 10000; steps++;
        const g = goNext(H, t, rng);
        if (g.kind === 'fin') break;
        r = g; expect(steps).toBeLessThan(30);
      }
      expect(H.phase).toBe('finale');
      expect(H.scen.fins[H.fin!]).toBeTruthy();
      expect(ranking(H)[0].p.score).toBeGreaterThanOrEqual(ranking(H)[7].p.score);
      expect(roleStats(H).length).toBe(6);
      expect(gravityCurve(H).length).toBe(H.history.length + 1);
      expect(rework(H).every((x) => x.r.ok !== 1)).toBe(true);
      resetGame(H);
      expect(H.phase).toBe('lobby'); expect(H.round).toBe(1); expect(H.order.length).toBe(8);
      expect(H.ready).toEqual({});
    });
  }
  it('replaceScenario réattribue les rôles inconnus', () => {
    const H = gameWith(SCENARIOS[0], 2);
    const s = clone(SCENARIOS[1]); s.roles = s.roles.filter((r) => r.id === 'sec');
    replaceScenario(H, s);
    expect(H.order.every((p) => H.players[p].role === 'sec')).toBe(true);
  });
});
