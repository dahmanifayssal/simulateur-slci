import type { Floor, Point } from './geometry';
export type { SceneState } from '../types';
import type { SceneState } from '../types';

export type Mood = 'ok' | 'mid' | 'ko' | null;
export type Pose = 'lit' | 'chaise' | 'fauteuil' | 'assis' | null | undefined;

export interface FigureOpts {
  seed: string;
  vest?: string;
  role?: string;
  mood?: Mood;
  scale?: number;
  stripe?: boolean;
  pose?: Pose;
  old?: boolean;
  gown?: boolean;
}

export interface AvatarOpts {
  seed: string;
  vest: string;
  role: string;
  mood?: Mood;
  size?: number;
}

/** Occupant du bâtiment (collègue, résident, patient). */
export interface Occupant {
  x: number;
  f: Floor;
  pose?: Pose;
  vest?: string;
  stripe?: boolean;
  old?: boolean;
  gown?: boolean;
  /** dessiner un bureau à son poste */
  desk?: boolean;
}

/** Description d'un décor : bâtiment R+2 commun, aménagement et occupants propres. */
export interface Decor {
  nom: string;
  night?: boolean;
  /** emplacement du départ de feu */
  fire: { x: number; f: Floor };
  fireScale?: number;
  /** position de la porte coupe-feu de l'étage du feu */
  porteX?: number;
  gaz?: { x: number; f: Floor };
  exutoires?: boolean;
  compDoors?: [number, Floor][];
  /** étage de l'évacuation horizontale (par défaut : étage du feu) */
  hFloor?: Floor;
  /** positions x de mise à l'abri dans le compartiment sûr */
  compSlots?: number[];
  /** foyers supplémentaires en cas de propagation : [x, étage, échelle] */
  propage?: [number, Floor, number][];
  pmr?: { x: number; f: Floor };
  people: Occupant[];
  pos?: Record<string, Point>;
  furnish(D: Decor): string;
}

export interface SceneAvatar {
  pid: string;
  name: string;
  role: string;
  couleur: string;
  mood: Mood;
  points: number;
  fail: boolean;
  win: boolean;
}

export interface SceneView {
  decor: string;
  scene: SceneState;
  gravite: number;
  players: SceneAvatar[];
}

export interface Ent {
  g: SVGGElement;
  x: number;
  y: number;
  q: Point[];
  tx: number;
  ty: number;
  html: string | null;
  delay: number;
  speed: number;
  seen?: boolean;
}
