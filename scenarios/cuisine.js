/* Scénario : feu de friteuse dans la cuisine du restaurant d'entreprise. */
(function () {
function O(t, ok, g, fb) { return { t: t, ok: ok, g: g, fb: fb }; }
window.SLCI_SCENARIOS.push({
  id: 'cuisine-friteuse', decor: 'cuisine',
  titre: 'Feu de friteuse en cuisine collective',
  lieu: "Restaurant d'entreprise au rez, bureaux aux étages, environ 80 convives à midi",
  intro: "Mardi, 12 h 15, coup de feu au restaurant d'entreprise. En cuisine, l'huile d'une friteuse surchauffe et s'enflamme. Le restaurant est plein, les bureaux des étages sont occupés.",
  graviteInitiale: 25, sansReponse: 10, debut: 'friteuse',
  sceneDepart: { alarme: null, feu: false, fumee: null, porte: 'fermee', evac: 'aucune', pompiers: false,
    avatars: { chef: 'accueil', epi: 'cuisine', sf: 'couloir', acc: 'accueil', sec: 'couloir' } },
  roles: [
    { id: 'chef', nom: 'Responsable du restaurant (chef d\'intervention)', court: 'Chef', couleur: '#F59E0B', mission: "Vous décidez de l'alarme et de l'évacuation, et vous êtes l'interlocuteur des pompiers." },
    { id: 'epi', nom: 'Cuisinier, équipier de 1re intervention', court: 'Cuisinier', couleur: '#EF4444', mission: "Vous êtes devant la friteuse. Vous connaissez les moyens d'extinction de la cuisine." },
    { id: 'sf', nom: 'Serre-file du restaurant', court: 'Serre-file', couleur: '#10B981', mission: "Vous faites sortir les convives dans le calme et vérifiez que la salle est vide." },
    { id: 'acc', nom: 'Caisse, appel et accueil des secours', court: 'Accueil', couleur: '#3B82F6', mission: "Vous appelez le 112 et vous guidez les pompiers." },
    { id: 'sec', nom: 'Secouriste', court: 'Secouriste', couleur: '#A855F7', mission: "Vous soignez les blessés, notamment les brûlures." },
    { id: 'tech', nom: "Responsable technique", court: 'Technique', couleur: '#0EA5E9', mission: "Vous gérez les installations : coupure des énergies selon la procédure, ascenseurs, portes coupe-feu, désenfumage, accès des secours, et vous informez les pompiers sur les installations." },
  ],
  noeuds: {
    friteuse: {
      titre: "L'huile s'enflamme", heure: '12:15', icone: 'feu', duree: 45, evolution: 8,
      scene: { feu: true, fumee: 'local', avatars: { chef: 'accueil', epi: 'cuisine', sf: 'couloir', acc: 'accueil', sec: 'cuisine' } },
      sceneApres: { alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'cuisine', sf: 'couloir', acc: 'entree', sec: 'rassemblement' } },
      recit: "Une friteuse s'enflamme : flammes d'environ un mètre, fumée grasse sous la hotte. Un commis s'est brûlé la main avec des projections d'huile. En salle, les convives se lèvent.",
      questions: {
        tech: { q: "Feu en cuisine. Quelle installation actionnez-vous ?", options: [
          { t: "L'arrêt d'urgence de la cuisine (gaz et électricité des appareils) et, s'il existe, le système d'extinction automatique de la hotte", ok: 1, g: -5, fb: "Exact : couper l'énergie arrête la source de chaleur." },
          { t: "J'ouvre les fenêtres de la cuisine pour évacuer la fumée", ok: 0, g: 10, fb: "Non : l'apport d'air active le feu." },
          { t: "Rien, le cuisinier s'en occupe", ok: 0, g: 8, fb: "Non : les coupures sont votre rôle." }
        ]},
        epi: { q: "L'huile de la friteuse brûle. Que faites-vous ?", options: [
          O("Je coupe l'alimentation de la friteuse et j'étouffe le feu avec le couvercle ou la couverture anti-feu, ou avec l'extincteur classe F", 1, -15, "Exact : un feu d'huile (classe F) s'éteint en le privant d'air et en refroidissant l'huile. Couper la source de chaleur évite la reprise."),
          O("Je jette un récipient d'eau sur la friteuse", 0, 30, "Danger majeur : l'eau se vaporise instantanément sous l'huile brûlante et projette une boule de feu."),
          O("Je vide l'extincteur CO2 à bout portant", 0, 12, "Risqué : le jet peut projeter l'huile enflammée, et le CO2 ne refroidit pas assez l'huile, qui se rallume."),
          O("Je porte la friteuse dehors", 0, 20, "Non : vous risquez de renverser de l'huile en feu sur vous et autour de vous.")
        ]},
        chef: { q: 'Le feu est en cuisine. Quelle est votre décision ?', options: [
          O("Je fais déclencher l'alarme, évacuer la cuisine et le restaurant, et appeler le 112", 1, -3, "Exact : même si le cuisinier éteint le feu, la salle doit être évacuée et les secours prévenus."),
          O("J'attends de voir si le cuisinier l'éteint", 0, 12, "Non : si l'extinction échoue, la fumée envahira la salle pleine."),
          O("Je fais seulement évacuer la cuisine", 0.5, 5, "Insuffisant : la salle est voisine et pleine.")
        ]},
        sf: { q: 'La salle est pleine. Comment faites-vous sortir les convives ?', options: [
          O("Je les dirige vers les sorties de la salle, dans le calme, sans repasser par la cuisine et sans récupérer manteaux ni plateaux", 1, -4, "Exact : sortie rapide, loin du feu."),
          O('Je les laisse finir leur repas, le cuisinier gère', 0, 10, 'Non : la fumée peut envahir la salle en quelques instants.'),
          O('Je les fais sortir par la porte de service de la cuisine, la plus proche', 0, 15, 'Non : on ne fait jamais passer les personnes près du feu.')
        ]},
        acc: { q: 'Vous appelez le 112. Que dites-vous ?', options: [
          O("Feu de friteuse dans la cuisine du restaurant d'entreprise, adresse exacte, rez-de-chaussée, environ 80 personnes, un blessé brûlé, mon numéro", 1, -3, "Exact."),
          O("Il y a le feu en cuisine, venez", 0, 8, "Trop vague : adresse, nombre de personnes et blessés manquent."),
          O("J'appelle d'abord la direction", 0, 12, "Non : l'appel aux secours n'attend pas.")
        ]},
        sec: { q: 'Le commis s\'est brûlé la main avec de l\'huile. Que faites-vous ?', options: [
          O("Je l'éloigne, je refroidis la brûlure sous l'eau tiède courante pendant une vingtaine de minutes et je retire bagues et montre", 1, -3, "Exact : le refroidissement prolongé limite la profondeur de la brûlure. On retire les bijoux avant que la main ne gonfle."),
          O("J'applique du beurre ou du dentifrice", 0, 6, "Non : ces produits n'aident pas et compliquent les soins."),
          O('Je mets un glaçon directement sur la brûlure', 0, 5, 'Non : la glace peut aggraver la lésion. On utilise de l\'eau tiède courante.')
        ]}
      },
      suite: [{ siGraviteMax: 35, va: 'maitrise' }, { va: 'gaine' }]
    },
    maitrise: {
      titre: 'Feu étouffé', heure: '12:17', icone: 'evac', duree: 45, evolution: 0,
      scene: { feu: 'eteint', fumee: 'local', alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'cuisine', sf: 'couloir', acc: 'entree', sec: 'rassemblement' } },
      sceneApres: { evac: 'total', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "Le feu de la friteuse est étouffé. De la fumée stagne dans la cuisine, l'alarme sonne et le restaurant se vide.",
      questions: {
        tech: { q: "Le feu est étouffé. Que faites-vous de l'extraction de la hotte ?", options: [
          { t: "Je la laisse à l'arrêt et je fais contrôler la hotte et la gaine avant toute remise en route", ok: 1, g: -4, fb: "Exact : un feu peut couver dans les graisses de la gaine." },
          { t: "Je remets l'extraction en route pour évacuer la fumée", ok: 0, g: 12, fb: "Non : l'aspiration peut relancer un feu caché dans la gaine." }
        ]},
        sec: { q: "La main du commis n'a été refroidie que 5 minutes. Que faites-vous ?", options: [
          { t: "Je poursuis le refroidissement à l'eau tiède jusqu'à une vingtaine de minutes au total", ok: 1, g: -3, fb: "Exact." },
          { t: "C'est suffisant, je fais un pansement serré", ok: 0, g: 5, fb: "Non : le refroidissement est trop court et un pansement serré gêne si la main gonfle." }
        ]},
        epi: { q: 'Le feu est étouffé. Que faites-vous ensuite ?', options: [
          O("Je laisse le couvercle ou la couverture en place, je ne déplace pas la friteuse, je surveille à distance et je signale le matériel utilisé", 1, -5, "Exact : l'huile reste brûlante longtemps et peut se rallumer au contact de l'air."),
          O('Je soulève le couvercle pour vérifier', 0, 12, "Non : l'apport d'air peut rallumer l'huile encore très chaude."),
          O('Je rallume la friteuse pour finir le service', 0, 15, 'Non : l\'appareil doit être contrôlé avant toute remise en service.')
        ]},
        chef: { q: 'Le feu semble éteint. Que faites-vous pour la hotte ?', options: [
          O("Je demande aux pompiers de vérifier la hotte et la gaine d'extraction : un feu peut couver dans les graisses", 1, -4, "Exact : les dépôts de graisse dans les gaines peuvent brûler sans être vus."),
          O("Je considère l'incident comme clos", 0, 10, "Non : un feu caché dans la gaine peut se déclarer aux étages.")
        ]},
        sf: { q: 'La salle est presque vide. Que faites-vous ?', options: [
          O("Je vérifie les sanitaires et la réserve, je ferme les portes et je rends compte au point de rassemblement", 1, -4, "Exact."),
          O('Je sors directement', 0, 6, 'Des personnes peuvent rester dans les sanitaires.')
        ]},
        acc: { q: 'Les pompiers arrivent. Que leur dites-vous ?', options: [
          O("Feu de friteuse étouffé, cuisine au rez, hotte et gaine à vérifier, un blessé brûlé, salle évacuée", 1, -4, "Exact."),
          O('Rien, c\'est fini', 0, 10, 'Les pompiers doivent savoir ce qui s\'est passé pour vérifier les risques restants.')
        ]}
      },
      info: { sec: 'Continuez à soigner le commis au point de rassemblement.' },
      suite: 'rassemblement'
    },
    gaine: {
      titre: 'Le feu monte dans la gaine', heure: '12:17', icone: 'feu', duree: 40, evolution: 12,
      scene: { feu: 'propage', fumee: 'etage', alarme: 'gen', evac: 'partiel', avatars: { chef: 'entree', epi: 'cuisine', sf: 'couloir', acc: 'entree', sec: 'rassemblement' } },
      sceneApres: { evac: 'total', pompiers: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'rassemblement' } },
      recit: "Le feu a gagné la hotte : les graisses s'enflamment et le feu monte dans la gaine d'extraction. De la fumée apparaît dans les bureaux du 1er et du 2e.",
      questions: {
        tech: { q: "Le feu monte dans la gaine. Que faites-vous ?", options: [
          { t: "Je confirme la coupure des énergies de la cuisine, j'arrête la ventilation et je signale aux pompiers le tracé de la gaine et ses trappes d'accès", ok: 1, g: -6, fb: "Exact." },
          { t: "Je mets l'extraction à fond pour aspirer la fumée", ok: 0, g: 18, fb: "Non : vous attisez le feu dans la gaine." }
        ]},
        sec: { q: "Un convive fait un malaise en sortant de la fumée. Que faites-vous ?", options: [
          { t: "Je le fais mettre à l'air frais, je vérifie sa conscience et sa respiration et j'alerte les secours", ok: 1, g: -4, fb: "Exact." },
          { t: "Je le laisse se reposer seul sur un banc", ok: 0, g: 8, fb: "Non : il doit être surveillé." }
        ]},
        chef: { q: 'Le feu se propage par la gaine. Quelle décision prenez-vous ?', options: [
          O("Évacuation totale du bâtiment, étages compris, plus aucune tentative d'extinction, et je signale la gaine aux pompiers", 1, -6, "Exact : un feu de gaine dépasse la première intervention et menace tous les niveaux."),
          O('Je fais vider des extincteurs dans la gaine', 0, 18, 'Non : la gaine est inaccessible et le feu progresse à l\'intérieur.')
        ]},
        epi: { q: 'La hotte brûle. Que faites-vous ?', options: [
          O("J'actionne l'arrêt d'urgence de la cuisine (gaz et électricité), puis je sors en fermant les portes", 1, -8, "Exact : couper l'énergie et fermer les portes ralentissent le feu."),
          O("Je continue d'attaquer la hotte avec l'extincteur", 0, 15, "Non : le feu est hors de portée de la première intervention.")
        ]},
        sf: { q: 'De la fumée apparaît aux étages. Que faites-vous ?', options: [
          O("Je m'assure que les bureaux des étages sont évacués par l'escalier et que les locaux sont vérifiés", 1, -6, "Exact : la fumée monte par la gaine, les étages sont directement menacés."),
          O('Les étages ne sont pas concernés, je reste au restaurant', 0, 15, 'Non : la gaine traverse les étages.')
        ]},
        acc: { q: 'La situation s\'aggrave. Que faites-vous ?', options: [
          O("Je rappelle le 112 pour signaler le feu dans la gaine d'extraction et la fumée aux étages", 1, -4, "Oui."),
          O('Rien', 0, 5, 'Les secours doivent connaître l\'évolution.')
        ]}
      },
      info: { sec: 'Mettez les blessés à l\'abri au point de rassemblement.' },
      suite: 'rassemblement'
    },
    rassemblement: {
      titre: 'Point de rassemblement', heure: '12:25', icone: 'rassemblement', duree: 45, evolution: 0,
      scene: { evac: 'total', pompiers: true, victime: true, manquant: true, avatars: { chef: 'rassemblement', epi: 'rassemblement', sf: 'rassemblement', acc: 'pompiers', sec: 'victime' } },
      recit: "Près de 80 personnes sont dehors, dont des visiteurs venus déjeuner. Le comptage est difficile. Le commis brûlé souffre.",
      questions: {
        tech: { q: "Que transmettez-vous aux pompiers ?", options: [
          { t: "Le tracé de la gaine, les coupures réalisées, l'emplacement des vannes de gaz et du tableau de la cuisine", ok: 1, g: -3, fb: "Exact." },
          { t: "Rien", ok: 0, g: 6, fb: "Vous êtes la référence pour les installations." }
        ]},
        chef: { q: 'Comment savoir si tout le monde est sorti ?', options: [
          O("J'utilise les listes disponibles (pointage, badges, visiteurs), les comptes rendus des serre-files, et je signale aux pompiers toute incertitude", 1, -5, "Exact : en cas de doute, les pompiers doivent le savoir pour fouiller."),
          O('Je considère que tout le monde est sorti', 0, 15, 'Non : un doute non signalé peut coûter une vie.')
        ]},
        sec: { q: 'La brûlure du commis est étendue. Que faites-vous ?', options: [
          O("Après le refroidissement, je couvre d'un pansement propre non adhérent ou de film alimentaire, je surveille et je le confie aux secours", 1, -4, "Exact."),
          O('Je perce les cloques pour le soulager', 0, 8, 'Non : les cloques protègent contre l\'infection.')
        ]},
        sf: { q: 'Que faites-vous au point de rassemblement ?', options: [
          O('Je rends compte au chef : salle vérifiée, sanitaires vérifiés, portes fermées', 1, -4, 'Exact.'),
          O('Je retourne chercher les sacs des convives', 0, 12, 'Non : personne ne rentre.')
        ]},
        acc: { q: "L'officier des pompiers est là. Votre rôle ?", options: [
          O("Je fais le lien avec le chef et je transmets ce que je sais : cuisine, gaine, blessé, comptage en cours", 1, -4, "Exact."),
          O('Je rentre chercher la caisse', 0, 15, 'Non.')
        ]},
        epi: { q: 'Que signalez-vous ?', options: [
          O("Ce que j'ai fait : coupure de la friteuse, moyens d'extinction utilisés, état de la hotte", 1, -3, "Oui."),
          O('Rien', 0, 5, 'Vos informations sont utiles aux pompiers.')
        ]}
      },
      suite: 'finalerte'
    },
    finalerte: {
      titre: "Fin d'alerte", heure: '12:50', icone: 'fin', duree: 40, evolution: 0,
      scene: { feu: 'eteint', fumee: 'leger', alarme: null, manquant: false, comptage: true, avatars: { chef: 'pompiers', epi: 'rassemblement', sf: 'rassemblement', acc: 'rassemblement', sec: 'victime' } },
      recit: "Les pompiers ont sécurisé la cuisine et contrôlé la gaine. Tout le monde a été retrouvé. Le service de midi est interrompu.",
      questions: {
        tech: { q: "Avant de rouvrir la cuisine ?", options: [
          { t: "Je fais nettoyer et contrôler la hotte et la gaine, vérifier l'extinction automatique et les appareils avant de les remettre en service", ok: 1, g: -3, fb: "Exact." },
          { t: "Je remets tout en route", ok: 0, g: 10, fb: "Non." }
        ]},
        chef: { q: 'Quand rouvrir la cuisine ?', options: [
          O("Après le feu vert des pompiers, et seulement une fois la friteuse, la hotte et la gaine contrôlées et nettoyées", 1, -3, "Exact."),
          O('Tout de suite, il faut servir les convives', 0, 10, 'Non : les installations doivent d\'abord être contrôlées.')
        ]},
        epi: { q: 'Le matériel utilisé ?', options: [
          O("Je fais remplacer la couverture anti-feu et l'extincteur utilisés avant la reprise", 1, -3, "Exact : un extincteur entamé doit être considéré comme vide."),
          O('Je les remets en place', 0, 8, 'Non.')
        ]},
        sf: { q: 'Que retenez-vous pour le débriefing ?', options: [
          O("Le comportement des convives, les sorties utilisées, le temps d'évacuation", 1, -3, "Exact."),
          O('Rien', 0, 5, 'Chaque exercice doit déboucher sur des améliorations.')
        ]},
        acc: { q: 'Que consignez-vous ?', options: [
          O("La chronologie : départ de feu, alarme, appel au 112, arrivée des secours, fin d'alerte", 1, -3, "Oui."),
          O('Rien', 0, 5, 'La chronologie est indispensable.')
        ]},
        sec: { q: 'Après l\'intervention ?', options: [
          O('Je reconstitue la trousse et je consigne les soins dans le registre des premiers soins', 1, -3, 'Exact.'),
          O('Rien', 0, 5, 'Les soins doivent être consignés.')
        ]}
      },
      suite: [{ siGraviteMin: 75, va: 'fin:echec' }, { va: 'fin:resultat' }]
    }
  },
  fins: {
    resultat: { titre: 'Feu de friteuse maîtrisé', icone: 'fin', texte: "Le feu a été étouffé avec les bons moyens, la salle a été évacuée dans le calme et le blessé a été bien pris en charge." },
    echec: { titre: 'Cuisine détruite', icone: 'feu', texte: "Le feu a gagné la hotte et la gaine d'extraction. Tout le monde est sorti, mais les dégâts sont lourds. Analysez les gestes qui ont fait basculer la situation." }
  }
});
})();
