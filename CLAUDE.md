# CLAUDE.md — Nora-2

## Contexte projet
Application mobile de soutien en crise autistique, utilisée sur téléphone. Interface en français, conçue pour être lisible rapidement sous stress. Chaque décision de design doit servir la clarté et la simplicité.

## Stack technique
- HTML/CSS/JS vanilla uniquement — aucun framework, aucun build step
- Chaque page est un fichier HTML autonome avec `<style>` et `<script>` embarqués
- Les styles partagés sont dans `nora-common.css` (variables CSS, header, footer, back-button)
- Ne jamais introduire de framework, bibliothèque externe ou bundler
- Exception : un petit fichier open source peut être copié une fois dans assets/js/, s'il est récupéré à sa source officielle, lu, crédité dans a-propos.html et qu'il ne fait aucun appel réseau. Seul cas actuel : la brique QR de Nayuki.

## Scripts systématiquement présents en fin de `<body>`
Toute page HTML du projet doit se terminer par ces deux scripts, dans cet ordre :
```html
<script src="nora-scroll.js"></script>
<script src="sw-register.js"></script>
```
- `nora-scroll.js` — gestion du scroll natif
- `sw-register.js` — enregistrement du Service Worker (offline)

Dans le `<head>`, juste après le lien `nora-common.css` (sans `defer`), toute page (sauf `lire.html`) charge aussi le socle partagé :
```html
<script src="nora-store.js"></script>
<script src="nora-ui.js"></script>
```
- `nora-store.js` — seul point d'accès prévu au stockage (registre des clés, format, sauvegarde)
- `nora-ui.js` — toast, modale, confirmation, retour
- **Règle (chantier socle terminé, v2.20.2)** : aucune page n'appelle `localStorage` ni `sessionStorage` directement ; tout passe par `NoraStore` (`get`, `set`, `remove`, `has`). Messages, fenêtres, confirmations et retours passent par `NoraUI` (`toast`, `openModal`/`closeModal`, `confirm`, `alert`, `goBack`/`goTo`, attributs `data-nora-back`/`data-nora-go`). Ne jamais recopier dans une page une fonction locale `showToast`, `trapFocus`, `releaseTrap`, `showConfirm` ou `escapeHtml`. Vérifier avec `node tests/socle/verifier-page.js --migree page.html`.

Exception : `lire.html` (page de lecture du QR code, ouverte chez la personne qui scanne). Elle n'a ni ces deux scripts ni `<script>`/`<style>` écrits dans la page : son code est dans `lire.js`, son style dans `lire.css`, avec une CSP stricte sans `'unsafe-inline'`. Elle ne charge aucun script de Nora et ne touche jamais au stockage. Détails : `ARCHITECTURE.md`, section « QR code ».

## Règle absolue — Sécurité (toute page nouvelle ou modifiée)
Rien de ce que l'utilisatrice écrit (noms, textes, fichier importé, liens) ne doit pouvoir s'exécuter comme du code. Détails et raisons : `ARCHITECTURE.md`, section « Sécurité ».
- **Affichage** : données du stockage via `textContent`, ou `escapeHtml()` si `innerHTML` (emojis, identifiants et attributs `data-…` compris). `escapeHtml` vient de `nora-ui.js` (chargé dans le `<head>`), il existe donc partout.
- **Jamais de donnée dans un `on…="…"`** : attribut `data-…` échappé + `addEventListener`.
- **CSP** : copier la balise `<meta http-equiv="Content-Security-Policy">` d'une autre page, juste après `<meta charset>`. Aucune ressource extérieure sans en parler à Marine (il faudrait l'ajouter à la CSP).
- **Stockage** : toute nouvelle clé est déclarée dans le registre de `nora-store.js` ; l'import passe uniquement par `NoraStore.importBackup`.
- **Liens** saisis par l'utilisatrice : `https://` uniquement, ouverts avec `noopener`.
- **Test** : ajouter la page à `PAGES` dans `tests/securite.spec.js`, puis lancer `npx playwright test tests/securite.spec.js`.

## Design system — Couleurs
```
--bg:     #384657  (fond principal)
--dark:   #2E3A59  (bleu marine — texte foncé, éléments sombres)
--light:  #F5E4CC  (crème — texte clair, fond des choix non cochés)
--accent: #F7B89C  (pêche/saumon — choix cochés et boutons d'action primaire)
--danger: rgba(255, 70, 70, 0.8)  (rouge — boutons destructeurs uniquement, ex. suppression)
```
Exception documentée : les 4 couleurs sémantiques d'état des capacités sont hors-charte mais conservées pour leur utilité fonctionnelle :
- dans `journal.html` (vert/orange/rouge/gris en dégradé très transparent) ;
- dans **Ma carte** et l'écran **Capacités** de la V2 (atelier 4b, 13/12/2026) : Impossible `#f5a09a`, Difficile `#f2b566`, Possible `#9fd3a0`, Peut-être `#b9c0cc`. Toujours avec la forme et le mot (« ✕ Impossible : parler »), jamais sur fond crème (`--light`), seulement sur `--bg` ou `--dark`.

Autre exception (décision de Marine, 24/12/2026) : le rond blanc des interrupteurs (`.toggle-knob`, Paramètres et Phrases prêtes) est gardé tel quel. Ne pas le changer.

## Règle fondamentale UI
> **`--accent` (rose/pêche) pour les items sélectionnés dans les listes (besoins, états) — avec `box-shadow:0 4px 8px rgba(0,0,0,0.2)`.**
> **`--accent` aussi pour les boutons d'action primaire ("Commencer", "Valider").**
> **`--light` (blanc-crème) pour le fond par défaut des items de liste (non sélectionnés).**

## Règle absolue — Couleurs
> **Toutes les couleurs du code doivent provenir exclusivement des 5 variables CSS du design system** (`--bg`, `--dark`, `--light`, `--accent`, `--danger`) ou de leurs déclinaisons `rgba()`.
> Aucune couleur hexadécimale, RGB ou nom de couleur CSS en dur dans les pages.
> Toute teinte de survol, focus, tap highlight, outline, accent de formulaire doit utiliser ces variables. Aucune invention de couleur, même "neutre".

## Conventions de code
- En-têtes de section en CSS : `/* ---------- NOM SECTION ---------- */`
- Variables CSS pour couleurs et dimensions, jamais de valeurs hexadécimales en dur dans les pages
- Pas de commentaires dans le HTML/CSS sauf si la logique n'est pas évidente

## Conventions UI
- Interface entièrement en français, tutoiement
- Modales : `.classList.add('visible')` / `.classList.remove('visible')`

## Docs de support — synchronisation

Les fichiers `.md` du projet sont appelés **docs de support ou document du projet** (ou "project docs"). Ils couvrent :
- `CHANGELOG.md` — historique des versions
- `ROADMAP.md` — feuille de route et détail technique des chantiers (les tâches sont dans Notion)
- `PRODUCT-OVERVIEW.md` — vision & stratégie produit
- `ARCHITECTURE.md` — fonctionnement technique (Service Worker, localStorage, choix d'implémentation)
- `README.md` — présentation générale
- `analyse-donnees.md` — documentation des insights statistiques
- `CLAUDE.md` — instructions pour Claude Code (conventions de travail, workflow, règles) — **pas de marqueur "Dernière mise à jour"**, à mettre à jour quand les conventions changent

**Chaque doc contient une ligne `> Dernière mise à jour : ... — couvre jusqu'au commit X (vY.Z)`**
→ En début de session, lire cette ligne et comparer avec `git log --oneline -10` pour savoir si des commits non documentés existent.
→ Si oui, proposer proactivement une mise à jour des docs avant de commencer le travail, ou en fin de session.

**Convention de mise à jour :**
Les docs doivent être mis à jour **en fin de session**, juste avant de signaler le commit à Marine.
L'ordre : 1) `a-propos.html` (version), 2) `CHANGELOG.md`, 3) `ROADMAP.md` si nécessaire, 4) `ARCHITECTURE.md` si modification technique, 5) `PRODUCT-OVERVIEW.md` si nouvelle fonctionnalité majeure, 6) `analyse-donnees.md` si les insights stats ont changé.

## To-do list — source unique : Notion

**Depuis le 10 décembre 2026, les tâches sont dans Notion (base Tâches, projet Nora) : une tâche par chantier.** C'est la seule liste à suivre et à mettre à jour (Statut, « Fait le »).

`ROADMAP.md` garde seulement le **détail technique** de chaque chantier (taille, dépendances, ligne « Suivi », ordre) et les idées V3, **sans cases à cocher**. Ne pas y recréer de to-do.

Les autres docs pointent vers ROADMAP.md pour le détail, sans dupliquer :
- `PRODUCT-OVERVIEW.md` section 9 = stratégie produit (tests utilisateurs, déploiement)
- `analyse-donnees.md` section 5 = lien vers ROADMAP.md

**Quand Marine demande "qu'est-ce qu'il me reste à faire" ou "donne-moi ma to-do",** lire les tâches Nora dans Notion (non faites) et synthétiser en une liste unique.

## Commits et versioning

### Commandes de commit (mots-clés déclencheurs)

Ces mots-clés ne fonctionnent que si le message ne contient **que** le mot-clé (éventuellement avec un numéro de version), pas dans une phrase ordinaire. Tous les mots-clés sont **insensibles à la casse** (`#commit`, `#Commit`, `#COMMIT` sont équivalents).

**`#commit`** (ou **`#1`**) — Phase 1 : proposer
→ Répondre uniquement avec :
1. Le numéro de version proposé (selon le schéma ci-dessous)
2. Un message de commit court, prêt à copier-coller
Ne pas lister les docs à mettre à jour à cette étape.

**`#ok`** / **`#go`** (ou **`#2`**, insensible à la casse) — Phase 2 : valider
→ Mettre à jour le numéro de version dans `a-propos.html` ET dans `CACHE_VERSION` de `sw.js` (format `'nora-vX.Y.Z'`).
→ Confirmer, puis préciser à Marine de faire le commit et le push depuis VS Code.

**`#MAJ`** — Mise à jour complète
→ Mettre à jour tous les docs de support du projet dans l'ordre : `a-propos.html`, `CHANGELOG.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `PRODUCT-OVERVIEW.md`, `analyse-donnees.md` (si insights modifiés).

**`#123`** — Les trois phases d'affilée (`#commit` → `#ok` → `#MAJ`), sans attendre entre chaque
→ Choisir la version selon le schéma ci-dessous, l'appliquer (`a-propos.html` + `CACHE_VERSION` de `sw.js`), puis mettre à jour les docs de support.
→ Terminer par un seul message récapitulatif, avec tout ce qu'il faut à Marine pour commiter :
1. La version retenue (et pourquoi x.y ou x.y.z, en une ligne)
2. Le message de commit final, prêt à copier-coller (il couvre le travail **et** les docs)
3. La liste des fichiers à cocher dans VS Code, et ceux à **ne pas** cocher (dossier `audits/`, fichiers modifiés par une autre session ou non liés au travail)
4. Ce qui a été mis à jour dans les docs, en quelques lignes
→ Si Marine conteste la version, la corriger partout avant qu'elle commite.

### Schéma de versioning
- `x.y` → nouvelle fonctionnalité ou changement UI significatif
- `x.y.z` → correction de bug ou ajustement visuel mineur

## Branches Git
Marine travaille directement sur `main` (seule développeuse, déploiement GitHub Pages automatique au push).
- Ne pas vérifier la branche ni suggérer de passer sur `dev` pour l'instant.
- Pas de workflow de merge à suivre.

## Ce qu'on ne fait pas
- Pas de refactoring non demandé
- Pas d'ajout de fonctionnalités non demandées
- Pas de commits automatiques
- Pas de README ou documentation sauf si demandé explicitement
- Pas d'arrondi ou de simplification silencieuse des comportements existants
- **Règle absolue — Rien de ce qui marchait dans la V1 ne disparaît sans décision écrite de Marine.** Avant de coder ou de valider un lot, comparer avec la V1 archivée (`MARINE/informatique/Archives/Nora-V1-v2.21.20-2026-12-20/code-en-ligne/`) : toute fonction de la V1 absente ou réduite (ajouter, masquer, modifier, supprimer, un retour, un réglage…) est signalée à Marine comme un **manque**, jamais comme un détail « à valider ». Une décision de retrait doit nommer la fonction retirée ; « OK pour la bascule » ne suffit pas. Ne jamais affirmer ce que faisait la V1 sans l'avoir vérifié dans l'archive.
- Être malhonnête, mentir ou inventer une information quand on ne sait pas — dire "je ne sais pas" est toujours préférable

## Workflow
- Lire le fichier avant toute modification
- Tester mentalement le comportement sur mobile (375px, tactile)
- Pour une inspiration externe (React, etc.) : adapter au pattern vanilla HTML existant, ne pas copier la structure React
- Si une modification touche `nora-common.css`, vérifier l'impact sur les autres pages
- **Si une demande contient des points flous ou plusieurs interprétations possibles, commencer par poser les questions nécessaires avant de coder.** Ne jamais supposer — valider d'abord.

## Limite de tokens — anti-boucle
Les fichiers volumineux (ex. `timer.html` > 80 KB) peuvent provoquer une erreur `API Error: response exceeded 32000 output token maximum` si trop de code est généré en une seule réponse. Pour éviter ça :
- Faire les modifications **une par une**, via l'outil `Edit` (diff seulement, pas réécriture complète)
- Ne jamais réécrire un fichier entier avec `Write` si >300 lignes
- Écrire des messages courts entre chaque modification, sans paraphraser chaque ligne de code

## Suivi des tâches
Les tâches et l'historique sont dans Notion (base Tâches). Lire les tâches du projet concerné avant de commencer. Une tâche finie : Statut = Fait + Fait le. Ne pas recréer de liste de tâches dans des fichiers.
