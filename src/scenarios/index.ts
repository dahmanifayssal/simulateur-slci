/* Scénarios fournis avec le simulateur, dans l'ordre du menu d'accueil.
 * Chaque scénario est un fichier JSON (format : docs/SCENARIOS.md, contrôle : src/engine/validate.ts).
 * Pour en ajouter un : créer le fichier JSON ici et l'ajouter à la liste ci-dessous.
 */
import type { Scenario } from '../types';
import archives from './archives-r2.json';
import gaz from './gaz-chaufferie.json';
import cuisine from './cuisine-friteuse.json';
import entrepot from './entrepot-charge.json';
import mrs from './mrs-nuit.json';
import hopital from './hopital-labo.json';

export const SCENARIOS: Scenario[] = [archives, gaz, cuisine, entrepot, mrs, hopital] as unknown as Scenario[];
