/* Scénario : feu dans une chambre de maison de repos, la nuit (évacuation horizontale). */
(function () {
function O(t, ok, g, fb) { return { t: t, ok: ok, g: g, fb: fb }; }
window.SLCI_SCENARIOS.push({
  id: 'mrs-nuit', decor: 'mrs',
  titre: 'Feu de chambre la nuit en maison de repos',
  lieu: 'Maison de repos : accueil et réfectoire au rez, chambres au 1er et au 2e, personnel de nuit réduit',
  intro: "Nuit de jeudi, 2 h 15. L'équipe de nuit est réduite. La centrale incendie signale un détecteur en alarme au 1er étage. La plupart des résidents dorment ; beaucoup ne peuvent pas se déplacer seuls.",
  graviteInitiale: 30, sansReponse: 10, debut: 'detection',
  sceneDepart: { alarme: null, feu: false, fumee: null, porte: 'fermee', evac: 'aucune', pompiers: false,
    avatars: { chef: 'poste', epi: 'couloir', sf: 'etage2', acc: 'tableau', sec: 'compartiment' } },
  roles: [
    { id: 'chef', nom: 'Infirmier(ère) de nuit, responsable', court: 'Infirmier', couleur: '#F59E0B', mission: "Vous coordonnez l'équipe de nuit, l'alerte et le comptage des résidents." },
    { id: 'epi', nom: 'Aide-soignant(e), 1re intervention', court: 'Soignant 1', couleur: '#EF4444', mission: "Vous êtes le plus proche de la chambre 101." },
    { id: 'sf', nom: 'Aide-soignant(e), évacuation', court: 'Soignant 2', couleur: '#10B981', mission: "Vous mettez les résidents à l'abri derrière les portes coupe-feu." },
    { id: 'acc', nom: 'Veilleur, appel et accueil des secours', court: 'Veilleur', couleur: '#3B82F6', mission: "Vous appelez le 112, ouvrez les accès et guidez les pompiers." },
    { id: 'sec', nom: 'Soignant(e), soins aux résidents', court: 'Soins', couleur: '#A855F7', mission: "Vous rassurez et soignez les résidents mis à l'abri." },
    { id: 'tech', nom: "Agent technique de garde", court: 'Technique', couleur: '#0EA5E9', mission: "Vous gérez les installations : coupure des énergies selon la procédure, ascenseurs, portes coupe-feu, désenfumage, accès des secours, et vous informez les pompiers sur les installations." },
  ],
  noeuds: {
    detection: {
      titre: 'Chambre 101', heure: '02:15', icone: 'alarme', duree: 50, evolution: 8,
      scene: { alarme: 'pre', feu: true, fumee: 'local', avatars: { chef: 'poste', epi: 'feu-porte', sf: 'etage2', acc: 'tableau', sec: 'compartiment' } },
      sceneApres: { alarme: 'gen', avatars: { chef: 'couloir', epi: 'feu-porte', sf: 'etage2', acc: 'entree', sec: 'compartiment' } },
      recit: "En arrivant devant la chambre 101, l'aide-soignant(e) voit de la fumée sous la porte : le fauteuil près de la fenêtre brûle. Madame R., 91 ans, est dans son lit, à deux mètres.",
      questions: {
        tech: { q: "La centrale signale la chambre 101. Que vérifiez-vous ?", options: [
          { t: "La localisation exacte, la fermeture des portes coupe-feu sur ventouses et le rappel des ascenseurs au rez", ok: 1, g: -4, fb: "Exact." },
          { t: "J'arrête la sirène pour ne pas réveiller les résidents", ok: 0, g: 12, fb: "Non : l'alarme doit continuer à prévenir le personnel." }
        ]},
        epi: { q: 'Le fauteuil brûle, Mme R. est dans son lit. Que faites-vous en premier ?', options: [
          O("Je sors d'abord Mme R. de la chambre, dans son lit si possible, et je referme la porte de la chambre derrière moi", 1, -10, "Exact : sauver la personne exposée, puis confiner le feu en fermant la porte."),
          O("J'attaque d'abord le fauteuil à l'extincteur, Mme R. reste dans son lit", 0, 12, "Non : si l'extinction échoue, Mme R. reste exposée à la fumée, qui est la première cause de décès."),
          O("J'ouvre la fenêtre pour évacuer la fumée", 0, 12, "Non : l'apport d'air active le feu.")
        ]},
        chef: { q: 'Quelle est votre première action ?', options: [
          O("Je déclenche l'alerte, je fais appeler le 112, je préviens le cadre de garde et je rejoins le 1er étage", 1, -4, "Exact : la nuit, l'équipe est réduite ; il faut des renforts au plus vite."),
          O("Je vais voir seul(e) sans prévenir personne", 0, 10, "Non : l'alerte et les secours passent avant tout.")
        ]},
        sf: { q: 'Que faites-vous au 1er étage ?', options: [
          O("Je ferme les portes des chambres du compartiment et je prépare le transfert des résidents derrière la porte coupe-feu", 1, -6, "Exact : l'évacuation horizontale vers un compartiment voisin est la première étape en milieu de soins."),
          O("Je réveille tous les résidents et je les fais descendre par l'escalier", 0, 12, "Non : une évacuation verticale de nuit, avec des personnes peu mobiles, est lente et dangereuse. On met d'abord à l'abri derrière une porte coupe-feu."),
          O('Je laisse les résidents dormir pour éviter la panique', 0, 10, 'Non : ceux du compartiment menacé doivent être mis à l\'abri.')
        ]},
        acc: { q: 'Vous appelez le 112. Que dites-vous ?', options: [
          O("Incendie dans une maison de repos, adresse exacte, chambre 101 au 1er étage, résidents peu mobiles, nombre de résidents et de membres du personnel, accès", 1, -4, "Exact : les secours engagent des moyens adaptés à une évacuation de personnes dépendantes."),
          O("J'appelle d'abord la direction pour savoir quoi faire", 0, 15, "Non : l'appel au 112 est immédiat.")
        ]},
        sec: { q: "Des résidents désorientés se réveillent et veulent sortir dans le couloir. Que faites-vous ?", options: [
          O("Je les rassure calmement, je les guide vers le compartiment sûr et je ne les laisse pas seuls", 1, -4, "Exact : une personne désorientée peut repartir vers le danger."),
          O('Je les enferme dans leur chambre', 0, 10, 'Non : ils doivent être accompagnés et mis à l\'abri.')
        ]}
      },
      suite: [{ siGraviteMax: 40, va: 'horizontale' }, { va: 'enfume' }]
    },
    horizontale: {
      titre: 'Mise à l\'abri', heure: '02:18', icone: 'evac', duree: 45, evolution: 0,
      scene: { porte: 'fermee', evac: 'aucune', avatars: { chef: 'couloir', epi: 'feu-porte', sf: 'couloir', acc: 'entree', sec: 'compartiment' } },
      sceneApres: { evac: 'horizontale', pompiers: true, avatars: { chef: 'compartiment', epi: 'couloir', sf: 'compartiment', acc: 'pompiers', sec: 'compartiment' } },
      recit: "Mme R. est sortie de la chambre, la porte est fermée : le feu reste confiné. Il faut maintenant mettre à l'abri les résidents du compartiment.",
      questions: {
        tech: { q: "Le feu est confiné dans la chambre 101. Que faites-vous ?", options: [
          { t: "Je vérifie que les portes coupe-feu du 1er sont fermées et je coupe l'électricité de la chambre depuis le tableau d'étage, hors de la zone enfumée", ok: 1, g: -4, fb: "Exact." },
          { t: "J'ouvre les fenêtres du couloir", ok: 0, g: 10, fb: "Non : l'apport d'air favorise le feu et la circulation de la fumée." }
        ]},
        sf: { q: 'Comment mettez-vous les résidents à l\'abri ?', options: [
          O("Je les transfère au-delà de la porte coupe-feu, dans leur lit ou en fauteuil, en commençant par les plus proches du feu", 1, -8, "Exact : c'est l'évacuation horizontale. Elle est rapide et ne nécessite pas d'escaliers."),
          O("Je les descends par l'ascenseur", 0, 15, "Non : l'ascenseur ne doit pas être utilisé en cas d'incendie."),
          O('Je les laisse dans leur chambre, porte ouverte pour les surveiller', 0, 12, 'Non : porte ouverte, la fumée entre dans la chambre.')
        ]},
        epi: { q: 'Mme R. est à l\'abri. Et le feu ?', options: [
          O("Je ne rouvre la porte et n'attaque le feu que si c'est sans danger (porte froide, pas de fumée épaisse) ; sinon la porte reste fermée", 1, -5, "Exact : une porte fermée retient le feu et la fumée pendant de précieuses minutes."),
          O('J\'ouvre grand la porte pour voir où en est le feu', 0, 15, 'Non : l\'apport d\'air peut provoquer un embrasement.')
        ]},
        chef: { q: 'Comment savoir si tous les résidents sont à l\'abri ?', options: [
          O("Je compte avec la liste nominative, chambre par chambre, et je transmets le résultat aux pompiers", 1, -5, "Exact."),
          O('Je me fie à ma mémoire', 0, 8, 'Non : la nuit et sous stress, la mémoire est trompeuse.')
        ]},
        acc: { q: 'Les pompiers arrivent. Que leur transmettez-vous ?', options: [
          O("Les clés et les plans, l'emplacement du feu, les résidents mis à l'abri et ceux qui ne peuvent pas se déplacer", 1, -4, "Exact."),
          O('Je les laisse chercher', 0, 12, 'Non.')
        ]},
        sec: { q: 'Mme R. tousse et respire mal. Que faites-vous ?', options: [
          O("Je l'installe en position demi-assise, je surveille sa respiration, j'applique le protocole de l'établissement et je la signale aux secours", 1, -4, "Exact."),
          O('Je la recouche à plat', 0, 6, 'Non : à plat, la respiration est plus difficile.')
        ]}
      },
      suite: 'pompiers'
    },
    enfume: {
      titre: 'Le couloir s\'enfume', heure: '02:19', icone: 'feu', duree: 40, evolution: 12,
      scene: { feu: 'propage', fumee: 'couloir', porte: 'calee', avatars: { chef: 'couloir', epi: 'feu-porte', sf: 'couloir', acc: 'entree', sec: 'compartiment' } },
      sceneApres: { porte: 'fermee', evac: 'horizontale', pompiers: true, avatars: { chef: 'compartiment', epi: 'compartiment', sf: 'compartiment', acc: 'pompiers', sec: 'compartiment' } },
      recit: "La porte de la chambre est restée ouverte : la fumée envahit le couloir du 1er. La porte coupe-feu du couloir est bloquée ouverte par un chariot de soins.",
      questions: {
        tech: { q: "Le couloir s'enfume. Que faites-vous ?", options: [
          { t: "J'actionne le désenfumage de l'escalier s'il existe et je vérifie que les autres portes coupe-feu se ferment", ok: 1, g: -5, fb: "Exact." },
          { t: "Je bloque la porte de l'escalier ouverte pour faciliter le passage", ok: 0, g: 12, fb: "Non : la fumée envahirait l'escalier." }
        ]},
        sf: { q: 'La porte coupe-feu est bloquée par un chariot. Que faites-vous ?', options: [
          O("Je retire le chariot, je transfère les résidents de l'autre côté et je referme la porte coupe-feu", 1, -10, "Exact : sans porte fermée, il n'y a plus de compartiment sûr."),
          O('Je laisse la porte ouverte pour passer plus facilement', 0, 15, 'Non : la fumée envahira aussi le compartiment voisin.')
        ]},
        epi: { q: 'La chambre 101 est ouverte et enfumée. Que faites-vous ?', options: [
          O("Je ferme la porte de la chambre si je peux le faire sans m'exposer, puis je quitte la fumée", 1, -6, "Exact."),
          O('Je reste dans le couloir enfumé pour surveiller', 0, 12, 'Non : vous vous intoxiquez.')
        ]},
        chef: { q: 'La situation s\'aggrave. Que faites-vous ?', options: [
          O("Je demande des renforts (rappel du personnel, cadre de garde) et j'informe les pompiers des résidents encore exposés", 1, -6, "Exact."),
          O('Je gère avec l\'équipe de nuit, inutile de déranger', 0, 10, 'Non : une équipe réduite ne peut pas tout faire seule.')
        ]},
        acc: { q: 'Que faites-vous ?', options: [
          O('Je rappelle le 112 : fumée dans le couloir du 1er, résidents en cours de transfert', 1, -4, 'Oui.'),
          O('Rien', 0, 5, 'Les secours doivent connaître l\'évolution.')
        ]},
        sec: { q: 'Des résidents arrivent enfumés dans le compartiment sûr. Que faites-vous ?', options: [
          O("Je les installe, je surveille leur respiration et je signale aux secours ceux qui sont incommodés", 1, -4, "Exact."),
          O('Je les remets au lit et je repars', 0, 8, 'Non : ils doivent être surveillés.')
        ]}
      },
      suite: 'pompiers'
    },
    pompiers: {
      titre: 'Un résident manque', heure: '02:30', icone: 'rassemblement', duree: 45, evolution: 0,
      scene: { pompiers: true, manquant: true, evac: 'horizontale', avatars: { chef: 'compartiment', epi: 'compartiment', sf: 'etage2', acc: 'pompiers', sec: 'compartiment' } },
      recit: "Les pompiers attaquent le feu. Le comptage montre qu'il manque M. D., chambre 202, un résident qui déambule souvent la nuit.",
      questions: {
        tech: { q: "Que remettez-vous aux pompiers ?", options: [
          { t: "Les plans, les clés passe-partout, les coupures faites et l'état du désenfumage", ok: 1, g: -3, fb: "Exact." },
          { t: "Rien", ok: 0, g: 6, fb: "Vous êtes la référence pour les installations." }
        ]},
        chef: { q: 'M. D. est introuvable. Que faites-vous ?', options: [
          O("Je le signale immédiatement aux pompiers et je fais chercher dans les zones non menacées, jamais dans la fumée", 1, -5, "Exact."),
          O("J'envoie un collègue le chercher dans le compartiment enfumé", 0, 15, "Non : seuls les pompiers équipés entrent dans la fumée.")
        ]},
        sf: { q: 'Où cherchez-vous ?', options: [
          O("Je vérifie chaque chambre, les sanitaires et le salon du 2e étage", 1, -4, "Exact : une personne qui déambule peut être dans un lieu inhabituel."),
          O('Je l\'attends au poste de nuit', 0, 8, 'Non : il faut chercher activement, en sécurité.')
        ]},
        acc: { q: 'Que dites-vous aux pompiers ?', options: [
          O("Le nom, la chambre et les habitudes de M. D., et les endroits déjà vérifiés", 1, -4, "Exact."),
          O('Rien de plus', 0, 8, 'Ces informations orientent les recherches.')
        ]},
        epi: { q: 'Que faites-vous maintenant ?', options: [
          O("Je reste dans le compartiment sûr avec les résidents et je rends compte de ce que j'ai fait", 1, -3, "Oui."),
          O('Je retourne vers la chambre 101', 0, 10, 'Non : la zone est aux pompiers.')
        ]},
        sec: { q: 'Les résidents sont inquiets. Que faites-vous ?', options: [
          O("Je les rassure, je reste présent(e) et je surveille les plus fragiles", 1, -3, "Exact."),
          O('Je les laisse seuls pour aider à chercher', 0, 6, 'Non : ils ne doivent pas rester sans surveillance.')
        ]}
      },
      suite: 'finalerte'
    },
    finalerte: {
      titre: "Fin d'alerte", heure: '03:10', icone: 'fin', duree: 40, evolution: 0,
      scene: { feu: 'eteint', fumee: 'leger', alarme: null, manquant: false, comptage: true, avatars: { chef: 'compartiment', epi: 'compartiment', sf: 'compartiment', acc: 'pompiers', sec: 'compartiment' } },
      recit: "M. D. était assis dans le salon du 2e. Le feu est éteint. La chambre 101 est inutilisable.",
      questions: {
        tech: { q: "Après l'incendie, que faites-vous des portes coupe-feu ?", options: [
          { t: "Je les fais contrôler, en particulier celle qui était bloquée, et je retire tout ce qui empêche leur fermeture", ok: 1, g: -3, fb: "Exact." },
          { t: "Je remets une cale, c'est plus pratique la nuit", ok: 0, g: 10, fb: "Non : une porte coupe-feu calée ne protège plus rien." }
        ]},
        chef: { q: 'Que faut-il organiser maintenant ?', options: [
          O("Reloger les résidents concernés, prévenir la direction, le médecin coordinateur et les familles, et consigner l'événement", 1, -3, "Exact."),
          O('Tout le monde retourne dans sa chambre', 0, 10, 'Non : les chambres touchées ne sont pas utilisables.')
        ]},
        sf: { q: 'Que retenez-vous pour le débriefing ?', options: [
          O("Pourquoi la porte coupe-feu était bloquée, le temps du transfert, les difficultés de la nuit", 1, -3, "Exact : les portes coupe-feu ne doivent jamais être calées."),
          O('Rien', 0, 5, 'Chaque événement doit déboucher sur des améliorations.')
        ]},
        epi: { q: 'Le matériel utilisé ?', options: [
          O("Je fais remplacer les extincteurs et je signale le matériel d'évacuation utilisé", 1, -3, "Exact."),
          O('Rien', 0, 6, 'Le matériel doit être de nouveau disponible.')
        ]},
        acc: { q: 'Que consignez-vous ?', options: [
          O("La chronologie : alarme, appel au 112, arrivée des secours, transfert des résidents, fin d'alerte", 1, -3, "Oui."),
          O('Rien', 0, 5, 'La chronologie est indispensable.')
        ]},
        sec: { q: 'Et Mme R. ?', options: [
          O("Je transmets son état au médecin et je consigne les soins", 1, -3, "Exact."),
          O('Rien de particulier', 0, 6, 'Elle doit être suivie médicalement.')
        ]}
      },
      suite: [{ siGraviteMin: 75, va: 'fin:echec' }, { va: 'fin:resultat' }]
    }
  },
  fins: {
    resultat: { titre: 'Résidents à l\'abri', icone: 'fin', texte: "La résidente exposée a été sauvée, le feu confiné et les résidents mis à l'abri derrière les portes coupe-feu." },
    echec: { titre: 'Nuit dramatique évitée de justesse', icone: 'feu', texte: "La fumée a envahi l'étage et plusieurs résidents ont été exposés. Analysez les décisions qui ont fait basculer la situation." }
  }
});
})();
