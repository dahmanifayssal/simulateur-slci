/* Fichier généré à partir de scene.js lors de la restructuration (voir ARCHITECTURE.md). */
/** Étage : 0 = rez, 1 = 1er, 2 = 2e. */
export type Floor = number;
export type Point = [number, number];
export const NS = 'http://www.w3.org/2000/svg';
export const W = 1000, H = 520;
/** niveau des pieds de chaque étage */
export const FLOOR: Record<Floor, number> = { 0: 468, 1: 338, 2: 208 };
/** plafond de chaque étage */
export const TOP: Record<Floor, number> = { 0: 344, 1: 214, 2: 84 };
export const STAIR: Record<Floor, Point> = { 2: [535, 208], 1: [535, 338], 0: [560, 468] };
export const STAIR_MID: Record<string, Point> = { '2-1': [592, 273], '1-0': [592, 403] };
export function hash(v: unknown): number { var h = 0; var s = String(v || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
export function floorOf(y: number): Floor { return y > 400 ? 0 : y > 270 ? 1 : 2; }
export function rnd(seed: number): number { var x = Math.sin(seed * 999) * 10000; return x - Math.floor(x); }
