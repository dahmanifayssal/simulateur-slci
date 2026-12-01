/* Scénario : fuite de gaz au rez-de-chaussée (bâtiment de bureaux). Format décrit dans scenarios.js. */
(function () {
function O(t, ok, g, fb) { return { t: t, ok: ok, g: g, fb: fb }; }
window.SLCI_SCENARIOS.push({
  id: 'gaz-chaufferie', decor: 'bureaux',
  titre: 'Fuite de gaz à la chaufferie',
  lieu: 'Bâtiment de bureaux, rez + 2 étages, environ 60 personnes présentes',
  intro: "Lundi, 8 h 50. Une forte odeur de gaz est signalée au rez-de-chaussée, près de la chaufferie. Le technicien de maintenance est absent aujourd'hui. Il n'y a ni feu ni fumée… pour l'instant. Une étincelle suffirait.",
  graviteInitiale: 25, sansReponse: 10, debut: 'odeur',
  sceneDepart: { alarme: null, feu: false, gaz: false, vanne: 'ouverte', porte: 'fermee', evac: 'aucune', pmr: 'bureau', pompiers: false, perimetre: false,
    avatars: { chef: 'accueil', epi: 'couloir', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
  roles: [
    { id: 'chef', nom: "Chef d'intervention", court: 'Chef', couleur: '#F59E0B', mission: "Vous décidez de l'évacuation, de l'appel des secours et de la coupure du gaz, et vous êtes l'interlocuteur des pompiers." },
    { id: 'epi', nom: 'Équipier de 1re intervention', court: 'Équipier', couleur: '#EF4444', mission: "Vous êtes le plus proche de la chaufferie. Votre priorité : ne créer aucune étincelle." },
    { id: 'sf', nom: 'Serre-file', court: 'Serre-file', couleur: '#10B981', mission: "Vous faites évacuer votre étage, vérifiez les locaux et rendez compte au point de rassemblement." },
    { id: 'acc', nom: 'Appel et accueil des secours', court: 'Accueil', couleur: '#3B82F6', mission: "Vous appelez les secours depuis un endroit sûr et vous guidez les pompiers à leur arrivée." },
    { id: 'sec', nom: 'Secouriste', court: 'Secouriste', couleur: '#A855F7', mission: "Vous prenez en charge les personnes incommodées." },
    { id: 'tech', nom: "Responsable technique", court: 'Technique', couleur: '#0EA5E9', mission: "Vous gérez les installations : coupure des énergies selon la procédure, ascenseurs, portes coupe-feu, désenfumage, accès des secours, et vous informez les pompiers sur les installations." },
  ],
  noeuds: {
    odeur: {
      titre: 'Odeur de gaz', heure: '08:50', icone: 'alarme', duree: 45, evolution: 5,
      scene: { gaz: true, avatars: { chef: 'tableau', epi: 'chaufferie', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
      recit: "Une odeur d'œuf pourri très marquée envahit le couloir près de la chaufferie. Des collègues commencent à en parler. L'accueil se trouve à quelques mètres.",
      questions: {
        tech: { q: "Odeur de gaz près de la chaufferie. Que faites-vous ?", options: [
          { t: "Je ne touche à aucun appareil électrique dans la zone, je me prépare à fermer la vanne générale extérieure et je fais en sorte que personne n'utilise l'ascenseur", ok: 1, g: -5, fb: "Exact : vous préparez la coupure sans créer d'étincelle." },
          { t: "Je coupe le disjoncteur de la chaufferie", ok: 0, g: 15, fb: "Danger : manœuvrer un disjoncteur dans la zone peut provoquer une étincelle." },
          { t: "Je relance la chaudière pour voir si l'odeur disparaît", ok: 0, g: 20, fb: "Danger majeur : allumage dans une atmosphère chargée de gaz." }
        ]},
        sec: { q: "L'évacuation commence. Que faites-vous ?", options: [
          { t: "Je prends la trousse, je sors avec les autres et je repère les personnes qui se sentent mal", ok: 1, g: -3, fb: "Exact." },
          { t: "Je reste à mon poste en attendant des instructions", ok: 0, g: 6, fb: "Non : tout le monde sort." }
        ]},
        chef: { q: "Odeur de gaz forte au rez. Quelle est votre décision ?", options: [
          O("Je fais évacuer tout le bâtiment dans le calme, à la voix, et je fais appeler le 112 depuis l'extérieur. Aucune manipulation électrique dans la zone", 1, -4, "Exact : en cas d'odeur de gaz forte, on évacue sans créer d'étincelle et on alerte depuis un endroit sûr."),
          O("J'attends que le technicien revienne pour avoir son avis", 0, 15, "Non : le gaz continue de s'accumuler. Une odeur forte impose d'agir tout de suite."),
          O("Je vais voir moi-même dans la chaufferie avec une lampe de poche", 0, 12, "Non : vous vous exposez inutilement et une lampe ordinaire peut produire une étincelle."),
          O("Je fais évacuer seulement le rez-de-chaussée", 0.5, 5, "Insuffisant : le gaz peut migrer par les gaines et les cages d'escalier. Tout le bâtiment doit sortir.")
        ]},
        epi: { q: "Vous êtes devant la chaufferie, l'odeur est très forte. Que faites-vous ?", options: [
          O("Si c'est sans risque, j'ouvre portes et fenêtres pour aérer, je ne touche à aucun interrupteur ni appareil, je n'utilise pas mon téléphone ici, puis je sors", 1, -6, "Exact : on aère, on ne crée aucune étincelle et on ne reste pas dans la zone."),
          O("J'allume la lumière de la chaufferie pour repérer la fuite", 0, 20, "Danger : actionner un interrupteur peut produire l'étincelle qui enflamme le mélange gaz-air."),
          O("Je coupe le tableau électrique général qui se trouve dans la chaufferie", 0, 15, "Non : manœuvrer un tableau dans la zone de la fuite peut provoquer une étincelle. La coupure électrique se décide avec les secours, à distance.")
        ]},
        sf: { q: "On vous demande d'évacuer votre étage. Comment procédez-vous ?", options: [
          O("Je fais sortir tout le monde calmement par l'escalier, sans ascenseur, sans allumer ni éteindre de lumières ou d'appareils", 1, -4, "Exact : en cas de fuite de gaz, on ne manipule rien d'électrique et on sort."),
          O("J'éteins les lumières et les ordinateurs de chaque bureau en partant", 0, 12, "Non : chaque interrupteur ou bouton est une source possible d'étincelle."),
          O("J'attends d'entendre la sirène avant de bouger", 0, 8, "Non : la consigne d'évacuation peut être donnée à la voix. On ne perd pas de temps.")
        ]},
        acc: { q: "Vous devez appeler les secours. L'accueil est à quelques mètres de la chaufferie. Que faites-vous ?", options: [
          O("Je sors du bâtiment, je m'éloigne et j'appelle le 112 depuis l'extérieur, puis je préviens le gestionnaire du réseau de gaz", 1, -4, "Exact : on n'utilise pas de téléphone dans la zone de la fuite. Le 112 envoie les pompiers ; le gestionnaire du réseau (Sibelga à Bruxelles, ORES en Wallonie, Fluvius en Flandre) intervient sur le réseau."),
          O("J'appelle le 112 tout de suite avec le téléphone fixe de l'accueil", 0, 8, "Risqué : vous restez près de la fuite et vous utilisez un appareil électrique. Sortez d'abord."),
          O("J'envoie un e-mail à tout le personnel pour qu'il sorte", 0, 10, "Trop lent et peu fiable : l'alerte doit être immédiate, et les secours doivent être appelés.")
        ]}
      },
      info: { sec: "Préparez votre trousse et sortez avec les autres. Restez attentif aux personnes qui se sentent mal." },
      suite: [{ siGraviteMax: 35, va: 'vanne' }, { va: 'accumulation' }]
    },
    vanne: {
      titre: 'Couper le gaz', heure: '08:53', icone: 'evac', duree: 45, evolution: 0,
      scene: { alarme: null, evac: 'partiel', avatars: { chef: 'entree', epi: 'entree', sf: 'etage2', acc: 'dehors', sec: 'rassemblement' } },
      sceneApres: { vanne: 'fermee', evac: 'total', pmr: 'sortie', avatars: { chef: 'dehors', epi: 'rassemblement', sf: 'rassemblement', acc: 'dehors', sec: 'rassemblement', tech: 'vanne' } },
      recit: "Le bâtiment se vide. La vanne de coupure générale du gaz se trouve à l'extérieur, contre la façade, près de l'entrée. Au 2e étage, une collègue en fauteuil roulant attend de l'aide.",
      questions: {
        tech: { q: "Le chef vous demande de fermer la vanne générale extérieure. Que faites-vous ?", options: [
          { t: "Je la ferme, je vérifie qu'elle est bien fermée, je note l'heure et j'en informe le chef", ok: 1, g: -5, fb: "Exact : l'heure de fermeture intéresse directement les pompiers et le gestionnaire du réseau." },
          { t: "Je la ferme puis je retourne dans la chaufferie vérifier si l'odeur diminue", ok: 0, g: 12, fb: "Non : on ne retourne pas dans la zone de la fuite." }
        ]},
        sec: { q: "Au point de rassemblement, un collègue asthmatique respire mal après être sorti en courant. Que faites-vous ?", options: [
          { t: "Je l'installe assis au calme, je l'aide à prendre son traitement habituel s'il l'a sur lui et j'alerte les secours si ça ne s'améliore pas", ok: 1, g: -3, fb: "Exact." },
          { t: "Je le fais allonger à plat", ok: 0, g: 5, fb: "Non : allongé à plat, il respire plus difficilement." }
        ]},
        chef: { q: "Que faites-vous de la vanne générale de gaz, à l'extérieur ?", options: [
          O("Je la fais fermer par une personne qui connaît la manœuvre, puisqu'elle est accessible sans danger à l'extérieur, et je note l'heure", 1, -8, "Exact : couper l'arrivée de gaz arrête l'alimentation de la fuite. On note l'heure pour les secours."),
          O("Je n'y touche pas, c'est le travail du gestionnaire de réseau", 0.5, 3, "Prudent, mais si la vanne est accessible sans danger, la fermer limite fortement le risque en attendant les secours."),
          O("J'envoie quelqu'un fermer la vanne intérieure de la chaufferie", 0, 15, "Non : on ne renvoie personne dans la zone de la fuite.")
        ]},
        sf: { q: "Votre collègue en fauteuil roulant ne peut pas descendre seule. Il n'y a ni feu ni fumée. Que faites-vous ?", options: [
          O("Je l'aide à descendre par l'escalier avec un ou deux collègues formés (ou une chaise d'évacuation), sans ascenseur", 1, -5, "Exact : sans fumée, l'escalier est praticable. L'ascenseur reste exclu : son moteur et ses contacts sont des sources d'étincelles."),
          O("Je l'envoie à l'ascenseur, c'est plus simple", 0, 12, "Non : l'ascenseur est une installation électrique, à proscrire en cas de fuite de gaz."),
          O("Elle reste à son bureau, les pompiers viendront", 0, 15, "Non : elle reste exposée et personne ne sait précisément où elle se trouve.")
        ]},
        epi: { q: "Vous êtes sorti. Que faites-vous ?", options: [
          O("Je rejoins le chef d'intervention et je lui dis ce que j'ai fait : fenêtres ouvertes, origine probable de la fuite", 1, -3, "Oui : ces informations serviront aux pompiers."),
          O("Je retourne fermer les fenêtres pour éviter les courants d'air", 0, 10, "Non : on ne retourne jamais dans le bâtiment.")
        ]},
        acc: { q: "Au 112, que dites-vous ?", options: [
          O("Odeur de gaz forte, adresse exacte, chaufferie au rez, bâtiment en cours d'évacuation, une personne à mobilité réduite au 2e, vanne générale fermée ou non, mon numéro", 1, -4, "Exact : l'opérateur peut adapter les moyens envoyés."),
          O("Ça sent le gaz chez nous, venez vite", 0, 8, "Trop vague : il manque l'adresse, l'endroit et la situation des personnes.")
        ]}
      },
      info: { sec: "Au point de rassemblement, repérez les personnes qui se plaignent de maux de tête ou de nausées." },
      suite: 'perimetre'
    },
    accumulation: {
      titre: 'Le gaz s\'accumule', heure: '08:54', icone: 'alarme', duree: 40, evolution: 12,
      scene: { evac: 'partiel', avatars: { chef: 'entree', epi: 'chaufferie', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
      sceneApres: { evac: 'total', vanne: 'fermee', pmr: 'sortie', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "L'odeur s'étend à tout le rez-de-chaussée. À l'étage, des collègues continuent de travailler : certains n'ont rien senti, d'autres terminent un appel.",
      questions: {
        tech: { q: "Le gaz s'étend. Que faites-vous ?", options: [
          { t: "Je ferme la vanne générale à l'extérieur si c'est sans danger et j'empêche l'accès au bâtiment", ok: 1, g: -6, fb: "Exact." },
          { t: "Je coupe l'électricité générale au tableau du rez", ok: 0, g: 15, fb: "Danger : le tableau est dans la zone où le gaz s'accumule." }
        ]},
        sec: { q: "Des collègues veulent rentrer chercher leurs affaires. Que faites-vous ?", options: [
          { t: "Je les en empêche calmement et je les garde au point de rassemblement", ok: 1, g: -3, fb: "Exact." },
          { t: "Je les laisse faire s'ils font vite", ok: 0, g: 10, fb: "Non : personne ne rentre avant le feu vert des pompiers." }
        ]},
        chef: { q: "Le gaz s'étend. Quelle décision prenez-vous ?", options: [
          O("Évacuation complète immédiate, sans exception, et interdiction de rentrer dans le bâtiment", 1, -6, "Exact : plus le gaz s'accumule, plus le risque d'explosion augmente."),
          O("Je laisse les collègues terminer leurs appels en cours", 0, 15, "Non : aucun appel ne justifie de rester dans un bâtiment où le gaz s'accumule.")
        ]},
        sf: { q: "Des collègues de votre étage ne bougent pas. Que faites-vous ?", options: [
          O("Je passe dans chaque local pour faire sortir tout le monde, sans toucher aux interrupteurs, et je descends en dernier", 1, -6, "Exact : vous êtes le dernier à quitter votre zone après l'avoir vérifiée."),
          O("Je crie depuis l'escalier et je descends sans vérifier", 0, 10, "Insuffisant : des personnes peuvent ne pas avoir entendu.")
        ]},
        epi: { q: "On vous propose d'aller chercher le détecteur de gaz portatif dans la chaufferie. Que répondez-vous ?", options: [
          O("Non : je reste dehors et j'empêche quiconque d'entrer", 1, -5, "Exact : les mesures seront faites par les pompiers, avec du matériel adapté."),
          O("J'y vais vite, ça aidera les pompiers", 0, 15, "Non : vous entrez dans une atmosphère potentiellement explosive.")
        ]},
        acc: { q: "La situation s'aggrave. Que faites-vous ?", options: [
          O("Je rappelle le 112 pour signaler que l'odeur s'étend et que des personnes sont encore à l'intérieur", 1, -4, "Oui : les secours adaptent leur intervention."),
          O("Rien, ils sont déjà prévenus", 0, 5, "Les secours ne connaissent que la situation du premier appel.")
        ]}
      },
      info: { sec: 'Restez dehors, à distance de la façade.' },
      suite: 'perimetre'
    },
    perimetre: {
      titre: 'Périmètre de sécurité', heure: '09:05', icone: 'secours', duree: 45, evolution: 0,
      scene: { evac: 'total', pompiers: true, perimetre: true, victime: true, avatars: { chef: 'rassemblement', epi: 'pompiers', sf: 'rassemblement', acc: 'pompiers', sec: 'victime' } },
      recit: "Les pompiers mesurent la concentration de gaz et installent un périmètre. Au point de rassemblement, un collègue sort une cigarette pour se calmer, un autre veut déplacer sa voiture garée devant la façade. Une collègue a mal à la tête et des nausées.",
      questions: {
        tech: { q: "Les pompiers demandent des informations techniques. Que leur donnez-vous ?", options: [
          { t: "L'emplacement de la chaufferie, des compteurs, de la vanne (fermée à telle heure), des tableaux électriques et des aérations", ok: 1, g: -4, fb: "Exact." },
          { t: "Rien, ils trouveront", ok: 0, g: 8, fb: "Non : vos informations font gagner du temps et évitent des erreurs." }
        ]},
        chef: { q: "Un collègue veut fumer une cigarette. Votre réaction ?", options: [
          O("J'interdis de fumer et je fais reculer tout le monde au-delà du périmètre fixé par les pompiers", 1, -5, "Exact : aucune flamme près d'une fuite de gaz, même à l'extérieur."),
          O("Je le laisse faire, on est dehors", 0, 15, "Non : le gaz peut s'échapper par les fenêtres ouvertes et la façade.")
        ]},
        sf: { q: "Un collègue veut démarrer sa voiture garée devant la façade. Que faites-vous ?", options: [
          O("Je l'en empêche : aucun moteur ne démarre près du bâtiment tant que les pompiers ne l'autorisent pas", 1, -4, "Exact : un démarreur ou un pot d'échappement peut être une source d'inflammation."),
          O("Je le laisse faire, sa voiture serait mieux ailleurs", 0, 12, "Non : démarrer un véhicule dans la zone est dangereux.")
        ]},
        sec: { q: "Une collègue qui était près de la chaufferie a mal à la tête et des nausées. Que faites-vous ?", options: [
          O("Je l'installe au repos à l'air frais, loin de la façade, je surveille et je la signale aux secours", 1, -4, "Exact : ces symptômes peuvent aussi venir d'une intoxication au monoxyde de carbone si la chaudière fonctionnait mal. Elle doit être examinée."),
          O("Je lui donne un café et elle rentre chez elle", 0, 6, "Non : elle doit être surveillée et examinée par les secours.")
        ]},
        acc: { q: "L'officier des pompiers vous interroge. Que lui transmettez-vous ?", options: [
          O("L'emplacement de la chaufferie, les plans, l'heure de fermeture de la vanne, la liste des présents et les personnes manquantes éventuelles", 1, -4, "Exact : il doit savoir où agir et qui pourrait encore être à l'intérieur."),
          O("Je le laisse chercher, il connaît son métier", 0, 12, "Non : vos informations lui font gagner un temps précieux.")
        ]},
        epi: { q: "Que signalez-vous aux pompiers ?", options: [
          O("Ce que j'ai senti et vu à la chaufferie, les fenêtres que j'ai ouvertes, l'emplacement des compteurs et des tableaux électriques", 1, -3, "Oui."),
          O("Rien, je n'ai pas trouvé la fuite", 0, 5, "Même sans avoir trouvé la fuite, vos observations sont utiles.")
        ]}
      },
      suite: 'reprise'
    },
    reprise: {
      titre: 'Fin d\'alerte', heure: '09:40', icone: 'fin', duree: 40, evolution: 0,
      scene: { gaz: false, perimetre: false, comptage: true, avatars: { chef: 'pompiers', epi: 'rassemblement', sf: 'rassemblement', acc: 'rassemblement', sec: 'victime' } },
      recit: "Les pompiers et le gestionnaire du réseau ont localisé la fuite sur un raccord de la chaudière. La zone est sécurisée, le gaz reste coupé.",
      questions: {
        tech: { q: "Qui remet le gaz en service ?", options: [
          { t: "Le gestionnaire du réseau ou un technicien agréé, après réparation ; je fais aussi contrôler la chaudière", ok: 1, g: -3, fb: "Exact." },
          { t: "Moi, je rouvre la vanne et je relance la chaudière", ok: 0, g: 12, fb: "Non : la remise en service se fait après contrôle par un professionnel." }
        ]},
        chef: { q: "Quand le personnel peut-il rentrer ?", options: [
          O("Quand les pompiers donnent leur feu vert ; le gaz ne sera rouvert qu'après réparation et contrôle par un professionnel", 1, -3, "Exact."),
          O("Dès que l'odeur a disparu", 0, 10, "Non : l'absence d'odeur ne garantit pas l'absence de danger.")
        ]},
        epi: { q: "On vous demande de rouvrir la vanne pour relancer le chauffage. Que répondez-vous ?", options: [
          O("Non : seul un professionnel rouvre le gaz, après réparation et contrôle de l'installation", 1, -3, "Exact."),
          O("D'accord, il fait froid", 0, 12, "Non : rouvrir le gaz sur une installation non contrôlée peut relancer la fuite.")
        ]},
        sf: { q: 'Que retenez-vous pour le débriefing ?', options: [
          O("Les difficultés rencontrées : collègues qui ne sortaient pas, évacuation de la personne en fauteuil, consignes mal connues", 1, -3, "Exact : c'est la base du plan d'amélioration."),
          O('Rien, personne n\'a été blessé', 0, 5, 'Chaque événement doit déboucher sur des améliorations.')
        ]},
        acc: { q: 'Que consignez-vous ?', options: [
          O("La chronologie : heure du signalement, de l'évacuation, de la coupure du gaz, de l'appel au 112 et de l'arrivée des secours", 1, -3, "Oui."),
          O('Rien', 0, 5, 'Votre chronologie est indispensable pour analyser l\'événement.')
        ]},
        sec: { q: 'Après l\'intervention ?', options: [
          O('Je consigne la prise en charge dans le registre des premiers soins et je vérifie que la collègue a été examinée', 1, -3, 'Exact.'),
          O('Rien de particulier', 0, 5, 'Les soins doivent être consignés.')
        ]}
      },
      suite: [{ siGraviteMin: 75, va: 'fin:echec' }, { va: 'fin:resultat' }]
    }
  },
  fins: {
    resultat: { titre: 'Fuite maîtrisée', icone: 'fin', texte: "Le bâtiment a été évacué sans étincelle, le gaz a été coupé et les secours ont pu travailler en sécurité." },
    echec: { titre: 'Risque d\'explosion trop élevé', icone: 'feu', texte: "Tout le monde est sorti, mais le gaz s'est accumulé trop longtemps et des gestes dangereux ont été commis. Analysez les décisions qui ont fait monter le risque." }
  }
});
})();
