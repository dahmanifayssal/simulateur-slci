/* Calculs du débriefing : classement, bilan par rôle, points à retravailler. */
import type { GameState, HistoryEntry, Player, Result, Role } from '../types';
import { playersOf } from './roles';

export interface PlayerStat { pid: string; p: Player; n: number; good: number; avg: number | null }
export interface RoleStat { role: Role; titulaires: string[]; n: number; good: number; none: number; avg: number | null; niveau: 'ok' | 'mid' | 'ko' }

function avgMs(rs: Result[]): number | null {
  const ans = rs.filter((r) => r.ms != null);
  return ans.length ? ans.reduce((s, r) => s + (r.ms as number), 0) / ans.length : null;
}

/** Classement des participants, du meilleur score au plus faible. */
export function ranking(H: GameState): PlayerStat[] {
  return H.order.map((pid) => {
    const all: Result[] = [];
    H.history.forEach((st) => st.results.forEach((r) => { if (r.pid === pid) all.push(r); }));
    return { pid, p: H.players[pid], n: all.length, good: all.filter((r) => r.ok === 1).length, avg: avgMs(all) };
  }).sort((a, b) => b.p.score - a.p.score);
}

/** Bilan des titulaires de chaque rôle (les observateurs ne comptent pas). */
export function roleStats(H: GameState): RoleStat[] {
  return H.scen.roles.map((r) => {
    const rs: Result[] = [];
    H.history.forEach((st) => st.results.forEach((x) => { if (x.role === r.id && !x.obs) rs.push(x); }));
    const good = rs.filter((x) => x.ok === 1).length, pct = rs.length ? good / rs.length : 0;
    return {
      role: r, titulaires: playersOf(H, r.id), n: rs.length, good, none: rs.filter((x) => x.ok == null).length, avg: avgMs(rs),
      niveau: pct >= 0.8 ? 'ok' : pct >= 0.5 ? 'mid' : 'ko'
    };
  });
}

export function rework(H: GameState): { st: HistoryEntry; r: Result }[] {
  const out: { st: HistoryEntry; r: Result }[] = [];
  H.history.forEach((st) => st.results.forEach((r) => { if (r.ok !== 1) out.push({ st, r }); }));
  return out;
}

/** Valeurs de gravité étape par étape, en commençant par la situation de départ. */
export function gravityCurve(H: GameState): number[] {
  return [H.scen.graviteInitiale].concat(H.history.map((x) => x.apres));
}
