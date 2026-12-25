# Nora — Vision & Stratégie Produit

> **Document vivant.** À mettre à jour à chaque évolution significative : nouvelle fonctionnalité aboutie, décision de déploiement, changement de cap. Demander à Claude Code de le mettre à jour en fin de session si nécessaire.
> Dernière mise à jour : 25 décembre 2026 — **lisibilité et toucher** : textes plus nets, zones plus faciles à toucher, texte agrandi, zoom, clavier, contact d'Urgence en un bloc (v2.35) ; **mes phrases** : une seule page pour montrer, faire dire et modifier (v2.34) ; **données sûres** : rien n'est perdu ni dit « enregistré » à tort, sauvegarde confirmée (v2.33) ; **corrections des audits** : choix gardés en changeant de situation, import plus sûr, fin du Minuteur calme, durées justes (v2.32) ; **journal et statistiques** : anciennes crises jamais réécrites, « tu ne savais pas ce que tu ressentais » à part, voix du Minuteur (v2.31) ; **choisir la voix** de lecture, geste retour qui ferme les fenêtres (v2.30) ; **document remis d'accord avec la V2 en ligne** : écrans, accueil, état du projet, déploiement (v2.29.1) ; **accueil plus aéré**, M'apaiser toujours visible, champ d'Écrire qui n'éblouit plus, lien des contacts dans Urgence (v2.29) ; **voir un exemple de sa carte** avant d'en avoir besoin, cacher ses consignes ou un seul texte, phrase au-dessus des contacts, emoji libre, bouton d'installation (v2.28) ; **agir depuis Ma carte** : l'envoyer (position annoncée), appeler ou écrire à un contact, s'apaiser puis revenir, terminer et enregistrer la crise (v2.27) ; **cacher une situation de l'accueil, choisir les contacts de sa carte, cacher « À propos de moi »** à nouveau (v2.26) ; **masquer un besoin, un état ou une capacité** à nouveau, dans les réglages de chaque situation, avec « Tout afficher / Tout masquer » et « Inclure les … » (v2.25) ; **ajouter ses propres besoins, états et capacités** à nouveau, dans les écrans de crise, avec modifier et supprimer (v2.24) ; **nouvel accueil** (v2.23) : logo et Menu, trois blocs Ma carte, Communiquer (Répondre, Écrire) et M'apaiser ; les Phrases prêtes sont dans l'écran Répondre ; 20 décembre 2026 — **bascule vers la V2** (v2.22) : accueil avec Ma carte par situation, Répondre, Écrire, Phrases prêtes, M'apaiser, Urgence ; première prise en main (prénom, accord, adaptations) ; Comment m'aider ; Mon profil ; « Une seule carte » ; les sections 4 et 6 décrivent encore la V1 et seront revues au lot 17 ; 13 décembre 2026 — logo sans l'étoile de Gemini, icône maskable = « n » seul (v2.21.2) ; restauration dès le premier écran du tutoriel et donnée abîmée mise de côté à la restauration (v2.20) ; sauvegarde envoyée hors du téléphone et rappel doux de sauvegarde (v2.19) ; brique QR de Nayuki dans les dépendances (v2.18) ; ajout du réglage de position (v2.16.3) ; le reste du document couvre jusqu'à v2.13.4 · entrée en phase alpha · protocole tests dans TESTS-ALPHA.md

---

## 1. L'application en une phrase

**Nora est un compagnon discret pour les moments de crise autistique** : communication sans parole, outils de régulation sensorielle, journal de crise et analyse des patterns — tout en local, sans compte, sans connexion requise.

---

## 2. Publics cibles

### Utilisatrice principale (phase 1 — en cours)
Marine, personne autiste SDI (Sans Déficience Intellectuelle). Nora est née d'un besoin personnel réel : avoir sous la main, en pleine crise, les bons outils sans avoir à chercher, expliquer ou parler.

### Utilisateurs cibles (phase 2 — tests)
Autres personnes autistes adultes, principalement SDI ou avec un haut niveau d'autonomie. L'app suppose une capacité à configurer soi-même ses outils (cartes, contextes, profil) hors de la crise.

### Distribution large (phase 3 — conditionnelle)
Si les retours des tests utilisateurs sont positifs, diffusion plus large auprès de la communauté autiste francophone.

### Ce que Nora n'est PAS
- Un outil de diagnostic
- Une application clinique ou thérapeutique
- Un outil conçu pour les parents ou accompagnants (même s'ils peuvent en bénéficier indirectement via la carte d'urgence ou le récapitulatif)
- Un réseau social ou service communautaire
- Une application connectée (pas de compte, pas de serveur)

---

## 3. Valeurs & positionnement

*Valeurs déduites de l'ensemble des choix de conception — elles n'ont pas été formalisées a priori mais transparaissent dans chaque décision.*

### Ce qui définit Nora

**Confidentialité totale**
Aucun compte, aucun serveur. Tout reste sur l'appareil (localStorage) ; rien n'en sort sans que l'utilisatrice le partage elle-même. C'est un choix structurant non négociable : les données de crise sont intimes et sensibles.

**Offline-first**
L'app fonctionne sans connexion. Installable comme une vraie application (PWA). Une crise ne prévient pas — l'outil doit être là, tout le temps, même en sous-sol ou en zone blanche. Garanti depuis V2.8 par un Service Worker qui met toute l'app en cache local dès le premier lancement.

**Conçue pour la crise, pas pour le bureau**
L'interface doit être lisible en quelques secondes sous stress cognitif élevé. Grande typographie, peu de choix, navigation évidente. Ce n'est pas une app qu'on consulte posément — c'est un outil de secours.

**Autonomie sans la parole**
Communiquer ses besoins, son état, ses consignes d'urgence — sans avoir à articuler une phrase. C'est le cœur de la proposition de valeur.

**Par et pour**
Créée par une personne autiste pour ses propres besoins, à partir de l'expérience du terrain. Pas une app conçue par des neurotypiques avec de bonnes intentions.

**Non-médicalisée**
Nora ne diagnostique pas, ne prescrit pas, ne remplace pas un suivi. C'est un outil de soutien quotidien et de régulation, pas un dispositif médical.

### Ce qui la différencie

- Pensée pour être utilisée *pendant* la crise, pas seulement *après*
- Tout-en-un : communication, régulation, journal — sans switcher d'app
- Les données appartiennent à l'utilisateur et restent sur son appareil
- Interface francophone, tutoiement, ton bienveillant mais non condescendant
- Niveau de personnalisation élevé (contextes, cartes, contacts, profil)

---

## 4. Architecture actuelle — vue fonctionnelle

> Décrit la V2, en ligne depuis le 20 décembre 2026 (v2.22). Le détail technique de chaque page est dans [ARCHITECTURE.md](ARCHITECTURE.md).

L'accueil mène à cinq endroits : **Ma carte** (par situation), **Communiquer**, **M'apaiser**, **Urgence** et le **Menu** (Journal, Statistiques, Mes situations, Paramètres, À propos).

### Ma carte et les situations (pendant la crise)

- **Ma carte** (`ma-carte.html`) : la carte à montrer, composée pour la situation choisie. Elle réunit besoins, ressenti, capacités, consignes et contacts.
- **Agir depuis la carte** : QR code, envoi par message, appeler ou écrire à un contact, s'apaiser puis revenir, terminer et enregistrer la crise.
- **Compléter la carte** : J'ai besoin de (`besoins.html`), Comment je me sens (`etats.html`), Ce que je peux faire maintenant (`capacites.html`).
- **Mes situations** (`contextes-liste.html`, `contexte-detail.html`) : Extérieur, Travail, Secours, Maison et celles qu'on ajoute, chacune avec ses réglages (éléments visibles, contacts, consignes).
- **Comment m'aider** (`comment-m-aider.html`) : explications pour les proches.
- **Lecture du QR code** (`lire.html`) : page qui s'ouvre chez la personne qui scanne, même sans Nora.

**Détails notables :**
- Le bouton d'envoi annonce toujours ce qui part : la position (réglage « Ajouter ma position », activé par défaut) et « Risque de me faire mal » s'il est coché.
- Ma carte n'affiche pas la durée de la crise : un compteur qui avance risque de stresser (avis de postures simulées, à vérifier avec des testeurs).

### Communiquer et Urgence

- **Répondre** (`repondre.html`) : oui, non et phrases prêtes, avec lecture à voix haute.
- **Phrases prêtes** (`cartes-communication.html`) : phrases affichées en plein écran, dites à voix haute, modifiées et rangées dans la même page.
- **Écrire** (`ecrire.html`) : écrire un texte, le montrer en grand ou le faire lire à voix haute.
- **Urgence** (`urgence.html`) : numéros d'urgence, SMS au 114, carte pour les secours, contact personnel (nom et lien, « Écrire un SMS » et « Appeler »).

### M'apaiser (pendant ou après la crise)

- **Respiration** (`coherence.html`) : plusieurs programmes, dont la cohérence cardiaque 5 s / 5 s, avec animation et son optionnel.
- **Sons** (`sons.html`, `playlist.html`) : ambiances (nature, eau, feu…), mixeur et playlist.
- **Fidgets** (`fidgets.html`) : Pop-it, Slider, cliqueur.
- **Harmonie visuelle** (`harmonie-visuelle.html`), **Conseils** (`conseils.html`), **Minuteur visuel** (`timer.html`).

### Journal et analyse (entre les crises)

- **Enregistrer une crise** (`enregistrement-crise.html`) : ce qui précédait (énergie, charges, déclencheurs) et la crise (date, origine, type, intensité, durée).
- **Journal** (`journal.html`) : liste des crises, modification, export filtré.
- **Statistiques** (`stats.html`), **Analyse approfondie** (`stats-approfondie.html`, à partir de 5 crises), **Profil de crise** (`profil-crise.html`).

**Détails notables :**
- Les déclencheurs sont rangés par catégorie (Sensoriel, Social, Changement, Cadre, Cognitif, Divers), avec une intensité pour chacun.
- L'analyse génère des constats automatiques : tendances, jamais un diagnostic (règles dans [analyse-donnees.md](analyse-donnees.md)).
- Un seul formulaire pour ajouter ou modifier une crise. Modifier une ancienne crise ne change que ce que la personne a modifié : ses textes d'origine sont gardés.
- « Je ne sais pas ce que je ressens » n'est jamais classé : une phrase à part le dit dans l'analyse.
- « Risque de me faire mal » n'est **pas** gardé dans le journal (décision de Marine, 24 décembre 2026).

### Profil et réglages (au calme)

- **Première prise en main** (`tutoriel.html`) : 3 écrans (prénom, accord, illustrations et adaptations), « Passer » à tout moment. À revoir, voir section 6.
- **Mon profil** (`mon-profil.html`), **Informations médicales** (`infos-medicales.html`), **Contacts d'urgence** (`contacts-urgence.html`).
- **Paramètres** (`parametres.html`) : voix de lecture, partage, sauvegarde et restauration, réinitialisation.
- **À propos** (`a-propos.html`), **FAQ** (`faq.html`), **Confidentialité** (`confidentialite.html`).

---

### Raccourcis PWA (accès ultra-rapide)
Depuis l'écran d'accueil du téléphone (appui long sur l'icône) :
- Urgence
- Phrases prêtes
- Exercices de respiration
- Timer

---

## 5. Identité visuelle & charte graphique

### Logo & favicon

| Élément | Fichier | Usage |
|---|---|---|
| Logo principal | `assets/images/logo.png` | Écran À propos, apple-touch-icon (iOS) |
| Favicon / icône PWA | `assets/images/favicone.png` | Onglet navigateur, icône installée (512×512) |

Depuis la v2.21.2, l'icône `maskable` du manifest (adaptative aux formes d'icônes Android) est la favicon (le « n » seul), lisible en petit. La favicon est l'icône principale installée. L'étoile (signature de Gemini) est retirée du logo et des icônes ; `assets/images/logo.svg` reprend les lettres d'origine vectorisées, sans police.

> **Note :** Le logo actuel est fonctionnel mais n'est pas nécessairement sa version définitive. Voir roadmap.

### Palette de couleurs

| Variable | Valeur hex | Rôle |
|---|---|---|
| `--bg` | `#384657` | Fond principal de toutes les pages |
| `--dark` | `#2E3A59` | Bleu marine — texte foncé, éléments sombres, headers |
| `--light` | `#F5E4CC` | Crème — texte clair, cartes, **fond des choix non cochés** |
| `--accent` | `#F7B89C` | Pêche/saumon — **choix cochés et boutons d'action primaire** |
| `--danger` | `rgba(255, 70, 70, 0.8)` | Rouge — **boutons destructeurs uniquement** (suppression) |

**Règle fondamentale :** `--accent` pour les choix cochés et les boutons d'action primaire (« Commencer », « Valider »). `--light` pour le fond des choix non cochés et le texte clair. `--danger` uniquement pour les actions destructrices irréversibles. Ne jamais inverser.

### Thème système

- `theme-color` et `background_color` : `#384657` (cohérence avec le fond de l'app)
- `color-scheme: only light` — l'app ne s'adapte pas au mode sombre du système (choix délibéré pour garder le contrôle sur les couleurs)

### Typographie

Police système (pas de font externe chargée — cohérent avec l'approche offline-first). Tailles pensées pour la lisibilité mobile sous stress : pas de texte en dessous de ~14px dans les zones critiques.

### Principes visuels

- Coins arrondis généreux (cartes : 12–32px)
- Ombres légères ou absentes — pas de complexité visuelle inutile
- Icônes de navigation et de situations dessinées au trait (SVG), emojis pour les besoins, états et capacités — pas de bibliothèque d'icônes externe
- Espacement généreux entre les éléments (fatigue cognitive réduite)
- Header et footer fixes, contenu scrollable — repères stables en crise

---

## 6. Choix UX structurants

### Ce qu'on a décidé et pourquoi

**Données 100% locales (localStorage)**
Choix non-négociable. Données de crise = données intimes. Aucun serveur ne doit les voir. Contrepartie assumée : pas de sync multi-appareils.

**Vanilla HTML/CSS/JS sans framework**
Zéro dépendance chargée depuis Internet, zéro build step. Seule exception : la brique QR de Project Nayuki (licence MIT), copiée une fois dans `assets/js/`, créditée dans À propos et sans aucun appel réseau. L'app peut être ouverte sur n'importe quel appareil avec un navigateur. Simple à maintenir sur le long terme par une seule personne.

**PWA plutôt qu'app native**
Installable sur iOS et Android depuis le navigateur, sans passer par un store. Pas besoin de compte développeur, déploiement immédiat. Fonctionnalités limitées (pas de notifications push sur iOS, par ex.) mais suffisantes pour les besoins actuels.

**Une page = un fichier HTML autonome**
Pas de router, pas de composants. Chaque page est indépendante. Contrepartie : duplication de certains patterns. Avantage : debugging ultra-simple, aucune régression inter-pages.

**Interface en français, tutoiement**
Public francophone, relation directe avec l'utilisatrice. Le tutoiement crée une proximité sans condescendance.

**Pas de mode sombre**
La palette choisie (fond bleu-gris foncé, texte crème) constitue déjà une interface "dark" douce et confortable. Forcer le mode sombre du système créerait des incohérences avec les couleurs choisies.

**Première prise en main courte, que l'on peut passer**
Depuis la V2 : 3 écrans, avec « Passer » à tout moment. Le reste se règle plus tard, au calme. Décision du 24 décembre 2026 : le tutoriel et la première prise en main seront revus tous les deux, après les essais et une fois les écrans figés (la V1 présentait aussi les fonctions et guidait les réglages).

**Rien de la V1 ne disparaît sans décision écrite**
La V2 reprend les fonctions de la V1. Toute fonction absente ou réduite est un manque à signaler, sauf décision qui la nomme.

### Ce qu'on a délibérément écarté

- Notifications push (trop intrusif, et peu fiable sur iOS PWA)
- Synchronisation cloud (complexité, coût, vie privée)
- Gamification (inappropriée pour un outil de crise)
- Mode multi-profils (hors scope — une app, une personne)
- Design system animé / chargé (contre-productif sous stress)

---

## 7. Roadmap globale

### État courant — 25 décembre 2026

La **V2 est en ligne** depuis le 20 décembre 2026 (bascule en v2.22) ; dernière version : v2.35. Les retours des premiers essais et les fonctions de la V1 qui manquaient ont été repris de la v2.22.1 à la v2.30.

**Étape en cours :** essais sur téléphone, et un petit lot de code (nettoyage), après ceux des gestes et de la voix (v2.30), du journal et des statistiques (v2.31), des corrections d'audit (v2.32), des données sûres (v2.33), des phrases (v2.34) et de la lisibilité (v2.35). Détail dans [ROADMAP.md](ROADMAP.md), « Où on en est ».

**Ensuite :** la **phase alpha**, pas encore lancée : tests en conditions réelles par un petit groupe de personnes autistes adultes. Le protocole ([TESTS-ALPHA.md](TESTS-ALPHA.md)) date de mars 2026 et décrit encore les écrans de la V1 : à revoir avant de recruter.

Les idées V3 (post-crise guidé, axe psychoéducatif, nouvelles règles de statistiques) sont notées mais pas engagées.

---

### ✅ Fait

**Fonctionnel**
- [x] Toutes les pages de l'app (voir section 4)
- [x] **Refonte V2** — accueil, Ma carte par situation, Répondre, Écrire, Urgence, Comment m'aider, accords (féminin, masculin, neutre), QR code lisible sans Nora (v2.18 à v2.31)
- [x] Questionnaire de crise V2 (déclencheurs catégorisés + intensité, 6 catégories)
- [x] Statistiques synthétiques + analyse approfondie avec insights automatiques (règles A–Q)
- [x] Profil de crise (`profil-crise.html`) — synthèse en phrases, patterns, partage
- [x] Export / partage des rapports de crise (graphique + CSV + PDF)
- [x] Export / Import global des données (journal, profil, cartes, sons, playlist)
- [x] **Sauvegarde mise à l'abri** — bouton « Envoyer (Drive, mail…) » par le menu de partage du téléphone, rappel doux à l'accueil après 14 jours ou 3 crises sans sauvegarde, coupable dans les Paramètres ; toujours sans serveur : la personne choisit où va son fichier (v2.19) ; restauration possible dès le premier écran du tutoriel (nouveau téléphone), et une donnée abîmée dans le fichier ne bloque plus le reste : Nora dit simplement ce qui n'a pas pu être repris (v2.20)
- [x] **Export journal filtré** — filtre période + contexte, compteur live, formats PDF / partage / JSON / CSV (V2.9)
- [x] **Mini stats respiration** — suivi sessions + temps, badges/paliers, modale de fin enrichie (V2.9)
- [x] **Page d'enregistrement unifiée** — `enregistrement-crise.html` remplace 3 modales distinctes ; formulaire identique depuis index.html, recap.html et journal.html (V2.10)
- [x] Première prise en main en 3 écrans (à revoir plus tard)
- [x] FAQ + Politique de confidentialité
- [x] Installation PWA (manifest, raccourcis app shortcuts avec icônes SVG)
- [x] **Service Worker offline** — app disponible sans réseau depuis V2.8

**Design & identité**
- [x] Charte graphique définie et appliquée (5 variables CSS, 0 couleur en dur)
- [x] Logo créé
- [x] Favicon créée
- [x] `nora-common.css` — système de styles partagés (header, footer, toast, reset)
- [x] Icônes SVG pour raccourcis PWA

**Contenu**
- [x] ~29 ambiances sonores avec images associées
- [x] Mixeur de sons avec préréglages (jusqu'à 4)
- [x] Bibliothèque de fidgets (pop-it, slider, cliqueur)

---

### 🔄 En réflexion / En cours

**Fonctionnel**
- [ ] Post-crise guidé : remplacer les notes libres par 3 questions fixes (cf. ROADMAP.md — V3 cibles)
- [ ] Axe psychoéducatif : aide à l'identification des déclencheurs (modules courts, exemples guidés)

**Design & identité**
- [ ] Finalisation du logo — version définitive ? variantes ?
- [ ] Cohérence visuelle inter-pages à revoir si nécessaire après tests

**Produit & stratégie**
- [ ] Définir la stratégie de déploiement (voir section 8)
- [x] Construire un protocole de test utilisateur (recrutement, méthode, critères) ✅ → voir [TESTS-ALPHA.md](TESTS-ALPHA.md)

---

### 💡 Pistes identifiées (pas encore priorisées)

- [ ] Support multilingue (anglais en priorité si diffusion internationale envisagée)
- [ ] Distribution via PWA stores (Play Store via PWABuilder, App Store via Capacitor ?)
- [ ] Mode "accompagnant" : vue simplifiée de la carte d'urgence pour une tierce personne
- [ ] Amélioration des insights stats (nouvelles règles d'analyse)
- [ ] Personnalisation des sons (possibilité d'en ajouter)

---

### 🚫 Hors scope (décisions actées)

- Compte utilisateur / authentification
- Synchronisation cloud ou backup automatique
- Application native (React Native, Flutter, etc.)
- Backend serveur
- Diagnostic ou recommandation médicale
- Outil conçu principalement pour les accompagnants / parents

---

## 8. Déploiement & distribution

### Situation actuelle (décembre 2026 — avant la phase alpha)

- **Hébergement :** GitHub Pages — déploiement automatique à chaque push sur `main`
- **URL :** https://optimiz8.github.io/Nora-2/
- **Format :** PWA installable depuis le navigateur mobile (Chrome/Safari)
- **Accès :** adresse publique, non indexée (`robots.txt` actif) ; mot de passe prévu pour l'alpha, pas encore fait
- **Coût d'infrastructure :** 0€

### Ce qui fonctionne bien
- Déploiement instantané, sans friction
- Pas de build, pas de CI/CD complexe
- Accessible immédiatement depuis n'importe quel appareil

### Décisions prises pour la phase alpha

- **Partage :** lien direct envoyé aux testeurs recrutés + mot de passe JS
- **Indexation :** bloquée via `robots.txt` pendant toute la phase alpha (à supprimer avant diffusion large)
- **Protocole complet :** voir [TESTS-ALPHA.md](TESTS-ALPHA.md)

### Questions ouvertes (post-alpha)

- Faut-il une landing page d'explication avant d'arriver sur l'app ?
- Quid de la découvrabilité (référencement, réseaux, communautés autistes) ?
- PWA Builder (Microsoft) : packaging pour le Play Store sans code natif — à évaluer
- App Store iOS : nécessite un compte développeur Apple (99€/an) + wrapper natif — à évaluer
- Quel modèle économique si diffusion large ? (gratuit, don, freemium ?)
- Faut-il un nom de domaine dédié ? (ex. `nora-app.fr`)
- Comment gérer les mises à jour une fois l'app installée sur des appareils tiers ?

---

## 9. To-do — par ordre de priorité

> Cette section couvre les décisions **produit & stratégie** (tests utilisateurs, communication, déploiement).
> Pour les tâches **fonctionnelles et techniques** (relectures, bugs, features), voir la base Tâches de Notion, et [ROADMAP.md](ROADMAP.md) (« Où on en est ») pour le détail technique.
> Pour le protocole de tests alpha complet (questionnaire, consentement, recrutement, calendrier), voir [TESTS-ALPHA.md](TESTS-ALPHA.md).

### 🔴 Priorité 1 — Avant de faire tester à quiconque

- [ ] Vérifier l'installation PWA depuis l'URL publique sur téléphone (iOS + Android) — s'assurer que les raccourcis fonctionnent, que l'app s'installe correctement
- [ ] Finaliser le logo (version définitive — bloquant pour toute présentation externe)
- [ ] Tester soi-même l'app en conditions réelles sur plusieurs semaines — noter ce qui bloque, ce qui manque

### 🟠 Priorité 2 — Avant les tests alpha

> Protocole complet dans [TESTS-ALPHA.md](TESTS-ALPHA.md).

- [ ] Implémenter le mot de passe JS d'accès (avec mémorisation `localStorage`) — contrôle d'accès pendant l'alpha
- [x] Créer le fichier `robots.txt` à la racine — empêche Google d'indexer l'URL pendant l'alpha
- [ ] Mettre [TESTS-ALPHA.md](TESTS-ALPHA.md) d'accord avec la V2 (il décrit les écrans de la V1)
- [ ] Ajouter la mention "Version alpha — ne pas rediffuser" sur la page d'accueil
- [ ] Créer l'écran de consentement au premier lancement (version alpha, pas d'outil clinique, données locales, engagement à remplir le questionnaire)
- [ ] Créer le Google Forms (questionnaire de retour — cf. TESTS-ALPHA.md §6)
- [ ] Rédiger le document d'accueil testeur avec guide d'installation iOS + Android
- [ ] Recruter 5 à 8 testeurs (profil : autiste adulte SDI, francophone, smartphone Android ou iOS)
- [ ] Définir les dates de début et de fin de l'alpha (durée recommandée : 3 à 6 semaines)
- [ ] Vérifier la cohérence visuelle inter-pages sur plusieurs tailles d'écran

### 🟡 Priorité 3 — Après retours positifs des tests alpha

- [ ] **Supprimer ou vider `robots.txt`** — tant qu'il contient `Disallow: /`, Nora n'apparaît dans aucun résultat Google
- [ ] Synthétiser les retours questionnaire → liste priorisée de corrections
- [ ] Définir la stratégie de déploiement large (stores ? nom de domaine ? modèle économique ?)
- [ ] Créer une landing page d'explication (pour les personnes qui arrivent sur l'URL sans contexte)
- [ ] Axe psychoéducatif — aide à l'identification des déclencheurs

### ⚪ Priorité 4 — Si diffusion large confirmée

- [ ] Nom de domaine dédié (ex. `nora-app.fr`)
- [ ] Distribution via PWABuilder (Play Store) et/ou App Store iOS
- [ ] Support multilingue (anglais)
- [ ] Définir comment gérer les mises à jour sur appareils tiers installés
