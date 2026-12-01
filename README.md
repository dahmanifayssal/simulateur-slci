# Simulateur SLCI — exercice de crise en équipe (prototype)

Jeu de rôle pour préparer le service de lutte contre l'incendie (SLCI) :

- **Écran de salle** (ordinateur + projecteur) : situation, chrono de l'exercice, compte à rebours par étape, jauge « Situation », réponses de chaque rôle, puis débriefing.
- **Téléphones** : chacun scanne le QR code, entre son prénom, reçoit un rôle (chef d'intervention, équipier de 1re intervention, serre-file, appel et accueil des secours, secouriste) et répond aux questions de son rôle.
- **Scénario évolutif** : chaque réponse améliore ou aggrave la situation. Selon la gravité atteinte, le scénario prend un autre chemin (par exemple « Feu éteint » ou « Le feu se propage »), et la fin dépend du résultat.
- **Timings** : temps de réaction de chaque participant, durée de chaque étape, durée totale. Une bonne réponse rapide rapporte plus de points.
- **Rôles du SLCI fixés** : six rôles dans chaque scénario (chef d'intervention, équipier de 1re intervention, serre-file, appel et accueil des secours, responsable technique, secouriste), chacun avec une question à chaque étape. L'écran d'attente montre la composition de l'équipe et signale les rôles « À POURVOIR ». Avant la première étape, chacun lit sa fiche de rôle sur son téléphone et confirme « J'ai compris mon rôle ».
- **Titulaires et observateurs** : 1 à 3 titulaires par rôle (2 par défaut, réglable). Au-delà, les participants deviennent observateurs : ils répondent à la place du rôle suivi pour leur score, sans modifier la situation ni apparaître dans le bâtiment. Recommandé : 6 à 18 titulaires ; les envois vers les téléphones sont groupés pour tenir les grands groupes sur l'offre gratuite de Supabase.
- **Bilan par rôle** au débriefing : bonnes réponses, temps moyen, absences de réponse et appréciation (rôle maîtrisé, à consolider, à retravailler), rôles non tenus signalés.
- **Scène animée** : l'écran de salle montre une coupe du bâtiment qui évolue en direct : le feu grandit ou s'éteint selon la jauge, la fumée envahit les étages si la porte coupe-feu est calée, les collègues évacuent par l'escalier, la personne en fauteuil rejoint l'espace d'attente sécurisé, les pompiers arrivent.
- **Avatars** : chaque participant a un personnage dans la tenue de son rôle (casque du chef, extincteur de l'équipier, fanion du serre-file, bloc-notes de l'accueil, croix du secouriste). Il se déplace dans la scène et réagit aux réponses (✓ ou !). On le retrouve sur son téléphone.
- **Style rétro (par défaut) ou classique** : au choix sur l'écran d'attente. Le style rétro ajoute une police pixel, des bannières « NIVEAU », des points qui s'envolent au-dessus des avatars, un effet d'écran cathodique et un tableau « HIGH SCORES ».
- **Musique et sons 8 bits** : composition originale générée par le navigateur (aucun fichier audio). La musique joue pendant le compte à rebours et accélère quand le temps presse ; sirène d'alarme, son de réponse reçue, jingles d'amélioration ou d'aggravation, fanfare de fin. Bouton « Son » pour couper. Les téléphones jouent un son de bonne ou de mauvaise réponse.
- **Vidéos (facultatif)** : chaque étape peut lancer une courte vidéo (.mp4) sur l'écran de salle avant la question ; les téléphones affichent « Regardez l'écran ».
- **Débriefing** : courbe de la situation, classement, déroulé chronologique, liste des points à retravailler avec la bonne réponse. Il s'imprime en PDF.

Aucun compte n'est nécessaire et aucune donnée n'est enregistrée sur un serveur : seul le navigateur de l'écran de salle garde la partie, ce qui permet de la reprendre s'il est rechargé.

## Scénarios disponibles

| Scénario | Décor | Points clés |
|---|---|---|
| Départ de feu au local d'archives | Bureaux R+2 | préalerte, reconnaissance, extincteur, porte coupe-feu, PMR, visiteur manquant |
| Fuite de gaz à la chaufferie | Bureaux R+2 | aucune étincelle, appel depuis l'extérieur, vanne de coupure, périmètre |
| Feu de friteuse en cuisine collective | Restaurant d'entreprise | feu de classe F, jamais d'eau, hotte et gaine d'extraction, brûlure |
| Incendie à la zone de charge de l'entrepôt | Bâtiment logistique | batteries, GPL, alerte en milieu bruyant, rayonnages, intérimaire |
| Feu de chambre la nuit en maison de repos | Maison de repos (nuit) | sauvetage, confinement, évacuation horizontale, porte coupe-feu calée |
| Feu au laboratoire de l'hôpital | Hôpital | sorbonne, produits inflammables, bouteilles de gaz, patients alités et sous oxygène |

Le contenu des scénarios (bonnes réponses, explications) est à relire et à adapter aux procédures internes de chaque site.

## Développement

Le code est en TypeScript, assemblé avec Vite. Il faut Node.js 20 ou plus récent.

```
npm install
npm run dev        # serveur de développement : http://localhost:5173
npm test           # tests unitaires du moteur et des scénarios (Vitest)
npm run build      # vérification des types puis site prêt à publier dans dist/
npm run test:e2e   # joue les six scénarios dans un navigateur sans écran (Playwright, après le build)
npm run check      # tout ce qui précède
```

Le dossier `dist/` est le site à publier : des fichiers statiques, plus `config.js` (réglages lus au démarrage, modifiables sans reconstruire). Organisation du code : voir [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Format des scénarios : [`docs/SCENARIOS.md`](docs/SCENARIOS.md).

Bibliothèques : QR code (qrcode-generator, MIT), client Supabase (MIT, chargé seulement en mode réel), police Press Start 2P (SIL OFL, licence dans `public/fonts/`).

## Deux modes

**Mode démo (config.js vide)** : tout se passe dans un seul navigateur. Ouvrez l'écran de salle dans un onglet, puis rejoignez la partie depuis d'autres onglets (un onglet = un joueur). Le bouton « + Joueur virtuel » ajoute des joueurs automatiques pour tester seul.

**Mode réel (vrais téléphones)** : la synchronisation passe par Supabase Realtime (canal « broadcast », sans table ni base de données).

1. Créer un projet Supabase dédié (région Europe).
2. Copier l'URL du projet et la clé publique (anon / publishable) dans `public/config.js` (ou directement dans `dist/config.js` d'un site déjà construit).
3. Publier le dossier `dist/` (GitHub Pages par le workflow fourni, Netlify, ou n'importe quel serveur web).
4. Ouvrir le site sur l'ordinateur de la salle → « Créer une partie ». Les téléphones scannent le QR code.

## Créer un scénario

Sur l'écran d'attente, « Télécharger le scénario (.json) » fournit le scénario actuel comme modèle. Modifiez-le (textes, rôles, questions, embranchements, durées), puis chargez-le avec « Importer un scénario ». Le fichier est vérifié au chargement (nœud de départ, suites et fins existantes).

## Ajouter une vidéo à une étape

Déposez le fichier dans un dossier `videos/` du site et ajoutez `"video": "videos/nom.mp4"` à l'étape voulue dans le fichier du scénario (`src/scenarios/*.json`, ou le fichier JSON importé). Les fichiers placés dans `public/videos/` sont copiés tels quels dans `dist/videos/`. La vidéo se lance automatiquement ; l'animateur peut la passer. Le compte à rebours ne démarre qu'à la fin de la vidéo. Utilisez du MP4 (H.264), 30 à 60 secondes au plus.

## Animer un autre scénario

La scène se pilote avec `sceneDepart` (scénario), puis `scene` et `sceneApres` (étapes). Les valeurs possibles sont décrites dans [`docs/SCENARIOS.md`](docs/SCENARIOS.md) (type `SceneState` dans `src/types.ts`). Chaque scénario choisit son décor avec `decor` : `bureaux`, `cuisine`, `entrepot`, `mrs` (maison de repos, de nuit) ou `labo` (hôpital). Chaque décor est un fichier de `src/scene/decors/` : position du feu, porte coupe-feu, compartiments, occupants et mobilier.

## Limites du prototype

- Toute personne qui connaît le code peut rejoindre la partie (pas de mot de passe). C'est suffisant pour une salle de formation.
- Pas encore d'éditeur visuel de scénarios ni d'historique des sessions.
- Le contenu du scénario de démonstration est à relire et à adapter aux procédures internes de chaque site.
