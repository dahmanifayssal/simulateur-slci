# Format des scénarios

Un scénario est un fichier JSON. Les scénarios fournis sont dans `src/scenarios/` (à déclarer dans `src/scenarios/index.ts`) ;
l'animateur peut aussi en importer un depuis l'écran d'attente. Le type exact est `Scenario` dans `src/types.ts`.

## Scénario

| Champ | Description |
|---|---|
| `id` | identifiant court, unique |
| `titre`, `lieu`, `intro` | textes de l'écran d'attente et de la situation de départ |
| `decor` | `bureaux`, `cuisine`, `entrepot`, `mrs` ou `labo` |
| `graviteInitiale` | gravité de départ, de 0 (maîtrisée) à 100 (critique) |
| `sansReponse` | effet sur la gravité d'un rôle tenu qui ne répond pas à temps |
| `debut` | identifiant de la première étape |
| `roles` | `[{ id, nom, court, couleur, mission, fiche? }]` ; les six rôles du SLCI : `chef`, `epi`, `sf`, `acc`, `tech`, `sec` |
| `noeuds` | les étapes, par identifiant (voir ci-dessous) |
| `fins` | `{ idFin: { titre, texte, icone } }` ; la fin `echec` déclenche l'écran GAME OVER |
| `sceneDepart` | état de la scène animée au départ (facultatif) |

## Étape (`noeuds.<id>`)

| Champ | Description |
|---|---|
| `titre`, `heure`, `icone` | en-tête de l'étape ; `icone` : `fumee`, `feu`, `alarme`, `evac`, `secours`, `rassemblement`, `fin` |
| `recit` | texte affiché sur l'écran de salle et les téléphones |
| `duree` | secondes pour répondre |
| `evolution` | variation de la gravité à cette étape, avant les réponses (facultatif) |
| `questions` | `{ idRole: { q, options: [{ t, ok, fb, g }] } }` : `ok` vaut 1 (bonne), 0.5 (partielle) ou 0 (mauvaise), `fb` est l'explication, `g` l'effet sur la gravité (négatif = amélioration) |
| `info` | `{ idRole: "consigne" }` pour un rôle sans question à cette étape (facultatif) |
| `suite` | identifiant de l'étape suivante, `"fin:<idFin>"`, ou une liste de règles `[{ siGraviteMax, va }, { siGraviteMin, va }, { va }]` : la première qui s'applique est suivie |
| `scene`, `sceneApres` | état de scène appliqué au début de l'étape, puis à la révélation (cumulatif) |
| `video` | chemin d'un .mp4 lu avant la question (facultatif) |

## Calcul

- Chaque question a **une seule** bonne réponse (vérifié par les tests).
- Un rôle tenu par plusieurs titulaires : on fait la moyenne de leurs effets `g`. Les observateurs n'agissent pas sur la gravité.
- Gravité après l'étape = gravité + `evolution` + somme des effets par rôle, bornée entre 0 et 100.
- Points : bonne réponse 100 + jusqu'à 50 selon la rapidité ; partielle 40 ; mauvaise ou absente 0.

## État de la scène (`SceneState`)

| Champ | Valeurs |
|---|---|
| `alarme` | `pre` (préalerte), `gen` (alarme générale) |
| `feu` | `true`, `couve`, `propage`, `eteint` |
| `fumee` | `leger`, `local`, `couloir`, `etage` |
| `porte` | `fermee`, `calee` (porte coupe-feu) |
| `evac` | `aucune`, `partiel`, `total`, `horizontale` |
| `pmr` | `bureau`, `refuge`, `sortie` |
| `pompiers`, `victime`, `manquant`, `comptage`, `gaz`, `perimetre`, `exutoires` | `true` / `false` |
| `vanne` | `ouverte`, `fermee` |
| `avatars` | `{ idRole: position }` : `tableau`, `accueil`, `entree`, `escalier`, `feu`, `feu-porte`, `couloir`, `etage2`, `refuge`, `rassemblement`, `victime`, `pompiers`, `dehors`, `vanne`, `compartiment`, `chaufferie`, ou une position propre au décor |
