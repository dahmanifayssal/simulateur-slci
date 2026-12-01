/* Scénarios du simulateur SLCI.
 *
 * Format d'un scénario :
 *   id, titre, lieu, intro, graviteInitiale (0-100), debut (nœud de départ)
 *   roles : [{ id, nom, court, couleur, mission }]
 *   noeuds : { idNoeud: {
 *       titre, heure (heure fictive affichée), icone (fumee|feu|alarme|evac|secours|rassemblement|fin),
 *       recit (texte de l'écran principal), duree (secondes pour répondre),
 *       evolution (variation naturelle de la gravité à cette étape, avant les réponses),
 *       questions : { idRole: { q, options: [{ t, ok (1 = bonne, 0.5 = partielle, 0 = mauvaise), fb, g }] } },
 *       info : { idRole: "consigne affichée aux rôles sans question" },
 *       suite : "idNoeud" ou [{ siGraviteMax: n, va: "idNoeud" }, { siGraviteMin: n, va: ... }, { va: ... }]
 *   } }
 *   fins : { idFin: { titre, texte, icone } }  (un nœud "suite" peut pointer vers une fin)
 *
 * Facultatif :
 *   sceneDepart (scénario), scene et sceneApres (nœud) : état de la scène animée, cumulatif (voir scene.js).
 *     scene s'applique quand l'étape commence, sceneApres quand les réponses sont révélées.
 *   video (nœud) : chemin d'un fichier .mp4 lu sur l'écran de salle avant la question (ex. 'videos/prealerte.mp4').
 *
 * g = effet de la réponse sur la gravité de la situation (négatif = la situation s'améliore).
 * Un rôle tenu par plusieurs joueurs : on fait la moyenne de leurs effets.
 * Un rôle tenu mais sans réponse dans le temps : effet "sansReponse" du scénario.
 * Un rôle sans joueur : ignoré.
 */
window.SLCI_SCENARIOS = [
{
  id: 'archives-r2',
  decor: 'bureaux',
  titre: "Départ de feu au local d'archives",
  lieu: 'Bâtiment administratif, rez + 2 étages, environ 60 personnes présentes',
  intro: "Mardi, 10 h 12. Le détecteur de fumée du local d'archives (1er étage) déclenche une préalerte à la centrale incendie. Une collègue signale une odeur de brûlé dans le couloir. Chaque membre du SLCI joue son rôle depuis son téléphone : vos décisions font évoluer la situation.",
  graviteInitiale: 20,
  sansReponse: 10,
  debut: 'detection',
  // état de départ de la scène animée (voir scene.js) ; chaque étape ne précise que ce qui change
  sceneDepart: { alarme: null, feu: false, fumee: null, porte: 'calee', evac: 'aucune', pmr: 'bureau', pompiers: false, victime: false, manquant: false, comptage: false,
    avatars: { chef: 'accueil', epi: 'couloir1', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
  roles: [
    { id: 'chef', nom: "Chef d'intervention", court: 'Chef', couleur: '#F59E0B', mission: "Vous coordonnez le SLCI : vous décidez de l'alarme, de l'évacuation et vous êtes l'interlocuteur des pompiers." },
    { id: 'epi', nom: 'Équipier de 1re intervention', court: 'Équipier', couleur: '#EF4444', mission: "Vous faites la reconnaissance et, si c'est sans danger, vous attaquez le feu avec les moyens de première intervention." },
    { id: 'sf', nom: 'Serre-file', court: 'Serre-file', couleur: '#10B981', mission: "Vous évacuez votre zone, vérifiez que personne n'y reste, fermez les portes et rendez compte au point de rassemblement." },
    { id: 'acc', nom: 'Appel et accueil des secours', court: 'Accueil', couleur: '#3B82F6', mission: "Vous appelez le 112, accueillez les pompiers et leur transmettez les informations, les plans et les clés." },
    { id: 'sec', nom: 'Secouriste', court: 'Secouriste', couleur: '#A855F7', mission: "Vous prenez en charge les personnes blessées ou incommodées jusqu'à l'arrivée des secours." },
    { id: 'tech', nom: "Responsable technique", court: 'Technique', couleur: '#0EA5E9', mission: "Vous gérez les installations : coupure des énergies selon la procédure, ascenseurs, portes coupe-feu, désenfumage, accès des secours, et vous informez les pompiers sur les installations." },
  ],
  noeuds: {
    detection: {
      titre: 'Préalerte', heure: '10:12', icone: 'alarme', duree: 45, evolution: 0,
      scene: { alarme: 'pre', feu: 'couve', fumee: 'leger', avatars: { chef: 'tableau', epi: 'couloir1', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
      sceneApres: { avatars: { chef: 'tableau', epi: 'archives-porte', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
      recit: "La centrale incendie affiche « Préalerte – Archives 1er étage ». Une odeur de brûlé est signalée dans le couloir. Personne ne sait encore s'il y a réellement un feu.",
      questions: {
        tech: { q: "Préalerte au local d'archives. Que préparez-vous ?", options: [
          { t: "Je vais à la centrale incendie, je localise le détecteur et je me tiens prêt à couper l'électricité de la zone et à vérifier le rappel des ascenseurs", ok: 1, g: -3, fb: "Exact : le responsable technique se met en position pour agir sur les installations dès que le feu est confirmé." },
          { t: "Je réarme la centrale pour arrêter le signal", ok: 0, g: 15, fb: "Non : jamais de réarmement sans reconnaissance, le signal peut être un vrai feu." },
          { t: "Je continue mon intervention en cours au 2e étage", ok: 0, g: 6, fb: "Non : la préalerte vous concerne directement." }
        ]},
        chef: { q: 'La centrale passe en préalerte. Que faites-vous en premier ?', options: [
          { t: "J'envoie une reconnaissance sur place avec un moyen de communication et je mets l'équipe en alerte", ok: 1, g: -3, fb: "Oui : la préalerte sert à vérifier vite et à préparer l'équipe, sans perdre de temps." },
          { t: "Je déclenche tout de suite l'évacuation générale de tout le site", ok: 0.5, g: 3, fb: "Pas une faute si votre procédure le prévoit, mais sans reconnaissance vous ne savez pas quoi dire aux pompiers ni où envoyer l'équipe." },
          { t: "J'attends une deuxième alarme pour être sûr", ok: 0, g: 12, fb: "Non : chaque minute d'attente laisse le feu se développer. La préalerte impose une vérification immédiate." },
          { t: 'Je réarme la centrale, c\'est sûrement une fausse alarme', ok: 0, g: 18, fb: "Jamais sans vérification : réarmer masque peut-être un vrai départ de feu." }
        ]},
        epi: { q: 'Vous partez en reconnaissance au local d\'archives. Comment vous approchez-vous ?', options: [
          { t: "À deux, extincteur en main, je touche la porte et la poignée du dos de la main avant d'ouvrir prudemment", ok: 1, g: -3, fb: "Exact : jamais seul, un moyen d'extinction en main, et on vérifie la chaleur de la porte avant d'ouvrir." },
          { t: 'Seul et vite, et j\'ouvre la porte en grand pour bien voir', ok: 0, g: 15, fb: "Dangereux : un apport d'air brutal peut faire flamber le local, et seul personne ne peut donner l'alerte si vous êtes en difficulté." },
          { t: "Je prends l'ascenseur pour aller plus vite", ok: 0, g: 10, fb: "Non : en cas de suspicion d'incendie, on n'utilise pas l'ascenseur." }
        ]},
        sf: { q: 'Préalerte en cours. Que faites-vous ?', options: [
          { t: 'Je me prépare (chasuble, zone à vérifier) et je préviens calmement mes collègues de se tenir prêts', ok: 1, g: -3, fb: "Bien : vous gagnez du temps pour l'évacuation sans créer de panique." },
          { t: "J'évacue mon étage tout de suite, de ma propre initiative", ok: 0.5, g: 3, fb: "Compréhensible, mais une évacuation partielle sans consigne peut désorganiser la suite. Suivez la procédure de votre site." },
          { t: 'Je continue mon travail en attendant l\'alarme', ok: 0, g: 8, fb: "Non : la préalerte est le moment de se préparer." }
        ]},
        acc: { q: 'Préalerte en cours. Que préparez-vous ?', options: [
          { t: "Je rejoins l'accueil et je prépare les plans, les clés, la liste des présents et le registre des visiteurs", ok: 1, g: -3, fb: "Parfait : ces documents seront demandés par les pompiers dès leur arrivée." },
          { t: 'J\'appelle déjà le 112', ok: 0.5, g: 0, fb: "Pas interdit en cas de doute, mais vous n'avez encore aucune information précise à donner. Préparez-vous et appelez dès la confirmation." },
          { t: 'Je monte voir ce qui se passe au 1er étage', ok: 0, g: 10, fb: "Non : votre rôle est à l'accueil, la reconnaissance est faite par l'équipier." }
        ]},
        sec: { q: 'Préalerte en cours. Que faites-vous ?', options: [
          { t: 'Je prends la trousse de secours et je me tiens prêt à rejoindre le point de rassemblement', ok: 1, g: -3, fb: "Oui : vous serez opérationnel où les victimes arriveront." },
          { t: 'Je vais au local d\'archives pour aider', ok: 0, g: 8, fb: "Non : vous risquez d'être vous-même une victime. Votre place est au point de rassemblement." },
          { t: 'J\'attends à mon bureau qu\'on m\'appelle', ok: 0.5, g: 3, fb: "Vous perdrez du temps : prenez déjà votre matériel." }
        ]}
      },
      suite: 'confirmation'
    },

    confirmation: {
      titre: 'Feu confirmé', heure: '10:14', icone: 'feu', duree: 45, evolution: 10,
      scene: { feu: true, fumee: 'local' },
      sceneApres: { alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'archives', sf: 'etage2', acc: 'entree', sec: 'rassemblement' } },
      recit: "La reconnaissance confirme : des cartons et des papiers brûlent dans un coin du local d'archives. Flammes d'environ un mètre, la fumée commence à s'accumuler sous le plafond.",
      questions: {
        tech: { q: "Le feu est confirmé. Quelles installations gérez-vous ?", options: [
          { t: "Je vérifie que les ascenseurs sont rappelés au rez et à l'arrêt, que les portes coupe-feu se sont fermées, et je coupe l'électricité de la zone sinistrée si la procédure le prévoit", ok: 1, g: -4, fb: "Exact : on sécurise les installations sans gêner l'évacuation." },
          { t: "Je coupe l'électricité générale de tout le bâtiment", ok: 0, g: 8, fb: "Pas sans réfléchir : une coupure générale peut bloquer un ascenseur occupé ou des équipements de sécurité. On suit la procédure du site." },
          { t: "Je n'interviens pas, c'est le travail des pompiers", ok: 0, g: 6, fb: "Non : bien gérer les installations facilite l'évacuation et l'intervention des secours." }
        ]},
        sec: { q: "Le feu est confirmé. Que faites-vous ?", options: [
          { t: "Je rejoins le point de rassemblement avec la trousse et je m'installe à l'écart de la fumée et de l'arrivée des secours", ok: 1, g: -3, fb: "Exact : vous serez prêt quand les premières personnes arriveront." },
          { t: "Je monte au 1er étage pour aider l'équipier", ok: 0, g: 8, fb: "Non : vous risquez de devenir une victime vous-même." }
        ]},
        epi: { q: 'Feu de papier et de carton. Quel extincteur utilisez-vous ?', options: [
          { t: 'Extincteur à eau pulvérisée avec additif (ou à poudre ABC)', ok: 1, g: -15, fb: "Exact : un feu de classe A (solides) s'éteint efficacement à l'eau pulvérisée ; la poudre ABC fonctionne aussi." },
          { t: 'Extincteur CO2', ok: 0, g: 10, fb: "Le CO2 est peu efficace sur un feu de papier : il n'éteint pas les braises et le feu reprend." },
          { t: 'Une couverture anti-feu', ok: 0, g: 10, fb: "La couverture convient à un petit feu de poêle ou de vêtement, pas à un tas de cartons en feu." }
        ]},
        chef: { q: 'Le feu est confirmé. Quelle décision prenez-vous ?', options: [
          { t: "Je fais déclencher l'alarme générale, je lance l'évacuation et je fais appeler le 112", ok: 1, g: -3, fb: "Oui : feu confirmé = alarme, évacuation et secours, même si l'équipier tente d'éteindre." },
          { t: "J'attends de voir si l'équipier réussit à l'éteindre", ok: 0, g: 15, fb: "Non : si l'extinction échoue, vous aurez perdu de précieuses minutes pour l'évacuation et les secours." },
          { t: 'Je fais évacuer seulement le 1er étage', ok: 0.5, g: 5, fb: "Insuffisant : la fumée monte vers le 2e étage, qui est le plus exposé." }
        ]},
        acc: { q: 'Vous appelez le 112. Que dites-vous ?', options: [
          { t: "Incendie, adresse exacte avec numéro, étage et local, personnes en danger ou blessées, accès pour les secours, mon numéro de rappel", ok: 1, g: -3, fb: "Parfait : des informations précises permettent d'engager les bons moyens au bon endroit." },
          { t: 'Il y a le feu chez nous, venez vite !', ok: 0, g: 10, fb: "Trop vague : sans adresse précise ni information sur les personnes, l'opérateur doit tout vous redemander." },
          { t: "J'appelle d'abord le directeur pour avoir son accord", ok: 0, g: 15, fb: "Non : l'appel aux secours n'attend pas d'autorisation." }
        ]},
        sf: { q: "L'alarme générale retentit. Comment évacuez-vous votre zone ?", options: [
          { t: "Par l'escalier, sans ascenseur, sans reprendre ses affaires, vers le point de rassemblement ; je ferme les portes derrière moi", ok: 1, g: -3, fb: "Exact : évacuer vite, fermer les portes pour freiner la fumée." },
          { t: 'Je laisse chacun reprendre ses affaires et son manteau', ok: 0, g: 5, fb: "Non : on perd du temps et des personnes restent en arrière." },
          { t: "J'envoie les personnes plus lentes vers l'ascenseur", ok: 0, g: 15, fb: "Jamais d'ascenseur en cas d'incendie : il peut s'arrêter ou s'ouvrir à l'étage du feu." }
        ]}
      },
      info: { sec: "Rejoignez le point de rassemblement avec votre trousse et préparez-vous à accueillir d'éventuelles victimes." },
      suite: [{ siGraviteMax: 30, va: 'evacuation' }, { va: 'propagation' }]
    },

    evacuation: {
      titre: 'Feu éteint, évacuation en cours', heure: '10:17', icone: 'evac', duree: 45, evolution: 0,
      scene: { feu: 'eteint', fumee: 'couloir', alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'archives-porte', sf: 'etage2', acc: 'entree', sec: 'rassemblement' } },
      sceneApres: { porte: 'fermee', pmr: 'refuge', evac: 'total', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "L'équipier a éteint le feu. Il reste de la fumée dans le couloir du 1er étage. L'évacuation est en cours. Au 2e étage, une collègue en fauteuil roulant ne peut pas descendre l'escalier.",
      questions: {
        tech: { q: "Il reste de la fumée au 1er. Que faites-vous du désenfumage ?", options: [
          { t: "J'actionne le désenfumage de la cage d'escalier s'il existe et je garde les portes fermées ; le désenfumage des locaux se décide avec les pompiers", ok: 1, g: -4, fb: "Exact." },
          { t: "J'ouvre toutes les fenêtres du 1er étage", ok: 0, g: 8, fb: "Non : l'apport d'air peut raviver les braises." }
        ]},
        sec: { q: "Une collègue panique dans l'escalier et refuse d'avancer. Que faites-vous ?", options: [
          { t: "Je lui parle calmement, je l'accompagne pas à pas sans la brusquer", ok: 1, g: -3, fb: "Exact : une personne rassurée avance plus vite qu'une personne bousculée." },
          { t: "Je la laisse, les autres doivent passer", ok: 0, g: 6, fb: "Non : elle risque de rester bloquée dans l'escalier." }
        ]},
        sf: { q: 'Votre collègue en fauteuil roulant ne peut pas descendre. Que faites-vous ?', options: [
          { t: "Je l'amène à l'espace d'attente sécurisé prévu (cage d'escalier protégée), elle n'y reste pas seule, et je signale sa position au chef d'intervention", ok: 1, g: -5, fb: "Exact : on la met en sécurité, on ne la laisse pas seule et on transmet sa position pour que les pompiers aillent la chercher." },
          { t: "Je la descends par l'ascenseur", ok: 0, g: 15, fb: "Non : l'ascenseur est interdit en cas d'incendie, sauf ascenseur d'évacuation spécifique utilisé selon la procédure." },
          { t: 'Elle attend à son bureau, les pompiers s\'en chargeront', ok: 0, g: 20, fb: "Non : personne ne connaît sa position, et son bureau n'est pas un lieu protégé." }
        ]},
        epi: { q: 'Le feu est éteint. Que faites-vous ensuite ?', options: [
          { t: 'Je ferme la porte du local, je surveille les reprises de feu à distance et je signale l\'extincteur utilisé', ok: 1, g: -5, fb: "Oui : un feu de papier peut reprendre, et un extincteur vide doit être remplacé." },
          { t: "J'ouvre les fenêtres et la porte pour évacuer la fumée", ok: 0, g: 8, fb: "Non : l'apport d'air peut raviver les braises et la fumée se répand dans le bâtiment. Le désenfumage se décide avec les pompiers." },
          { t: 'Je retourne à mon bureau, c\'est fini', ok: 0, g: 10, fb: "Non : rejoignez le point de rassemblement et rendez compte au chef d'intervention." }
        ]},
        chef: { q: "Un collègue veut remonter chercher son ordinateur portable au 1er étage. Que répondez-vous ?", options: [
          { t: 'Non : personne ne remonte avant le feu vert des pompiers', ok: 1, g: -3, fb: "Exact : la fumée reste toxique et un retour non contrôlé fausse le comptage." },
          { t: "D'accord, s'il fait vite", ok: 0, g: 15, fb: "Non : il s'expose à la fumée et plus personne ne sait où il se trouve." }
        ]},
        acc: { q: 'Les pompiers arrivent. Que faites-vous ?', options: [
          { t: "Je les accueille à l'entrée : feu au local d'archives du 1er, éteint ; une personne en fauteuil au 2e dans l'espace d'attente sécurisé ; je leur remets les plans et les clés", ok: 1, g: -5, fb: "Parfait : l'officier sait immédiatement où agir en priorité." },
          { t: 'Je les laisse entrer, ils connaissent leur métier', ok: 0, g: 15, fb: "Non : sans vos informations, ils perdent du temps à chercher le feu et les personnes." }
        ]}
      },
      info: { sec: "Vous êtes au point de rassemblement. Observez : quelqu'un semble-t-il incommodé ?" },
      suite: 'rassemblement'
    },

    propagation: {
      titre: 'Le feu se propage', heure: '10:17', icone: 'feu', duree: 40, evolution: 12,
      scene: { feu: 'propage', fumee: 'etage', porte: 'calee', alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'couloir1', sf: 'etage2', acc: 'entree', sec: 'rassemblement' } },
      sceneApres: { porte: 'fermee', pmr: 'refuge', evac: 'total', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "Le feu a gagné les étagères. Une fumée épaisse envahit le couloir du 1er étage : la porte coupe-feu du palier était calée ouverte. Des personnes du 2e étage n'ont pas encore évacué.",
      questions: {
        tech: { q: "Le feu s'étend. Que préparez-vous pour les pompiers ?", options: [
          { t: "Des accès dégagés (barrière, portail), l'emplacement de la colonne sèche et des bouches d'incendie, les clés, les plans et les coupures déjà faites", ok: 1, g: -4, fb: "Exact : les pompiers gagnent un temps précieux." },
          { t: "Je remonte couper le courant au tableau du 1er", ok: 0, g: 15, fb: "Non : on ne remonte pas dans un étage en feu." }
        ]},
        sec: { q: "Des collègues sortent en toussant. Que faites-vous ?", options: [
          { t: "Je les installe à l'air frais, assis, je surveille leur respiration et je signale les plus atteints aux secours", ok: 1, g: -4, fb: "Exact." },
          { t: "Je leur donne de l'eau et ils rentrent chez eux", ok: 0, g: 8, fb: "Non : une intoxication aux fumées peut s'aggraver plus tard." }
        ]},
        chef: { q: 'Le feu échappe au contrôle. Quelle décision prenez-vous ?', options: [
          { t: "Je retire l'équipe d'intervention, je fais fermer les portes, je confirme l'évacuation totale et j'attends les pompiers", ok: 1, g: -6, fb: "Exact : quand le feu dépasse la première intervention, la priorité est la sécurité des personnes." },
          { t: "J'envoie d'autres équipiers avec plus d'extincteurs", ok: 0, g: 20, fb: "Non : vous exposez votre équipe à un feu qui dépasse les moyens de première intervention." }
        ]},
        epi: { q: 'Votre extincteur est vide, le feu continue. Que faites-vous ?', options: [
          { t: 'Je recule en fermant la porte du local derrière moi', ok: 1, g: -10, fb: "Exact : fermer la porte prive le feu d'air et retient la fumée." },
          { t: 'Je vais chercher un deuxième extincteur et je continue', ok: 0, g: 15, fb: "Non : un feu qui a gagné les étagères dépasse la première intervention. Vous risquez d'être piégé par la fumée." }
        ]},
        sf: { q: 'Le couloir de votre étage est enfumé. Comment faites-vous évacuer ?', options: [
          { t: "Par l'autre chemin d'évacuation, en restant bas sous la fumée ; je retire la cale de la porte coupe-feu", ok: 1, g: -6, fb: "Exact : on évite la fumée, on reste bas et on rétablit le compartimentage." },
          { t: 'On traverse la fumée en courant', ok: 0, g: 15, fb: "Non : quelques inspirations de fumée peuvent suffire à faire perdre connaissance." },
          { t: 'Tout le monde remonte au 2e étage pour attendre', ok: 0, g: 10, fb: "Non : la fumée monte. On ne s'enferme dans un local, en signalant sa présence, que si aucune sortie n'est possible." }
        ]},
        acc: { q: 'La situation s\'aggrave. Que faites-vous ?', options: [
          { t: "Je rappelle le 112 pour signaler la propagation, la fumée et les personnes peut-être bloquées au 2e", ok: 1, g: -4, fb: "Oui : les secours adaptent les moyens engagés." },
          { t: "Rien, les pompiers sont déjà prévenus", ok: 0, g: 5, fb: "Les secours ne connaissent que la situation du premier appel : actualisez-la." }
        ]}
      },
      info: { sec: 'Préparez-vous à prendre en charge des personnes exposées à la fumée.' },
      suite: 'rassemblement'
    },

    rassemblement: {
      titre: 'Point de rassemblement', heure: '10:22', icone: 'rassemblement', duree: 45, evolution: 0,
      scene: { evac: 'total', pmr: 'refuge', pompiers: true, victime: true, manquant: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'victime' } },
      recit: "Au point de rassemblement, le comptage commence. Il manque Marc, un visiteur venu pour un rendez-vous. Une collègue qui est passée dans le couloir enfumé tousse beaucoup.",
      questions: {
        tech: { q: "L'officier des pompiers vous interroge sur les installations. Que lui dites-vous ?", options: [
          { t: "Les coupures faites (électricité, gaz), l'état des ascenseurs et du désenfumage, et les risques particuliers (chaufferie, local électrique)", ok: 1, g: -3, fb: "Exact." },
          { t: "Je ne sais pas, je suis sorti avec les autres", ok: 0, g: 6, fb: "Vous êtes la personne de référence pour les installations." }
        ]},
        sec: { q: 'Votre collègue a respiré de la fumée et tousse beaucoup. Que faites-vous ?', options: [
          { t: "Je l'éloigne de la fumée, je l'installe assise ou demi-assise au calme, je la surveille et je le signale aux secours", ok: 1, g: -5, fb: "Exact : position qui facilite la respiration, surveillance continue et prise en charge par les secours." },
          { t: "Je l'allonge à plat sur le dos", ok: 0, g: 6, fb: "Non : à plat, la respiration est plus difficile pour une personne qui tousse et manque d'air." },
          { t: 'Je lui donne un verre d\'eau et elle peut retourner travailler', ok: 0, g: 10, fb: "Non : une intoxication aux fumées peut s'aggraver plus tard. Elle doit être examinée." }
        ]},
        chef: { q: "Marc, un visiteur, manque à l'appel. Que faites-vous ?", options: [
          { t: "Je vérifie le registre des visiteurs, et j'informe immédiatement les pompiers de sa dernière position connue. Personne ne retourne le chercher", ok: 1, g: -5, fb: "Exact : seuls les pompiers, équipés, entrent rechercher une personne." },
          { t: 'J\'envoie un serre-file le chercher', ok: 0, g: 20, fb: "Non : vous risquez d'avoir deux victimes au lieu d'une." }
        ]},
        sf: { q: 'Vous arrivez au point de rassemblement. Que faites-vous ?', options: [
          { t: "Je rends compte au chef d'intervention : zone vérifiée, portes fermées, personnes présentes ou manquantes", ok: 1, g: -4, fb: "Oui : votre compte rendu permet de savoir si quelqu'un est encore dans le bâtiment." },
          { t: 'Je vais me mettre au chaud dans le bâtiment voisin', ok: 0, g: 10, fb: "Non : sans votre compte rendu, le comptage est faux." }
        ]},
        acc: { q: "L'officier des pompiers est sur place. Quel est votre rôle ?", options: [
          { t: "Je fais le lien entre le chef d'intervention et l'officier, je transmets la liste des présents et l'information sur Marc", ok: 1, g: -4, fb: "Exact : un seul canal d'information clair évite les erreurs." },
          { t: 'Je déplace les voitures du parking', ok: 0, g: 5, fb: "Ce n'est pas la priorité, sauf si les pompiers vous le demandent pour leur accès." }
        ]},
        epi: { q: 'Vous rejoignez le point de rassemblement. Que faites-vous ?', options: [
          { t: "Je rends compte au chef d'intervention : taille du feu, local, extincteur utilisé, porte fermée ou non", ok: 1, g: -3, fb: "Oui : ces informations sont précieuses pour l'officier des pompiers." },
          { t: 'Rien de particulier', ok: 0, g: 5, fb: "Votre observation du feu est une information importante pour les secours." }
        ]}
      },
      suite: 'finalerte'
    },

    finalerte: {
      titre: "Fin d'alerte", heure: '10:41', icone: 'fin', duree: 40, evolution: 0,
      scene: { alarme: null, feu: 'eteint', fumee: 'leger', pmr: 'sortie', manquant: false, comptage: true, avatars: { chef: 'pompiers', epi: 'rassemblement', sf: 'rassemblement', acc: 'rassemblement', sec: 'victime' } },
      recit: "Les pompiers ont sécurisé le bâtiment. Marc était sorti par l'arrière et s'était rendu au mauvais point de rassemblement : il est retrouvé sain et sauf. Il faut maintenant organiser la reprise.",
      questions: {
        tech: { q: "Avant la reprise, que faites-vous des installations ?", options: [
          { t: "Après accord des pompiers, je fais réarmer la centrale et contrôler la détection, les portes coupe-feu et l'électricité de la zone par des techniciens compétents", ok: 1, g: -3, fb: "Exact." },
          { t: "Je réarme tout de suite et je remets le courant partout", ok: 0, g: 10, fb: "Non : les installations doivent être contrôlées avant la remise en service." }
        ]},
        chef: { q: 'Qui autorise le retour du personnel dans le bâtiment ?', options: [
          { t: "L'officier des pompiers : on attend son feu vert", ok: 1, g: -3, fb: "Exact." },
          { t: "Moi, dès que la fumée a disparu", ok: 0, g: 10, fb: "Non : des fumées toxiques ou un risque de reprise peuvent subsister. C'est l'officier des pompiers qui décide." }
        ]},
        epi: { q: 'Que faites-vous des extincteurs utilisés ?', options: [
          { t: "Je les fais retirer et remplacer ou recharger avant la reprise d'activité", ok: 1, g: -3, fb: "Oui : un extincteur partiellement utilisé doit être considéré comme vide." },
          { t: 'Je les remets à leur place', ok: 0, g: 8, fb: "Non : au prochain incendie, il sera vide." }
        ]},
        sf: { q: "Que retenez-vous pour le débriefing ?", options: [
          { t: "Je note les difficultés : porte coupe-feu calée, consignes non suivies, visiteur au mauvais point de rassemblement", ok: 1, g: -3, fb: "Exact : ces constats nourrissent le plan d'action après l'exercice." },
          { t: 'Rien, tout s\'est bien terminé', ok: 0, g: 5, fb: "Chaque exercice, même réussi, doit déboucher sur des améliorations." }
        ]},
        acc: { q: "Que consignez-vous ?", options: [
          { t: "La chronologie : heure de l'alarme, de l'appel au 112, de l'arrivée des secours, de la fin d'alerte", ok: 1, g: -3, fb: "Oui : ces temps sont la base de l'analyse de l'intervention." },
          { t: 'Rien, les pompiers font leur rapport', ok: 0, g: 5, fb: "Votre chronologie interne est indispensable pour l'analyse de l'événement." }
        ]},
        sec: { q: 'Que faites-vous après l\'intervention ?', options: [
          { t: "Je reconstitue la trousse et je consigne les soins donnés dans le registre des premiers soins", ok: 1, g: -3, fb: "Exact." },
          { t: 'Je range la trousse telle quelle', ok: 0, g: 5, fb: "Une trousse incomplète ne servira pas au prochain incident, et les soins doivent être consignés." }
        ]}
      },
      suite: [{ siGraviteMin: 75, va: 'fin:echec' }, { va: 'fin:resultat' }]
    }
  },
  fins: {
    resultat: { titre: 'Incendie maîtrisé', icone: 'fin', texte: "Le feu est resté limité et tout le monde est en sécurité. Place au débriefing : comparez vos décisions et vos temps de réaction." },
    echec: { titre: 'Situation restée critique', icone: 'feu', texte: "Tout le monde est sorti, mais le feu a ravagé l'étage et des collègues ont été exposés à la fumée. Analysez les décisions qui ont fait basculer la situation." }
  }
}
];
