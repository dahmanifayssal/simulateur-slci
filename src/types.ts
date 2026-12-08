/* Types partagés : scénarios, état de partie, messages réseau. */

export type RoleId = string;

export interface Role {
  id: RoleId;
  nom: string;
  court: string;
  couleur: string;
  mission: string;
  /** missions clés affichées sur la fiche de rôle (sinon fiche par défaut selon l'identifiant) */
  fiche?: string[];
}

/** 1 = bonne réponse, 0.5 = partielle, 0 = mauvaise */
export type Quality = 0 | 0.5 | 1;

export interface Option {
  t: string;
  ok: Quality;
  /** effet sur la gravité (négatif = amélioration) */
  g: number;
  fb: string;
}

export interface Question {
  q: string;
  options: Option[];
}

export interface SuiteRule {
  siGraviteMax?: number;
  siGraviteMin?: number;
  va: string;
}
export type Suite = string | SuiteRule[];

/** État de la scène animée (cumulatif d'étape en étape). */
export interface SceneState {
  alarme?: 'pre' | 'gen' | null;
  feu?: boolean | 'couve' | 'propage' | 'eteint';
  fumee?: 'leger' | 'local' | 'couloir' | 'etage' | null;
  porte?: 'fermee' | 'calee';
  evac?: 'aucune' | 'partiel' | 'total' | 'horizontale';
  pmr?: 'bureau' | 'refuge' | 'sortie';
  pompiers?: boolean;
  victime?: boolean;
  manquant?: boolean;
  comptage?: boolean;
  gaz?: boolean;
  vanne?: 'ouverte' | 'fermee';
  perimetre?: boolean;
  exutoires?: boolean;
  /** position de l'avatar de chaque rôle (nom de position du décor) */
  avatars?: Record<RoleId, string>;
}

export type Icone = 'fumee' | 'feu' | 'alarme' | 'evac' | 'secours' | 'rassemblement' | 'fin';

export interface ScenarioNode {
  titre: string;
  heure: string;
  icone: Icone;
  duree: number;
  evolution?: number;
  recit: string;
  questions: Record<RoleId, Question>;
  info?: Record<RoleId, string>;
  suite: Suite;
  scene?: SceneState;
  sceneApres?: SceneState;
  video?: string;
}

export interface Fin {
  titre: string;
  texte: string;
  icone: Icone;
}

export interface Scenario {
  id: string;
  decor?: string;
  titre: string;
  lieu: string;
  intro: string;
  graviteInitiale: number;
  sansReponse: number;
  debut: string;
  roles: Role[];
  noeuds: Record<string, ScenarioNode>;
  fins: Record<string, Fin>;
  sceneDepart?: SceneState;
}

/* ---------- état de partie (écran de salle) ---------- */

/** suspense : réponses closes, compte à rebours « Regardez l'écran » avant le résultat */
export type Phase = 'lobby' | 'intro' | 'pending' | 'video' | 'question' | 'suspense' | 'reveal' | 'finale' | 'end';
export type Style = 'retro' | 'classique';

export interface Player {
  name: string;
  role: RoleId;
  /** observateur : répond pour son score sans modifier la situation */
  obs: boolean;
  score: number;
  bot: boolean;
}

export interface Answer {
  /** index réel de l'option dans le scénario */
  opt: number;
  /** index affiché sur le téléphone (options mélangées) */
  shown: number;
  ms: number;
}

export interface Result {
  pid: string;
  obs: boolean;
  name: string;
  role: RoleId;
  opt: number | null;
  shown: number | null;
  text: string | null;
  ok: Quality | null;
  fb: string;
  ms: number | null;
  points: number;
  q: string;
  goodText: string;
  goodFb: string;
}

export interface HistoryEntry {
  nodeId: string;
  titre: string;
  heure: string;
  avant: number;
  apres: number;
  ms: number;
  results: Result[];
}

export interface GameState {
  code: string;
  scen: Scenario;
  phase: Phase;
  players: Record<string, Player>;
  order: string[];
  gravite: number;
  startedAt: number;
  endedAt: number;
  nodeId: string | null;
  nodeStartedAt: number;
  endsAt: number;
  answers: Record<string, Answer>;
  history: HistoryEntry[];
  nextId: string | null;
  fin: string | null;
  lastDelta: number;
  botN: number;
  style: Style;
  round: number;
  maxPerRole: number;
  ready: Record<string, boolean>;
  perm: Record<RoleId, number[]>;
  sceneState: SceneState | null;
  /** temps laissé pour regarder l'écran : index dans LOOK (0 = aucun … 3 = long) */
  look: number;
  /** heure de clôture des réponses, et heure prévue du résultat (phase suspense) */
  closedAt: number;
  revealAt: number;
  /** heure d'affichage du résultat sur l'écran de salle */
  revealedAt: number;
}

/* ---------- messages réseau ---------- */

export type ClientMsg =
  | { t: 'join'; pid: string; name: string }
  | { t: 'answer'; pid: string; node: string; opt: number }
  | { t: 'ready'; pid: string }
  | { t: 'hello' };

export interface PublicRole {
  id: RoleId;
  nom: string;
  court: string;
  couleur: string;
  mission: string;
  fiche: string[];
}

export interface PublicPlayer {
  pid: string;
  name: string;
  role: RoleId;
  obs: boolean;
  score: number;
}

export interface PublicNode {
  id: string;
  titre: string;
  heure: string;
  recit: string;
  questions: Record<RoleId, { q: string; options: string[] }>;
  info: Record<RoleId, string>;
}

export interface PublicReveal {
  opt: number | null;
  ok: Quality | null;
  fb: string;
  points: number;
  good: string;
}

export interface PublicState {
  t: 'state';
  code: string;
  phase: Phase;
  titre: string;
  gravite: number;
  style: Style;
  round: number;
  finKind: string | null;
  roles: PublicRole[];
  players: PublicPlayer[];
  ready: string[];
  node: PublicNode | null;
  answered: string[];
  remaining: number;
  /** phase suspense : millisecondes avant le résultat */
  countdown: number;
  /** phase reveal : millisecondes pendant lesquelles le téléphone garde « Regardez l'écran » avant le retour personnel */
  holdMs: number;
  duree: number;
  reveal: Record<string, PublicReveal> | null;
  fin: Fin | null;
}

export type NetMsg = ClientMsg | PublicState;
