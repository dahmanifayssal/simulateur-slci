/* Contrôle d'un scénario importé : renvoie un message d'erreur ou null. */
import type { Scenario } from '../types';

export function validateScenario(s: unknown): string | null {
  const sc = s as Partial<Scenario> | null;
  if (!sc || !Array.isArray(sc.roles) || !sc.roles.length) return 'aucun rôle';
  if (!sc.noeuds || !sc.debut || !sc.noeuds[sc.debut]) return 'nœud de départ introuvable';
  if (!sc.fins) return 'aucune fin';
  for (const id in sc.noeuds) {
    const n = sc.noeuds[id];
    const targets = typeof n.suite === 'string' ? [n.suite] : (n.suite || []).map((r) => r.va);
    if (!targets.length) return 'le nœud « ' + id + ' » n\'a pas de suite';
    for (const t of targets) {
      if (t.indexOf('fin:') === 0 ? !sc.fins[t.slice(4)] : !sc.noeuds[t]) return 'suite « ' + t + ' » introuvable (nœud ' + id + ')';
    }
  }
  return null;
}

/** Contrôles plus stricts utilisés par les tests sur les scénarios fournis. */
export function lintScenario(s: Scenario): string[] {
  const errs: string[] = [];
  const v = validateScenario(s); if (v) errs.push(v);
  const roleIds = new Set(s.roles.map((r) => r.id));
  for (const id in s.noeuds) {
    const n = s.noeuds[id];
    for (const rid in n.questions) {
      if (!roleIds.has(rid)) errs.push(id + ' : rôle inconnu « ' + rid + ' »');
      const q = n.questions[rid];
      const good = q.options.filter((o) => o.ok === 1).length;
      if (good !== 1) errs.push(id + '/' + rid + ' : ' + good + ' bonne(s) réponse(s) au lieu d\'une');
      if (q.options.length < 2) errs.push(id + '/' + rid + ' : moins de deux options');
    }
    if (!(n.duree > 0)) errs.push(id + ' : durée invalide');
  }
  return errs;
}
