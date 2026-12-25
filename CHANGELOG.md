# Nora — Changelog

> Dernière mise à jour : 25 décembre 2026 — couvre jusqu'à v2.35

Toutes les modifications notables sont documentées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/)
Versionnage : `MAJEUR.MINEUR.PATCH`
- MAJEUR = refonte ou nouvelle version majeure (V2, V3…)
- MINEUR = nouvelle fonctionnalité
- PATCH = correction de bug ou ajustement

---

## [2.35] — 25 décembre 2026 — Lisibilité et toucher

Nora est plus facile à lire, à toucher et à utiliser sans le doigt. L'aspect général et les couleurs ne changent pas. Choix de Marine : `audits/lot-lisibilite.md`.

### Modifié
- **Urgence, contact** : un seul bloc « Contact personnel », avec le nom en grand et deux boutons, « Écrire un SMS » à gauche et « Appeler » à droite. Profil « SMS en premier » : le bloc entier est juste après le 114 ; « Appeler » n'est donc plus tout en bas.
- **Flèche ▼** : simple repère sur toutes les pages. La toucher ne fait plus descendre la page, et elle ne cache plus un bouton (retrait accepté par Marine).
- **Consignes d'une situation** : une consigne longue se lit en entier, « Enlever » est dessous.
- **Respiration** : un peu moins d'espace autour de l'animation, la durée se voit en entier sans défiler sur un petit téléphone.

### Corrigé
- **Textes trop pâles** rendus plus nets. « Zone de danger » (Paramètres) garde son rouge (décision de Marine).
- **Petits boutons, croix et curseurs** : au moins 44 px à toucher dans les pages de ce lot. Flèches de la durée d'une crise : même aspect, zone qui réagit agrandie.
- **Texte du téléphone agrandi à 130 %** : plus de mot coupé ni de débordement (Minuteur, accueil, Urgence). L'heure du bandeau de crise reste sur une ligne.
- **Zoom à deux doigts** permis là où il était bloqué (Respiration, Harmonie visuelle, Pop-it, Slider, Cliqueur).
- **Clavier et lecteur d'écran** : cartes des Paramètres, questions de la FAQ, mixeur des Sons et croix du Minuteur sont de vrais boutons ou liens, avec un contour visible ; champs et curseurs ont un nom.

### Pas encore fait
- Au clavier : lignes des fenêtres Besoins, États, Capacités et Déclencheurs (enregistrer une crise), durée du Minuteur, touche Entrée du Cliqueur.
- Boutons d'ajustement du Minuteur (34 px), petits boutons et curseurs fins du mixeur (Sons).

### Technique
- Format des données inchangé.
- `.nora-nu` et `.nora-clavier` dans `nora-common.css`, `data-nora-clavier` posé par `nora-ui.js`.
- Nouveau `tests/v2-lisibilite.spec.js` ; 991 tests OK.

---

## [2.34] — 25 décembre 2026 — Mes phrases, une seule page

« Modifier mes phrases » (Répondre), « Gérer mes phrases » (Paramètres) et le raccourci du téléphone ouvrent la même page, qui fait tout. Choix de Marine : `audits/lot-mes-phrases.md`.

### Ajouté
- **Phrases prêtes** : toucher une phrase l'affiche ; « Modifier », en haut, montre sous chaque phrase le crayon, les flèches et, à l'écart, la corbeille ; « Terminé » les enlève. La page s'ouvre toujours sur la liste simple.
- **Faire dire une phrase à voix haute** depuis cette page, avec la voix choisie dans Paramètres et le même réglage du son que Répondre.

### Modifié
- **Affichage en grand** : le même que dans Répondre, avec le sous-texte seul (ou le titre s'il n'y a pas de sous-texte). L'emoji et le titre ne sont plus en grand (décision de Marine). Il se ferme par « Fermer », Échap ou le geste retour, plus en touchant n'importe où. L'écran reste allumé.
- **Téléphone couché** : une liste, au lieu de trois colonnes. Deux petits textes d'explication de « Gérer mes phrases » ne sont plus affichés.
- **Retour** : ramène à la page d'où l'on vient, ou à l'accueil si on arrive par le raccourci.
- **Déplacer** : la phrase reste sous le doigt, un deuxième appui déplace la même.

### Corrigé
- Modifier une phrase affichait « Phrase ajoutée ».
- « Ajoutée », « modifiée », « supprimée » ou « remises » seulement si c'est vraiment enregistré ; sinon le texte écrit reste à l'écran.
- Répondre : la liste et le son sont à jour quand on revient de Phrases prêtes.

### Technique
- Format des données inchangé ; ouvrir la page n'écrit rien.
- Nouveaux `nora-plein.js` et `nora-plein.css`, sortis de `repondre.html` et partagés. `cartes-com-config.html` devient une page de renvoi, gardée hors ligne.
- Nouveau `tests/v2-mes-phrases.spec.js` ; 907 tests OK.

---

## [2.33] — 25 décembre 2026 — Données sûres

Nora ne perd plus une donnée sans le dire, et ne dit plus « enregistré » quand ce n'est pas vrai. Défauts trouvés par la revue de la v2.32, reproduits avant correction. Choix de Marine : `audits/lot-donnees-sures.md`.

### Corrigé
- **Crise en double** : après avoir coché un déclencheur, un appui sur « Enregistrer » donne une seule crise et quitte le formulaire.
- **Choix cochés** : changer de situation garde aussi ceux que la nouvelle n'affiche pas. Un choix masqué ici n'est ni compté ni enlevé par « Tout enlever ». Un ajout fait dans une autre situation reste sur la carte, et l'écran le montre pour pouvoir l'enlever.
- **Crise restée ouverte** : commencée un autre jour et il y a plus de 6 heures, toucher la même situation demande quoi faire, avec la date.
- **Stockage plein** : la crise en attente n'est plus effacée si l'enregistrement a échoué, et un message le dit.
- **Infos médicales et contacts** : « enregistré » seulement si c'est vrai ; sinon la saisie reste à l'écran.
- **Réinitialiser avec un wifi sans internet** ne bloque plus Nora, page Urgence comprise. Le texte de l'écran Écrire est effacé aussi.
- **Ajouter une crise depuis le journal** pendant une crise n'efface plus la crise en cours. Le formulaire s'ouvre vide, à la date du jour (défaut déjà présent dans la V1).
- **Journal illisible** : une copie est gardée sur le téléphone avant d'écrire par-dessus.
- **« L'enregistrer »** inscrit la durée quand la fin est connue.

### Modifié
- **Sauvegarde** : après « Télécharger » ou « Envoyer », Nora demande « As-tu bien ton fichier de sauvegarde ? ». Elle n'est notée que si la réponse est oui.
- **Message « Stockage plein »** : ne conseille plus de réinitialiser.
- **« Plus tard »** : « Elle reste en attente sur l'accueil », au lieu de « On te redemandera demain ».

### Technique
- Format des données inchangé. Nouvelle clé `journalCrisesIllisible` (`local`, hors sauvegarde). `sw.js` : message `REFAIRE_COPIE`. `NoraUI.criseEnAttente()`, `NoraAjouts.venusDAilleurs()`.
- `.claude/` ignoré par git ; numéros de commit des docs remis d'accord avec l'historique réécrit.
- Nouveau `tests/v2-donnees-sures.spec.js`, wifi sans internet dans `tests/offline.spec.js` ; 886 tests OK.

---

## [2.32] — 25 décembre 2026 — Corrections des audits

Audits de sécurité et de forme faits sur la v2.30, chaque défaut reproduit sur la v2.31. Choix de Marine : `audits/lot-corrections-audit.md`.

### Corrigé
- **Changer de situation pendant une crise ne perd plus les choix cochés.** La fenêtre « Une crise est déjà en cours » propose d'abord « Continuer avec la carte Secours » (Tes choix sont gardés), puis « L'enregistrer » et « L'effacer » pour une nouvelle crise. Toucher la situation déjà ouverte rouvre la carte tout de suite, sauf après « Plus tard ».
- **Importer un fichier sans donnée de Nora** (autre logiciel, sauvegarde vide) est refusé avant toute écriture, avec un message clair. Avant, il effaçait tout et annonçait un succès. Les sauvegardes de la V1 (1.0 à 2.21) et de la V2 passent toujours.
- **Fichier abîmé** : une crise ou un contact illisible est retiré, le reste est gardé, et Nora dit où. Avant, le journal ou les contacts restaient bloqués.
- **Sauvegarde piégée** : une intensité de déclencheur ne peut plus s'exécuter comme du code ; le service worker ne télécharge à la demande que les sons de Nora (`.opus` et `.mp3`), qui marchent toujours hors ligne.
- **QR code** : un second QR ouvert dans le même onglet affiche bien la seconde carte.
- **Durées des statistiques** : 1h30 était compté 1 h ou 1 min. Un seul calcul pour Vue d'ensemble, Analyse et Mon profil de crise.
- **Phrases prêtes** : ouvrir « Gérer mes phrases » ne change plus les phrases de départ. Une seule liste, celle avec « svp ». Les phrases déjà enregistrées ne changent pas.
- **Gérer mes phrases** : titres et textes entiers, boutons dessous.
- **Accueil** : le bandeau d'une crise de la veille ne fait plus déborder la page (360×640, texte à 130 %).
- **Journal** : après avoir enregistré une crise, le geste retour ne rouvre plus le formulaire.

### Modifié
- **Fin du Minuteur** : si elle n'a jamais été réglée, vibration et écran fixe au lieu du clignotement. FLASH reste un choix, un réglage déjà choisi est gardé. L'écran ne clignote jamais si le téléphone demande de réduire les animations, et Nora le dit. Le réveil ne bouge plus qu'avec FLASH.
- **Journal et partage** : « Peut-être » à la place d'« Incertain », à l'affichage seulement.

### Technique
- Aucune nouvelle clé, aucun changement du format des données. `nora-store.js` : `checkBackup()`, erreur `aucune-donnee`, liste `partielles`. `nora-data.js` : `dureeEnMinutes()`, `PHRASES_DEPART`, `phrasesPretes()`.
- Nouveau `tests/v2-corrections-audit.spec.js` (48 tests) ; `tests/offline.spec.js` : 3 tests de plus, un son lancé réseau coupé et les adresses vraiment demandées par Nora ; 854 tests OK.

---

## [2.31] — 25 décembre 2026 — Journal et statistiques

Maquette et choix de Marine : `audits/journal-stats-maquette.html`, `audits/lot-b-journal-statistiques.md`.

### Ajouté
- **Statistiques → Analyse** : une phrase à part sous le classement des états, « Dans 3 crises sur 8, tu ne savais pas ce que tu ressentais. » « Je ne sais pas ce que je ressens » n'est toujours jamais classé. Rien ne s'affiche s'il n'a pas été coché sur la période.
- **Minuteur** : ses annonces et son alarme suivent la voix choisie dans Paramètres. Sans choix, ou si la voix n'est pas sur le téléphone, il parle comme avant.

### Corrigé
- **Modifier une crise ne change plus que ce qu'on a modifié** (défauts déjà présents dans la V1) :
  - une durée comme 1h05 devenait 1h en enregistrant ;
  - une crise juste après minuit reculait d'un jour à chaque enregistrement ;
  - valider la liste des besoins, des états ou des capacités remplaçait les textes d'origine par ceux d'aujourd'hui ;
  - une ancienne valeur absente des listes (origine, type) est gardée ; un besoin ou un état enregistré comme simple texte s'affiche dans l'aperçu.
- **Fin de crise après minuit** : la date proposée est la bonne.
- **Modifier une crise** : les listes sont celles de la situation de la crise, avec ses ajouts, et non celles de la dernière situation ouverte.
- **Journal** : une fenêtre fermée par son bouton ne laisse plus de geste retour « pour rien ».

### Retiré
- L'ancien formulaire caché de `journal.html` et ses quatre fenêtres : plus aucun bouton ne l'ouvrait, déjà dans la V1 (accord de Marine). Ajouter et modifier passent par `enregistrement-crise.html`, avec les listes V2.

### Décidé
- **« Risque de me faire mal » n'est pas inscrit dans le journal** : Marine ne veut pas ajouter de case au format des données. Sa décision 10 du 13/12 est annulée. Il reste effacé à la fin de la crise.

### Technique
- Aucun changement du format des données. `nora-data.js` : `ressentiInconnu()`.
- Nouveau `tests/v2-journal-stats.spec.js` (anciennes crises, sauvegarde importée) ; 803 tests OK.

---

## [2.30] — 24 décembre 2026 — Le geste retour ferme les fenêtres, et on choisit sa voix

Maquette et textes validés par Marine le 24/12 (`audits/voix-retour-maquette.html`).

### Ajouté
- **Choisir la voix** (Paramètres → 🔊 Voix) : « Automatique » ou une voix française du téléphone, avec un bouton « Écouter » pour chacune. Le même choix sert dans Ma carte, Écrire et Répondre. Il est enregistré dès qu'on touche une voix, et il est dans la sauvegarde. Si la voix choisie n'est plus sur le téléphone, Nora reprend la voix automatique et le dit dans Paramètres. « Féminine » ou « masculine » n'est écrit que si le nom de la voix le dit.
- **Une question avant de perdre ce qu'on écrit** : « Fermer sans enregistrer ? Ce que tu viens d'écrire sera perdu. », avec « Continuer à écrire » ou « Fermer sans enregistrer ». Elle vient au geste retour, si un texte a changé.

### Corrigé
- **Geste retour du téléphone** : il ferme la fenêtre ouverte au lieu de quitter la page, partout (phrases prêtes, contacts, situations, sons, statistiques, minuteur, respiration, ajouts personnels, Paramètres, confirmations). Minuteur : il ferme le volet ouvert ou arrête l'alarme. Playlist et Comment m'aider : il ferme la modification en cours.
- **Pages à remplir** : Informations médicales et l'enregistrement d'une crise demandent aussi avant de perdre une saisie au geste retour. Dans Informations médicales et Playlist, le bouton Retour demande aussi.
- **Écrire** : « Pas de voix française sur ce téléphone » ressemblait à une erreur dans un faux bouton. C'est maintenant une phrase simple, qui propose de montrer le texte en grand.
- **Capacités** : « Comprendre » n'est plus coupé au milieu du mot à 360 px, ni à 411 px avec le texte agrandi.

### Documents
- Règle de couleur unique dans `CLAUDE.md` et `PRODUCT-OVERVIEW.md` : pêche pour les choix cochés et les boutons principaux, crème pour les choix non cochés et le texte clair.
- `ROADMAP.md` : la to-do de mars 2026, triée avec Marine, est retirée (elle reste dans Git).

### Technique
- `nora-ui.js` : `garderRetour` et `protegerSaisie` ; toute fenêtre ouverte par `openModal` est prise en charge. Journal non modifié.
- Nouveau `nora-voix.js`, nouvelle clé `voixLecture` (réglage).
- Nouveaux `tests/v2-geste-retour.spec.js` et `tests/v2-voix.spec.js` ; 787 tests OK.

---

## [2.29.1] — 24 décembre 2026 — Icônes Accueil et Paramètres redessinées

Choix fait par Marine sur maquette, à la taille réelle du téléphone, le 24/12 (variante A).

### Changé
- **Icône Accueil**, en haut de 26 pages : même dessin que la situation Maison (toit, murs, porte), au trait, tout crème, 24 px. Le nom lu par le lecteur d'écran (« Accueil ») et la zone à toucher (44 px) ne changent pas.
- **Même fond partout** : la maison est posée sur le même petit carré clair sur les 26 pages. Il manquait sur 9 pages : À propos, Phrases prêtes (affichage et réglages), Confidentialité, Contacts d'urgence, FAQ, Informations médicales, Journal et Paramètres.
- **Icône Paramètres** : une roue à 6 dents au trait, dans le même style, à la place de l'ancienne, qui ressemblait à une fleur. Aucune page ne l'affiche aujourd'hui (on ouvre Paramètres par le Menu, en texte) ; elle est prête si un bouton revient.

---

## [2.29] — 24 décembre 2026 — Retours des essais de la v2.28 : accueil, point rose, Écrire, Répondre, Urgence

Choix faits par Marine sur maquette le 24/12 (`audits/retours-essais-v2.28.md`).

### Corrigé
- **Accueil : M'apaiser caché derrière Minuteur et Urgence.** Le téléphone annonçait une hauteur 56 px plus grande que l'écran. M'apaiser reste maintenant toujours visible au-dessus du pied, même dans ce cas, avec beaucoup de situations ou sur un écran court.
- **Écrire, « Montrer en grand »** : le geste retour du téléphone revient au texte, au lieu d'aller à l'accueil.
- **Urgence** : le lien de chaque contact (époux, mère…) est écrit partout : appeler, SMS, choix du contact, « C'est quoi, le 3114 ? », partie « Pour les secours ».
- **Point rose** : centré sur la hauteur des lettres (Menu, Paramètres, Mon profil).

### Changé
- **Accueil plus aéré** : même espace entre Menu, Ma carte et Communiquer, et entre M'apaiser et Minuteur ; mêmes bords partout ; boutons plus hauts si l'écran le permet. Coins de 12 px pour ce qui se touche, 22 px pour un cadre qui contient des boutons.
- **Accueil** : Menu sans cadre ; les lignes de l'en-tête et du pied n'apparaissent que si la page défile.
- **Accueil, à partir de 5 situations** : 3 par ligne, le dessin au-dessus du mot (moins si le texte est très agrandi).
- **Écrire** : le champ a le fond de la page, il n'éblouit plus. « Montrer en grand » : texte centré en hauteur ; centré aussi en largeur jusqu'à 4 lignes, aligné à gauche au-delà.

### Ajouté
- **Répondre** : toucher la consigne la lit à voix haute, même quand le son est coupé.

### Technique
- Aucune nouvelle clé, aucun nouveau texte, `nora-common.css` inchangé.
- 17 nouveaux tests, dont la hauteur annoncée 56 px trop grande ; 738 tests OK.

---

## [2.28] — 24 décembre 2026 — Derniers petits manques de la V1

V1 et V2 comparées fonction par fonction (`audits/comparaison-v1-v2.md`). Choix et textes validés par Marine le 24/12.

### Ajouté (fonctions de la V1, de retour)
- **Emoji de son choix pour une situation** : champ « Ou tape directement : » sous les 12 emojis.
- **« Modifier les informations médicales »** dans les réglages d'une situation, et **« ➕ Ajouter des contacts d'urgence »** quand il n'y en a aucun. Le retour ramène à la situation, au même réglage.
- **« À propos de moi » : une case par texte**, quand il y en a plusieurs. Le Oui / Non général reste.
- **« Afficher mes consignes sur la carte »** (Oui / Non, par situation) : cachées, elles restent enregistrées. Oui au départ.
- **« 👁️ Voir l'exemple »** : la carte avec les vrais réglages et des choix inventés. Rien n'est enregistré.
- **« 💡 Quelques conseils pour bien remplir cette carte »** : 5 des 6 conseils de la V1 (sans « le plus général possible », écrit pour une carte unique).
- **Phrase au-dessus des contacts**, sur Ma carte et dans le QR : « S'il y a une urgence ou si je vous le demande, contacter : ». Modifiable, la même pour toutes les situations ; une phrase personnalisée en V1 revient telle quelle.
- **« Ajouter à mon écran d'accueil »** dans Paramètres → À propos (tutoriel en V1), visible seulement si le navigateur le permet.

### Changé
- **« Remettre les réglages de départ »** remet aussi le nom et l'emoji de départ (comme la V1), annoncé dans la confirmation. Une situation créée garde les siens.
- **FAQ** : installation, contacts, personnalisation.

### Corrigé
- **Infos médicales** : la phrase du haut disait qu'on pouvait les cacher ; elles sont ouvertes ou repliées.
- **FAQ** : le chemin vers « Réinitialiser toutes les données » (Zone de danger, et non Données).

### Pas remis (décision de Marine, 24/12)
- Le gras automatique d'une consigne écrite en MAJUSCULES.
- La présentation de Nora dans le tutoriel : lot à part, avec la première prise en main.

### Technique
- Clés de la V1 : `carteContactsNote`, `returnTo`. Champs ajoutés dans `contexte_<situation>.carte` : `aProposMasques`, `consignesAffiche`. Aucune nouvelle clé, rien n'est effacé, le journal n'est jamais réécrit.
- Nouveau `nora-exemple.js` (dans le cache de `sw.js`).
- Nouveau `tests/v2-petits-manques.spec.js` (16 tests) ; 721 tests OK.

---

## [2.27] — 24 décembre 2026 — Les actions de Ma carte : partager, appeler, s'apaiser, terminer la crise

Fonctions du récapitulatif de la V1 (`recap.html`) remises sur Ma carte. Maquette, textes et décisions validés par Marine le 24/12 (`audits/actions-carte.md`). Une partie de ce travail était déjà en ligne, par erreur, dans le second commit nommé v2.26 (e1e1acc) ; cette version la termine.

### Ajouté
- **Partager**, en haut de la carte : « Montrer un QR code » ou « Envoyer ma carte ». Le message reprend celui de la V1 et suit la carte (éléments masqués, accord). Le bouton annonce ce qui part : avec ou sans la position, et « Risque de me faire mal » s'il est coché (nouveau, absent du message de la V1). Rien ne part sans un appui.
- **Le message suit « Dire que je suis autiste »** : sur non, « 🚨 [Prénom] est en difficulté et a besoin d'aide. »
- **Appeler et Message** sous chaque contact. Le SMS est déjà écrit, sans la position ; on peut le changer avant de l'envoyer.
- **M'apaiser** en bas de la carte, à côté de Répondre. Le bouton Retour de chaque outil ramène à la carte, avec tout ce qui était coché.
- **« C'est passé »** dans la fenêtre Fermer : enregistrer maintenant, plus tard, ou ne pas enregistrer. « Mettre en pause » garde tout.
- **« Reprendre »** sur l'accueil, à côté de « Enregistrer », quand une crise attend d'être enregistrée.
- **Paramètres → Partage : « Ajouter ma position »**, réglage de la V1, activé au départ.
- **« Qu'est-ce qu'une crise autistique ? »** : « Ce n'est pas un choix » et « Comment ça se manifeste » sont de retour sur la carte. Ils ne sont pas dans le QR code, qui serait plus dur à scanner.

### Changé
- **Haut de la carte fixe** : Fermer et Partager restent visibles.
- **Lecture à voix haute** : un seul haut-parleur par groupe, plus petit (44 px) ; le retoucher arrête la lecture.
- **Texte très agrandi ou téléphone couché** : « Ajouter à ma carte » s'ouvre repliée si cela permet à Répondre et M'apaiser de rester visibles en bas.
- **Geste retour du téléphone** : il ferme la fenêtre ouverte sans quitter la carte.
- **Confidentialité et FAQ** : envoi, position, appels et SMS.

### Retiré (décision de Marine, 24/12)
- La « Durée : 1h20 » que la V1 affichait en bas de la carte et remettait à jour chaque minute. L'accueil garde « Carte ouverte depuis 14 h 30 » et la durée est proposée au moment d'enregistrer.

### Corrigé
- **Durée au journal** : avec « Plus tard », l'attente avant l'enregistrement était comptée (défaut déjà présent en V1). « Mettre en pause » continue de compter.
- **Crise terminée depuis la carte** : elle entre au journal avec ses besoins, capacités et états (la V1 les perdait).

### Technique
- Nouvelle clé `crisisEndTime` (crise en cours, effacée avec elle). Valeur `carte` pour `calmSource`.
- `nora-carte.js` : `message(entree)`, `numeroSur(tel)`, `horsQR`.
- Nouveau `tests/v2-actions-carte.spec.js` ; `v2-carte`, `v2-accueil`, `v2-masquer`, `v2-repondre` et `bascule` adaptés ; 705 tests OK.

---

## [2.26] — 24 décembre 2026 — Cacher une situation, choisir ses contacts, cacher « À propos de moi », à nouveau

Trois manques de la bascule V2 (lot 16), remis dans les réglages d'une situation. Décisions et textes validés par Marine le 24/12 (`audits/manques-v1.md`).

### Ajouté
- **« Afficher cette situation à l'accueil »** (Oui / Non). Cachée, une situation reste dans Mes situations, avec la mention « Cachée de l'accueil », et sa carte s'ouvre toujours (crise en cours, Urgence). Toutes cachées : l'accueil garde un seul bouton Ma carte, qui ouvre Extérieur.
- **Choix des contacts de la carte**, 3 au plus, sous « Montrer mes contacts d'urgence ». Aucun coché : ils sont tous sur la carte (comme la V1). Tous les contacts choisis supprimés : aucun contact sur la carte, et le réglage le dit.
- **« Afficher ces textes sur la carte »** (Oui / Non) dans « À propos de moi » : cacher sans effacer, sur Ma carte et dans le QR.

### Changé
- **Textes de présentation cachés en V1** : la bascule les avait remis sur la carte ; ils sont de nouveau cachés, sauf s'ils ont été modifiés depuis ou s'ils sont mélangés à des textes qui étaient affichés. Le message de passage à la V2 n'en parle plus que si un tel texte est vraiment sur la carte Extérieur.
- **« Remettre les réglages de départ »** : la confirmation dit aussi que les contacts choisis ne changent pas.
- Message de « Une seule carte » désactivée : « …, sauf celles que tu as cachées » quand il y en a.
- **FAQ** : « Comment modifier mes contacts d'urgence ? » et « Puis-je personnaliser les listes ? ».

### Corrigé
- Renommer, déplacer, dupliquer, ajouter ou supprimer une situation effaçait le choix « cachée de l'accueil » fait en V1. Un choix déjà effacé est à refaire.
- Un contact supprimé ne compte plus dans la limite de 3 ; l'ancien format `contactsVisibles` est de nouveau lu.

### Technique
- Clés de la V1 : `contextes[].visible`, `contexte_<situation>.contacts.selection`, `.presentation.inclure`. Un champ ajouté dans une clé existante : `carte.aProposAffiche`. Rien n'est effacé, le journal n'est jamais réécrit.
- `nora-situations-v2.js` : `surAccueil`, `montrerAccueil`, `contactsDe`, `choisirContact`, `aProposAffiche`, `afficherAPropos`, `textesMasquesMontres`. `nora-carte.js` retire le bloc si `reglages.aProposAffiche` vaut `false`.
- Nouveau `tests/v2-manques-v1.spec.js` (13 tests) ; `v2-situations` et `v2-masquer` adaptés (confirmation) ; 654 tests OK.

---

## [2.25] — 23 décembre 2026 — Masquer un besoin, un état ou une capacité, à nouveau

Un manque de la bascule V2 (lot 16) : la V1 permettait de masquer des éléments dans les réglages d'une situation, la V2 ne le permettait plus (les anciens masquages étaient gardés, mais on ne pouvait plus rien réafficher). Décisions et textes validés par Marine le 23/12 (`audits/masquer-perso.md`).

### Ajouté
- **Réglages d'une situation** : trois parties « Besoins », « Capacités », « Je me sens », après « Éviter les urgences ». Dans chacune : la phrase de la V1 (« Coche les … qui apparaîtront lors d'une crise dans cette situation… »), « Inclure les … » en Oui / Non, « Gérer les … (affichés/total) » qui déplie la liste, « ✅ Tout afficher » et « ⚪ Tout masquer », puis chaque élément (case cochée = affiché), rangé par groupe, avec « Ajoutés par moi » en dernier. Enregistré à chaque toucher.
- **Un élément masqué** n'apparaît plus dans l'écran de crise de cette situation, ni sur sa carte, ni dans le QR. Le choix en cours n'est pas effacé : réaffiché, l'élément revient. Les ajouts personnels se masquent comme les autres.
- **Partie non incluse** : son bouton disparaît de Ma carte et la partie n'est plus sur la carte ni dans le QR ; les trois non incluses : « Ajouter à ma carte » disparaît.
- **Tout masqué** dans une partie : l'écran de crise affiche « Tu as tout masqué dans les réglages de cette situation. », au-dessus du bouton « Ajouter ».
- Les masquages et parties non incluses faits en V1 (y compris l'ancien format `besoins: false`) sont repris et réaffichables.

### Changé
- **« Remettre les réglages de départ »** : nouvelle confirmation, « Les réglages de cette situation reviendront comme au départ. Ce que tu as masqué ne change pas. » (les masquages ne bougent toujours pas).
- **FAQ** « Puis-je personnaliser les listes ? » : explique comment masquer et réafficher.

### Technique
- Clés de la V1, aucune nouvelle clé : `contexte_<situation>.<type>.inclure`, `.visibles`, et `_userConfigured`. Avant de poser `_userConfigured`, une liste `visibles` vide jamais réglée (qui voulait dire « tout ») devient la liste complète, pour qu'aucune autre partie ne se vide. Les anciens identifiants V1 restent dans `visibles` ; rien n'est effacé ; le journal n'est jamais réécrit.
- `nora-situations-v2.js` : `listeElements`, `afficherElement`, `toutAfficher`, `toutMasquer`, `inclure`, `inclus`. `nora-carte.js` : `situationDe` donne `listes` (parties incluses, éléments masqués) et `composer` filtre la crise avant de composer (même moteur pour Ma carte et le QR ; capacités reconnues par leur texte). `nora-ajouts.js` : `signalerVide`. Textes dans `NORA_V2.TEXTES` (`masquer.…`, `situations.remettre-question`).
- Nouveau `tests/v2-masquer.spec.js` (15 tests) ; `v2-situations` adapté (nouvelle confirmation) ; 641 tests OK.

---

## [2.24] — 23 décembre 2026 — Ajouter ses propres besoins, états et capacités, à nouveau

Un manque de la bascule V2 (lot 16) : la V1 permettait d'ajouter ses propres éléments dans les réglages des situations, la V2 ne le permettait plus. Décisions et textes validés par Marine le 23/12 (`audits/ajouts-perso.md`).

### Ajouté
- **Bouton « ➕ Ajouter un besoin / un état / une capacité personnalisé(e) »** sous les listes des écrans Besoins, Comment je me sens et Capacités (dans Besoins, avant « Pour ma sécurité »). Fenêtre reprise de la V1 : 6 emojis proposés ou un emoji tapé, « Nom » (50 caractères), « Annuler » / « Ajouter », message « ✅ Ajouté ». L'ajout va dans « Ajoutés par moi », pour la situation en cours (Extérieur avec « Une seule carte »).
- **Choisi d'office** : un besoin ou un état ajouté est coché tout de suite. Une capacité ajoutée n'a pas de statut d'office (rien n'est écrit sur la carte à la place de la personne) ; le focus va sur sa ligne.
- **Modifier, supprimer** : un crayon de 48 px à côté de chaque ajout ouvre la même fenêtre (« Modifier « … » », « Enregistrer », bouton « Supprimer » puis « Supprimer cet ajout ? »). Un choix en cours suit le nouveau nom ou disparaît avec l'ajout supprimé ; les crises déjà au journal ne changent pas.
- Avec le réglage « Sans image », le choix de l'emoji est caché.

### Changé
- **FAQ** « Puis-je personnaliser les listes ? » : on peut ajouter ses propres éléments pendant une crise ; masquer un élément de Nora n'est pas encore possible (tâche Notion à part).
- **CLAUDE.md** : nouvelle règle absolue, « Rien de ce qui marchait dans la V1 ne disparaît sans décision écrite de Marine ».

### Technique
- Nouveau `nora-ajouts.js` (mis en cache par `sw.js`) : rangement dans les clés de la V1, `contexte_<situation>.<type>.personnalisees` (`{ id: 'custom_<nombre>', emoji, nom, custom: true }`), aucune nouvelle clé. La liste `visibles` n'est complétée que si elle filtre vraiment (absente, ou vide et jamais réglée, elle veut dire « tout visible »). Textes dans `NORA_V2.TEXTES` (`ajouts.…`), style dans `nora-common.css`. Les trois écrans redessinent leur liste après chaque changement.
- Ma carte, QR, journal, « Modifier une crise », statistiques, sauvegarde et import : inchangés, ils lisaient déjà les ajouts. Un ajout est écrit tel qu'il a été tapé, jamais accordé.

### Tests
- Nouveau `tests/v2-ajouts.spec.js` (26 tests : ajouter, coché d'office, Ma carte et QR, journal, statistiques, modifier, supprimer, anciens ajouts de la V1 gardés, texte piégé affiché en texte, sauvegarde puis import, 375×667 et 360×640 de 100 à 130 %, aucun mot de bouton coupé). `tests/v2-choix.spec.js`, `v2-etats.spec.js`, `v2-capacites.spec.js` : un arrêt de Tab de plus. Série complète : 626 tests OK.

## [2.23] — 23 décembre 2026 — Nouvel accueil et Répondre avec les Phrases prêtes (retours V2, groupe 6)

### Changé
- **Accueil (proposition J, décisions dans `audits/accueil-ux.md`)** : en haut, le logo Nora et un bouton « Menu » qui se déplie dessous (Journal, Statistiques, Mes situations, Paramètres, À propos ; se ferme en touchant à côté, par Échap et par le geste retour). Trois blocs de même forme : Ma carte (pêche), Communiquer, M'apaiser (en bas). Ma carte garde la même taille avec ou sans bandeau ; les 4 situations de départ ont une icône au trait, une situation créée garde son emoji. Communiquer : « Répondre » (oui, non, phrases prêtes) et « Écrire » (au clavier). Deux tailles de texte : 18 px pour les titres des blocs, 15 px pour le reste. Bandeau de crise inchangé, phrase centrée.
- **Journal et Paramètres** passent de l'en-tête au Menu ; le point rose de nouveauté est sur « Menu » et sur Paramètres dans le Menu. **Statistiques** s'ouvre aussi depuis le Menu.
- **Fenêtre M'apaiser** : une colonne, comme la V1, croix « Fermer » en haut ; la liste défile si le texte est agrandi, le titre et la croix restent visibles.
- **Répondre** : en-tête des autres pages (titre et maison). Les Phrases prêtes sont sous les 7 réponses, sans bouton à toucher ; une phrase s'ouvre tout de suite en plein écran, avec « Fermer ». Un seul bouton de son (haut-parleur barré ou avec ondes), réglage gardé ; « Agrandir » montre le mot en plein écran. Réponses et phrases écrites un peu plus petit, consigne plus grosse.
- **Répondre, « ‹ Ma carte »** : le bouton d'avant reste, seulement quand on arrive de Ma carte (sur iPhone, Nora installée sur l'écran d'accueil n'a généralement pas de geste retour). Il ramène à la carte ; la maison est toujours là.
- **Répondre, répéter** : retoucher la même réponse la remet dans le cadre et la redit si le son est allumé (déjà le cas, maintenant vérifié par un test).

### Retiré
- Bouton « Phrases prêtes » de l'accueil (la page reste, ouverte par « Modifier mes phrases › » dans Répondre).
- Dans Répondre : interrupteur « Affichage | Voix », « Autres phrases prêtes › », phrases qui se déplient, boutons « Lire à voix haute » et « Montrer en grand ». « ‹ Ma carte » n'apparaît plus quand on vient de l'accueil.

### Tests
- `tests/v2-accueil.spec.js` (56 tests : Menu, icônes, 2 tailles, fenêtre M'apaiser à 130 %) et `tests/v2-repondre.spec.js` (45 tests : bouton de son, plein écran, Agrandir, « ‹ Ma carte » de 100 à 130 %, réponse redite) réécrits ; `tests/v2-profil.spec.js` et `tests/v2-comment-aider.spec.js` adaptés. Série complète : 592 tests OK.

---

## [2.22.4] — 20 décembre 2026 — Mon profil et première prise en main après les essais de Marine (retours V2, groupe 5)

### Changé
- **Accord** (Mon profil et tutoriel) : question « Comment veux-tu que j'écrive les mots qui parlent de toi ? », sélecteur sur une ligne « Féminin | Masculin | Sans accord », avec dessous un seul exemple qui change selon le choix (« Ex : je suis fatiguée »), sans animation si le téléphone demande de les réduire.
- **Illustrations** : titre « Souhaites-tu des illustrations dans l'application ? », explication (aide en crise, risque de surcharge, se change plus tard). Un seul exemple « Ex : » avec deux faux boutons, 🎧 Casque / écouteurs et 🍽️ Manger : l'emoji apparaît ou disparaît selon le choix. « Réduire le bruit » n'est plus l'exemple.
- **Adaptations** : une phrase dit ce que ça change (phrase sur la carte, SMS en premier dans Urgence).
- **Mon profil** : « Mon nom » devient « Mon identité ».
- **Tutoriel** : « Bonjour » au premier écran ; pied de page fixe avec « ‹ Retour » et « Continuer › » toujours visibles ; glissement du doigt pour changer d'étape, en plus des boutons ; dernier bouton « Valider et commencer » ; logo du même cadre, recadré sur le mot pour être lisible (image d'origine).

### Corrigé
- **Tutoriel, accord** : obligatoire comme décidé à l'atelier 2a. Rien n'est coché d'avance (« Sans accord » l'était chez une personne qui avait déjà ouvert Mon profil) ; « Continuer » sans choix affiche « Choisis une réponse pour continuer. Tu pourras la changer plus tard. » « Passer » reste possible.

### Ajouté
- **Points roses de nouveauté** pour les personnes qui avaient déjà Nora : sur Paramètres (accueil), sur Mon profil (Paramètres) et en face de chaque question sans réponse dans Mon profil (accord, illustrations, adaptations). Un point part dès qu'on touche un choix. Remplace la note « Je ne te le redemanderai pas ».

### Tests
- `tests/v2-profil.spec.js` : 27 tests (sélecteur, accord obligatoire, Retour, pied fixe à 130 %, glissement, exemple des illustrations, points roses, logo). Série complète : 583 tests OK.

## [2.22.3] — 20 décembre 2026 — Capacités, Ma carte et enregistrement après les essais de Marine (retours V2, groupe 4)

### Changé
- **Écran Capacités** : au-dessus des 4 colonnes, le mot puis, dessous, le symbole plus gros (✕ ~ ✓ ?), centrés sur leur rond. Fini le décalage en escalier.
- **Ma carte, capacités** : une seule ligne par catégorie, dans l'ordre Impossible, Difficile, Possible, Peut-être (« ✕ Impossible : Parler, Lire »). Calculé par le moteur `nora-carte.js` : le QR montre la même chose.
- **Ma carte, consignes** : elles viennent juste après « À savoir », avant Besoins, Capacités et Je me sens (elles semblaient faire partie de « Je me sens ») ; « À propos de moi » reste collé dessous.
- **Lire à voix haute** : un petit haut-parleur (48 px) à droite de chaque partie lit seulement cette partie. Le gros bouton devient « Tout lire » et ne lit jamais les infos médicales, qui ont leur propre haut-parleur. Toujours la voix du téléphone en français, jamais sans appui, avec Pause.
- **Modifier une crise** (depuis le journal) : les fenêtres Besoins, Je me sens et Capacités montrent les listes V2, accordées selon Mon profil, avec « Peut-être ». Certains mots changent comme dans les écrans V2 (ex. « En surcharge »).

### Corrigé
- **Modifier une crise** : un choix accordé (« Fatiguée ») n'est plus réécrit en « Fatigué(e) » quand on valide ; une capacité accordée (« Être touchée ») est reconnue et ne peut plus être cochée en double.

### Tests
- `tests/v2-carte.js`, `tests/v2-carte.spec.js`, `tests/v2-capacites.spec.js`, `tests/v2-retours-essais.spec.js` (accord dans Modifier une crise), `tests/bascule.spec.js` adaptés. Série complète : 572 tests OK.

## [2.22.2] — 20 décembre 2026 — bandeaux, retours et Mes situations après les essais de Marine (retours V2, groupes 2 et 3)

### Changé
- **Le bandeau du haut ne porte que le titre** : la phrase d'explication passe juste dessous, dans la page (`p.consigne`), sur J'ai besoin de, Comment je me sens, Ce que je peux faire maintenant, Écrire et Urgence. Bandeau moins haut.
- **Phrase de la carte** (texte de Marine, `TEXTES['situations.phrase-carte']` dans `nora-data.js`) : « Cette carte, c'est ce que tu montres quand tu ne peux plus parler… », à la première ouverture d'une situation et en haut de ses réglages.
- **Mes situations** : Renommer, Dupliquer, Monter, Descendre, Supprimer deviennent des icônes dessinées (crayon, deux pages, flèches, corbeille ; SVG en `currentColor`, 48 px, nom lu par les lecteurs d'écran « Renommer Travail »), toutes pareilles ; « Tu veux vraiment supprimer ? » gardé. Interrupteur « Une seule carte pour toutes les situations » en bas de la liste (aussi dans Paramètres), en plus de la phrase. La page suit le réglage « Sans image » ; lien « Images dans les listes : régler dans Mon profil › ».

### Corrigé
- **Cadre autour du titre** dans le bandeau de Mes situations, d'une situation, de Mon profil et de la prise en main : le contour de focus commun l'emportait sur la règle de la page.
- **Retour** : un bouton « Retour » qui nomme une page (`data-nora-back="parametres.html"`) revient maintenant en arrière dans l'historique quand on vient de cette page, au lieu de l'empiler une 2e fois. Le geste retour du téléphone ne ramène plus vers Mes situations depuis Paramètres. Paramètres et Mes situations se remettent à jour quand elles reviennent du cache.
- **Touche retour du téléphone** dans Paramètres : elle ferme d'abord la fenêtre de sauvegarde au lieu de quitter la page.

### Tests
- Nouveau `tests/v2-retours-essais.spec.js` (23 tests) ; `tests/v2-capacites.spec.js` adapté. Série complète : 565 tests OK.

## [2.22.1] — 20 décembre 2026 — écran Répondre après les essais de Marine (retours V2, groupe 1)

### Changé
- **Un seul écran pour enchaîner les réponses** (`repondre.html`) : la réponse touchée s'écrit en très gros en haut, dans un cadre foncé ; les 7 réponses restent toujours dessous, la réponse montrée en pêche (`aria-current`). « Oui », puis « Je n'ai pas compris », puis « Non » : un appui chacun, sans « Retour aux réponses » (retiré). Propositions et choix de Marine (A) : `audits/repondre-ux-retours.md`.
- **Interrupteur à deux côtés, « Affichage » | « Voix »**, plus gros, dans la barre du haut (deux boutons radio, le côté choisi en pêche). Même clé `repondreVoix`, gardée d'une fois sur l'autre.
- **Tout tient dans la hauteur de l'écran** à 375×667 et 360×640, texte de 100 à 130 % : hauteurs qui suivent l'écran (jamais sous 48 px), mot plus grand sur un grand écran, taille baissée seulement s'il ne tient pas.

### Ajouté
- **Phrases prêtes dans Répondre** : « Autres phrases prêtes › » ouvre la liste dans la page (titres sans emoji) ; chaque phrase se déplie, « Montrer en grand » la met dans le cadre du haut (dite une fois en mode Voix), « Lire à voix haute » la lit ; « Modifier mes phrases › » ouvre `cartes-communication.html`. Lues seulement, jamais écrites ; phrases de départ si la personne n'en a encore aucune.

### Corrigé
- **Retour** : depuis les phrases prêtes, « ‹ Réponses » et le geste retour du téléphone reviennent à Répondre (entrée d'historique), plus à Ma carte.
- La flèche ▼ ne reste plus affichée après le retour des phrases prêtes.

### Tests
- `tests/v2-repondre.spec.js` (40 tests) : enchaînement de trois réponses, retour depuis les phrases, aucun défilement à 375×667 et 360×640 de 100 à 130 %, interrupteur Affichage / Voix (et clavier), phrases qui se déplient, se montrent et se lisent, phrases piégées écrites en texte. 2 tests Répondre de `tests/v2-comment-aider.spec.js` adaptés. 542 tests OK.

---

## [2.22] — 20 décembre 2026 — bascule : la V2 de Nora remplace la V1 (chantier 7, lot 16)

### Changé
- **Les pages V2 prennent la place des pages V1** : `index-v2.html` → `index.html`, `besoins-v2.html` → `besoins.html`, `etats-v2.html` → `etats.html`, `capacites-v2.html` → `capacites.html`, `mon-profil-v2.html` → `mon-profil.html`, `contextes-liste-v2.html` → `contextes-liste.html`, `contexte-detail-v2.html` → `contexte-detail.html`, `prise-en-main-v2.html` → `tutoriel.html` (le tutoriel garde son nom). Liens, retours, titres (sans « (V2) »), `sw.js` et tests mis à jour. `nora-profil-v2.js` et `nora-situations-v2.js` gardent leur nom jusqu'au lot 17.
- **Format des données 3** (`FORMAT_VERSION = 3`, `nora-store.js`) : la migration 3 (situations au modèle V2, Mode simplifié → Extérieur + « Une seule carte », infos médicales jamais cachées, consignes recopiées, anciens textes dans « À propos de moi ») tourne à la première ouverture, après une copie complète gardée sur le téléphone (`situationsAvantMigration3`). Une ancienne page encore en cache passe en lecture seule. `DEFAULT_CONTEXTES` dans l'ordre Extérieur, Travail, Secours, Maison.
- **Anciennes pages sans remplaçante** (`carte.html`, `recap.html`, `carte-config.html`, `contexte-commun.html`, `recap-exemple.html`) : petites pages qui renvoient aussitôt vers Urgence, Ma carte ou Mes situations ; gardées dans le cache pour un vieux raccourci ; retirées au lot 17.
- **Paramètres** : « Mon profil » ouvre la page V2 ; « Mes situations » avec l'interrupteur « Une seule carte pour toutes les situations » (`uneSeuleCarte`) ; « Phrases prêtes » ; la ligne de l'ancienne carte d'urgence et le réglage « Ajouter ma position » sont retirés (la donnée `partageAvecPosition` est gardée ; le partage du récapitulatif n'est pas repris en V2).
- **« Phrases prêtes »** remplace « Cartes de communication » / « Mes cartes » partout (pages, Paramètres, FAQ, confidentialité, à propos, messages de restauration) ; dans ces pages, une « carte » devient une « phrase ».
- **Raccourcis du téléphone** (`manifest.webmanifest`) : « Urgence » ouvre `urgence.html` (au lieu de l'ancienne carte d'urgence) ; « Phrases prêtes » remplace « Communication ».
- **FAQ et confidentialité** aux noms V2, avec les nouvelles données (date de naissance, accord, adaptations, « Comment m'aider », texte d'« Écrire », voix de « Répondre », une seule carte) ; la FAQ dit que les listes de besoins, d'états et de capacités ne se modifient pas encore, et que Nora ne demande pas la position.
- Outils d'apaisement, phrases prêtes, contacts : les retours vers les anciennes pages (récapitulatif, tutoriel, ancienne carte) vont vers l'accueil (fenêtre M'apaiser) ou les Paramètres.

### Ajouté
- **Message de passage à la V2**, une seule fois, sur l'accueil, jamais pendant une crise (infos médicales qui étaient cachées, consignes ou textes masqués) ; textes validés par Marine.
- **Mes situations** : la phrase « Tu préfères une seule carte pour toutes les situations ? Tu peux l'activer dans Paramètres. », masquée quand l'option est active (`NORA_V2.TEXTES['situations.une-seule-carte']`).
- `tests/bascule.spec.js` (25 tests) : aucun lien vers une page V1 remplacée, pages de renvoi, raccourcis, format 3, message de passage, « Risque de me faire mal », Paramètres, garde-fou du journal, sauvegarde de la V1 restaurée après la bascule, phrase « Une seule carte ».

### Corrigé
- **« Risque de me faire mal »** (`currentSecurite`) est effacé à la fin d'une crise et au début d'une nouvelle (il restait coché d'une crise à l'autre).
- **Journal et saisie d'une crise** : valider la fenêtre des besoins, des états ou des capacités garde les choix absents des anciennes listes (éléments V2), au lieu de les effacer. Les listes V2 dans ces fenêtres viendront dans un lot à part.

### Tests
- Tests adaptés au format 3 (`noraFormatVersion: '3'` dans les données des tests V2, verifier-store, import/export, identifiants) ; tests « construite à côté » et tests des anciennes pages V1 retirés. Série complète : 523 tests OK ; verifier-store 320, nora-carte 82, listes V2 744.

### Connu, pas corrigé
- Paramètres, « Envoyer (Drive, mail…) » : si le partage échoue pour une autre raison qu'un « Annuler », Nora télécharge le fichier sans rien dire.

## [2.21.20] — 19 décembre 2026 — préparation à la bascule de la V2 (rien ne change dans la version en ligne, sauf le bouton rouge des fenêtres de confirmation)

### Changé
- **Textes « à relire » validés** : Marine a validé tels quels les 13 textes (vue, audition, « Qu'est-ce qu'une crise autistique ? », « se fait du mal », « veux partir »). `TEXTES_A_RELIRE` est vide, `CRISE_AUTISTIQUE` n'a plus `aRelire` (`nora-data.js`). Aucun mot changé ; le mécanisme reste dans `nora-carte.js` pour un futur texte.
- **Fenêtre commune `#noraDialog`** (`nora-ui.js`) : elle a maintenant un nom accessible (`aria-labelledby` sur le message, à la place de `aria-describedby`). Aspect et comportement inchangés.
- **Bouton rouge `nora-btn--danger`** (`nora-common.css`) : fond plus foncé (`rgba(255, 70, 70, 0.55)`) pour un contraste de 4,7 sur `--bg` et 5 sur `--dark` (3,46 avant, 4,5 requis). Concerne la fenêtre de confirmation et 3 pages V2. Les boutons rouges propres aux anciennes pages (journal, index, etats, besoins, capacites, sons, parametres, enregistrement-crise) ne sont pas touchés.

### Ajouté
- `tests/bascule-textes.spec.js` : échoue avec « Bascule bloquée : texte à relire » s'il reste un texte à relire.
- Test axe de la fenêtre commune, bouton rouge compris (`tests/v2-accessibilite.spec.js`).

## [2.21.19] — 19 décembre 2026 — V2 lot 15 : « Comment m'aider » (`comment-m-aider.html`), construite à côté, pas encore mise en ligne

### Ajouté
- **`comment-m-aider.html`** : une page pour tous les proches, tutoyée, faite d'un modèle déjà rempli (3.9). Rubriques : Avant, Pendant (À faire, À ne pas faire, « se fait du mal », « ne réponds plus » de 3c mot pour mot, « veux partir »), Après, « Merci d'être là. ». Pas de « Et toi » ni de « Si je parle de mourir ». « Se fait du mal » : « le 15 ou le 18 », « blessure grave ».
- **Modifier** sur la page (un champ par phrase, « Remettre le modèle » avec confirmation, « Annuler » avec confirmation s'il y a des changements), lien « Comment m'aider » dans Mon profil. Clé `commentAider` (objet `{ 'comment-aider.xxx': texte }`, seulement les phrases changées, sauvegardée, avec `valide`) : une phrase changée n'est jamais écrasée, les autres suivent le modèle accordé.
- **Textes** dans `NORA_V2.TEXTES` (`comment-aider.*`) et plan dans `NORA_V2.COMMENT_AIDER` (`nora-data.js`) ; seule la phrase « épuisée / épuisé / à bout de forces » s'accorde. Les rubriques « se fait du mal » et « veux partir » sont dans `TEXTES_A_RELIRE`.
- **Envoyer à un proche** : partage du téléphone (texte seulement), seulement après un appui, rien vers un serveur.
- **Ma carte** : lien « Comment m'aider » seulement si « me connaissent » est oui pour la situation montrée. **Répondre** : bouton « Autres phrases prêtes › » vers `cartes-communication.html`.
- Nouveau `tests/v2-comment-aider.spec.js` (23 tests) ; bloc 15 de `verifier-store.js` ; `commentAider` dans `donnees-exemple.js` ; page ajoutée à `securite`, `defilement` et `sw.js`.

## [2.21.18] — 19 décembre 2026 — V2 lot 14 : l'accueil (`index-v2.html`), construit à côté, pas encore mis en ligne

### Ajouté
- **`index-v2.html`** : plan de l'atelier 2b. En-tête Journal / Paramètres ; cadre pêche « Ma carte » avec les situations (Extérieur, Travail, Secours, Maison, puis les situations créées), boutons d'au moins 48 px, seuls les boutons réagissent ; Répondre, Écrire, Phrases prêtes ; M'apaiser ; pied de page Minuteur / Urgence, toujours visible. Aucun titre « De quoi as-tu besoin ? » affiché (gardé pour le lecteur d'écran). Lien d'accès rapide « Aller à Urgence », premier arrêt au clavier.
- Toucher une situation écrit `profilActuel`, `criseEnCours`, `crisisStartTime` et ouvre `ma-carte.html?s=<id>`. Pendant une crise, la question « enregistrer la précédente ? » est gardée (avec « Annuler »).
- **Bandeau de crise** (« Carte ouverte depuis 14 h 30 », Reprendre / C'est passé), seulement après l'ouverture de Ma carte. « C'est passé » ouvre la question actuelle « Enregistrer la crise ? » (maintenant, plus tard, non). La fenêtre automatique « Fin de crise ? » n'est pas reprise : le bandeau la remplace.
- **« Une seule carte »** (clé `uneSeuleCarte`, lue seulement) : un grand bouton « Montrer ma carte » qui ouvre Extérieur ; les autres situations sont masquées, pas effacées.
- Rappel de sauvegarde gardé ; première ouverture vers `prise-en-main-v2.html` ; fenêtre M'apaiser et retour `#calm` gardés.
- Aucun débordement de 360×640 à 375×667, texte de 100 à 130 %, avec et sans bandeau. Test : `tests/v2-accueil.spec.js` (45 tests). Page ajoutée à `securite`, `defilement` et `sw.js`.

### Pas fait
- Bouton « Autre… » au-delà de 4 situations (non dessiné) : toutes s'affichent, 5 ou 6 avec le bandeau peuvent faire défiler.
- Le bandeau « Terminer la configuration » de l'ancien accueil n'est pas repris.

## [2.21.17] — 19 décembre 2026 — V2 lot 13 : écran « Répondre » (`repondre.html`), pas encore lié depuis l'accueil

### Ajouté
- **`repondre.html`** : les 7 réponses de l'atelier 4a (OUI, NON, JE NE SAIS PAS, JE N'AI PAS COMPRIS, UN INSTANT, ENCORE, STOP). OUI et NON côte à côte ; la consigne « Une question simple à la fois. » passe à la ligne avant « Je réponds en touchant l'écran. ». Le mot touché s'affiche seul, en très grand (« Oui. », « Non. », « Je ne sais pas. », « Je n'ai pas compris. », « J'ai besoin d'un instant. », « Encore. », « Stop. » : « Encore » et « Stop » gardés par Marine) ; « Retour aux réponses » revient aux boutons ; toucher ailleurs ne fait rien. Aucune image ni emoji.
- **Voix** : interrupteur « Voix » (mot Oui / Non à côté de la piste), gardé d'une fois sur l'autre (choix de Marine). La voix du téléphone (française, locale) dit la phrase une fois après l'appui sur une réponse ; « Lire à voix haute » la redit à chaque appui. Rien n'est jamais lu sans appui. Sans voix française ou sans synthèse : la page le dit.
- **Retour** : « ‹ Ma carte » ; avec `?de=accueil`, « ‹ Accueil ». L'écran reste allumé (Wake Lock).
- **Clé `repondreVoix`** dans le registre de `nora-store.js` (vrai/faux, réglage sauvegardé ; absente = éteint) et phrase de refus à l'import.

### Pas fait
- Bouton « Autres phrases prêtes › » du plan 4a : il attend la page Phrases prêtes (lot 15).

### Tests
- Nouveau `tests/v2-repondre.spec.js` (26 tests) : chaque réponse seule et en grand, retour aux boutons, rien dit sans appui, voix après appui, interrupteur gardé, voix absente, aller-retour avec Ma carte, 200 %, flèche ▼, axe-core. Page ajoutée à `securite.spec.js`, `defilement.spec.js` et `sw.js` ; `repondreVoix` ajoutée à `tests/socle/donnees-exemple.js`.

---

## [2.21.16] — 19 décembre 2026 — V2 lot 12 : écran « Ma carte » (`ma-carte.html`), pas encore lié depuis l'accueil

### Ajouté
- **`ma-carte.html`** : affiche la liste de blocs de `NoraCarte.composer` (la page ne décide rien). Situation : `?s=` (ex. Secours depuis Urgence), sinon `profilActuel`, sinon Extérieur. Ligne « ✕ Fermer » / « QR code » qui défile avec la carte ; titre non cliquable ; aucune image ni emoji ; capacités en 4 couleurs avec forme et mot, sur `--bg` seulement.
- **Bas fixe « D ajustée pliable »** : « Ajouter à ma carte : » (V pour plier, déplié à chaque ouverture), Besoins / Capacités / Je me sens vers les pages -v2, « Répondre par oui ou par non » vers `repondre.html` (page du lot 13). Il défile avec la page s'il dépasse un quart de l'écran (texte agrandi, zoom 200 %).
- **Fermer** : confirmation (« Non, garder la carte » par défaut), rien n'est effacé.
- **QR code** : format 1 inchangé (`lire.js` et `lire.css` non modifiés), contenu = la carte affichée dans le même ordre ; infos médicales seulement pour Secours, avec la phrase « Les infos médicales ne sont pas dans ce code. » ailleurs ; champs coupés aux longueurs que `lire.js` accepte.
- **Lire à voix haute** avec pause (voix du téléphone en français seulement, rien de lu tout seul, message si aucune voix) ; l'écran reste allumé (Wake Lock, redemandé au retour).

### Modifié
- `urgence.html` : « Ma carte pour les secours » ouvre `ma-carte.html?s=secours`. `besoins-v2.html`, `etats-v2.html`, `capacites-v2.html` : « Enregistrer » et le retour visent `ma-carte.html`.
- `sw.js` : `ma-carte.html` pré-cachée.

### Tests
- Nouveau `tests/v2-carte.spec.js` : 5 gestes, retour depuis chaque écran, carte = moteur, 200 % et texte à 130 %, QR relu par `lire.html`, données piégées, aucun emoji, flèche ▼, voix, Wake Lock, axe-core. Page ajoutée à `securite.spec.js` et `defilement.spec.js` ; tests des écrans de choix et d'Urgence adaptés.

---

## [2.21.15] — 19 décembre 2026 — Petit lot de corrections communes aux pages V2 (avant le lot 12)

### Corrigé
- **Flèche ▼ sur les pages V2** : elle n'est plus cliquable et laisse passer le toucher (`nora-scroll.js` ne lui met plus de clic sur `body.nora-v2` ; `nora-common.css` : `.nora-v2 .scroll-indicator { pointer-events: none }`). Elle ne cache plus aucun bouton. Pages V1 inchangées. Contournement local de `capacites-v2.html` retiré (flèche cachée en zone étroite, placée à gauche).
- **Bouton Accueil (`.header-icon`) sur les pages V2** : contour de 3 px dès le focus clavier (la transition « all » le faisait grandir de 0 à 3 px en 0,2 s).
- **Phrase « Tu n'es jamais obligé(e) de le dire… »** : suit l'accord du profil (obligée, obligé, obligé(e)) dans `nora-data.js` et `contexte-detail-v2.html`.

### Ajouté
- **« À propos de moi » dans les réglages d'une situation** (`contexte-detail-v2.html`, `nora-situations-v2.js` : `aPropos`, `ecrireAPropos`) : chaque ancien texte repris par la migration 3 se modifie (fenêtre) ou se retire (avec confirmation), situation par situation. La partie n'apparaît que s'il y a des textes. « Remettre les réglages de départ » n'y touche pas. `nora-carte.js` inchangé.

### Tests
- Les tests « constat » de la flèche (urgence, ecrire, capacites) vérifient maintenant que le toucher n'est jamais pris par la flèche ; exclusions de la flèche retirées des tests axe ; exclusion du bouton Accueil retirée du test de focus d'urgence ; tests de l'accord de la phrase et de « À propos de moi » ajoutés.

---

## [2.21.14] — 19 décembre 2026 — Écran Urgence (lot 11), page construite à côté

### Ajouté
- **`urgence.html`** : deux parties, « Appeler » puis « Pour les secours ». Ordre 18, 15, 17, 112, 114, puis mon contact ; le 3114 à part. Numéros dans un rond, toute la ligne lance l'appel. Textes repliés « Quand appeler le 15 ? » (sous le 15) et « C'est quoi, le 3114 ? » (atelier 3c). Le 114 garde le sous-titre prudent « si tu ne peux pas parler ou entendre ».
- **Ordre selon les adaptations** : si elles sont actives et que la case « Urgence : le SMS en premier » est cochée, ou que la parole est « peu », le 114 et le SMS au contact passent en premier (profil plus ancien sans la case : « Je ne parle pas » ou l'audition suffisent) ; le 3114 gagne alors la phrase « Par téléphone seulement… ».
- **Mon contact** : le premier de la liste, avec « Choisir un autre contact » si la personne en a plusieurs (choix non gardé, la page n'écrit rien).
- **Pour les secours** : prénom, nom, date de naissance (si remplie), les 6 champs des infos médicales, tous les contacts ; « Non renseigné » pour un champ vide ; lien « Ma carte pour les secours › » (vers `carte.html` en attendant Ma carte, lot 12).
- **Sécurité** : un lien `tel:` ou `sms:` n'est fabriqué que si le numéro du contact est un + initial optionnel, des chiffres, des espaces, points ou tirets (3 à 20 chiffres) ; sinon pas de lien, le numéro s'affiche en texte. Tout est affiché par `textContent`.
- Lien d'accès rapide « Aller aux numéros d'appel » (premier arrêt au clavier, caché à l'œil). Tailles en rem, jusqu'au zoom 200 %.
- **`tests/v2-urgence.spec.js`** ; page ajoutée à `securite.spec.js`, `defilement.spec.js` et `sw.js`.

### À savoir
- La flèche ▼ de `nora-scroll.js` recouvre des lignes de la page selon le défilement (non modifiée, à reprendre). Le bouton Accueil de l'en-tête a un contour de 1 px au clavier (commun aux pages V2, `nora-common.css`).

---

## [2.21.13] — 19 décembre 2026 — Moteur de Ma carte (lot 10), pas encore utilisé

### Ajouté
- **`nora-carte.js`** (`NoraCarte.composer`) : fonction pure qui compose Ma carte (liste ordonnée de blocs, du texte seulement, jamais de HTML ni d'image) à partir de la situation, de ses réglages, des choix de la crise et du profil. Ma carte (lot 12), le QR et les tests s'en serviront. Ordre décidé le 12/12 : titre, « J'ai du mal à respirer », prénom et phrases de parole, vue, audition (sauf Maison), « Risque de me faire mal », À savoir, besoins, capacités, je me sens, consignes, « À propos de moi », contacts, infos médicales (ouvertes ou repliées), « Qu'est-ce qu'une crise autistique ? » (si autiste), merci.
- Règles de l'atelier 3c : respiration ou risque cochés effacent « Cela passe généralement… » et la phrase « éviter les urgences » (jamais affichée dans Secours) ; la ligne du 15 reste toujours.
- Mot « autiste » : jamais sur une carte où le réglage est sur non, ou tant que la question n'a pas été posée, textes écrits par la personne compris (choix de Marine du 19/12).
- Version « non » du bloc « À savoir » validée par Marine : « Je ne vais pas bien, je suis peut-être en surcharge. »
- Doublon de Secours : « Je peux avoir des difficultés à parler ou à répondre. » n'est pas affiché quand le profil dit « Je ne parle pas » (phrase de départ seulement).
- **`nora-data.js`** : textes fixes de la carte (`A_SAVOIR`, `RESPIRATION`, `BLOCS_CARTE`, `MEDICAL_CARTE`, `CRISE_AUTISTIQUE`).
- **`tests/v2-carte.js`** (Node, 82 vérifications sur 33 cartes, dont chaque carte rejouée avec le réglage « non »).

### Modifié
- **Migration 3** (`nora-store.js`, toujours pas activée) : les anciens textes libres écrits par la personne (présentation d'une situation ; présentation, informations et remarques de l'ancienne carte d'urgence, rattachées à Extérieur) sont rangés dans la carte de la situation (`carte.aPropos`), jamais effacés ; les textes proposés autrefois par Nora sont ignorés ; un texte masqué est repris et signalé une fois. 3 vérifications de plus dans `tests/socle/verifier-store.js`.
- `sw.js` : `nora-carte.js` mis en cache.

### À reprendre
- « Qu'est-ce qu'une crise autistique ? » : repris de `recap.html` sans la partie « Ce que ce n'est PAS » (textes retirés par 3c) ; à relire par Marine. Phrases de vue et d'audition toujours à relire.
- Une case pour modifier ou retirer « À propos de moi » dans les réglages d'une situation.

---

## [2.21.12] — 19 décembre 2026 — Phrase « tu choisis quand » (lot 8)

### Ajouté
- **`contexte-detail-v2.html`** : phrase confirmée par Marine, « Tu n'es jamais obligé(e) de le dire. Tu choisis quand, et tu peux changer d'avis. », sous le réglage « Dire que je suis autiste » et dans la première question. Texte dans `REGLAGES_PHRASES.direAutiste.libre` (`nora-data.js`) ; test ajouté dans `tests/v2-situations.spec.js` (29 tests).

### À reprendre
- Le lien vers un futur article Noratypique n'est pas fait : il faudra l'ajouter à la CSP et en parler avec Marine.

---

## [2.21.11] — 19 décembre 2026 — Situations V2, pages construites à côté (lot 8)

> Une première partie de ce lot est partie par erreur avec la 2.21.10 (commit c7fa0cc, lot 9) : `contextes-liste-v2.html`, `contexte-detail-v2.html`, `nora-situations-v2.js`, les textes de `nora-data.js`, `tests/v2-situations.spec.js` et l'adaptation de `tests/v2-listes.js` et de `tests/v2-profil.spec.js`, `sw.js`, `securite.spec.js`, `defilement.spec.js`. Cette version ajoute le numéro de version et les docs ; le code est inchangé.

### Ajouté
- **`contextes-liste-v2.html`** : liste des situations, sans lien depuis les pages actuelles. Renommer, dupliquer (garde tout sauf le nom, juste après l'originale), monter, descendre, supprimer avec confirmation (jamais Extérieur), ajouter (part des réglages de départ d'Extérieur). Ordre de départ : Extérieur, Travail, Secours, Maison. Maximum de 6 situations. Un nom de plus de 12 lettres est signalé sans être refusé.
- **`contexte-detail-v2.html`** : les 8 réglages de Ma carte (titre, « me connaissent », « dire que je suis autiste », nom de famille, infos médicales ouvertes ou repliées, contacts, consignes, « éviter les urgences »), chacun avec sa phrase « oui / non » (validées par Marine le 19/12) ; chaque changement est écrit tout de suite.
  - Nom de famille grisé avec une phrase quand « me connaissent » est sur oui ; Extérieur toujours sur « ne me connaissent pas ».
  - Consignes : une par ligne, chacune se change ou s'enlève seule ; « Remettre les consignes de départ » ajoute seulement les manquantes.
  - Avertissement « Ton titre contient le mot autiste. Le modifier ? » sans rien changer d'office.
  - « Éviter les urgences » : case grisée dans Secours (3c, section 3.5), texte fixe de 3c.
  - « Remettre les réglages de départ » : bouton rouge, vraie confirmation, une seule situation.
  - Première fois (`carteQuestionAutisteFaite`) : la question « dire que je suis autiste » avec aperçu ; « Non, jamais » met toutes les situations sur non.
- **`nora-situations-v2.js`** : briques communes (lecture avec repli sur les réglages de départ, écriture, actions de la liste).
- **Textes de départ** (question 16) dans `nora-data.js` : 4 titres (`TITRES_CARTE`), consignes de chaque situation (`REGLAGES_DEPART`), phrases des réglages (`REGLAGES_PHRASES`), aperçu (`APERCU_AUTISTE`). Travail passe à « Je suis en difficulté ». Maison : 3 consignes, la 4e n'est pas écrite.
- Tests : nouveau `tests/v2-situations.spec.js` (28 tests) ; `tests/v2-listes.js` adapté (664 vérifications) ; pages ajoutées à `securite`, `defilement` et `sw.js`.

### À reprendre
- La flèche ▼ de `nora-scroll.js` recouvre des boutons pendant le défilement (liste : Monter, Ajouter ; réglages : Oui, Non, Enlever, « Remettre les réglages de départ »). `nora-scroll.js` n'est pas modifié.
- Le lot 10 (moteur de carte) doit lire les réglages avec repli sur `REGLAGES_DEPART` quand un champ de `carte` est absent.
- Ligne « À savoir » de la version « non » de l'aperçu : à confirmer par Marine (3c).

---

## [2.21.10] — 19 décembre 2026 — Écrire V2, page construite à côté (lot 9)

### Ajouté
- **`ecrire.html`** : nouvelle page, sans aucun lien depuis les pages actuelles.
  - Champ « Écris ici » (5000 signes au plus) ; « Tout effacer » à côté du champ, **sans fenêtre de confirmation** : le texte s'efface et un bouton « Le remettre » apparaît (choix de Marine du 19/12, comme « Tout enlever » / « Les remettre » des lots 4 à 6).
  - « Montrer en grand » : le texte en très gros, qui ne se ferme que par le bouton « Retour au texte » (ni toucher, ni Échap).
  - « Lire à voix haute » (`fr-FR`) avec Pause / Reprendre ; rien n'est lu sans appui. Seule une voix du téléphone (`localService`) est utilisée : sans voix française locale, le bouton le dit (« Pas de voix française sur ce téléphone ») et ne lit pas, pour que le texte écrit en crise ne quitte jamais le téléphone.
  - Le texte tapé s'affiche toujours avec `textContent`. En-tête qui défile s'il dépasse un quart de l'écran (zoom 200 %). Tailles en rem.
- Clé **`ecrireTexte`** dans le registre de `nora-store.js` (question 17) : crise, stockage de session, `valide` (5000 signes). Le texte reste tant que l'appli est ouverte (aussi après un aller-retour vers une autre page), jamais après fermeture ; jamais sauvegardé ni importé.
- Tests : nouveau `tests/v2-ecrire.spec.js` (24 tests) ; 7 vérifications de plus dans `verifier-store.js` ; page ajoutée à `securite`, `defilement` et `sw.js`.

### À reprendre
- La flèche ▼ de `nora-scroll.js` ne recouvre aucun bouton de cette page ; à 188 px elle recouvre seulement un coin du champ de texte. `nora-scroll.js` n'est pas modifié.
- À la bascule : le bouton « Accueil » de l'en-tête devra ramener là d'où l'on vient (Ma carte), selon le lot 12.

---

## [2.21.9] — 18 décembre 2026 — Première prise en main et Mon profil V2, pages construites à côté (lot 7)

### Ajouté
- **`prise-en-main-v2.html`** et **`mon-profil-v2.html`** : nouvelles pages, sans aucun lien depuis les pages actuelles (`tutoriel.html`, `mon-profil.html` et la redirection d'`index.html` ne changent pas).
  - Prise en main en 3 écrans, avec « 1 / 3 », le logo et « Passer › » en haut. Écran 1 : texte de l'atelier écran 1, prénom et nom facultatifs, sans défilement à 130 % (375×667 et 360×640). **Pas de bouton « Restaurer une sauvegarde »** (choix de Marine du 18/12 : on restaure depuis les Paramètres). Écran 2 : accord en `radiogroup` (Au féminin, Au masculin, Sans accord), exemple en italique non gras. Écran 3 : « Images dans les listes » (Avec emojis, Sans image), puis « J'ai besoin d'une adaptation » (Oui, Non) ; la liste (Vue, Parole, Audition, Urgence) n'apparaît que sur Oui, sans rien de coché.
  - « Passer » arrête tout (`onboardingSkipped`) ; la fin écrit `onboardingDone`. Chaque écran est gardé au moment de « Continuer ».
  - Mon profil : prénom, nom, « Date de naissance : » facultative, accord, images dans les listes, adaptations (gardées à chaque changement ; sur « Non », les cases restent en mémoire), lien « Régler mes situations › ». L'accord est redemandé une seule fois, à la première ouverture (`profilAccordDemande`). Quand l'accord change, une phrase propose de relire ses propres textes.
- **`nora-profil-v2.js`** : briques communes aux deux pages (groupes de boutons radio, liste d'adaptations, contrôle de la date).
- Clé **`userNaissance`** dans le registre de `nora-store.js` (vraie date AAAA-MM-JJ, de 1900 à aujourd'hui, sinon mise de côté à l'import).
- Tests : nouveau `tests/v2-profil.spec.js` (17 tests) ; 5 vérifications de date dans `verifier-store.js` ; les deux pages ajoutées à `securite`, `defilement` et `sw.js`.

### À reprendre
- La flèche ▼ de `nora-scroll.js` recouvre le bord droit de « Je parle » (écran 3, 375×667).

## [2.21.8] — 18 décembre 2026 — « Ce que je peux faire maintenant » V2, page construite à côté (lot 6)

### Ajouté
- **`capacites-v2.html`** : nouvelle page, sans aucun lien depuis les pages actuelles (`capacites.html` reste la page en ligne).
  - 19 capacités en 5 groupes (Communiquer, Bouger, Avec les autres, Penser et décider, Ce qui m'entoure), dans l'ordre de la situation (`capacites.visibles`, `capacites.ordre`) ; « Ajoutés par moi » ; accord suivi (« Être touché(e) »).
  - Un `radiogroup` par capacité, 4 ronds : ✕ Impossible, ~ Difficile, ✓ Possible, ? Peut-être. Un nouvel appui sur le rond choisi le décoche ; flèches ← → (en boucle), un seul arrêt de Tab par capacité. Couleurs des 4 états de l'atelier 4b (exception de `CLAUDE.md`), toujours avec la forme et le mot, seulement sur `--bg`.
  - Chaque choix est écrit dans `currentCapacites` dès qu'on le touche, au format de la V1 (4 listes de textes). Un seul « Enregistrer » ; « Tout enlever » puis « Les remettre » sans confirmation.
  - À 375 px : ronds de 44 px, 8 px d'écart, mots (en quinconce) au-dessus des colonnes, collés sous le titre. En zone étroite (188 px, texte 150 %) : nom au-dessus, ronds en 2×2 avec le mot écrit dedans.
  - La flèche ▼ de `nora-scroll.js` (cliquable) recouvrait la colonne « Peut-être » : sur cette page elle est à gauche, et cachée en zone étroite.
- **Emojis** de « Supporter le bruit » 🔊 et « Supporter la lumière » 💡 (choix de Marine, 18/12), dans `nora-data.js`.
- **Tests** : `tests/v2-capacites.spec.js` (30 tests) ; `tests/v2-listes.js` adapté (648 vérifications) ; page ajoutée à `securite.spec.js`, `defilement.spec.js` et `sw.js`.

### À savoir
- `besoins-v2.html` et `etats-v2.html` n'ont pas été corrigés pour la flèche ▼ (elle peut recouvrir le bord droit de leurs lignes).

---

## [2.21.7] — 13 décembre 2026 — « Comment je me sens » V2, page construite à côté (lot 5)

### Ajouté
- **`etats-v2.html`** : nouvelle page, sans aucun lien depuis les pages actuelles (rien ne change dans l'appli en ligne). Même composant que `besoins-v2.html`.
  - 35 états : « Je ne sais pas ce que je ressens » seul en tête et plus grand, puis Dans mon corps (15), Saturation et blocage (10), Émotions (9), dans l'ordre de la situation (`etats.visibles`, `etats.ordre`) ; « Ajoutés par moi » ; accord suivi (« En surcharge » et « Mes muscles sont tendus » sans accord) ; choix de l'ancienne liste retrouvés par leur texte.
  - Chaque choix est écrit dans `currentEtats` dès qu'on le touche, avec l'identifiant (`ressenti-inconnu` n'est jamais compté dans les statistiques). Un seul bouton « Enregistrer » ; « Tout enlever » puis « Les remettre » sur la ligne du compteur, sans confirmation.
  - « Si ça ne passe pas : Urgence » : présenté comme un bouton, visible seulement quand « J'ai du mal à respirer » est choisi ; mène à `urgence.html` (lot 11, pas encore créée).
- **Tests** : `tests/v2-etats.spec.js` (29 tests, ceux du lot 4 appliqués aux états, plus tête de liste plus grande, bouton Urgence, HTML piégé) ; page ajoutée à `securite.spec.js`, `defilement.spec.js` et `sw.js`.

### Décidé
- Forme sans accord de « Tendu(e) » : « Mes muscles sont tendus » (données, plan et atelier 3b), et non « Tendu(e) ».

## [2.21.6] — 13 décembre 2026 — « J'ai besoin de » V2, page construite à côté (lot 4)

### Ajouté
- **`besoins-v2.html`** : nouvelle page, sans aucun lien depuis les pages actuelles (rien ne change dans l'appli en ligne). Styles du lot 3 (`body.nora-v2`), listes du lot 1, toutes les tailles en `rem`.
  - 34 besoins en 8 groupes, dans l'ordre de la situation (`besoins.visibles`, `besoins.ordre`) ; liste « visibles » vide et jamais réglée = tout visible. Besoins ajoutés par la personne : groupe « Ajoutés par moi ». Accord suivi pour « Être seul(e) » et « Être accompagné(e) ». Choix de l'ancienne liste retrouvés par leur texte.
  - Chaque choix est écrit dans `currentBesoins` dès qu'on le touche (avec l'identifiant). Un seul bouton « Enregistrer » (retour). « Tout enlever » puis « Les remettre » sur la ligne du compteur, sans fenêtre de confirmation.
  - « Pour ma sécurité » : partie à part, une ligne, ⓘ avec les 4 phrases de la carte ; enregistré dans `currentSecurite`, jamais dans `currentBesoins`. Textes dans `NORA_V2.SECURITE` (`nora-data.js`).
  - Maison dessinée de `nora-common.css` (pas l'emoji), emojis masqués au lecteur d'écran et par « Sans image », en-tête et bas qui défilent avec la page s'ils dépassent un quart de l'écran (R9), écran étroit (zoom 200 %) sans texte coupé.
- **Tests** : `tests/v2-choix.spec.js` (24 tests : axe-core, clavier, cibles de 44 px, 188×333 et texte 150 %, accord, « Tout enlever » / « Les remettre », sécurité, aucun lien depuis les pages actuelles) ; 3 vérifications ajoutées à `tests/v2-listes.js` ; page ajoutée à `securite.spec.js`, `defilement.spec.js` (une barre « sticky » compte comme une barre fixe) et `sw.js`.

### Décidé
- Barre oblique « / » gardée dans les textes des ateliers (écart avec la règle R7, à signaler dans la déclaration d'accessibilité).

## [2.21.5] — 13 décembre 2026 — Styles communs V2, pas encore utilisés (lot 3)

### Ajouté
- **`nora-common.css`** : une partie « V2 : styles communs » (136 lignes) pour les futures pages V2. Rien ne change dans l'appli : tout part de classes nouvelles, activées par `class="nora-v2"` sur `<body>` ; aucune page actuelle ne les porte.
  - Focus visible commun (contour de 3 px, marine sur fond crème) et mouvement réduit (`prefers-reduced-motion`), seulement sous `.nora-v2`. La limite pourra être levée à la bascule.
  - Liste de choix (`.nora-choix`, bouton `aria-pressed`) : coche dessinée par masque SVG (sans couleur écrite en dur) et bordure de 3 px en `--dark`, même épaisseur choisie ou non pour que rien ne bouge. Emoji de 1,25 rem dans une zone de 1,75 rem, masqué par `.nora-sans-image`.
  - Titre de groupe (`.nora-groupe-titre`) : le mot à 14 px et un trait fin, aucune image (atelier 4b).
  - Groupe de boutons radio (`.nora-radios`, `.nora-radio`), même aspect que la liste de choix.
  - Bouton rouge gros et gras : `.nora-btn--danger-gros` (suppression ultime) et `.nora-vue .nora-btn--danger` (adaptation « vue »).
  - Nouvelles variables : `--light-soft`, `--dark-soft`, `--bord-vide` (déclinaisons `rgba()` des couleurs de la charte).
- **Test d'accessibilité commun** : `tests/v2-accessibilite.spec.js` sur `tests/socle/page-test-v2.html`, à réutiliser pour chaque page V2. axe-core (outil de test seulement, jamais dans l'appli, ajouté aux dépendances de développement).
  - Contrôle : axe-core (contrastes compris), arrêts de Tab et contour de 3 px, cibles d'au moins 44 px et écart de 8 px, aucun défilement latéral ni texte coupé à 375×667 et 188×333, avec et sans texte 150 %, coche et bordure du « choisi », titre de groupe, « Sans image », mouvement réduit, bouton rouge gros.

### Corrigé
- L'emoji de la liste de choix dépassait sa zone à texte 150 % : zone en `rem`.

### Test
- 15 tests d'accessibilité, store 281 vérifications, `v2-listes` 645, sécurité et socle 83, défilement 74 : tous OK. `index`, `besoins` et `parametres` identiques au pixel près à 375×667 avant et après.

---

## [2.21.4] — 13 décembre 2026 — Clés du profil V2 déclarées, pas encore utilisées (lot 2)

### Ajouté
- **Registre de `nora-store.js`** : six nouvelles clés pour la V2. Rien ne change dans l'appli : aucune page ne les lit encore, et le format de données reste 2.
  - Sauvegardées : `profilAccord` (féminin, masculin ou neutre), `profilAccordDemande`, `profilAdaptations` (interrupteur, vue, parole, audition, urgence par SMS : forme de l'atelier 4b), `profilPictos` (couleur ou sans), `carteQuestionAutisteFaite`.
  - Non sauvegardée : `currentSecurite` (« Pour ma sécurité », crise en cours).
  - Absente = réglage de départ : aucune migration nécessaire.
- **Contrôle à l'import** : une valeur fermée fabriquée (accord inconnu, images « trait », adaptation mal formée, champ en trop) est mise de côté avec une phrase simple ; le reste de la sauvegarde est repris. La fonction `valide` du registre marche maintenant aussi sur les objets JSON (les clés existantes n'en sont pas touchées).
- Non déclarée : `userNaissance` (question 7 du plan sans réponse).

### Test
- `tests/socle/donnees-exemple.js` : les 5 clés sauvegardées ajoutées. `verifier-store.js` : nouvelle partie 13 (déclaration, sauvegarde, valeurs permises, valeurs refusées). Store : 281 vérifications ; `tests/v2-listes.js` : 645 ; 188 tests OK.

---

## [2.21.3] — 13 décembre 2026 — Listes de la V2 et accords, prêts mais pas utilisés (lot 1)

### Ajouté
- **Listes de la V2 dans `nora-data.js`**, à côté des listes actuelles, qui ne changent pas : rien ne change dans l'appli. Elles serviront aux écrans de la V2.
  - 34 besoins en 8 groupes (atelier 3a), 35 états (« Je ne sais pas ce que je ressens » en tête, puis 3 groupes, atelier 3b), 19 capacités en 5 groupes (« M'asseoir » reste un besoin, « Supporter le bruit » et « Supporter la lumière » ajoutées : choix de Marine du 13/12).
  - Emojis fixés par l'atelier 4b ; titres de groupe sans image. Emojis de « Supporter le bruit » et « Supporter la lumière » pas encore choisis.
  - Chaque texte qui s'accorde a ses trois formes écrites à la main (féminin, masculin, sans accord) ; la fonction `accorder()` choisit la bonne forme, sans accord par défaut.
  - Réglages de départ de Ma carte pour Extérieur, Travail, Secours, Maison (titres de carte et consignes de départ encore à écrire).
- `CLAUDE.md` : l'exception des couleurs des capacités vaut aussi pour Ma carte et l'écran Capacités de la V2 (atelier 4b).

### Test
- Nouveau `tests/v2-listes.js` : 645 vérifications (nombres, identifiants de la table 1f et de la migration 3, accords, réglages de départ, listes actuelles identiques). Store : 219 ; 188 tests OK.

---

## [2.21.2] — 13 décembre 2026 — Logo sans l'étoile de Gemini, logo.svg sans police

### Modifié
- **L'étoile (signature de Gemini) est retirée partout où elle se voyait** : `logo.png` (version recadrée choisie par Marine, lettres un peu plus grandes), `favicone.png`, `icon-180.png`, `icon-192.png`, `favicon-32.png`. Les lettres d'origine sont intactes : dans les icônes, seul le coin de l'étoile a été recouvert par le fond voisin.
- **`logo.svg` refait sans police** : les lettres du logo d'origine sont vectorisées (contours suivis, pas redessinés), aux couleurs de la charte, sur fond `--bg`. 2,5 Ko, rien n'est téléchargé (avant : police Nunito importée depuis Google). Aucune page ne l'utilise encore.
- **Icône adaptable Android (`maskable`)** : le manifeste montre maintenant le « n » seul (`favicone.png`) au lieu du mot entier, illisible en petit. Le « n » tient dans le cercle central (48 % du rayon, limite 80 %).
- `preview-logo.html` : les 18 étoiles des exemples sont retirées.

### Test
- CSP inchangée ; 188 tests OK.

---

## [2.21.1] — 12 décembre 2026 — Conversion des situations pour la V2, prête mais pas activée

### Ajouté
- **Conversion des situations au modèle V2** (migration 3 de `nora-store.js`), écrite et testée, **pas activée** : elle tournera le jour de la bascule vers la V2. Rien ne change dans l'appli d'ici là.
  - Copie complète des situations d'abord, gardée sur le téléphone (hors sauvegardes) ; rien n'est effacé.
  - Nouveaux besoins, états et capacités de la V2 ajoutés d'office aux situations ; ce qui était décoché le reste.
  - Mode simplifié → son contenu devient la situation Extérieur, et le nouvel interrupteur « Une seule carte pour toutes les situations » est allumé ; l'ancienne Extérieur est gardée, non affichée.
  - Infos médicales cachées → repliées, avec un message unique ; consignes écrites par l'utilisatrice recopiées dans chaque situation (sinon, consignes de départ de la V2) ; situations créées → réglages de départ d'Extérieur ; ordre Extérieur, Travail, Secours, Maison, puis les autres.
- 4 nouvelles clés déclarées dans le registre : `uneSeuleCarte`, `contexteExterieurAvantV2`, `signalementBasculeV2`, `situationsAvantMigration3`.

### Test
- 219 vérifications du store (50 nouvelles, dont une répétition de la bascule : téléphone, téléphone plein, sauvegardes 2.5, format 1 et format 2) ; 188 tests OK.

---

## [2.21] — 12 décembre 2026 — Identifiants dans le journal (chantier fiabilité, partie 2 : 1f)

### Ajouté
- **Chaque besoin, état, capacité et déclencheur du journal porte un identifiant**, un nom court et invisible qui ne change jamais (par exemple `etre-seule`), à côté du texte enregistré. Le texte n'est jamais effacé ni modifié. Prépare la V2 : les accords (féminin, masculin, « (e) ») ne changeront que l'affichage.
- **Conversion des crises déjà enregistrées** (format de données 2) à la première ouverture : copie complète du journal d'abord, gardée sur le téléphone (hors sauvegardes), puis ajout des identifiants. Un texte non reconnu reste tel quel. Une ancienne sauvegarde restaurée passe par la même conversion.
- Identifiants des 28 déclencheurs, et des besoins et états prévus pour la V2 (choisis par Marine le 12/12).

### Modifié
- **Les statistiques comptent par identifiant** (statistiques, analyse approfondie, profil de crise) : deux textes d'un même élément sont comptés ensemble. « Comprendre ce qui se passe » et « Qu'on m'explique calmement » sont réunis sous « M'expliquer ce qui se passe et ce qui va se passer » ; les anciens « Être seule » et « Être accompagnée » comptent avec « Être seul(e) » et « Être accompagné(e) » ; les déclencheurs renommés ou déplacés en mars 2026 comptent avec leur équivalent actuel. L'export CSV garde les textes d'origine.
- « Je ne sais pas ce que je ressens » (état prévu pour la V2) n'entre jamais dans les classements d'états ; dans le journal, la colonne « États » affiche « — » s'il est le seul choix.
- Formulaires de modification d'une crise : une case est aussi cochée quand l'ancien texte correspond au même élément (ex. « Être seule » coche « Être seul(e) »).

### Corrigé
- Au démarrage, une conversion de données s'arrête à la première écriture ratée (téléphone plein) : rien n'est écrit après, Nora passe en lecture seule et réessaie à l'ouverture suivante.

### Test
- 188 tests OK, dont 5 nouveaux (`tests/identifiants.spec.js`) ; 169 vérifications du store (44 nouvelles : conversion rejouée, aucun texte effacé, copie, téléphone plein, anciennes sauvegardes) ; 37 pages en mode strict.

---

## [2.20.3] — 12 décembre 2026 — Rapport d'audit retiré de la publication

### Modifié
- Le rapport d'audit de mars 2026 (`audit-2026.md`) n'est plus publié avec l'appli : il est rangé avec les documents de travail, qui restent privés. Aucune page ni aucun document ne renvoyait vers lui ; rien ne change dans l'appli.

---

## [2.20.2] — 12 décembre 2026 — Fin du chantier socle (lot 16)

### Corrigé
- **Une crise n'est plus perdue si le téléphone est plein** : si l'enregistrement échoue, le formulaire de crise reste ouvert, la crise en cours n'est pas effacée, et un message le dit (« Ta crise n'a pas pu être enregistrée : le stockage est plein… »). Avant, la page partait quand même et, en fin de crise, effaçait la crise en cours. Cette sécurité existait dans l'ancien formulaire du journal.

### Retiré
- Ancien filet « stockage plein » de `nora-scroll.js` (doublon : le stockage commun prévient lui-même), copie de la fonction qui protège les textes dans `nora-data.js` (la version commune, un peu plus sûre, reste), style `.toast` commun que plus aucune page n'utilisait.

### Modifié
- Chantier socle terminé : toutes les pages passent par `NoraStore` et `NoraUI` ; la règle est écrite dans `CLAUDE.md`. L'ancien formulaire du journal et la fenêtre « profil » de l'analyse sont gardés exprès, pour inspirer la V2.

### Test
- 183 tests OK (hors ligne compris), dont un nouveau test « stockage plein » dans `tests/journal.spec.js` ; 125 vérifications du store ; 37 pages vérifiées en mode strict.

---

## [2.20.1] — 12 décembre 2026 — Chantier socle, groupe D (lots 12 à 15 : minuteur, journal, statistiques)

Presque rien de visible ; aucune donnée déplacée ni renommée. Plus aucune page n'accède directement au stockage.

### Modifié
- Le minuteur, le journal, la vue d'ensemble des statistiques et l'analyse approfondie passent par `NoraStore` et `NoraUI`. Le minuteur reprend toujours après fermeture de l'appli ; la période et les filtres passent toujours d'une page de statistiques à l'autre.
- Petits messages au style commun : le bandeau pêche du journal et le message au milieu de l'écran du minuteur sont remplacés par le message habituel de Nora, en bas.
- Échap ferme aussi la fenêtre de suppression du journal et les fenêtres d'export des statistiques.

### Test
- 182 tests OK (hors ligne compris), `tests/journal.spec.js` compris ; 125 vérifications du store ; 38 pages sans erreur.

---

## [2.20] — 12 décembre 2026 — Restaurer dès le tutoriel, restauration plus sûre (chantier socle, groupe C : lots 8 à 11)

### Ajouté
- **« 📥 Restaurer une sauvegarde » sur le premier écran du tutoriel** : un nouveau téléphone peut reprendre ses données sans passer par toute la configuration. Le fichier est vérifié, une confirmation est demandée, puis l'accueil s'ouvre. Le chantier 1 (sauvegarde) est terminé.

### Modifié
- **Restauration : une donnée abîmée ne bloque plus tout** (décision de Marine). Une donnée abîmée, ou un lien de playlist qui ne commence pas par `https://`, est mise de côté ; tout le reste est restauré, puis Nora dit en français simple ce qui n'a pas pu être repris (« Le lien de ta playlist n'a pas pu être repris (il doit commencer par https://). »), une ligne par donnée. Un fichier qui n'est pas une sauvegarde Nora reste refusé en entier ; stockage plein : rien ne change.
- Le tutoriel, le formulaire d'enregistrement d'une crise, le récapitulatif, l'accueil et le détail d'un contexte passent par `NoraStore` et `NoraUI` : petits messages au style commun, fenêtres de confirmation partagées (plus de fenêtre « Confirmer » propre à chaque page), Échap ferme aussi les fenêtres « S'apaiser » et « Fin de crise » du récapitulatif. Le bouton retour du téléphone sur l'accueil marche comme avant.
- Après « Enregistrer » dans le détail d'un contexte, le message dit toujours « ✅ Modifications enregistrées » (il pouvait réafficher un ancien message).

### Corrigé
- Restauration : les signes « < » et « > » d'un texte sont gardés (« Pouls < 60 ou > 120 : appeler le 15 » devenait « Pouls  120 »). Le nettoyage ne s'applique plus qu'aux anciennes sauvegardes.
- Après une restauration, l'accueil ne dit plus « Tu n'as pas encore fait de sauvegarde ».

### Retiré
- Ancien formulaire de crise de l'accueil, que plus rien n'ouvrait (environ 790 lignes de code et de style).

### Test
- 182 tests OK (hors ligne compris) : 3 nouveaux tests de restauration (depuis le tutoriel, données mises de côté depuis les Paramètres et le tutoriel), test « lien javascript: » adapté (jamais enregistré, le reste restauré) ; 125 vérifications du store ; 38 pages sans erreur.

---

## [2.19] — 12 décembre 2026 — Sauvegarde mise à l'abri (chantier socle, lot 7, et chantier 1)

### Ajouté
- **Envoyer la sauvegarde hors du téléphone** : dans Paramètres → Données → Sauvegarder, bouton « ☁️ Envoyer (Drive, mail…) » au-dessus de « Télécharger ». Il ouvre le menu de partage du téléphone. Affiché seulement si le téléphone sait partager un fichier ; le fichier part en `.json`, ou en `.txt` si le téléphone refuse le `.json`. Partage annulé : rien n'est noté ; échec : le fichier est téléchargé.
- **Rappel doux de sauvegarde** à l'accueil : « 💾 Ta dernière sauvegarde date de N jours. Tu veux en faire une ? » (ou « Tu n'as pas encore fait de sauvegarde »), après 14 jours ou 3 crises sans sauvegarde. Jamais pendant une crise ni pendant la première configuration. « Sauvegarder » ouvre directement la fenêtre de sauvegarde ; « Plus tard » le masque 3 jours.
- Interrupteur « Me rappeler de sauvegarder » dans Paramètres → Données (activé par défaut, inclus dans la sauvegarde).
- 3 clés déclarées au registre : `rappelSauvegarde`, `rappelSauvegardePlusTard`, `rappelSauvegardeDepart` (les deux dernières propres à l'appareil).

### Modifié
- `parametres.html` passe par `NoraStore` et `NoraUI` : sauvegarde au nouveau format (`NoraStore.exportBackup`, chaque donnée telle qu'elle est rangée) ; les anciennes sauvegardes (2.0 à 2.9) restent lisibles à l'import. Fenêtres par `NoraUI.openModal`, « Fichier invalide » dans la fenêtre de message de Nora (plus la boîte du navigateur), réinitialisation par `NoraStore.clearAll`, toasts partagés.
- Import : accepte les fichiers `.json` et `.txt` ; message clair si la sauvegarde vient d'une version plus récente de Nora.
- FAQ : « Comment sauvegarder mes données ? » parle du bouton Envoyer ; « Que se passe-t-il si je vide le cache ? » devient « Effacer les données du navigateur efface-t-il Nora ? » (réponse corrigée : vider le seul cache ne touche pas Nora, effacer les cookies et données des sites l'efface).

### Corrigé
- Fenêtres des Paramètres : défilables quand elles sont plus hautes que l'écran (la fenêtre de sauvegarde à 3 boutons avait son titre coupé à 375 px).
- `ARCHITECTURE.md` décrivait encore un bouton « Sauvegarder hors du téléphone » disparu en mars 2026.

### Test
- 179 tests OK (hors ligne compris) : `export-import.spec.js` au nouveau format avec aller-retour complet comparé clé par clé ; nouveau `sauvegarde-rappel.spec.js` (13 tests) ; 105 vérifications du store ; 38 pages sans erreur.

---

## [2.18.10] — 12 décembre 2026 — Chantier socle, groupe A (lots 4 à 6 : carte, contextes, respiration, sons)

Presque rien de visible ; aucune donnée déplacée ni renommée.

### Modifié
- `carte.html`, `carte-config.html` (lot 4) : réglages et textes de la carte lus et enregistrés par `NoraStore` ; fenêtres médicale, QR et conseils par `NoraUI.openModal` ; « Modifications non enregistrées » par la fenêtre de confirmation partagée ; toasts partagés.
- `contextes-liste.html`, `contexte-commun.html` (lot 5) : contextes et profil commun par `NoraStore` ; fenêtres d'ajout par `NoraUI.openModal` ; suppression d'un élément personnalisé, réinitialisation et sortie sans enregistrer par la fenêtre de confirmation partagée. Après « Enregistrer », le message dit toujours « ✅ Modifications enregistrées » (il pouvait réafficher un ancien message). Un profil commun illisible n'empêche plus d'ouvrir la page (réglages par défaut).
- `coherence.html`, `sons.html` (lot 6) : programme personnalisé, sessions, ambiances et volumes du mixeur par `NoraStore` ; fenêtres par `NoraUI.openModal`. Échap ferme seulement la fenêtre du dessus (avant : tout d'un coup) ; la fenêtre de fin d'exercice ne se ferme toujours pas par Échap. Chargement et mise en cache des sons inchangés.
- Boutons Accueil en `data-nora-go`, Retour de `contextes-liste` en `data-nora-back`.

### Corrigé
- `nora-store.js` : les volumes du mixeur portent le nom du son tel quel (« mixer_nuit d'été ») et 14 sons sur 19 étaient refusés par le registre. La famille `mixer_` accepte désormais lettres accentuées, espaces et apostrophes. Sans cela, le mixeur aurait planté une fois migré et la future sauvegarde aurait oublié ces volumes. Corrige aussi la page Confidentialité, qui pouvait ne pas signaler ces volumes (depuis la v2.18.7).
- `sons.html` : Entrée dans « Nom du mix » enregistre et ferme la fenêtre sans la rouvrir.
- `carte.html` : l'ancien bloc de conversion `medicalData` est retiré (le store fait la même conversion à l'ouverture, vérifié).

### Retiré
- Copies locales de `showToast`, `showConfirm`, `trapFocus`, `releaseTrap`, `escapeHtml`, boîtes `#confirmModal` et écouteurs Échap locaux de ces six pages.

### Connu, non corrigé
- `carte.html` : le bouton « Informations médicales » est caché quand aucun contact n'est choisi pour la carte (défaut antérieur).
- `carte-config.html`, `contexte-commun.html` : après « Quitter sans enregistrer », le navigateur peut redemander « Quitter la page ? » (défaut antérieur).

### Test
- 165 tests OK (hors ligne compris) ; 105 vérifications du store (dont vrais noms de sons, sauvegarde, ancien fichier) ; 38 pages sans erreur ; 6 pages vérifiées sans accès direct au stockage (`--migree`).

---

## [2.18.9] — 12 décembre 2026 — Chantier socle, lot 3 (contacts et cartes de communication)

### Modifié
- `contacts-urgence.html`, `cartes-communication.html`, `cartes-com-config.html` : données lues et enregistrées par `NoraStore` ; fenêtres ouvertes et fermées par `NoraUI.openModal` / `closeModal` (Échap, toucher le fond pour l'ajout de carte, focus gardé dans la fenêtre) ; messages par le toast partagé (2,5 s pour les cartes) ; boutons Accueil en `data-nora-go`, Retour des cartes en `data-nora-back`.
- **Fenêtre de confirmation partagée** (`NoraUI.confirm`), même dessin que l'ancienne boîte : suppression et réinitialisation des cartes ; suppression d'un contact (remplace la boîte grise du navigateur, bouton rouge « Supprimer »).
- Fond derrière la fenêtre de confirmation : bleu marine à 50 % (`--overlay` dans `nora-common.css`, au lieu du noir à 50 % de l'ancienne boîte).
- Cartes enregistrées illisibles : « Aucune carte » au lieu d'une page bloquée, sans écraser ce qui est stocké.

### Retiré
- Fonctions recopiées `showToast`, `trapFocus`, `releaseTrap`, `escapeHtml`, `showConfirm`, la boîte `#confirmModal` et ses styles, les écouteurs Échap locaux de ces trois pages.

### Connu, non corrigé
- `cartes-com-config.html` : après la modification d'une carte, le message dit « Carte ajoutée » au lieu de « Carte modifiée » (défaut antérieur, en attente de décision).

### Test
- 165 tests OK (hors ligne compris) ; 100 vérifications du store ; 38 pages sans erreur ; 3 pages vérifiées sans accès direct au stockage (`--migree`).

---

## [2.18.8] — 11 décembre 2026 — Chantier socle, lot 2 (parcours de crise)

Aucun changement visible au doigt.

### Modifié
- `capacites.html`, `besoins.html`, `etats.html` : choix de la crise en cours et heure de début lus et enregistrés par `NoraStore` ; bouton Précédent par `NoraUI.goBack` ; Accueil en `data-nora-go` ; fenêtre « Réinitialiser ? » ouverte et fermée par `NoraUI.openModal` / `closeModal` (classe `show` conservée) : la touche Échap la ferme et le focus reste dedans.
- `profil-crise.html` : journal lu par `NoraStore` ; message « Profil copié ! » par le toast partagé (même pastille) ; Retour en `data-nora-back` (page précédente, sinon accueil).
- `recap-exemple.html` : exemple et informations médicales lus par `NoraStore` ; messages par le toast partagé.

### Retiré
- Fonctions `showToast` et éléments `#toast` locaux de `profil-crise.html` et `recap-exemple.html`.

### Test
- 165 tests OK (hors ligne compris) ; 100 vérifications du store ; 38 pages sans erreur ; 5 pages vérifiées sans accès direct au stockage (`--migree`).

---

## [2.18.7] — 11 décembre 2026 — Chantier socle, lot 1 (scripts partagés et petites pages)

Rien ne change à l'écran, sauf la liste « Ce qui est enregistré » de la page Confidentialité, corrigée.

### Modifié
- Passent par `NoraStore` pour lire et écrire les données : `nora-data.js`, `sw-register.js`, `fidgets.html`, `harmonie-visuelle.html`, `conseils.html`, `mon-profil.html`, `playlist.html`, `infos-medicales.html`, `confidentialite.html`.
- Boutons Retour et Accueil simples déclarés dans le HTML (`data-nora-back`, `data-nora-go`, gérés par `NoraUI`) : `mon-profil`, `a-propos`, `confidentialite`, `faq`, `cliqueur`, `Slider`, `Pop-it`, et Accueil des pages d'apaisement. Les retours avec une logique propre (venue du récapitulatif, page de retour mémorisée) gardent leur code, qui passe par `NoraUI.goBack`.
- `getProfileConfig` : un identifiant de contexte inattendu donne les réglages par défaut au lieu d'une erreur.

### Corrigé
- **Confidentialité** : la ligne « Contextes personnalisés » ne s'affichait jamais (elle cherchait une clé inexistante) ; elle apparaît maintenant dès qu'un contexte a été créé. La ligne « Informations médicales » regarde les informations médicales (`infosMedicales`) et non plus le texte « Informations » de la carte.

### Retiré
- Fonctions `goBack()` inutilisées ou remplacées (`conseils`, `mon-profil`, `a-propos`).

### Test
- 165 tests OK (hors ligne et sécurité compris) ; 100 vérifications du store ; 38 pages sans erreur ; 13 pages vérifiées sans accès direct au stockage (`--migree`).

---

## [2.18.6] — 11 décembre 2026 — Chantier socle, lot 0 (mise en place)

Aucun changement visible. Les pages se préparent à passer par un point d'accès unique aux données (`NoraStore`) et par des fenêtres et messages partagés (`NoraUI`) ; la migration se fera page par page dans les prochaines versions.

### Ajouté
- `nora-store.js` et `nora-ui.js` chargés dans le `<head>` de 37 pages (toutes sauf `lire.html` et `preview-logo.html`) ; aucune page ne s'en sert encore.
- Styles partagés (`.nora-toast`, `.nora-modal`, `.nora-btn`…) à la fin de `nora-common.css`.
- Clé de session `noraMajRechargee` (utilisée par `sw-register.js` depuis la v2.17) déclarée dans le registre du store.

### Test
- Nouveau `tests/socle-ui.spec.js` (11 tests : toast, modale, focus, confirmation, message, stockage plein, retour) sur `tests/socle/page-test-ui.html`.
- 165 tests OK ; 100 vérifications du store OK ; 38 pages sans erreur JavaScript.

---

## [2.18.5] — 11 décembre 2026 — Mode sombre : textes peu lisibles

Vérification de toutes les pages en mode sombre (captures automatiques à 375 px, fenêtres ouvertes une à une, contraste de chaque texte mesuré contre son vrai fond). Aucun texte crème sur crème en dehors du récap (déjà corrigé en v2.18.2). Les défauts trouvés existaient aussi en mode clair : textes pâles et couleurs mal choisies sur fond crème.

### Corrigé
- **Liens pêche sur crème** (contraste 1,4) : « nayuki.io » (`a-propos.html`), « fidget numérique » et « harmonie visuelle » (`conseils.html`), « sauvegarder tes données » (`parametres.html`) passent en `--dark`, soulignés.
- **Boutons rouges sur fenêtre crème** (contraste 2,3 → 3,9) : texte en `--dark` pour « Effacer » (`besoins.html`, `capacites.html`, `etats.html`), « Supprimer » (`journal.html`), « Tout supprimer » et « Continuer » (`parametres.html`, dont le blanc `#FFF` codé en dur).
- **Bouton « Réinit. »** (`besoins.html`, `capacites.html`, `etats.html`) : `--light` au lieu de `--accent` sur gris.
- **« Réinitialiser les cartes »** (`cartes-com-config.html`) : texte `--light`, bordure `--danger` (le rouge `rgba(220, 80, 80)` n'était pas dans la charte).
- **Textes secondaires pâles** (opacité 0,3 à 0,7, contraste 2 à 4) remontés à 0,8 sur 21 pages : `404`, `a-propos`, `carte`, `carte-config`, `cartes-com-config`, `cartes-communication`, `coherence`, `confidentialite`, `contacts-urgence`, `contextes-liste`, `enregistrement-crise`, `index`, `infos-medicales`, `journal`, `mon-profil`, `profil-crise`, `sons`, `stats`, `stats-approfondie`, `timer`, `tutoriel`.
- Laissés tels quels : la roulette du minuteur (`.carousel-item`, effet pâle voulu), les textes d'exemple des champs (placeholders), « Zone de danger » (`parametres.html`, contraste 3,8 en gras) et les boutons rouges sur fond bleu foncé (« Quitter », « Non, l'effacer », « Supprimer » de `sons.html`, contraste 3,5 à 4).

### Test
- Aucun test ajouté (la vérification est un scan ponctuel, hors dépôt). 154 tests OK.

---

## [2.18.4] — 11 décembre 2026 — Défilement fantôme : cartes de communication

Suite du chantier 3, après vérification sur le téléphone (le reste du chantier est validé).

### Corrigé
- **`cartes-communication.html`** — la page défilait encore un peu dans le vide (20 px de marge en plus du pied de page). La marge du bas est ramenée à la hauteur du pied de page : la page ne défile plus que si des cartes sont cachées sous « + Ajouter une carte ». Test `tests/defilement.spec.js` réussi pour cette page.

---

## [2.18.3] — 11 décembre 2026 — Défilement fantôme (chantier 3)

### Corrigé
- **`nora-common.css`** — la flèche ▼ « il y a une suite » ne se masquait jamais (la règle `.scroll-indicator.hidden` manquait) : elle s'affichait sur 35 pages sur 37, même sans rien à faire défiler, et recouvrait des boutons. Elle disparaît maintenant quand la page ne défile pas ou qu'on est en bas.
- **Vide en bas de page** — espacement bas réduit sur `a-propos.html`, `faq.html`, `confidentialite.html`, `carte.html`, `carte-config.html`, `capacites.html`, `contexte-commun.html` : on ne fait plus défiler 30 à 40 px de vide. Il reste 16 px sous le dernier élément, au-dessus du pied de page.
- **Hauteur d'écran dans un navigateur mobile** — `100dvh` ajouté après `100vh` (`nora-common.css`, `Pop-it.html`, `Slider.html`, `cliqueur.html`, `timer.html`, `coherence.html`) : la barre d'adresse n'est plus comptée dans la hauteur. Sans effet dans l'app installée.

### Tests
- **`tests/defilement.spec.js`** (nouveau) — 37 pages à 375×667 et 412×915 : flèche masquée quand rien ne défile ou en bas, au plus 24 px de vide, fin du contenu jamais cachée sous la barre fixée en bas. Lancer avec `--workers=2`. Suite complète : 154 tests réussis.

---

## [2.18.2] — 11 décembre 2026 — QR code : lisible en mode sombre, infos médicales repliées

Ajustements après le deuxième test sur téléphone (deux Android : scan OK).

### Corrigé
- **`recap.html`** — en mode sombre, la règle commune de `nora-common.css` force le texte en crème : dans les fenêtres du récap (fond crème), la consigne du QR était invisible (ce qui cachait aussi l'aperçu en v2.18). Les fenêtres du récap écrivent maintenant toujours en `--dark`.

### Modifié
- **`lire.js`, `lire.css`** — sur la page de lecture, les infos médicales sont repliées sous « Informations médicales (pour les secours) » : on touche le titre pour les voir (élément `<details>` du navigateur, sans script ajouté). Dans le récap, toutes les sections étaient déjà repliées au départ.

### Tests
- **`tests/securite.spec.js`** — le test du contexte Secours vérifie que les infos médicales sont cachées au départ et s'ouvrent au toucher. Suite complète : 80 tests réussis.

---

## [2.18.1] — 11 décembre 2026 — QR code : affiché tout de suite, exactement la page

Ajustements après le premier test sur téléphone.

### Modifié
- **`nora-qr.js`** — le QR s'affiche dès l'ouverture de la fenêtre : plus d'aperçu « Ce code contient » ni de bouton « Afficher le QR code ». Consigne raccourcie : « Scannez avec l'appareil photo, puis touchez le lien pour voir la carte. » (certains lecteurs affichent le lien en entier ; il ne peut pas être raccourci sans service extérieur).
- **Contenu du QR** (nouvelle décision de Marine) : exactement ce que la page affiche. Le nom de famille y est s'il est affiché ; les infos médicales du récap y sont dans tous les contextes où elles sont affichées. Pour retirer une information, on la masque dans les réglages de la page. La carte ne met toujours pas les infos médicales (derrière un bouton à part, pas affichées sur la carte).
- **`confidentialite.html`** — paragraphe QR adapté à cette règle.
- **`nora-common.css`** — styles de l'aperçu retirés.

### Tests
- **`tests/securite.spec.js`** — tests du QR adaptés (affichage direct, nom complet, médical selon l'affichage) ; 1 test ajouté : infos médicales masquées dans le contexte, absentes du QR. Suite complète : 80 tests réussis.

### Docs
- `ARCHITECTURE.md` : section « QR code », contenu et consigne mis à jour.

---

## [2.18] — 11 décembre 2026 — QR code fabriqué dans Nora, page de lecture sécurisée

Objectif : un QR code qui montre vraiment la carte à la personne qui scanne, sans service extérieur (tâche « 1b » de la revue de décembre 2026).

### Ajouté
- **`assets/js/qrcodegen.js`** — brique « QR Code generator library » de Project Nayuki, v1.8.0, licence MIT, traduite de TypeScript en JavaScript le 10/12/2026. Fiche de traçabilité en tête du fichier (commit, empreinte, commande). Créditée dans `a-propos.html`. Aucun appel réseau.
- **`nora-qr.js`** — fabrique le lien, l'aperçu « Ce code contient : … » et le dessin du QR (bleu marine sur crème), pour `carte.html` et `recap.html`.
- **`lire.html` + `lire.js` + `lire.css`** — page qui s'ouvre chez la personne qui scanne, même sans Nora. Elle reprend l'aspect de la carte, avec en haut : « Ces informations viennent de la personne qui vous a montré ce QR code. L'application Nora ne les vérifie pas. » CSP stricte sans `'unsafe-inline'`, affichage en texte simple, format contrôlé, aucun accès au stockage.

### Modifié
- **Contenu du QR** (décision de Marine) : ce que la page affiche, avec le prénom seul ; les contacts avec leurs numéros ; les infos médicales seulement dans le récap du contexte « Secours ». Le contenu voyage après le « # » du lien : il n'est jamais envoyé au serveur.
- **`carte.html`, `recap.html`** — aperçu du contenu puis bouton « Afficher le QR code » ; consigne « Scannez ce code : vous verrez cette même carte sur votre téléphone. »
- **`confidentialite.html`** — paragraphe QR code réécrit, court.
- **`sw.js`** — `lire.html`, `lire.css`, `lire.js`, `nora-qr.js` et `qrcodegen.js` mis en cache.

### Corrigé
- L'ancien QR ne contenait que l'adresse de la page : la personne qui scannait voyait une carte vide, ou la sienne si elle avait Nora.

### Retiré
- `assets/js/qrcode.min.js` (qrcodejs, abandonné) et `api.qrserver.com` (service extérieur qui recevait le texte de la carte), y compris dans la CSP de `recap.html`.

### Tests
- **`tests/securite.spec.js`** — 15 tests ajoutés : contenu piégé, codes mal formés, prénom seul, médical seulement en contexte Secours, texte très long. QR décodés par un vrai lecteur (court, accents, emojis, long). Suite complète : 79 tests réussis.

### Docs
- `CLAUDE.md` : exception pour une petite brique open source copiée dans `assets/js/`, exception de `lire.html` aux scripts de fin de page.
- `ARCHITECTURE.md` : nouvelle section « QR code ». `README.md`, `PRODUCT-OVERVIEW.md` : dépendances mises à jour.

---

## [2.17] — 10 décembre 2026 — Fiabilité : hors ligne sans trou, pas de mise à jour en pleine crise

Objectif : que Nora marche toujours, hors ligne et en pleine crise (chantier fiabilité, partie 1 ; suite de la revue de décembre 2026).

### Corrigé
- **`sw.js`** — `enregistrement-crise.html` est maintenant mise en cache : une crise peut être enregistrée sans réseau. Les pages sont cherchées sans tenir compte de « ?… » dans l'adresse (`ignoreSearch`) : `enregistrement-crise.html?mode=nouveau&retour=index`, `carte.html?s=…`, `contexte-detail.html?id=…` s'ouvrent hors ligne. Ajoutés aussi : `nora-ui.js`, `favicon-32.png`, `icon-180.png`, `icon-192.png`.
- **`sw.js`** — l'installation n'avale plus les erreurs : elle télécharge des fichiers neufs (`cache: 'reload'`) et échoue si un seul fichier manque ; l'ancienne version complète reste alors en place.
- **`enregistrement-crise.html`** — le lien vers `manifest.json` (fichier inexistant) pointe vers `manifest.webmanifest`.

### Modifié
- **Mises à jour : jamais en pleine crise.** Plus de `skipWaiting()` automatique : une nouvelle version attend, et s'active seulement à l'ouverture de l'accueil quand aucune crise n'est en cours (un seul rechargement), ou quand Nora a été fermée. Précaution : une page rechargée pour une mise à jour n'en déclenche pas d'autre (jamais de rechargement en boucle).
- **Une version = un cache complet.** Les fichiers de l'app viennent toujours du cache de leur version (au lieu de « stale-while-revalidate », qui remplaçait les pages une par une en arrière-plan et pouvait mélanger deux versions).
- **`sw-register.js`** — demande au navigateur, en silence et seulement depuis l'accueil hors crise, de ne pas effacer les données de Nora quand il fait de la place (`navigator.storage.persist()`).
- **`tutoriel.html`** — dès la première ouverture, le premier écran propose « Passer et aller à l'accueil » sous « Commencer » : une personne dont les données ont été effacées arrive à l'accueil en un geste.
- **`parametres.html`** — « Réinitialiser » efface aussi la copie hors ligne des pages et la retélécharge, seulement si le téléphone est connecté (le cache des sons est gardé).

### Tests
- **`tests/offline.spec.js`** réécrit (13 tests) : liste du cache comparée aux fichiers, toutes les pages avec le réseau vraiment coupé, adresses avec « ?… », mise à jour publiée pendant une crise, bouton « Passer », demande de stockage persistant, réinitialisation connectée et hors ligne. Le test lance son propre serveur (adresses comme GitHub Pages, réseau coupé côté serveur, « version B » de `sw.js`). Avec l'ancien code, 7 tests échouent. Suite complète : 64 tests réussis.

### Docs
- `CLAUDE.md` et `ROADMAP.md` : les tâches sont dans Notion ; ROADMAP garde le détail technique, sans cases à cocher. Chantier 2 détaillé (parties 1 et 2, ordre avec le socle).
- `ARCHITECTURE.md` : section Service Worker réécrite (l'ancienne description des mises à jour était fausse).

---

## [2.16.4] — 10 décembre 2026

### Modifié
- **`enregistrement-crise.html`** — la flèche retour demande la même confirmation que « Annuler » (« Quitter sans enregistrer ? »), seulement si le formulaire a été rempli ou modifié.

### Tests
- **`tests/export-import.spec.js`** — les 3 tests d'import suivent le parcours actuel : choix du fichier, puis fenêtre de confirmation (« Continuer »). Fichier illisible : message « ❌ Fichier invalide » et données intactes. Suite complète : 54 tests réussis.

---

## [2.16.3] — 10 décembre 2026 — Sécurité et corrections de la revue

Objectif : rien de ce qui est écrit dans Nora (noms, textes, fichier de sauvegarde, lien de playlist) ne peut s'exécuter comme du code. Suite de la revue de sécurité de décembre 2026.

### Corrigé
- **Textes affichés en texte simple** (`escapeHtml` / `textContent`) sur 19 pages où des données de l'utilisatrice étaient insérées telles quelles : `besoins`, `etats`, `capacites`, `index`, `enregistrement-crise`, `recap`, `cartes-communication`, `carte-config`, `cartes-com-config`, `contexte-commun`, `contexte-detail`, `contextes-liste`, `sons`, `journal` (y compris la fenêtre d'impression), `stats`, `stats-approfondie`, `profil-crise`, `recap-exemple`, `coherence`. Rien ne change à l'écran pour un texte normal.
- **`index.html`, `journal.html`** — curseurs d'intensité des déclencheurs : le nom n'est plus collé dans un `oninput="…"` (un guillemet ou une apostrophe en sortait) ; branchement par `addEventListener`.
- **`playlist.html`** — n'enregistre et n'ouvre que des liens `https://` (refuse `javascript:`…), ouverture avec `noopener`.
- **`profil-crise.html`** — `nora-data.js` chargé sans `defer` (nécessaire pour `escapeHtml` au chargement).

### Modifié
- **`parametres.html`** — l'import passe par `NoraStore.importBackup` (`nora-store.js`) : tout le fichier est vérifié avant d'écrire, retour à l'état d'avant si le stockage est plein. Les repères du tutoriel et de la carte sont conservés quand une ancienne sauvegarde ne les contient pas.
- **`nora-store.js`** — `lienPlaylist` doit commencer par `https://` (sinon l'import est refusé) ; clés `contexte_…` et `mixer_…` limitées à lettres, chiffres, `_` et `-`.
- **`sw.js`** — `nora-store.js` ajouté aux fichiers gardés hors ligne ; `CACHE_VERSION` aligné sur la version (`nora-v2.16.3`).
- **`tutoriel.html`** — « Alerter les secours… » remplacé par « Montrer aux secours ou aux personnes autour ce dont tu as besoin… » (Nora n'alerte personne d'elle-même).
- **`tests/socle/donnees-exemple.js`** — champ du contact corrigé (`tel` → `telephone`).
- **Textes par défaut sans accord féminin** : `carte-config.html` (« Si je m'agite », « Je ne suis pas un danger », aussi dans l'exemple du champ) ; `cartes-communication.html` et `cartes-com-config.html` (« quand je pourrai »). Les textes déjà enregistrés sur les téléphones ne changent pas.
- **Fautes** : « outil… prêt à l'emploi » (`carte-config.html`) ; « peux avoir du mal à parler » (`carte-config.html`, `carte.html`).
- **`confidentialite.html`** — résumé, « Où sont stockées tes données ? » et liste « Nora n'utilise » rendus exacts ; nouveau paragraphe « Ta position ». Le paragraphe sur le QR code sera réécrit avec le futur générateur de QR interne.
- **Effacements** :
  - « Réinitialiser ? » (`besoins.html`, `capacites.html`, `etats.html`) : le bouton s'appelle « Effacer » et passe en `--danger`.
  - Appui long (mêmes pages) : annulé si le doigt bouge de plus de 10 px ou si le geste est interrompu, donc faire défiler n'efface plus une ligne. Le faux clic de souris que le téléphone envoie après un toucher est ignoré (avant, il re-sélectionnait la ligne : l'appui long immobile n'avait aucun effet).
  - « Annuler » du formulaire de crise (`enregistrement-crise.html`) : confirmation si quelque chose a été rempli.
  - « Une crise est déjà en cours » (`index.html`) : « Oui, l'enregistrer » / « Non, l'effacer » (en `--danger`) et avertissement lisible « Si tu l'effaces, elle ne sera pas dans ton journal. »

### Ajouté
- **Réglage « Ajouter ma position »** (Paramètres → 📍 Partage, clé `partageAvecPosition`), activé par défaut. Coupé, le bouton « Partager » du récapitulatif ne demande plus la position. Déclaré dans `nora-store.js`, inclus dans la sauvegarde.
- **CSP** (`<meta http-equiv="Content-Security-Policy">`) sur 37 pages : bloque l'envoi de données vers un autre serveur et les scripts extérieurs. Exception provisoire : `recap.html` autorise `api.qrserver.com` (QR code) jusqu'au chantier QR.
- **`tests/securite.spec.js`** — test Playwright avec données piégées (« Bob <ami> », « a < b & c », balise piégée) sur 36 pages, playlist et import piégé (41 vérifications).
- **`CLAUDE.md`**, **`ARCHITECTURE.md`** — règles de sécurité pour toute nouvelle page.

---

## [socle] — 10 décembre 2026 (commit 6902a45, sans numéro de version)

### Ajouté
- **`nora-store.js`** (registre des clés de stockage, numéro de format, migrations, sauvegarde et restauration) et **`nora-ui.js`** (toast, modale, confirmation, échappement) — pas encore branchés sur les pages à cette date.
- **`tests/socle/`** — `verifier-store.js`, `verifier-page.js`, `donnees-exemple.js`.

### Modifié
- **`contexte-detail.html`**, **`ROADMAP.md`** (chantiers issus de l'audit), **`CLAUDE.md`**, **`.gitignore`**.

---

## [2.16.2] — avril 2026

### Corrigé
- **`nora-common.css`** — en-tête invisible (d'après le message du commit 81ec779).

---

## [2.16.1] — avril 2026

### Corrigé
- **`index.html`** — icônes invisibles dans l'en-tête (d'après le message du commit 0ba525c).

---

## [2.16] — mars 2026

### Modifié
- **`index.html`** — icônes des 2 boutons principaux remplacées par SVG inline :
  - 💬 → bulle pleine dark + 3 points rose (fond crème)
  - 🌸 → fleur 5 pétales rose symétriques + couronne crème + centre #384657
- **`tutoriel.html`** — mêmes icônes SVG adaptées (bulle outline crème, fleur identique) + checkboxes config et résumé (✓/✅ → carré arrondi outline vide / carré accent + coche dark)
- **`recap.html`** — icône 🌸 du footer → fleur SVG (22px)
- **`conseils.html`** — icône 🌸 d'illustration → fleur SVG (48px)
- **`nora-common.css`** — harmonisation boutons fermeture (✕ → ×) + `aria-label="Fermer"` sur modales
- **`tutoriel.html`** — refonte complète de l'onboarding : 11 étapes (était 10)
  - Step 1 nouveau : écran Bienvenue (logo 108px, description Nora en 4 bullets, note vie privée discrète)
  - Step 2 : prénom repositionné, titre reformulé "Pour commencer, comment t'appelles-tu ?"
  - Step 3 nouveau : vue d'ensemble animée — 4 cartes en cascade (Obtenir de l'aide / Communiquer / S'apaiser / Se comprendre)
  - Steps 4-6 : renommés selon les cartes (Communiquer, S'apaiser, Se comprendre)
  - Step 7 : hub de configuration (inchangé, renuméroté)
  - Step 8 : "Ta carte d'urgence numérique" — mini-carte cliquable, statut affiché, bouton "Passer pour l'instant"
  - Step 9 : "Mes contextes" — description enrichie (état, besoins, capacités en crise)
  - Step 10 : cartes de communication — retour sur step 10 après visite (était hub)
  - Step 11 : résumé reformulé ("Tout est en place" / "C'est un bon début"), mentions Paramètres centralisées ici
  - Bouton retour harmonisé avec le SVG global (`nora-common.css`)
  - CSS dead code `#step-2.active` migré vers `#step-3.active`

---

## [2.15] — mars 2026

### Modifié
- **`nora-common.css`** — icônes de navigation remasterisées en SVG via `background-image` data URI CSS : retour (cercle cadre accent), accueil (maison bicolore coins bas arrondis), paramètres (engrenage — dents crème, anneau accent, trou foncé), journal (carnet coins arrondis, fond rosé, coin plié accent) — aucune modification HTML nécessaire grâce aux sélecteurs `[aria-label]`
- **`journal.html`** — bouton "Statistiques" : emoji 📊 remplacé par les barres SVG equalizer inline
- **`index.html`** — bannière "Terminer la configuration" : emoji ⚙️ remplacé par le SVG engrenage inline
- **`tutoriel.html`** — icônes 📊 (overview + section Statistiques) remplacées par les barres SVG equalizer inline

---

## [2.13.4] — mars 2026

### Ajouté
- **`parametres.html`** — export : affichage de la date de dernière sauvegarde sous le bouton
- **`parametres.html`** — import : sélection du fichier avant la modale de confirmation, avec affichage de la date de la sauvegarde

### Modifié
- **`parametres.html`** — boutons "Sauvegarder hors du téléphone" et "Exporter mes données" fusionnés en un seul bouton "Sauvegarder et exporter mes données" (Web Share API abandonnée — non fiable sur Chrome Android)

### Corrigé
- **`parametres.html`** — import : les données n'étaient pas écrasées (race condition : `closeImportModal` vidait `_pendingImportData` avant `importData`)
- **`parametres.html`** — import : couleur du texte de date illisible (crème sur fond crème)

---

## [2.13.3] — mars 2026

### Ajouté
- **`a-propos.html`** — mentions légales transformées en lien ouvrant une modale (hébergeur, vocation, données)

### Modifié
- **`enregistrement-crise.html`** — espace header corrigé (padding-top inutile supprimé, header étant `position: sticky`)
- **`enregistrement-crise.html`** — modale déclencheurs en plein écran (`height: 100vh`)
- **`enregistrement-crise.html`** — scroll automatique vers la catégorie à l'ouverture d'un accordéon
- **`faq.html`** — Q16 enrichie : phrase sur l'utilité du journal/analyses pour les professionnels de santé

### Corrigé
- **`recap.html`** — bug bloquant : listeners sur éléments supprimés bloquaient silencieusement "Ajouter au journal" et "Enregistrer"
- **`a-propos.html`** — couleur du lien "Mentions légales ›" harmonisée avec les autres titres (n'était plus rose)

---

## [2.14.0] — mars 2026

### Ajouté
- **`stats.html`** — Insight R : intervalle moyen entre deux crises ("En moyenne, une crise tous les X jours"), affiché dès 3 crises avec un intervalle ≥1 jour
- **`analyse-donnees.md`** — règle R documentée dans le tableau des insights

### Modifié
- **`tutoriel.html`** — step 2 refondu : animation en cascade des éléments, tags pills pour les outils de chaque pilier, tailles de texte et espacement revus
- **`tutoriel.html`** — step 1 : typo corrigée, note déplacée ; icône sparkle SVG
- **`tutoriel.html`** — fix bug critique : les event listeners (clicks, swipe) étaient enregistrés après les `return` de navigation — aucun bouton ne répondait si le tutoriel reprenait à une étape intermédiaire
- **`tutoriel.html`** — fix reprise depuis Paramètres : le tutoriel repart désormais à l'étape 1 (le `tutorielStep` sauvegardé est effacé à l'ouverture depuis Paramètres)
- **`tutoriel.html`** — ajout listener `pageshow` pour gérer le retour via bfcache (step 9 → cartes-com → retour navigateur → hub)
- **`parametres.html`** — efface `tutorielStep` avant de naviguer vers `tutoriel.html`
- **`recap.html`** — texte "pas un danger pour vous" revu
- **`carte-config.html`** — conseil contacts mis à jour
- **`stats-approfondie.html`** — harmonisation tailles de police (section-tag 15px→17px, insight-icon 18px→20px, insight-text 14px→16px)

---

## [2.13.2] — mars 2026

### Modifié
- **`coherence.html`** — modale programmes élargie (max-width 340px → 420px)
- **`coherence.html`** — texte cohérence cardiaque reformulé : lien 5s/5s → 6 resp/min explicite dès le début, VFC supprimée, phrase "plusieurs heures" retirée (scientifiquement non étayée)
- **`coherence.html`** — parenthèse explicative ajoutée après "système parasympathique" : "(la partie du système nerveux qui gère le calme et la récupération)"
- **`coherence.html`** — scroll résiduel bloqué (`overflow: hidden` sur html et body)

---

## [2.13.1] — mars 2026

### Modifié
- **`enregistrement-crise.html`** — modale déclencheurs refaite : accordéon par catégorie, couleur, police, aperçu (preview), bouton Annuler ; texte chapeau supprimé
- **`recap.html`** — code mort retiré (HTML, JS, CSS liés au questionnaire)

---

## [2.12.2] — mars 2026

### Modifié
- **`nora-data.js`** — audit complet de la liste des déclencheurs : renommage "Codes sociaux implicites / non-dits", ajout "Épuisement du masking" dans Social, déplacement "Appel téléphonique" vers Social, suppression "Difficulté d'expression", clarification descriptions "Règle modifiée" / "Non-respect d'une règle établie"
- **`recap.html`** — corrections visuelles modale questionnaire : titres de blocs 19px `var(--accent)`, fonds sombres harmonisés, texte intro (date obligatoire / facultatif), "Intensité" harmonisé avec les autres labels, deux couleurs hex `#F7B89C` → `var(--accent)`, modale déclencheurs en pleine page
- **`recap.html`** — fix : retour accueil depuis récap ne déclenche plus la modale "Fin de crise ?" sur index (`lastCrisisCheck` posé avant navigation)
- **`enregistrement-crise.html`** — mêmes corrections visuelles : titres 19px `var(--accent)` + uppercase, fonds sombres, texte intro, "Intensité" harmonisé

---

## [2.12] — mars 2026

### Modifié
- **`tutoriel.html`** — refonte complète de l'onboarding (V2) : 10 étapes structurées en 3 blocs (prénom → découverte → configuration guidée)
  - Step 1 : saisie du prénom ("Je m'appelle Nora. Et toi ?")
  - Steps 2–5 : découverte des 4 piliers de l'app (indicateur 1/4 … 4/4)
  - Step 6 : charnière hub ⚙️ avec checklist dynamique des 3 éléments à configurer et bouton intelligent (`getFirstUncompletedStep()`)
  - Step 7 : carte d'urgence — redirect `carte-config.html` avec retour garanti sur le hub
  - Step 8 : fiches de contexte — configuration inline (mode simplifié / personnalisé, clé `contexte_messageUnique`)
  - Step 9 : cartes de communication — redirect `cartes-communication.html` avec retour garanti sur le hub
  - Step 10 : résumé adaptatif ("Nora est prête" si tout configuré, "C'est parti" sinon)
- **`index.html`** — bannière "Terminer la configuration" désormais affichée si `carteConfigured` absent (remplace la logique `onboardingSkipped`)

---

## [docs] — mars 2026

### Documentation
- **`TESTS-ALPHA.md`** — nouveau document : protocole complet de tests alpha (profil testeurs, contrôle d'accès, consentement, questionnaire Google Forms 28 questions, calendrier, critères de passage à la bêta)
- **`robots.txt`** — créé à la racine pour bloquer l'indexation pendant la phase alpha (à supprimer avant déploiement public)
- **`PRODUCT-OVERVIEW.md`** — section 7 mise à jour (état courant : feature-complete V2, entrée en phase alpha) ; section 8 mise à jour (situation alpha, décisions prises, questions post-alpha)
- **`ROADMAP.md`** — lien vers TESTS-ALPHA.md ajouté ; relectures et tests mis à jour

---

## [2.10] — mars 2026

### Ajouté
- **`enregistrement-crise.html`** — page dédiée à l'enregistrement de crise, remplace trois modales distinctes (precrisisModal dans index.html, questionnaireModal dans recap.html, formModal dans journal.html)
  - Mode `nouveau` (depuis index.html ou recap.html) : sections "Avant la crise" (énergie, charge mentale, charge sociale, déclencheurs) puis "La crise" (date, heure, origine, type, intensité, durée, remarques)
  - Mode `édition` (depuis journal.html) : idem + section "Mon état pendant la crise" (capacités, besoins, états)
  - Navigation interne : modales en bottom sheet (déclencheurs, besoins, états, capacités) avec gestion du bouton retour physique
  - Chargement via `nora-data.js` pour les constantes partagées (TRIGGER_CATEGORIES, BESOINS, ETATS, CAPACITES)

### Modifié
- **`index.html`** — `registerCrisisNow()` redirige vers `enregistrement-crise.html?mode=nouveau&retour=index` (precrisisModal supprimée)
- **`recap.html`** — `addToJournal()` redirige vers `enregistrement-crise.html?mode=nouveau&retour=recap` (questionnaireModal supprimée)
- **`journal.html`** — `openFormModal()` redirige vers `enregistrement-crise.html` selon le mode (formModal de création/édition remplacée)

---

## [2.9.4] — mars 2026

### Corrigé
- **index.html** — listeners manquants : boutons "Non, elle est toujours en cours" (style secondary + navigation retour) et "Non, m'apaiser" (retour ferme la modale) corrigés
- **index.html** — suppression de l'enregistrement automatique (`autoRegisterCrise`) : remplacé par une modale proposant d'enregistrer la crise précédente en mode dégradé si une nouvelle crise démarre avant la fin de la précédente
- **stats.html / stats-approfondie.html** — filtres avancés : synchronisation inter-onglets et gel des filtres au chargement stabilisés
- **confidentialite.html** — accordéons repliés par défaut ; chemin de suppression des données corrigé
- **recap.html** — champ d'enregistrement automatique supprimé (feature retirée)
- **nora-scroll.js** — seuil d'affichage de l'indicateur scroll : 80 → 100 px (élimine un faux positif sur `cartes-communication.html`)
- **parametres.html** — toggle "Enregistrement automatique" supprimé

---

## [2.9.3] — mars 2026

### Corrigé
- **index.html** — 10+ listeners manquants sur les boutons des modales crise, questionnaire PCM, déclencheurs et durée
- **index.html** — croix de fermeture (×) des modales `contextModal`, `precrisisModal`, `triggersModal` corrigées
- **index.html** — bouton retour physique (Android) : ferme désormais les modales `helpModal`, `calmModal`, `contextModal` au lieu de quitter la page
- **coherence.html** — suppression du bouton retour redondant affiché en bas de l'écran d'exercice
- **coherence.html** — bouton retour physique pendant l'exercice → retour à l'écran de paramétrage (via `pushState` + `popstate` + `pageshow` pour le cache bfcache)

---

## [2.9.2] — mars 2026

### Corrigé
- **stats.html / stats-approfondie.html** — filtres avancés : passage de `localStorage` à `sessionStorage` — les filtres ne persistent plus entre sessions, mais restent synchronisés entre les deux onglets dans la même session
- **stats.html / stats-approfondie.html** — badge ⚙️ Filtres affiché au démarrage si un filtre est restauré depuis la session en cours
- **stats.html** — "Erreur de chargement" au changement d'onglet corrigée (causée par des filtres périmés stockés en localStorage)
- **stats.html** — bouton 👤 Profil ajouté dans le footer (visible dès 5 crises enregistrées)
- **stats.html** — espace vide excessif en bas du footer réduit
- **sons.html** — bug scroll sliders : heuristique de détection direction revue — scroll vertical détecté dès 6 px, slider exige 12 px horizontaux ET ratio 2:1 sur le vertical (élimine les faux positifs sur scrolls diagonaux)
- **coherence.html** — espacement entre animation prévisualisation et boutons Cercle/Bulle augmenté
- **coherence.html** — lien "↗ voir" remplacé par "Détails" (souligné, style lien)
- **coherence.html** — taille texte modale historique : 13 px → 14 px
- **recap.html** — titres de sections "Avant la crise" / "La crise" : 13 px → 15 px
- **profil-crise.html** — padding manquant sur `main-content` ajouté (contenu collé aux bords corrigé)
- **profil-crise.html** — tailles de texte augmentées (baseline 13→14 px, titres sections 12→13 px)
- **nora-scroll.js** — indicateur de scroll démarre caché (élimine le flash furtif au chargement sur les pages non-scrollables)
- **Pop-it.html / Slider.html / cliqueur.html** — `html { overflow: hidden }` ajouté (corrige le scroll parasite / rebond iOS)
- **besoins.html / etats.html** — style de sélection : fond crème conservé + contour bleu marine + ombre légère (remplace le fond rose)

### Amélioré
- Taille de police des textes descriptifs augmentée sur 6 pages : `sons.html`, `index.html`, `recap.html`, `stats.html`, `profil-crise.html`, `coherence.html`

---

## [2.9] — mars 2026

### Ajouté
- **Export journal filtré** (`journal.html`) : nouvelle modale d'export avec filtres période (Tout / Ce mois / 3 mois / Cette année / Personnalisé) et contexte — compteur live "X crises sélectionnées"
- **Export CSV** : nouveau format tableur (séparateur `;`, BOM UTF-8, compatible Excel), 16 colonnes (date, heure, contexte, origine, type, intensité, durée, énergie, CM, CS, déclencheurs, besoins, états, capacités impossibles, difficiles, remarques)
- **Mini stats respiration** (`coherence.html`) : chaque session complète est enregistrée en localStorage (`breathingSessions`)
- Modale de fin d'exercice enrichie : animation de félicitations (anneaux + ✓), stats "Ce mois-ci" et "Au total" (sessions + minutes)
- Messages d'encouragement variés selon le programme : Cohérence cardiaque (focus régulation/VFC), Apaisement (focus nerf vague), Personnalisé
- **Paliers/badges** : 6 paliers de sessions (1, 5, 10, 25, 50, 100) et 4 paliers de temps (30 min, 1h, 5h, 10h) — banderole dans la modale au franchissement uniquement
- Info modale programmes : ajout "Les effets d'une session durent environ 3 à 6 heures" dans la description Cohérence cardiaque

### Corrigé
- **sons.html** — bug slider anti-scroll : remplacé l'heuristique JS fragile (détection d'angle) par `touch-action: pan-x` sur les sliders du mixeur, qui délègue la discrimination horizontal/vertical au navigateur de façon fiable
- **sons.html** — sons silencieux hors-ligne : au chargement de la page, tous les fichiers audio sont maintenant mis en cache en arrière-plan via le Service Worker (`CACHE_AUDIO`), ce qui garantit leur disponibilité lors de la prochaine utilisation hors-ligne

### Corrigé — Audit sécurité & performance
- **Manifest PWA** : icône 192×192 ajoutée (obligatoire pour l'installation Android), tailles corrigées (1024 déclarées au lieu de 512), `apple-touch-icon` 180×180, favicon 32×32 desktop
- **XSS** (`contacts-urgence.html`) : `escapeHtml()` appliquée sur `nom`, `lien`, `téléphone` et `remarque` des contacts
- **Dépendance CDN supprimée** : `qrcodejs` téléchargé localement (`assets/js/qrcode.min.js`) — la carte QR fonctionne désormais hors-ligne
- **Performance** : `defer` ajouté sur `<script src="nora-data.js">` dans les 16 pages qui l'incluent — le rendu n'est plus bloqué
- **Audio MP3 → Opus** : tous les fichiers audio convertis au format Opus (−70% de taille, 233 Mo → 69 Mo), avec détection automatique et fallback MP3 pour Safari iOS < 17
- **CLS** (`sons.html`) : attributs `width`/`height` ajoutés sur les images des cartes sons et du mixeur
- **Compatibilité Safari** (`coherence.html`) : `-webkit-backdrop-filter` ajouté
- **Manifest** (`profil-crise.html`) : lien `manifest.webmanifest` manquant ajouté
- **Confidentialité** : mention explicite dans `confidentialite.html` que les données en localStorage sont lisibles par toute personne ayant accès au navigateur déverrouillé

---

## [2.8.0] — mars 2026

### Ajouté
- **Service Worker** (`sw.js`) : mise en cache complète de l'application pour un fonctionnement garanti hors-ligne
- **`sw-register.js`** : script partagé d'enregistrement du Service Worker, inclus dans les 36 pages HTML
- Pré-cache au premier lancement : toutes les pages HTML, le CSS, les images, les animations Lottie/webm (~15 Mo)
- Cache à la demande pour les sons : chaque son est caché la première fois qu'il est joué
- Cache prioritaire pour les sons des préréglages mixeur : au chargement, les sons des préréglages enregistrés sont envoyés au SW pour pré-cache silencieux
- Stratégie **stale-while-revalidate** pour les pages et ressources statiques (affichage instantané depuis le cache, mise à jour en arrière-plan)
- Stratégie **cache-first** pour les fichiers audio (immuables, pas besoin de vérifier le réseau)
- Nettoyage automatique des anciens caches à chaque mise à jour de version
- Activation différée : le nouveau SW entre en service uniquement quand toutes les fenêtres de l'app sont fermées (pas de coupure en pleine session)

---

## [2.7.2] — mars 2026

### Ajouté
- Icônes SVG dédiées pour les 4 raccourcis PWA : `shortcut-cartes.svg`, `shortcut-coherence.svg`, `shortcut-timer.svg`, `shortcut-urgence.svg`
- Versions PNG 192×192 de ces icônes
- `scope: "./"` ajouté dans `manifest.webmanifest`

### Modifié
- Timer : améliorations visuelles mineures
- Corrections mineures sur `conseils.html`, `index.html`, `recap.html`, `tutoriel.html`

---

## [2.7.1] — mars 2026

### Modifié
- Footer : couleur de fond unifiée à `var(--bg)` sur toutes les pages
- `nora-common.css` : toast commun centralisé (`var(--dark)` opaque), `border-top` du footer supprimé
- Timer : toast centré dans la page, texte en mode pause plus lisible, segments plus grands en paysage
- `recap.html` / `recap-exemple.html` : couleurs actives codées en dur remplacées par variables CSS
- `contexte-commun.html` : background footer codé en dur → `var(--bg)`
- Blocs `.toast` locaux supprimés de 6 pages (`carte-config`, `contexte-detail`, `parametres`, `cartes-communication`, `cartes-com-config`, `contexte-commun`)

---

## [2.7] — mars 2026

### Modifié
- `coherence.html` : refonte de l'interface de configuration — onglets animation/son indépendants, grande prévisualisation de l'animation, stepper de durée (remplace le carousel)
- `harmonie-visuelle.html` : refonte du mode Paillettes — pluie de losanges scintillants avec effets burst
- `sons.html` : modale de confirmation avant la suppression d'un préréglage
- `timer.html` : améliorations visuelles mineures

---

## [2.6.1] — mars 2026

### Ajouté
- Gestes tactiles (swipe gauche/droite) pour naviguer entre `stats.html` et `stats-approfondie.html`

---

## [2.6] — mars 2026

### Ajouté
- `profil-crise.html` : nouvelle page autonome — synthèse du profil de crise en phrases d'insight, moyennes explicites, section "Schémas récurrents", boutons Partager et Exporter
- `--danger: rgba(255, 70, 70, 0.8)` : 5e variable officielle du design system, ajoutée dans `nora-common.css`
- Stats : export enrichi — CSV téléchargeable + option Imprimer/PDF
- Stats : flèches ↗ / ↘ pour les variations (remplace ⬆ / ⬇)
- `stats-approfondie.html` : jauges moyennes "Avant la crise" ajoutées au-dessus du graphique SVG
- Journal : `minimum-scale=0.5` dans le viewport pour autoriser le dézoom du tableau

### Corrigé
- `journal.html` : bug accolade manquante dans `openFormModal()` qui vidait le tableau au chargement
- Stats : colonne "Préc." masquée quand pas de période précédente
- `profil-crise.html` : parsing de la durée corrigé (1h30 → 90 min)

### Modifié
- `stats-approfondie.html` : profil de crise déplacé dans page dédiée ; filtre avancé repositionné au-dessus de la période
- `stats.html` : filtre avancé pleine largeur, repositionné au-dessus de la période
- `contexte-detail.html` : toutes les couleurs en dur remplacées par variables CSS
- `journal.html` : couleurs codées en dur remplacées par variables CSS
- Stats : emojis de contexte supprimés dans les textes d'insights

---

## [2.5] — mars 2026

### Ajouté
- Export/Import global enrichi : ambiances sonores (presets + volumes), playlist, version `2.5` dans le JSON
- `harmonie-visuelle.html` : mode Paillettes (canvas glitter), Wake Lock réduit à 15 min
- Cohérence cardiaque : bouton ⓘ → modale avec descriptions scientifiques des programmes
- Cohérence cardiaque : modale "Bien joué !" avec durée dynamique (Recommencer / Terminer)
- Timer : alertes ajoutées aux seuils 2h et 1h30
- Stats vue d'ensemble : section "Avant la crise — Moyennes" + min/max
- Accueil : bouton "Non, je ne souhaite pas" dans la modale d'enregistrement de crise
- `journal.html` : section optionnelle besoins/états/capacités, déclencheurs repliables, anti-scroll sur les sliders

### Corrigé
- Cohérence cardiaque : correction de la pause (gel au frame courant, reprise depuis la position exacte)
- Sons : bug du slider mixeur au scroll corrigé (approche "restore" au `touchstart`)

### Modifié
- `besoins.html` / `etats.html` / `capacites.html` : support du retour vers `journal.html` après sélection
- `conseils.html` : "cohérence cardiaque" → "exercice de respiration" dans le lien
- Sons : lazy loading des images

---

## [2.4] — mars 2026

### Ajouté
- Stats : export graphique partageable — modale de choix (Vue d'ensemble / Analyse / Les deux)
- `stats-approfondie.html` : bouton 🏠 avec `location.replace` (ne pollue pas l'historique)

---

## [2.3] — mars 2026

### Ajouté
- Stats : génération automatique d'insights (`buildInsights`, règles A–Q) : clusters de crises, déclencheur le plus intense, seuils critiques énergie/charges, capacité systématiquement impossible
- `stats-approfondie.html` : page d'analyse approfondie (graphiques, moyennes, insights)

---

## [2.2] — mars 2026

### Modifié
- Refactoring général du code pour lisibilité et maintenabilité

---

## [2.1] — mars 2026

### Corrigé
- Suppression des fonctions `normalize` dupliquées entre pages

### Modifié
- Questionnaire de crise V2 : énergie, charges mentale et sociale sur échelle 1–10
- Déclencheurs : format objet `{nom, intensite}` avec slider 1–10 ; 6 catégories (Sensoriel, Social, Changement, Cadre, Cognitif, Divers)
- Options "Indéterminé" pour origine et type de crise

---

## [2.0] — mars 2026 — *V2 publiée*

### Ajouté
- Cartes de communication (`cartes-communication.html`, `cartes-com-config.html`)
- Timer visuel (`timer.html`) : cercle SVG, alertes sonores aux seuils, snooze, Wake Lock
- Tutoriel guidé en 7 étapes (`tutoriel.html`)
- Statistiques synthétiques (`stats.html`) avec filtres
- Raccourcis PWA : Carte d'urgence, Cartes de communication, Cohérence cardiaque, Timer
- Export / Import global des données (journal, profil, cartes, sons, playlist)

---

## [1.1.0] — février 2026

### Ajouté
- Favicon (`favicone.png`) et logo (`logo.png`) intégrés dans les 26 pages HTML
- Icônes PWA déclarées dans `manifest.webmanifest`
- `apple-touch-icon` sur toutes les pages
- Wake lock 30 minutes sur Harmonie visuelle (Screen Wake Lock API)
- Redirection automatique vers l'accueil après fin de crise

### Corrigé
- `contexte-detail.html` restauré depuis git (supprimé par erreur)
- Bug enregistrement crise : `crisisConfirmModal` inexistant causait une erreur JS et des doubles enregistrements
- Contacts non sélectionnés par défaut dans le profil commun → auto-sélection jusqu'à 3 contacts
- Champ "Autres allergies" : `<input type="text">` remplacé par `<textarea>` (support des sauts de ligne)
- Suppression du `beforeunload` qui déclenchait "Quitter le site ?" à chaque navigation
- Toast de confirmation crise : durée 2,8s → 4,5s, taille et contraste augmentés
- Flux d'enregistrement crise : "Enregistrer" ouvre maintenant le questionnaire détaillé au lieu de sauvegarder silencieusement

### Modifié
- Titres de toutes les pages : "TSA App" remplacé par "Nora"
- Ordre des sections dans Paramètres : Paramètres des contextes avant Journal de crises
- Padding des cartes Paramètres réduit (70px → 52px de hauteur min)
- Espacement entre sections Paramètres réduit
- Page Exercices de respiration : redesign complet du CSS (carousels, bouton, écran de respiration)
- À propos : logo affiché (180×80px recadré), description et objectif mis à jour, FAQ enrichie (8 questions)
- Tutoiement généralisé dans toute l'interface

---

## [1.0.0] — février 2026 — *Première publication*

### Ajouté
- Flux de crise complet : sélection contexte → capacités → besoins → états → récapitulatif
- Récapitulatif de crise partageable (Web Share API, clipboard, géolocalisation optionnelle)
- Bandeau "crise en cours" avec chronomètre sur l'accueil
- Journal de crises avec questionnaire détaillé (type, intensité, déclencheurs, durée, remarques)
- Enregistrement automatique des crises (toggle)
- Profil utilisateur : prénom, texte de présentation, contacts d'urgence, informations médicales
- Carte d'urgence numérique configurable
- 4 contextes de base + profils personnalisés illimités
- Paramétrage par contexte : capacités, besoins, états, contacts visibles
- Sons relaxants : 29 ambiances avec jaquettes visuelles et player
- Exercices de respiration : 3 programmes, 2 animations, son optionnel, durée réglable
- Harmonie visuelle : animation générative apaisante
- Fidgets : Pop-it, Cliqueur, Slider
- Playlist apaisante : liens personnalisables
- Conseils de régulation
- Export / import des données (JSON)
- Réinitialisation complète
- Page À propos avec FAQ
- PWA installable (manifest, icônes, thème)
- Hébergement GitHub Pages
