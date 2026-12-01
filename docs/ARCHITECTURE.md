# Architecture

Le simulateur est une application web statique : une seule page, sans serveur applicatif.
L'**écran de salle** fait autorité : il tient l'état de la partie, applique les règles et diffuse un état public.
Les **téléphones** n'envoient que des actions (rejoindre, « prêt », réponse) et affichent l'état reçu.

```
 Téléphones ──(join / ready / answer)──▶ Transport ──▶ Écran de salle
     ▲                                                     │ moteur (règles)
     └──────────────(state, toutes les 0,7 à 2 s)──────────┘ scène, sons, débriefing
```

## Arborescence

| Dossier / fichier | Contenu |
|---|---|
| `index.html` | page d'entrée : charge `config.js` (réglages) puis `src/main.ts` |
| `public/config.js` | réglages lus au démarrage, copiés tels quels dans `dist/` : modifiables chez le client sans reconstruire |
| `src/main.ts` | choix de la vue selon l'adresse (`?host=`, `?join=&play=1`, accueil) |
| `src/types.ts` | types partagés : scénario, état de partie, messages réseau |
| `src/engine/` | **moteur, sans affichage ni réseau** : `game.ts` (déroulé, points, gravité, état public), `roles.ts` (titulaires, observateurs, attribution), `stats.ts` (débriefing), `validate.ts` (contrôle des scénarios) |
| `src/net/transport.ts` | transport temps réel : Supabase Realtime (mode réel) ou BroadcastChannel (mode démo) |
| `src/host/` | écran de salle : `host.ts` (contrôleur : réception, boucle, sons, diffusion, boutons), `views.ts` (gabarits HTML) |
| `src/player/player.ts` | téléphone d'un participant |
| `src/home.ts` | page d'accueil |
| `src/scene/` | scène animée en SVG : `scene.ts` (montage, mise à jour, déplacements), `shell.ts` (bâtiment), `figure.ts` (personnages et avatars), `draw.ts` (mobilier), `decors/` (un fichier par décor), `geometry.ts` (étages, escalier) |
| `src/audio/audio.ts` | musique et effets 8 bits (Web Audio, sans fichier) |
| `src/scenarios/` | scénarios fournis, un fichier JSON chacun, listés dans `index.ts` |
| `src/styles/` | feuilles de style, importées dans l'ordre par `main.css` |
| `tests/unit/` | tests du moteur, des rôles et de chaque scénario (Vitest) |
| `tests/e2e/play-all.mjs` | partie complète de chaque scénario dans Chromium sans écran, avec un vrai téléphone simulé |

## Règles de conception

- **Le moteur ne touche ni au DOM, ni au son, ni au réseau.** Ses fonctions prennent l'état et l'heure (`now`), et le hasard par un paramètre `rng`, ce qui les rend testables. Elles renvoient ce qui s'est passé (alarme déclenchée, réponse acceptée…) ; le contrôleur de l'écran de salle en tire les sons et l'affichage.
- **Les bonnes réponses ne quittent jamais l'écran de salle avant la révélation.** `publicState()` n'envoie que les textes des options, dans un ordre mélangé par rôle et par étape ; les tests le vérifient.
- **Transport interchangeable.** `connect(code, onMsg)` renvoie un objet `{ send }`. Un relais installé chez le client (étape 2) n'aura qu'à fournir la même interface et un réglage dans `config.js`.
- **Diffusion groupée** : au plus un envoi d'état toutes les 700 ms, plus un rappel toutes les 2 s pour les téléphones qui se reconnectent.
- **Rien n'est stocké sur un serveur.** L'écran de salle garde la partie dans le `localStorage` du navigateur (reprise après rechargement) ; chaque onglet de téléphone garde son identifiant dans le `sessionStorage`.
- **Identifiants et classes CSS stables** : les tests de bout en bout s'appuient sur les identifiants des boutons (`#bStart`, `#bFirst`, `#bClose`, `#bNext`, `#pReady`, `[data-opt]`…).

## Publier

`npm run build` produit `dist/` (chemins relatifs : le site fonctionne dans n'importe quel dossier).
Le workflow `.github/workflows/pages.yml` construit, teste et publie `dist/` sur GitHub Pages à chaque envoi sur `main`
(une fois la source de GitHub Pages réglée sur « GitHub Actions » dans les paramètres du dépôt).
