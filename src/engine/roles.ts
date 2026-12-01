/* Rôles du SLCI : titulaires, observateurs, attribution automatique. Fonctions pures sur l'état de partie. */
import type { GameState, Role, RoleId } from '../types';

/** Missions clés par défaut, si le scénario ne fournit pas de fiche pour un rôle. */
export const ROLE_FICHES: Record<string, string[]> = {
  chef: ["Décide de l'alarme générale et de l'évacuation", "Fait appeler les secours et coordonne l'équipe", "Centralise le comptage et les informations", "Est l'interlocuteur unique de l'officier des pompiers"],
  epi: ["Fait la reconnaissance, jamais seul", "Attaque un feu naissant avec le bon moyen, sans prendre de risque", "Se retire et ferme les portes si le feu dépasse ses moyens", "Rend compte au chef d'intervention"],
  sf: ["Fait évacuer sa zone par les chemins sûrs", "Vérifie chaque local et ferme les portes", "Prend en charge les personnes à mobilité réduite", "Rend compte au point de rassemblement"],
  acc: ["Appelle le 112 avec un message complet", "Ouvre les accès et accueille les pompiers", "Remet plans, clés et informations", "Tient la chronologie de l'événement"],
  tech: ["Coupe les énergies selon la procédure (gaz, électricité)", "Vérifie ascenseurs, portes coupe-feu et désenfumage", "Ne crée aucun danger supplémentaire", "Informe les pompiers sur les installations"],
  sec: ["Prend en charge les blessés et les personnes incommodées", "Reste au point de rassemblement, hors de danger", "Surveille et transmet aux secours", "Consigne les soins"]
};
export function ficheOf(r: Role): string[] { return r.fiche || ROLE_FICHES[r.id] || []; }

export function roleById(H: GameState, id: RoleId): Role | undefined { return H.scen.roles.find((r) => r.id === id); }

/** Titulaires du rôle : leurs réponses font évoluer la situation. */
export function playersOf(H: GameState, roleId: RoleId): string[] {
  return H.order.filter((pid) => { const p = H.players[pid]; return p && p.role === roleId && !p.obs; });
}
/** Observateurs du rôle : ils répondent pour leur score seulement. */
export function obsOf(H: GameState, roleId: RoleId): string[] {
  return H.order.filter((pid) => { const p = H.players[pid]; return p && p.role === roleId && p.obs; });
}
export function allOf(H: GameState, roleId: RoleId): string[] {
  return H.order.filter((pid) => { const p = H.players[pid]; return p && p.role === roleId; });
}
export function maxPerRole(H: GameState): number { return H.maxPerRole || 2; }
export function emptyRoles(H: GameState): Role[] { return H.scen.roles.filter((r) => !playersOf(H, r.id).length); }

/** Rôle proposé à un nouvel arrivant : le rôle le moins pourvu sous le plafond, sinon observateur du rôle le moins suivi. */
export function autoRole(H: GameState): { role: RoleId; obs: boolean } {
  const roles = H.scen.roles;
  let best: RoleId | null = null;
  roles.forEach((r) => {
    const n = playersOf(H, r.id).length;
    if (n < maxPerRole(H) && (best === null || n < playersOf(H, best).length)) best = r.id;
  });
  if (best) return { role: best, obs: false };
  let o = roles[0].id;
  roles.forEach((r) => { if (obsOf(H, r.id).length < obsOf(H, o).length) o = r.id; });
  return { role: o, obs: true };
}

export function addPlayer(H: GameState, pid: string, name: string, bot = false): void {
  if (!H.players[pid]) {
    const a = autoRole(H);
    H.players[pid] = { name, role: a.role, obs: a.obs, score: 0, bot };
    H.order.push(pid);
  } else H.players[pid].name = name;
}

export function removePlayer(H: GameState, pid: string): void {
  delete H.players[pid];
  H.order = H.order.filter((p) => p !== pid);
}

/** Change le rôle d'un joueur depuis l'écran de salle ; « obs:<rôle> » le rend observateur. */
export function setPlayerRole(H: GameState, pid: string, value: string): void {
  const p = H.players[pid]; if (!p) return;
  if (value.indexOf('obs:') === 0) p.obs = true;
  else { p.role = value; p.obs = false; }
}

/** Applique le plafond de titulaires : les titulaires en trop deviennent observateurs, les observateurs comblent les places libres. */
export function rebalance(H: GameState): void {
  H.scen.roles.forEach((r) => { playersOf(H, r.id).slice(maxPerRole(H)).forEach((pid) => { H.players[pid].obs = true; }); });
  H.order.forEach((pid) => {
    const p = H.players[pid]; if (!p.obs) return;
    const a = autoRole(H);
    if (!a.obs) { p.role = a.role; p.obs = false; }
  });
}
