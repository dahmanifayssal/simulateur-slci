/* Moteur de partie : règles du jeu, sans affichage, son ni réseau.
 * L'écran de salle appelle ces fonctions puis s'occupe de l'affichage, des sons et de la diffusion.
 * Le hasard (mélange des options, joueurs virtuels) passe par `rng` pour être testable.
 */
import type { GameState, HistoryEntry, PublicState, Result, Scenario, ScenarioNode, SceneState } from '../types';
import { allOf, ficheOf, playersOf } from './roles';

export type Rng = () => number;
const clamp = (v: number): number => Math.max(0, Math.min(100, v));
/** Temps laissé aux joueurs pour lever la tête : pause avant le résultat, puis délai avant le retour sur le téléphone (secondes). */
export const LOOK = [
  { nom: 'Aucun', pause: 0, hold: 0 },
  { nom: 'Court', pause: 3, hold: 4 },
  { nom: 'Normal', pause: 4, hold: 6 },
  { nom: 'Long', pause: 6, hold: 9 }
] as const;
export const LOOK_DEFAULT = 2;
export function lookOf(H: GameState): (typeof LOOK)[number] { return LOOK[H.look != null && LOOK[H.look] ? H.look : LOOK_DEFAULT]; }
export const NO_ANSWER_FB = "Pas de réponse dans le temps imparti : l'hésitation a un coût en situation réelle.";

export function newGame(scen: Scenario, code: string): GameState {
  return {
    code, scen, phase: 'lobby', players: {}, order: [], gravite: scen.graviteInitiale, startedAt: 0, endedAt: 0,
    nodeId: null, nodeStartedAt: 0, endsAt: 0, answers: {}, history: [], nextId: null, fin: null, lastDelta: 0,
    botN: 0, style: 'retro', round: 0, maxPerRole: 2, ready: {}, perm: {}, sceneState: null,
    look: LOOK_DEFAULT, closedAt: 0, revealAt: 0, revealedAt: 0
  };
}

/** Complète un état sauvegardé par une ancienne version (champs ajoutés depuis). */
export function normalize(H: GameState): GameState {
  const d = newGame(H.scen, H.code);
  for (const k of Object.keys(d) as (keyof GameState)[]) {
    if (H[k] === undefined || H[k] === null && d[k] !== null) (H as unknown as Record<string, unknown>)[k] = d[k];
  }
  return H;
}

export function currentNode(H: GameState): ScenarioNode {
  if (!H.nodeId) throw new Error('aucune étape en cours');
  return H.scen.noeuds[H.nodeId];
}

/** Fusionne un état de scène dans le précédent (les positions d'avatars se cumulent rôle par rôle). */
export function mergeScene(base: SceneState | null | undefined, add: SceneState | null | undefined): SceneState {
  const out: SceneState = JSON.parse(JSON.stringify(base || {}));
  if (!add) return out;
  (Object.keys(add) as (keyof SceneState)[]).forEach((k) => {
    if (k === 'avatars') { out.avatars = Object.assign(out.avatars || {}, add.avatars); }
    else (out as Record<string, unknown>)[k] = add[k];
  });
  return out;
}

export function startGame(H: GameState, now: number): void {
  H.sceneState = mergeScene(H.scen.sceneDepart, null);
  H.phase = 'intro'; H.startedAt = now; H.gravite = H.scen.graviteInitiale; H.history = []; H.fin = null; H.ready = {};
  H.order.forEach((pid) => { if (H.players[pid].bot) H.ready[pid] = true; });
  H.order.forEach((pid) => { H.players[pid].score = 0; });
}

export function markReady(H: GameState, pid: string): boolean {
  if (!H.players[pid] || H.ready[pid]) return false;
  H.ready[pid] = true;
  return true;
}

export function shuffled(n: number, rng: Rng): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/** Ouvre une étape. Renvoie l'alarme qui vient de se déclencher (pour le son), et si une vidéo précède la question. */
export function startNode(H: GameState, id: string, rng: Rng): { alarm: 'pre' | 'gen' | null; video: boolean } {
  H.nodeId = id; H.answers = {};
  const prevAl = (H.sceneState || {}).alarme;
  const n = currentNode(H);
  H.sceneState = mergeScene(H.sceneState, n.scene);
  const al = H.sceneState.alarme;
  H.perm = {};
  Object.keys(n.questions).forEach((rid) => { H.perm[rid] = shuffled(n.questions[rid].options.length, rng); });
  H.phase = n.video ? 'video' : 'pending';
  return { alarm: al && al !== prevAl ? al : null, video: !!n.video };
}

export function beginQuestion(H: GameState, now: number): boolean {
  if (H.phase === 'question') return false;
  H.phase = 'question'; H.nodeStartedAt = now; H.endsAt = now + currentNode(H).duree * 1000;
  return true;
}

/** Joueurs attendus à cette étape (titulaires et observateurs des rôles qui ont une question). */
export function expectedPids(H: GameState): string[] {
  if (!H.nodeId) return [];
  const n = currentNode(H);
  return H.order.filter((pid) => !!n.questions[H.players[pid].role]);
}
export function allAnswered(H: GameState): boolean { return expectedPids(H).every((p) => !!H.answers[p]); }

/** Enregistre la réponse d'un téléphone. `shown` est l'index affiché (options mélangées). */
export function recordAnswer(H: GameState, pid: string, nodeId: string | null, shown: number, now: number): boolean {
  if (H.phase !== 'question' || nodeId !== H.nodeId || H.answers[pid]) return false;
  const pl = H.players[pid]; if (!pl) return false;
  const q = currentNode(H).questions[pl.role]; if (!q || !q.options[shown]) return false;
  const perm = H.perm[pl.role];
  H.answers[pid] = { opt: perm ? perm[shown] : shown, shown, ms: now - H.nodeStartedAt };
  return true;
}

/** Clôt les réponses. Avec une pause, passe en phase suspense (compte à rebours « Regardez l'écran »)
 * et renvoie 'suspense' ; sans pause, renvoie 'reveal' : l'appelant révèle tout de suite. */
export function closeAnswers(H: GameState, now: number): 'suspense' | 'reveal' | null {
  if (H.phase !== 'question') return null;
  H.closedAt = now;
  const p = lookOf(H).pause;
  if (!p) return 'reveal';
  H.phase = 'suspense'; H.revealAt = now + p * 1000;
  return 'suspense';
}

/** Points d'une réponse : 100 + bonus de rapidité (jusqu'à 50) si bonne, 40 si partielle. */
export function pointsFor(ok: number | null, ms: number, dureeS: number): number {
  if (ok === 1) return 100 + Math.round(50 * Math.max(0, 1 - ms / (dureeS * 1000)));
  if (ok === 0.5) return 40;
  return 0;
}

export function nextOf(n: ScenarioNode, gravite: number): string {
  if (typeof n.suite === 'string') return n.suite;
  for (const r of n.suite) {
    if (r.siGraviteMax != null && gravite > r.siGraviteMax) continue;
    if (r.siGraviteMin != null && gravite < r.siGraviteMin) continue;
    return r.va;
  }
  throw new Error('aucune suite applicable');
}

/** Clôt les réponses : scores, évolution de la gravité, choix de la suite. */
export function reveal(H: GameState, now: number): { entry: HistoryEntry; alarmGen: boolean; someFail: boolean } | null {
  if (H.phase !== 'question' && H.phase !== 'suspense') return null;
  // la durée de l'étape s'arrête à la clôture des réponses, pas à la fin de la pause
  const closed = H.phase === 'suspense' && H.closedAt ? H.closedAt : now;
  const n = currentNode(H), avant = H.gravite, results: Result[] = [];
  let delta = n.evolution || 0;
  Object.keys(n.questions).forEach((rid) => {
    const pids = allOf(H, rid), act = playersOf(H, rid); if (!pids.length) return;
    const q = n.questions[rid], goodOpt = q.options.find((o) => o.ok === 1);
    let sum = 0;
    pids.forEach((pid) => {
      const isObs = !!H.players[pid].obs, a = H.answers[pid], o = a ? q.options[a.opt] : null;
      const pts = o && a ? pointsFor(o.ok, a.ms, n.duree) : 0;
      if (o) { if (!isObs) sum += o.g; } else if (!isObs) sum += H.scen.sansReponse;
      H.players[pid].score += pts;
      results.push({
        pid, obs: isObs, name: H.players[pid].name, role: rid, opt: a ? a.opt : null, shown: a ? a.shown : null,
        text: o ? o.t : null, ok: o ? o.ok : null, fb: o ? o.fb : NO_ANSWER_FB, ms: a ? a.ms : null, points: pts,
        q: q.q, goodText: goodOpt ? goodOpt.t : '', goodFb: goodOpt ? goodOpt.fb : ''
      });
    });
    if (act.length) delta += sum / act.length;
  });
  H.gravite = clamp(Math.round(H.gravite + delta));
  H.lastDelta = H.gravite - avant;
  const entry: HistoryEntry = { nodeId: H.nodeId as string, titre: n.titre, heure: n.heure, avant, apres: H.gravite, ms: closed - H.nodeStartedAt, results };
  H.history.push(entry);
  H.nextId = nextOf(n, H.gravite);
  const prevAl = (H.sceneState || {}).alarme;
  H.sceneState = mergeScene(H.sceneState, n.sceneApres);
  H.phase = 'reveal'; H.revealedAt = now;
  return { entry, alarmGen: H.sceneState.alarme === 'gen' && prevAl !== 'gen', someFail: results.some((x) => x.ok === 0 || x.ok == null) };
}

/** Passe à l'étape suivante ou à la fin. Renvoie 'fin' ou 'etape'. */
export function goNext(H: GameState, now: number, rng: Rng): { kind: 'fin' } | { kind: 'etape'; alarm: 'pre' | 'gen' | null; video: boolean } {
  const next = H.nextId as string;
  if (next.indexOf('fin:') === 0) {
    H.fin = next.slice(4); H.endedAt = now; H.phase = 'finale';
    return { kind: 'fin' };
  }
  return Object.assign({ kind: 'etape' as const }, startNode(H, next, rng));
}

export function endGame(H: GameState): void { H.phase = 'end'; }

/** Remet la partie à zéro en gardant les participants. */
export function resetGame(H: GameState): void {
  H.phase = 'lobby'; H.history = []; H.nodeId = null; H.fin = null; H.nextId = null; H.answers = {};
  H.gravite = H.scen.graviteInitiale; H.lastDelta = 0; H.startedAt = 0; H.endedAt = 0; H.sceneState = null;
  // chacun reconfirme son rôle au prochain briefing (il peut avoir changé entre-temps)
  H.ready = {};
  H.order.forEach((p) => { H.players[p].score = 0; });
  H.round = (H.round || 0) + 1;
}

/** Remplace le scénario (import) : les joueurs dont le rôle n'existe plus prennent le premier rôle. */
export function replaceScenario(H: GameState, s: Scenario): void {
  H.scen = s; H.gravite = s.graviteInitiale;
  H.order.forEach((pid) => { if (!s.roles.some((r) => r.id === H.players[pid].role)) H.players[pid].role = s.roles[0].id; });
}

/** Choix d'un joueur virtuel : bonne réponse 7 fois sur 10. Renvoie l'index affiché, ou null s'il n'a rien à répondre. */
export function botChoice(H: GameState, pid: string, rng: Rng): number | null {
  const p = H.players[pid], q = currentNode(H).questions[p.role];
  if (!p.bot || !q || H.answers[pid]) return null;
  const good = q.options.findIndex((o) => o.ok === 1);
  const opt = rng() < 0.7 && good >= 0 ? good : Math.floor(rng() * q.options.length);
  return H.perm[p.role] ? H.perm[p.role].indexOf(opt) : opt;
}

/** État diffusé aux téléphones : jamais les bonnes réponses tant qu'elles ne sont pas révélées. */
export function publicState(H: GameState, now: number): PublicState {
  const n = H.nodeId ? currentNode(H) : null;
  const pub: PublicState = {
    t: 'state', code: H.code, phase: H.phase, titre: H.scen.titre, gravite: H.gravite, style: H.style || 'retro', round: H.round || 0, finKind: H.fin || null,
    roles: H.scen.roles.map((r) => ({ id: r.id, nom: r.nom, court: r.court, couleur: r.couleur, mission: r.mission, fiche: ficheOf(r) })),
    players: H.order.map((pid) => { const p = H.players[pid]; return { pid, name: p.name, role: p.role, obs: !!p.obs, score: p.score }; }),
    ready: Object.keys(H.ready || {}),
    node: null, answered: Object.keys(H.answers), remaining: H.phase === 'question' ? Math.max(0, H.endsAt - now) : 0,
    countdown: H.phase === 'suspense' ? Math.max(0, H.revealAt - now) : 0,
    holdMs: H.phase === 'reveal' ? Math.max(0, H.revealedAt + lookOf(H).hold * 1000 - now) : 0,
    duree: n ? n.duree : 0, reveal: null, fin: H.fin ? H.scen.fins[H.fin] : null
  };
  if (n && (H.phase === 'question' || H.phase === 'suspense' || H.phase === 'reveal' || H.phase === 'video')) {
    const qs: Record<string, { q: string; options: string[] }> = {};
    Object.keys(n.questions).forEach((rid) => {
      const q = n.questions[rid], pm = H.perm[rid] || q.options.map((_, i) => i);
      qs[rid] = { q: q.q, options: pm.map((i) => q.options[i].t) };
    });
    pub.node = { id: H.nodeId as string, titre: n.titre, heure: n.heure, recit: n.recit, questions: qs, info: n.info || {} };
  }
  if (H.phase === 'reveal') {
    const last = H.history[H.history.length - 1];
    pub.reveal = {};
    last.results.forEach((r) => { pub.reveal![r.pid] = { opt: r.shown, ok: r.ok, fb: r.fb, points: r.points, good: r.goodText }; });
  }
  return pub;
}
