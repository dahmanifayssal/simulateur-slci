/* Scénario : feu de solvant au laboratoire d'un hôpital, patients hospitalisés à l'étage au-dessus. */
(function () {
function O(t, ok, g, fb) { return { t: t, ok: ok, g: g, fb: fb }; }
window.SLCI_SCENARIOS.push({
  id: 'hopital-labo', decor: 'labo',
  titre: 'Feu au laboratoire de l\'hôpital',
  lieu: "Hôpital : accueil au rez, laboratoire au 1er, unité d'hospitalisation au 2e",
  intro: "Vendredi, 14 h 20. Au laboratoire du 1er étage, un technologue transvase un solvant sous la sorbonne. Le flacon s'enflamme. Juste au-dessus, au 2e, des patients sont alités, dont un sous oxygène.",
  graviteInitiale: 25, sansReponse: 10, debut: 'solvant',
  sceneDepart: { alarme: null, feu: false, fumee: null, porte: 'fermee', evac: 'aucune', pompiers: false,
    avatars: { chef: 'couloir', epi: 'labo', sf: 'hospitalisation', acc: 'accueil', sec: 'hospitalisation' } },
  roles: [
    { id: 'chef', nom: 'Responsable de service (chef d\'intervention)', court: 'Responsable', couleur: '#F59E0B', mission: "Vous coordonnez l'alerte, l'évacuation et l'information des pompiers sur les produits." },
    { id: 'epi', nom: 'Technologue, 1re intervention', court: 'Technologue', couleur: '#EF4444', mission: "Vous êtes à la sorbonne. Vous connaissez les produits et les moyens d'extinction du labo." },
    { id: 'sf', nom: 'Infirmier(ère), évacuation', court: 'Infirmier', couleur: '#10B981', mission: "Vous mettez les patients du 2e à l'abri." },
    { id: 'acc', nom: 'Accueil, appel des secours', court: 'Accueil', couleur: '#3B82F6', mission: "Vous appelez le 112 et guidez les pompiers." },
    { id: 'sec', nom: 'Soignant(e), premiers soins', court: 'Soins', couleur: '#A855F7', mission: "Vous gérez les patients fragiles et les personnes incommodées." },
    { id: 'tech', nom: "Service technique", court: 'Technique', couleur: '#0EA5E9', mission: "Vous gérez les installations : coupure des énergies selon la procédure, ascenseurs, portes coupe-feu, désenfumage, accès des secours, et vous informez les pompiers sur les installations." },
  ],
  noeuds: {
    solvant: {
      titre: 'Le solvant s\'enflamme', heure: '14:20', icone: 'feu', duree: 45, evolution: 8,
      scene: { feu: true, fumee: 'local', avatars: { chef: 'couloir', epi: 'labo', sf: 'hospitalisation', acc: 'accueil', sec: 'hospitalisation' } },
      sceneApres: { alarme: 'gen', avatars: { chef: 'couloir', epi: 'labo', sf: 'hospitalisation', acc: 'entree', sec: 'hospitalisation' } },
      recit: "Un flacon de solvant brûle sous la sorbonne ; les flammes lèchent le haut de la hotte. À côté : l'armoire de sécurité des produits inflammables et trois bouteilles de gaz.",
      questions: {
        tech: { q: "Feu sous la sorbonne. Que faites-vous ?", options: [
          { t: "Je coupe l'arrivée de gaz du laboratoire à la vanne du couloir et je vérifie que la sorbonne reste en extraction", ok: 1, g: -5, fb: "Exact." },
          { t: "Je coupe la ventilation de la sorbonne", ok: 0, g: 12, fb: "Non : les vapeurs et la fumée se répandraient dans le labo." },
          { t: "Je coupe l'électricité générale de l'hôpital", ok: 0, g: 15, fb: "Non : des patients et des équipements vitaux en dépendent." }
        ]},
        epi: { q: 'Le solvant brûle sous la sorbonne. Que faites-vous ?', options: [
          O("Je baisse la vitre de la sorbonne, je coupe le gaz du poste et, si le feu reste confiné, j'utilise l'extincteur CO2", 1, -12, "Exact : baisser la vitre confine le feu ; le CO2 convient aux liquides inflammables dans un laboratoire et ne laisse pas de résidus."),
          O("Je jette de l'eau sur le flacon", 0, 20, "Non : le solvant peut flotter sur l'eau et répandre le feu."),
          O("Je retire le flacon en feu de la sorbonne", 0, 18, "Danger : vous risquez de renverser un liquide en feu sur vous et sur la paillasse.")
        ]},
        chef: { q: 'Quelle décision prenez-vous ?', options: [
          O("Alarme, évacuation du laboratoire, appel au 112, et je préviens l'unité du 2e étage", 1, -4, "Exact : l'unité située au-dessus doit être prévenue sans attendre."),
          O('Je laisse le technologue gérer et je reste en retrait', 0, 12, "Non : l'alerte et la coordination sont votre rôle.")
        ]},
        sf: { q: "Au 2e, on vous prévient d'un feu au labo juste en dessous. Que faites-vous ?", options: [
          O("Je ferme les portes des chambres et je prépare le transfert des patients au-delà de la porte coupe-feu du couloir", 1, -6, "Exact : on prépare l'évacuation horizontale sans attendre que la fumée arrive."),
          O("Je commence à descendre les patients par l'escalier", 0, 10, "Non : l'escalier passe à côté de l'étage du feu ; on met d'abord à l'abri sur le même niveau."),
          O('Rien, le feu est à l\'étage du dessous', 0, 12, 'Non : la fumée monte.')
        ]},
        acc: { q: 'Vous appelez le 112. Que dites-vous ?', options: [
          O("Incendie au laboratoire d'un hôpital, adresse, 1er étage, produits chimiques inflammables et bouteilles de gaz présents, patients alités au 2e", 1, -4, "Exact : la présence de produits chimiques et de gaz change l'intervention des pompiers."),
          O("Il y a un petit feu au labo", 0, 8, "Trop vague.")
        ]},
        sec: { q: 'Un patient sous oxygène doit être déplacé. Que faites-vous ?', options: [
          O("Je le transfère avec une bouteille d'oxygène portable et je ferme l'oxygène mural de la chambre", 1, -4, "Exact : le patient garde son oxygène, et on évite une arrivée d'oxygène inutile près d'un feu."),
          O("Je coupe son oxygène pour le déplacer plus facilement", 0, 10, "Non : l'arrêt de l'oxygène peut être grave pour lui."),
          O('Je le laisse dans sa chambre', 0, 10, 'Non : il doit être mis à l\'abri comme les autres.')
        ]}
      },
      suite: [{ siGraviteMax: 35, va: 'confine' }, { va: 'produits' }]
    },
    confine: {
      titre: 'Feu éteint, vapeurs', heure: '14:23', icone: 'evac', duree: 45, evolution: 0,
      scene: { feu: 'eteint', fumee: 'local', alarme: 'gen', evac: 'aucune', avatars: { chef: 'couloir', epi: 'feu-porte', sf: 'hospitalisation', acc: 'entree', sec: 'labo' } },
      sceneApres: { evac: 'horizontale', pompiers: true, avatars: { chef: 'entree', epi: 'rassemblement', sf: 'compartiment', acc: 'pompiers', sec: 'compartiment' } },
      recit: "Le feu est éteint dans la sorbonne, mais une odeur de solvant persiste et des vapeurs irritantes flottent dans le labo. Le technologue a les yeux qui piquent.",
      questions: {
        tech: { q: "Les vapeurs persistent. Que faites-vous ?", options: [
          { t: "Je maintiens la sorbonne en extraction, je garde le gaz du labo coupé et je fais isoler la ventilation générale si les vapeurs se répandent, selon la procédure", ok: 1, g: -4, fb: "Exact." },
          { t: "Je rouvre tout de suite le gaz du labo", ok: 0, g: 12, fb: "Non : pas de remise en service avant contrôle." }
        ]},
        epi: { q: 'Le feu est éteint. Que faites-vous ?', options: [
          O("Je laisse la sorbonne fermée et en marche, je quitte le labo, je ferme la porte et j'interdis l'accès", 1, -5, "Exact : la sorbonne continue d'aspirer les vapeurs."),
          O('Je nettoie tout de suite le solvant renversé', 0, 10, 'Non : vous vous exposez aux vapeurs. Le nettoyage se fait après évaluation, avec les protections adaptées.')
        ]},
        chef: { q: 'Que remettez-vous aux pompiers ?', options: [
          O("La liste des produits concernés, leurs fiches de données de sécurité et l'emplacement des bouteilles de gaz", 1, -5, "Exact."),
          O('Rien, le feu est éteint', 0, 10, 'Les pompiers doivent connaître les produits en présence.')
        ]},
        sf: { q: 'Au 2e, que faites-vous ?', options: [
          O("Je mets à l'abri, par précaution, les patients du compartiment situé au-dessus du labo, derrière la porte coupe-feu", 1, -5, "Exact."),
          O("Je les descends par l'ascenseur", 0, 15, "Non : pas d'ascenseur pendant une alerte incendie.")
        ]},
        sec: { q: 'Le technologue a les yeux irrités par les vapeurs. Que faites-vous ?', options: [
          O("Je rince ses yeux abondamment au lave-œil ou à l'eau courante pendant au moins 15 minutes et je le fais examiner", 1, -4, "Exact."),
          O('Je lui donne un collyre et il reprend son travail', 0, 8, 'Non : un rinçage prolongé et un examen sont nécessaires.')
        ]},
        acc: { q: 'Les pompiers arrivent. Que faites-vous ?', options: [
          O("Je les guide jusqu'au labo et je les mets en contact avec le responsable", 1, -4, "Exact."),
          O('Je leur indique l\'étage et je retourne à l\'accueil', 0, 6, 'Un guidage direct leur fait gagner du temps.')
        ]}
      },
      suite: 'pompiers'
    },
    produits: {
      titre: 'Les produits sont menacés', heure: '14:24', icone: 'feu', duree: 40, evolution: 12,
      scene: { feu: 'propage', fumee: 'etage', alarme: 'gen', porte: 'calee', avatars: { chef: 'couloir', epi: 'feu-porte', sf: 'hospitalisation', acc: 'entree', sec: 'hospitalisation' } },
      sceneApres: { porte: 'fermee', evac: 'horizontale', pompiers: true, avatars: { chef: 'entree', epi: 'rassemblement', sf: 'compartiment', acc: 'pompiers', sec: 'compartiment' } },
      recit: "Le feu gagne la paillasse. L'armoire des produits inflammables chauffe et les bouteilles de gaz sont exposées. Une fumée toxique envahit le couloir et la cage d'escalier.",
      questions: {
        tech: { q: "Les produits sont menacés. Que faites-vous ?", options: [
          { t: "Je confirme la coupure du gaz du labo, je vérifie le rappel des ascenseurs et la fermeture des portes coupe-feu, et je prépare plans et liste des bouteilles", ok: 1, g: -5, fb: "Exact." },
          { t: "Je vais fermer les robinets des bouteilles dans le labo", ok: 0, g: 18, fb: "Non : le labo est en feu." }
        ]},
        chef: { q: 'Quelle décision prenez-vous ?', options: [
          O("Évacuation de tout l'étage, plus aucune intervention, et je signale aux pompiers l'armoire et les bouteilles de gaz", 1, -6, "Exact : des bouteilles de gaz chauffées peuvent exploser."),
          O('Je fais sortir les bouteilles de gaz du labo', 0, 18, 'Non : vous exposez des personnes à un risque d\'explosion.')
        ]},
        epi: { q: 'Le feu se propage. Que faites-vous ?', options: [
          O("Je sors en fermant les portes derrière moi, sans traverser la fumée", 1, -6, "Exact."),
          O("Je reste pour tenter d'éteindre la paillasse", 0, 15, "Non : le feu dépasse la première intervention.")
        ]},
        sf: { q: 'La fumée monte vers le 2e. Que faites-vous ?', options: [
          O("Je transfère les patients derrière la porte coupe-feu et je prépare une évacuation vers un autre niveau si les pompiers la demandent", 1, -8, "Exact."),
          O("Je les fais descendre par l'ascenseur", 0, 15, "Non : l'ascenseur peut s'arrêter ou s'ouvrir dans la fumée.")
        ]},
        acc: { q: 'Que faites-vous ?', options: [
          O("Je rappelle le 112 : feu étendu, produits inflammables et bouteilles de gaz exposés", 1, -4, "Oui."),
          O('Rien', 0, 5, 'Les secours doivent connaître l\'évolution.')
        ]},
        sec: { q: 'Des membres du personnel arrivent incommodés par la fumée. Que faites-vous ?', options: [
          O("Je les éloigne de la fumée, je les installe au calme, je surveille et je les signale aux secours", 1, -4, "Exact."),
          O('Je les renvoie à leur poste', 0, 10, 'Non : ils doivent être examinés.')
        ]}
      },
      suite: 'pompiers'
    },
    pompiers: {
      titre: 'Un stagiaire manque', heure: '14:35', icone: 'rassemblement', duree: 45, evolution: 0,
      scene: { pompiers: true, manquant: true, evac: 'horizontale', avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'compartiment', acc: 'pompiers', sec: 'compartiment' } },
      recit: "Les pompiers interviennent au laboratoire. Au comptage, un stagiaire du labo manque. Au 2e, un patient veut retourner dans sa chambre chercher son téléphone.",
      questions: {
        tech: { q: "Que transmettez-vous aux pompiers ?", options: [
          { t: "Les plans, l'emplacement des vannes de gaz, des gaz médicaux et des tableaux électriques", ok: 1, g: -3, fb: "Exact." },
          { t: "Rien", ok: 0, g: 6, fb: "Vous êtes la référence pour les installations." }
        ]},
        chef: { q: 'Le stagiaire manque. Que faites-vous ?', options: [
          O("Je vérifie la liste des présents et j'informe immédiatement les pompiers ; personne ne retourne au labo", 1, -5, "Exact."),
          O("J'envoie un technologue vérifier le labo", 0, 15, "Non : le labo est une zone dangereuse.")
        ]},
        sf: { q: 'Un patient veut retourner chercher son téléphone. Que faites-vous ?', options: [
          O("Je refuse calmement : il reste dans le compartiment sûr, je ferai récupérer ses affaires plus tard", 1, -4, "Exact."),
          O('Je l\'accompagne rapidement', 0, 10, 'Non : vous vous exposez tous les deux.')
        ]},
        acc: { q: 'Que dites-vous aux pompiers ?', options: [
          O("Le nom du stagiaire, son dernier emplacement connu et les produits présents au labo", 1, -4, "Exact."),
          O('Rien de plus', 0, 8, 'Ces informations orientent les recherches.')
        ]},
        epi: { q: 'Que signalez-vous ?', options: [
          O("Le produit en cause, la quantité, ce que j'ai fait (vitre baissée, gaz coupé, extincteur utilisé)", 1, -3, "Oui."),
          O('Rien', 0, 5, 'Vos informations sont utiles.')
        ]},
        sec: { q: 'Les patients mis à l\'abri ?', options: [
          O("Je surveille les plus fragiles, en particulier le patient sous oxygène, et je vérifie ses réserves d'oxygène", 1, -3, "Exact."),
          O('Je les laisse seuls', 0, 8, 'Non : ils doivent rester surveillés.')
        ]}
      },
      suite: 'finalerte'
    },
    finalerte: {
      titre: "Fin d'alerte", heure: '15:20', icone: 'fin', duree: 40, evolution: 0,
      scene: { feu: 'eteint', fumee: 'leger', alarme: null, manquant: false, comptage: true, avatars: { chef: 'pompiers', epi: 'rassemblement', sf: 'compartiment', acc: 'rassemblement', sec: 'compartiment' } },
      recit: "Le stagiaire était à la cafétéria. Le laboratoire est fermé jusqu'à nouvel ordre.",
      questions: {
        tech: { q: "Avant de rouvrir le laboratoire ?", options: [
          { t: "Le gaz et la ventilation ne sont remis en service qu'après contrôle par les services techniques compétents", ok: 1, g: -3, fb: "Exact." },
          { t: "Je rouvre le gaz du labo", ok: 0, g: 10, fb: "Non." }
        ]},
        chef: { q: 'Avant de rouvrir le laboratoire ?', options: [
          O("Contrôle de la sorbonne et de l'armoire, ventilation, nettoyage par du personnel protégé, analyse de la cause", 1, -3, "Exact."),
          O('On rouvre dès que l\'odeur a disparu', 0, 10, 'Non : la cause et les dégâts doivent être évalués.')
        ]},
        epi: { q: 'Les solvants renversés et les déchets ?', options: [
          O("Je les fais traiter comme déchets dangereux, selon la procédure du laboratoire", 1, -3, "Exact."),
          O('Je les jette à l\'évier', 0, 10, 'Non.')
        ]},
        sf: { q: 'Que retenez-vous ?', options: [
          O("Le temps de mise à l'abri des patients, les difficultés liées à l'oxygène et la porte calée", 1, -3, "Exact."),
          O('Rien', 0, 5, 'Chaque événement doit déboucher sur des améliorations.')
        ]},
        acc: { q: 'Que consignez-vous ?', options: [
          O("La chronologie complète de l'événement", 1, -3, "Oui."),
          O('Rien', 0, 5, 'Elle est indispensable.')
        ]},
        sec: { q: 'Après l\'intervention ?', options: [
          O("Je transmets l'état des patients et du technologue aux médecins et je consigne les soins", 1, -3, "Exact."),
          O('Rien', 0, 5, 'Les soins doivent être consignés.')
        ]}
      },
      suite: [{ siGraviteMin: 75, va: 'fin:echec' }, { va: 'fin:resultat' }]
    }
  },
  fins: {
    resultat: { titre: 'Feu de laboratoire maîtrisé', icone: 'fin', texte: "Le feu a été confiné dans la sorbonne, les patients ont été mis à l'abri et les pompiers ont été informés des produits en présence." },
    echec: { titre: 'Laboratoire détruit', icone: 'feu', texte: "Le feu a gagné les produits du laboratoire et la fumée a atteint l'unité du 2e. Analysez les décisions qui ont fait basculer la situation." }
  }
});
})();
