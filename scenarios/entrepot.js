/* Scénario : départ de feu à la zone de charge des chariots élévateurs (bâtiment logistique). */
(function () {
function O(t, ok, g, fb) { return { t: t, ok: ok, g: g, fb: fb }; }
window.SLCI_SCENARIOS.push({
  id: 'entrepot-charge', decor: 'entrepot',
  titre: "Incendie à la zone de charge de l'entrepôt",
  lieu: 'Bâtiment logistique : entrepôt et zone de charge au rez, atelier au 1er, bureaux et vestiaires au 2e',
  intro: "Mercredi, 6 h 40, début de poste. Dans la zone de charge des chariots élévateurs, une batterie dégage une fumée âcre et crépite. L'entrepôt est bruyant et les caristes portent des protections auditives. Un camion est à quai.",
  graviteInitiale: 25, sansReponse: 10, debut: 'charge',
  sceneDepart: { alarme: null, feu: false, fumee: null, porte: 'fermee', evac: 'aucune', exutoires: false, pompiers: false,
    avatars: { chef: 'accueil', epi: 'couloir', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
  roles: [
    { id: 'chef', nom: "Chef d'équipe (chef d'intervention)", court: 'Chef', couleur: '#F59E0B', mission: "Vous décidez de l'alarme et de l'évacuation, et vous êtes l'interlocuteur des pompiers." },
    { id: 'epi', nom: 'Équipier de 1re intervention', court: 'Équipier', couleur: '#EF4444', mission: "Vous connaissez la zone de charge, les arrêts d'urgence et les extincteurs." },
    { id: 'sf', nom: 'Serre-file', court: 'Serre-file', couleur: '#10B981', mission: "Vous faites évacuer les allées, l'atelier et les vestiaires, malgré le bruit." },
    { id: 'acc', nom: 'Agent de quai, appel et accueil des secours', court: 'Quai', couleur: '#3B82F6', mission: "Vous appelez le 112, ouvrez l'accès du site et guidez les pompiers." },
    { id: 'sec', nom: 'Secouriste', court: 'Secouriste', couleur: '#A855F7', mission: "Vous prenez en charge les personnes incommodées." },
    { id: 'tech', nom: "Technicien de maintenance", court: 'Technique', couleur: '#0EA5E9', mission: "Vous gérez les installations : coupure des énergies selon la procédure, ascenseurs, portes coupe-feu, désenfumage, accès des secours, et vous informez les pompiers sur les installations." },
  ],
  noeuds: {
    charge: {
      titre: 'Batterie en feu', heure: '06:40', icone: 'feu', duree: 45, evolution: 8,
      scene: { feu: true, fumee: 'local', avatars: { chef: 'accueil', epi: 'feu-porte', sf: 'etage2', acc: 'accueil', sec: 'accueil' } },
      sceneApres: { alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'feu-porte', sf: 'etage2', acc: 'entree', sec: 'rassemblement' } },
      recit: "Une flamme apparaît au pied d'un chargeur de batterie. Fumée âcre, crépitements. Des bouteilles de GPL pour chariots sont stockées à quelques mètres. Dans les allées, personne ne semble avoir remarqué.",
      questions: {
        tech: { q: "Une batterie brûle au chargeur. Que faites-vous ?", options: [
          { t: "Je coupe l'alimentation des chargeurs au tableau ou à l'arrêt d'urgence et je fais dégager les accès pour les secours", ok: 1, g: -5, fb: "Exact." },
          { t: "Je débranche à la main la prise du chargeur en feu", ok: 0, g: 15, fb: "Danger : vous vous exposez au feu et au risque électrique." }
        ]},
        sec: { q: "L'alarme sonne. Que faites-vous ?", options: [
          { t: "Je prends la trousse, j'enfile mon gilet et je rejoins le point de rassemblement", ok: 1, g: -3, fb: "Exact." },
          { t: "Je vais voir la zone de charge", ok: 0, g: 8, fb: "Non : votre place est au point de rassemblement." }
        ]},
        epi: { q: 'Départ de feu au chargeur de batterie. Que faites-vous ?', options: [
          O("Je fais couper l'alimentation des chargeurs par l'arrêt d'urgence, j'attaque le départ de feu avec un extincteur adapté aux risques électriques en gardant une issue derrière moi, et je recule si la batterie continue de s'emballer", 1, -10, "Exact : on coupe d'abord le courant, on n'attaque que si c'est sans danger, et on se retire si la batterie s'emballe (les batteries au lithium peuvent se rallumer)."),
          O('Je lance un seau d\'eau sur la batterie sans couper le courant', 0, 20, 'Danger : risque d\'électrocution et de réaction de la batterie.'),
          O("Je conduis le chariot élévateur hors de la zone", 0, 15, "Non : vous vous mettez au contact d'une batterie qui peut s'emballer ou exploser.")
        ]},
        chef: { q: 'Quelle décision prenez-vous ?', options: [
          O("Alarme générale (sirène et flashs lumineux), évacuation de tout le bâtiment et appel au 112", 1, -3, "Exact : dans un entrepôt bruyant, l'alarme doit être visible autant qu'audible."),
          O('Je fais évacuer seulement la zone de charge', 0.5, 5, "Insuffisant : la fumée d'un feu de batterie est toxique et l'entrepôt est un grand volume ouvert."),
          O("Je laisse terminer le chargement du camion à quai", 0, 15, "Non : aucune activité ne continue pendant un départ de feu.")
        ]},
        sf: { q: 'Les caristes portent des protections auditives. Comment les alertez-vous ?', options: [
          O("Je passe dans les allées et aux postes bruyants pour les alerter de vive voix et par gestes, puis je les fais évacuer", 1, -5, "Exact : les personnes équipées de protections auditives peuvent ne pas entendre la sirène."),
          O('Je compte sur la sirène', 0, 10, 'Insuffisant dans un environnement bruyant.')
        ]},
        acc: { q: 'Vous appelez le 112. Que dites-vous ?', options: [
          O("Feu de batterie de chariot dans un entrepôt logistique, adresse et accès poids lourds, bouteilles de GPL à proximité, nombre de personnes présentes, mon numéro", 1, -3, "Exact : la présence de GPL change la façon dont les pompiers vont intervenir."),
          O("Il y a le feu à l'entrepôt", 0, 8, "Trop vague.")
        ]}
      },
      info: { sec: 'Préparez votre trousse et rejoignez le point de rassemblement.' },
      suite: [{ siGraviteMax: 35, va: 'controle' }, { va: 'racks' }]
    },
    controle: {
      titre: 'Feu éteint, batterie chaude', heure: '06:43', icone: 'evac', duree: 45, evolution: 0,
      scene: { feu: 'eteint', fumee: 'local', alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'feu-porte', sf: 'etage2', acc: 'entree', sec: 'rassemblement' } },
      sceneApres: { evac: 'total', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "Le départ de feu est éteint, mais la batterie reste très chaude et fume par moments. Les bouteilles de GPL sont toujours à quelques mètres.",
      questions: {
        tech: { q: "Le feu est éteint. Que faites-vous ?", options: [
          { t: "Je laisse la zone de charge hors tension et je vérifie que le sprinkleur et la détection restent en service", ok: 1, g: -4, fb: "Exact." },
          { t: "Je remets les chargeurs sous tension pour les autres chariots", ok: 0, g: 12, fb: "Non : la zone reste hors service jusqu'au contrôle." }
        ]},
        sec: { q: "Un cariste a les yeux qui piquent après la fumée de batterie. Que faites-vous ?", options: [
          { t: "Je rince ses yeux abondamment à l'eau pendant au moins 15 minutes et je le fais examiner", ok: 1, g: -3, fb: "Exact." },
          { t: "Je lui dis de se frotter les yeux", ok: 0, g: 5, fb: "Non : frotter aggrave l'irritation." }
        ]},
        epi: { q: 'La batterie fume encore. Que faites-vous ?', options: [
          O("Je n'y touche plus, j'établis une distance de sécurité, je surveille et je signale le risque de reprise", 1, -5, "Exact : une batterie peut se rallumer longtemps après l'extinction."),
          O('Je mets un autre chariot à charger sur la borne voisine', 0, 12, 'Non : la zone doit rester hors service.')
        ]},
        chef: { q: 'Que faites-vous des bouteilles de GPL ?', options: [
          O("Je les fais éloigner si c'est possible sans s'exposer ; sinon je signale leur emplacement exact aux pompiers", 1, -6, "Exact : des bouteilles de gaz chauffées par un feu peuvent exploser."),
          O('Rien, le feu est éteint', 0, 12, 'Le risque de reprise rend la présence de GPL dangereuse.')
        ]},
        sf: { q: 'Que vérifiez-vous ?', options: [
          O("L'atelier, les vestiaires et les sanitaires, puis je ferme les portes et je rends compte", 1, -4, "Exact."),
          O('Seulement l\'entrepôt', 0, 8, 'Des personnes peuvent se trouver aux vestiaires en début de poste.')
        ]},
        acc: { q: 'Les pompiers arrivent. Que préparez-vous ?', options: [
          O("Barrière ouverte, plans, emplacement du GPL et des produits stockés (fiches de données de sécurité), liste des présents", 1, -4, "Exact."),
          O("Rien de particulier", 0, 10, "Ces informations conditionnent la sécurité de l'intervention.")
        ]}
      },
      info: { sec: 'Au point de rassemblement, repérez les personnes qui ont respiré la fumée.' },
      suite: 'rassemblement'
    },
    racks: {
      titre: 'Le feu gagne les rayonnages', heure: '06:44', icone: 'feu', duree: 40, evolution: 12,
      scene: { feu: 'propage', fumee: 'couloir', exutoires: true, alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'couloir', sf: 'etage2', acc: 'entree', sec: 'rassemblement' } },
      sceneApres: { evac: 'total', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "Le feu s'étend aux palettes et aux cartons. Les exutoires de fumée s'ouvrent sur le toit, mais la fumée noire descend dans les allées.",
      questions: {
        tech: { q: "Le feu atteint les rayonnages. Que faites-vous ?", options: [
          { t: "Je vérifie que les exutoires sont ouverts et je signale aux pompiers l'état du sprinkleur et des réserves d'eau, sans retourner dans l'entrepôt", ok: 1, g: -5, fb: "Exact : les exutoires évacuent la fumée et la chaleur." },
          { t: "Je ferme les exutoires pour ne pas attiser le feu", ok: 0, g: 12, fb: "Non : sans exutoires, la fumée et la chaleur s'accumulent dans l'entrepôt." }
        ]},
        sec: { q: "Un collègue s'est tordu la cheville en courant. Que faites-vous ?", options: [
          { t: "Je l'aide à rejoindre le point de rassemblement, je l'installe et je surveille", ok: 1, g: -3, fb: "Exact." },
          { t: "Je le laisse dans l'allée, les pompiers le trouveront", ok: 0, g: 10, fb: "Non : il est exposé à la fumée." }
        ]},
        chef: { q: 'Le feu atteint les rayonnages. Votre décision ?', options: [
          O("Retrait immédiat de tout le monde, plus aucune tentative d'extinction, évacuation totale", 1, -6, "Exact : un feu de stockage en hauteur dépasse très vite la première intervention."),
          O("J'envoie deux équipiers avec le RIA (robinet d'incendie armé) attaquer le rayonnage", 0, 15, "Non : à ce stade, le risque d'effondrement et de fumées toxiques est trop élevé.")
        ]},
        epi: { q: 'La fumée descend dans votre allée. Que faites-vous ?', options: [
          O("Je rejoins la sortie de secours la plus proche en restant bas, sans traverser la fumée", 1, -6, "Exact."),
          O('Je vais sauver le chariot neuf garé au fond', 0, 15, 'Non : aucun matériel ne vaut une vie.')
        ]},
        sf: { q: "L'itinéraire habituel est enfumé. Que faites-vous ?", options: [
          O("Je fais utiliser la sortie de secours la plus proche, même si ce n'est pas celle d'habitude, et je vérifie l'atelier", 1, -5, "Exact : c'est pour cela qu'on doit connaître toutes les sorties."),
          O("Je fais passer tout le monde par l'entrée principale, comme d'habitude", 0, 12, "Non : on ne traverse pas la fumée.")
        ]},
        acc: { q: 'Que faites-vous ?', options: [
          O("Je rappelle le 112 (feu étendu aux stocks) et j'ouvre la barrière du site pour les camions de pompiers", 1, -4, "Exact."),
          O('Je déplace le camion à quai', 0, 10, 'Non : on ne s\'approche pas du bâtiment.')
        ]}
      },
      info: { sec: 'Mettez-vous à l\'abri au point de rassemblement.' },
      suite: 'rassemblement'
    },
    rassemblement: {
      titre: 'Point de rassemblement', heure: '06:52', icone: 'rassemblement', duree: 45, evolution: 0,
      scene: { evac: 'total', pompiers: true, victime: true, manquant: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'victime' } },
      recit: "Un intérimaire arrivé ce matin manque à l'appel. Un chauffeur routier veut déplacer son camion à quai. Un cariste qui a traversé la fumée tousse beaucoup.",
      questions: {
        tech: { q: "Que transmettez-vous aux pompiers ?", options: [
          { t: "Les plans, les coupures faites, l'emplacement du GPL, des batteries, des vannes du sprinkleur et des bouches d'incendie", ok: 1, g: -3, fb: "Exact." },
          { t: "Rien", ok: 0, g: 6, fb: "Vous êtes la référence pour les installations." }
        ]},
        chef: { q: "L'intérimaire manque. Que faites-vous ?", options: [
          O("Je vérifie la liste de pointage et j'informe immédiatement les pompiers de son dernier poste connu ; personne ne rentre", 1, -5, "Exact."),
          O('J\'envoie un collègue le chercher', 0, 20, 'Non : vous risquez une deuxième victime.')
        ]},
        sf: { q: 'Le chauffeur veut déplacer son camion à quai. Que faites-vous ?', options: [
          O("Je l'en empêche : personne ne s'approche du bâtiment sans l'accord des pompiers", 1, -4, "Exact."),
          O('Je le laisse faire', 0, 10, 'Non : il se met en danger et peut gêner les secours.')
        ]},
        sec: { q: 'Un cariste a respiré de la fumée et tousse. Que faites-vous ?', options: [
          O("Je l'éloigne de la fumée, je l'installe assis au calme, je le surveille et je le signale aux secours", 1, -4, "Exact : les fumées d'un feu de batterie et de plastiques sont particulièrement toxiques."),
          O('Je lui donne de l\'eau et il reprend son poste', 0, 10, 'Non : il doit être examiné.')
        ]},
        acc: { q: "L'officier des pompiers arrive. Que lui donnez-vous ?", options: [
          O("Les plans, l'emplacement du GPL, des batteries et des produits, et l'information sur l'intérimaire manquant", 1, -4, "Exact."),
          O('Rien', 0, 10, 'Ces informations sont essentielles.')
        ]},
        epi: { q: 'Que signalez-vous ?', options: [
          O("Ce que j'ai fait : coupure des chargeurs, extincteur utilisé, état de la batterie", 1, -3, "Oui."),
          O('Rien', 0, 5, 'Vos observations sont utiles aux pompiers.')
        ]}
      },
      suite: 'finalerte'
    },
    finalerte: {
      titre: "Fin d'alerte", heure: '07:30', icone: 'fin', duree: 40, evolution: 0,
      scene: { feu: 'eteint', fumee: 'leger', alarme: null, manquant: false, comptage: true, avatars: { chef: 'pompiers', epi: 'rassemblement', sf: 'rassemblement', acc: 'rassemblement', sec: 'victime' } },
      recit: "L'intérimaire était allé chercher un café au bâtiment voisin. Les pompiers ont sécurisé l'entrepôt. La zone de charge est hors service.",
      questions: {
        tech: { q: "Avant la reprise ?", options: [
          { t: "Je fais contrôler les chargeurs par un électricien et remettre en service le sprinkleur et les exutoires par des techniciens", ok: 1, g: -3, fb: "Exact." },
          { t: "Je relance tout pour reprendre l'activité", ok: 0, g: 10, fb: "Non." }
        ]},
        chef: { q: 'Avant la reprise ?', options: [
          O("La zone de charge reste condamnée jusqu'au contrôle des chargeurs et des batteries, et on analyse la cause", 1, -3, "Exact."),
          O('On reprend normalement', 0, 10, 'Non : la cause doit être identifiée et corrigée.')
        ]},
        sf: { q: "Qu'est-ce que l'histoire de l'intérimaire vous apprend ?", options: [
          O("Chaque nouvel arrivant doit recevoir dès son arrivée les consignes : alarme, sorties, point de rassemblement, et se faire pointer", 1, -3, "Exact : l'accueil des intérimaires fait partie de la prévention."),
          O('Rien, il a été retrouvé', 0, 5, 'Le comptage a été faussé : c\'est un point à corriger.')
        ]},
        epi: { q: 'Les extincteurs utilisés ?', options: [
          O('Je les fais remplacer avant la reprise', 1, -3, 'Exact.'),
          O('Je les remets en place', 0, 8, 'Non.')
        ]},
        acc: { q: 'Que consignez-vous ?', options: [
          O("La chronologie complète, de la détection à la fin d'alerte", 1, -3, "Oui."),
          O('Rien', 0, 5, 'Elle est indispensable pour l\'analyse.')
        ]},
        sec: { q: 'Après l\'intervention ?', options: [
          O('Je consigne les soins dans le registre et je reconstitue la trousse', 1, -3, 'Exact.'),
          O('Rien', 0, 5, 'Les soins doivent être consignés.')
        ]}
      },
      suite: [{ siGraviteMin: 75, va: 'fin:echec' }, { va: 'fin:resultat' }]
    }
  },
  fins: {
    resultat: { titre: 'Incendie maîtrisé', icone: 'fin', texte: "Le départ de feu a été traité à temps, tout le monde a été alerté malgré le bruit et les secours ont été bien informés." },
    echec: { titre: 'Entrepôt sinistré', icone: 'feu', texte: "Le feu a gagné les stocks : l'entrepôt est fortement endommagé. Analysez les décisions qui ont laissé le feu se développer." }
  }
});
})();
