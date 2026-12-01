import type { Decor } from '../types';
import { bureaux } from './bureaux';
import { cuisine } from './cuisine';
import { entrepot } from './entrepot';
import { mrs } from './mrs';
import { labo } from './labo';

/** Tous les décors disponibles, par identifiant (champ « decor » des scénarios). */
export const DECORS: Record<string, Decor> = { bureaux, cuisine, entrepot, mrs, labo };
