/* Petites fonctions utilitaires communes (affichage, stockage local, URL). */

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Échappe un texte avant de l'insérer dans du HTML ou du SVG. */
export function esc(s: unknown): string { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]); }

export function uid(n = 4): string {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}
export function mmss(ms: number): string { ms = Math.max(0, ms); const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
export function sec1(ms: number): string { return (ms / 1000).toFixed(1).replace('.', ',') + ' s'; }
export function clamp(v: number): number { return Math.max(0, Math.min(100, v)); }

export function lsGet<T>(k: string): T | null { try { return JSON.parse(localStorage.getItem(k) || 'null') as T | null; } catch (e) { return null; } }
export function lsSet(k: string, v: unknown): void { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
export function lsDel(k: string): void { try { localStorage.removeItem(k); } catch (e) { /* stockage indisponible */ } }
export function params(): URLSearchParams { return new URLSearchParams(location.search); }
export function baseUrl(): string { return location.origin + location.pathname; }

export function gravInfo(g: number): { lab: string; col: string } {
  if (g < 25) return { lab: 'Maîtrisée', col: '#16A34A' };
  if (g < 50) return { lab: 'Sous contrôle', col: '#84CC16' };
  if (g < 75) return { lab: 'Préoccupante', col: '#F59E0B' };
  return { lab: 'Critique', col: '#DC2626' };
}
export function okClass(ok: number | null): 'ok' | 'mid' | 'ko' { return ok === 1 ? 'ok' : ok === 0.5 ? 'mid' : 'ko'; }
export function okLabel(ok: number | null): string { return ok === 1 ? 'Bonne réponse' : ok === 0.5 ? 'Réponse partielle' : 'Mauvaise réponse'; }

export const ICONS: Record<string, string> = { fumee: '💨', feu: '🔥', alarme: '🔔', evac: '🚶', secours: '🚒', rassemblement: '📋', fin: '✅' };
