# Nora — Architecture & Fonctionnement technique

> Document de référence pour comprendre les choix d'implémentation qui ne se lisent pas directement dans le code.
> À mettre à jour à chaque décision technique significative.
> Dernière mise à jour : 25 décembre 2026 — lisibilité et toucher : flèche ▼ simple repère partout, nouvelle section « Lisibilité, toucher et clavier », bloc du contact dans Urgence (v2.35) ; Phrases prêtes en une seule page, `nora-plein.js` partagé avec Répondre (v2.34) ; données sûres : stockage plein, journal illisible, copie hors ligne refaite sans risque, choix gardés d'une situation à l'autre, sauvegarde confirmée (v2.33) ; import (fichier sans donnée, éléments illisibles), `CACHE_AUDIO` limité, situation changée en crise, durées et phrases de départ communes (v2.32) ; un seul formulaire de crise, écriture champ par champ, journal sur le geste retour commun, voix du Minuteur (v2.31) ; geste retour commun et `nora-voix.js` (v2.30, sections « Geste retour du téléphone » et « Voix de lecture ») ; arborescence et titres des sections V2 remis d'accord avec les pages en ligne ; icônes Accueil et Paramètres au trait, 24 px (v2.29.1, section « Icônes de navigation ») ; accueil : M'apaiser collé au vrai bas, espaces et coins, hauteur annoncée trop grande ; Écrire, Répondre et Urgence (v2.29) ; nouvelle section « Derniers petits manques V1 » (v2.28) ; actions de Ma carte : envoi, contacts, M'apaiser, fin de crise, `crisisEndTime` (v2.27) ; nouvelle section « Accueil, contacts et « À propos de moi » d'une situation » (v2.26) ; nouvelle section « Masquer des éléments — réglages d'une situation » (v2.25) ; nouvelle section « Ajouts personnels — `nora-ajouts.js` » (v2.24) ; accueil selon la proposition J (logo, Menu qui se déplie, icônes au trait, Communiquer à 2 boutons, 2 tailles de texte, fenêtre M'apaiser en une colonne) et Répondre fusionné avec les Phrases prêtes (bouton de son unique, Agrandir, plein écran) : sections « Page V2 : Accueil » et « Page V2 : Répondre » (v2.23) ; 20 décembre 2026 — Mon profil et tutoriel : sélecteur d'accord, exemple des illustrations, points roses de nouveauté, pied fixe et glissement du tutoriel (section « Pages V2 : première prise en main et Mon profil », v2.22.4) ; Ma carte : consignes après « À savoir », une ligne par statut de capacité, un haut-parleur par partie ; Modifier une crise sur les listes V2 accordées (v2.22.3) ; retours nommés qui reviennent dans l'historique (section « Socle partagé »), Mes situations en icônes et interrupteur, phrase de la carte (section « Pages V2 : situations ») (v2.22.2) ; section « Page V2 : Répondre » : un seul écran, interrupteur Affichage | Voix, phrases prêtes dans la page (v2.22.1) ; bascule V2 : nouvelle section « Bascule V2 — format 3 et pages renommées », migration 3 activée (v2.22) ; 19 décembre 2026 — textes « à relire » vidés, fenêtre `#noraDialog` nommée, bouton rouge plus foncé (v2.21.20) ; nouvelle section « Page V2 : Comment m'aider » et clé `commentAider` (v2.21.19) ; nouvelle section « Page V2 : Accueil » (v2.21.18) ; nouvelle section « Page V2 : Répondre » et clé `repondreVoix` (v2.21.17) ; nouvelle section « Page V2 : Ma carte » (v2.21.16) ; flèche ▼ des pages V2 sans toucher, « À propos de moi » modifiable (v2.21.15) ; nouvelle section « Page V2 : Urgence » (v2.21.14) ; nouvelle section « Moteur de Ma carte » et anciens textes dans la migration 3 (v2.21.13) ; nouvelle section « Pages V2 : situations » (v2.21.11) ; nouvelle section « Page V2 : Écrire » (v2.21.10) ; nouvelle section « Pages V2 : première prise en main et Mon profil » (v2.21.9) ; nouvelle section « Page V2 : Ce que je peux faire maintenant » (v2.21.8) ; nouvelle section « Page V2 : Comment je me sens » (v2.21.7) ; nouvelle section « Page V2 : J'ai besoin de » (v2.21.6) ; nouvelle section « Styles communs V2 » (v2.21.5) ; clés du profil V2 dans le registre, `valide` sur les objets JSON (v2.21.4, section « Listes V2 et accords ») ; nouvelle section « Listes V2 et accords » (v2.21.3) ; `logo.svg` sans police et icône maskable (v2.21.2, section « GitHub Pages ») ; nouvelle section « Situations V2 — migration 3, pas encore activée » (v2.21.1) ; nouvelle section « Identifiants dans le journal — format 2 » (v2.21) ; section « Socle partagé » (v2.18.6, chantier socle lot 0 ; lot 1 en v2.18.7, lot 2 en v2.18.8, lot 3 en v2.18.9, lots 4 à 6 en v2.18.10, lot 7 en v2.19, lots 8 à 11 en v2.20, lots 12 à 15 en v2.20.1, lot 16 et fin du chantier en v2.20.2) ; restauration qui met de côté une donnée abîmée, restauration depuis le tutoriel, textes gardés tels quels au nouveau format (v2.20, section « Sécurité », « Import de sauvegarde ») ; règle des noms `mixer_` (v2.18.10) ; sauvegarde au nouveau format, envoi hors du téléphone et rappel de sauvegarde (v2.19, section « Données ») ; règles de lisibilité des textes (v2.18.5) ; nouvelle section « Défilement » (v2.18.3) ; section « QR code » (v2.18, contenu revu en v2.18.1, mode sombre et repli médical en v2.18.2) ; section « Service Worker » refondue au chantier fiabilité, partie 1 (v2.17) ; couvre jusqu'à v2.16.4 pour la section « Sécurité », l'import, le réglage de position, l'appui long et les confirmations d'effacement (v2.16.3), et la confirmation de la flèche retour du formulaire de crise (v2.16.4) ; le reste du document couvre jusqu'à v2.16

---

## Structure générale

Nora est une **PWA (Progressive Web App)** en HTML/CSS/JS vanilla, sans framework ni bundler.

- Chaque page est un fichier `.html` autonome avec ses `<style>` et `<script>` embarqués
- Les styles partagés (variables CSS, header, footer, bouton retour) sont dans `nora-common.css`
- Toutes les données utilisateur sont stockées en **localStorage** (pas de serveur, pas de compte)
- Hébergée sur **GitHub Pages** à l'adresse `https://optimiz8.github.io/Nora-2/`

---

## Arborescence des pages

### Vue arbre (texte)

```
index.html (Accueil)
│
├── Ma carte (une par situation)
│   └── ma-carte.html
│       ├── besoins.html · etats.html · capacites.html
│       ├── repondre.html
│       ├── comment-m-aider.html
│       ├── outils de M'apaiser, puis retour à la carte
│       └── enregistrement-crise.html     (« C'est passé »)
│
├── Communiquer
│   ├── repondre.html ──► cartes-communication.html
│   ├── ecrire.html
│   └── timer.html
│
├── M'apaiser (fenêtre)
│   ├── coherence.html · harmonie-visuelle.html · conseils.html
│   ├── sons.html · playlist.html
│   └── fidgets.html ──► Pop-it.html · Slider.html · cliqueur.html
│
├── Urgence
│   └── urgence.html
│
└── Menu
    ├── journal.html ◄──► enregistrement-crise.html
    ├── stats.html ◄──► stats-approfondie.html, profil-crise.html
    ├── contextes-liste.html ──► contexte-detail.html
    ├── parametres.html
    │   ├── mon-profil.html · infos-medicales.html · contacts-urgence.html
    │   └── cartes-communication.html
    └── a-propos.html · faq.html · confidentialite.html

Hors navigation
    ├── tutoriel.html          Première prise en main (premier lancement)
    ├── lire.html              Lecture du QR code, chez la personne qui scanne
    ├── 404.html               Page d'erreur
    ├── preview-logo.html      Page de travail, à retirer au lot 17
    └── Renvois jusqu'au lot 17 : carte, recap, carte-config, contexte-commun, recap-exemple, cartes-com-config
```

---

## Icônes de navigation — SVG via data URI CSS (V2.15)

### Principe

Les icônes des boutons de navigation (retour, accueil, paramètres, journal) sont implémentées comme `background-image` SVG data URI dans `nora-common.css`, via des sélecteurs `aria-label` :

```css
.back-button                    { background-image: url("data:image/svg+xml,..."); font-size: 0; }
button[aria-label="Accueil"]    { background-image: url("data:image/svg+xml,..."); font-size: 0; }
button[aria-label="Paramètres"] { background-image: url("data:image/svg+xml,..."); font-size: 0; }
button[aria-label="Journal"]    { background-image: url("data:image/svg+xml,..."); font-size: 0; }
```

### Pourquoi cette approche

Les 28+ pages HTML utilisent toutes des emojis (`⬅️`, `🏠`…) dans leurs boutons. Modifier chaque fichier individuellement est coûteux. En masquant l'emoji (`font-size: 0`) et en injectant un SVG via `background-image`, une seule règle CSS couvre toutes les pages.

### Contraintes

- Les SVG data URI ne supportent pas les variables CSS — les couleurs sont hardcodées en hex dans le CSS (exception justifiée et contenue dans `nora-common.css`)
- Les SVG inline dans le HTML (`index.html`, `tutoriel.html`) utilisent des couleurs hex explicites (pas de `var()`) car les data URI ne supportent pas les variables CSS — exception justifiée et documentée
- `button[aria-label="Paramètres"]` : aucune page n'a ce bouton depuis le Menu de l'accueil V2 (Paramètres y est un lien texte) ; la règle est gardée, prête si un bouton revient. Les ⚙️ en contexte textuel restent en emoji
- **Accueil et Paramètres (v2.29.1)** : dessins au trait en `viewBox` 24, trait de 2, crème (`--light`). `background-size: 24px 24px` est écrit dans ces deux règles, car `.header-icon` prévoit 32 px. Le bouton Accueil porte la classe `.header-icon` sur les 26 pages (carré clair de 44 px) ; `.back-button` est réservée au bouton Retour. La maison est le même tracé que `DESSINS.maison` dans `index.html` : si l'un change, changer l'autre

### Icônes SVG inline (V2.16)

Les icônes des deux boutons d'accueil et des checkboxes du tutoriel sont des SVG inline dans le HTML (pas dans `nora-common.css`), car elles varient selon le contexte de fond :

- **Communication** : bulle pleine dark (`#2E3A59`) + 3 points rose sur fond crème (`index.html`) ; bulle outline crème + 3 points rose sur fond sombre (`tutoriel.html`)
- **Apaisement** : fleur 5 pétales symétriques (positions calculées à 72° exact) rose + couronne crème + centre #384657 — même SVG partout (rose visible sur tous les fonds)
- **Checkbox tutoriel** : SVG injecté via JS — carré outline crème (vide) ou carré accent + coche dark (coché)

---

## Service Worker — fonctionnement offline (V2.8, refondu au chantier fiabilité de décembre 2026)

### Fichiers concernés
- `sw.js` — le Service Worker
- `sw-register.js` — enregistrement du SW, mise à jour au bon moment, demande de stockage persistant ; inclus dans toutes les pages HTML
- `tests/offline.spec.js` — tests avec le réseau vraiment coupé (voir plus bas)

### Pourquoi un Service Worker ?
Nora est utilisée en situation de crise, potentiellement sans réseau (sous-sol, zone blanche, avion, panique avec téléphone en mode avion). L'objectif est que l'app soit **toujours disponible**, quelle que soit la connexion, **et dans une seule version cohérente** pendant toute une crise.

### Ce qui se passe au premier lancement (avec réseau)

1. Le SW s'installe en arrière-plan.
2. Il pré-cache **toutes** les ressources de `STATIC_ASSETS` (pages HTML, CSS, JS partagés, manifest, images, animations — environ 15 Mo), avec `cache.addAll()` et des requêtes `cache: 'reload'` :
   - `cache: 'reload'` contourne le cache HTTP du navigateur (GitHub Pages envoie des en-têtes de cache) : une nouvelle version ne peut pas être remplie avec des fichiers de l'ancienne ;
   - `addAll` est « tout ou rien » : si un seul fichier manque, **l'installation échoue** et l'erreur apparaît dans la console. Il n'y a plus d'erreur avalée (l'ancien `.catch(() => {})` laissait un cache incomplet sans que personne le sache). Lors d'une mise à jour, l'ancienne version complète reste alors en place.
3. Première installation seulement : le SW s'active tout de suite et prend la main sur la page ouverte (`clients.claim()`), pour que le hors ligne marche dès la première visite. Il n'y a pas d'ancienne version, donc pas de mélange possible.
4. Si l'utilisatrice a des **préréglages enregistrés dans le mixeur**, `sw-register.js` envoie les sons utilisés au SW via `postMessage` (`CACHE_AUDIO`).

> **Les sons sont pré-cachés au chargement de `sons.html`** : 3 secondes après l'ouverture de la page, tous les fichiers audio (69 Mo au total en Opus) sont envoyés au SW pour mise en cache en arrière-plan. Ce téléchargement sans prévenir est à revoir au chantier 13 (sons).

### Stratégies de cache par type de ressource

| Ressource | Stratégie | Pourquoi |
|---|---|---|
| Fichiers de `STATIC_ASSETS` (pages, CSS, JS, images, animations) | **Cache de la version d'abord** | Une version = un cache complet. Une page n'est jamais remplacée en arrière-plan par celle d'une autre version. |
| Pages HTML | Recherche **sans tenir compte de « ?… »** (`ignoreSearch`) | `enregistrement-crise.html?mode=nouveau&retour=index`, `carte.html?s=…`, `contexte-detail.html?id=…` s'ouvrent hors ligne |
| Fichier local absent du cache (non listé) | Réseau, puis gardé dans le cache de la version (sauf pages) | Ne bloque rien, mais le test signale tout fichier utilisé et non listé |
| Page inconnue, hors ligne | `404.html` du cache | |
| Sons (`assets/audio/`) | **Cache-first** dans `nora-audio-stable` | Fichiers immuables ; ce cache survit aux mises à jour |

> Avant décembre 2026, pages et images étaient en *stale-while-revalidate* : chaque page affichée était remplacée en arrière-plan par la version du serveur, **dans le cache de l'ancienne version**. Une page v2.17 pouvait donc apparaître au milieu de pages v2.16. C'est abandonné.

### Mise à jour de l'app — jamais en pleine crise

Quand une nouvelle version est publiée sur GitHub Pages :
1. Le navigateur voit que `sw.js` a changé (à une navigation, au plus tard toutes les 24 h). Le nouveau SW s'installe dans **son propre cache** (`nora-vX.Y.Z-static`) pendant que l'ancien continue de servir les pages.
2. Le nouveau SW **attend** (plus de `skipWaiting()` automatique). Il s'active seulement dans l'un de ces deux cas :
   - **ouverture de l'accueil (`index.html`) alors qu'aucune crise n'est en cours** (`criseEnCours` différent de `'true'`) : `sw-register.js` envoie `SKIP_WAITING` au SW qui attend, puis recharge l'accueil **une seule fois** (`controllerchange`). La vérification se fait au chargement de la page, jamais au milieu d'une visite : un choix en cours dans une modale n'est pas interrompu. Garde-fou : la page rechargée pour une mise à jour n'en déclenche pas d'autre (`sessionStorage` `noraMajRechargee`), pour qu'un accueil ne puisse jamais se recharger en boucle ;
   - toutes les fenêtres de Nora sont fermées : la prochaine ouverture part directement sur la nouvelle version.
3. À l'activation, les anciens caches de pages sont supprimés (le cache des sons est gardé).

Conséquence : pendant une crise, toutes les pages viennent de la même version. Une mise à jour publiée pendant une crise s'installe au premier retour à l'accueil hors crise.

> Premier passage depuis une version antérieure à ce chantier : l'ancien `sw-register.js` (en cache) n'envoie pas `SKIP_WAITING`. La nouvelle version s'installera donc quand toutes les fenêtres de Nora seront fermées, ou à l'ouverture suivante de l'accueil, une fois le nouveau `sw-register.js` chargé.

### Versioning du cache — obligatoire à chaque version

La constante `CACHE_VERSION` dans `sw.js` (format `'nora-vX.Y.Z'`) détermine le nom du cache de la version. **Elle doit changer à chaque version publiée, même corrective** (la commande `#ok` le fait) :
- sans changement de `sw.js`, aucune mise à jour n'arrive sur les téléphones (les fichiers viennent toujours du cache) ;
- si `sw.js` change mais pas `CACHE_VERSION`, la nouvelle version écrirait dans le cache de l'ancienne, encore utilisée : c'est le mélange de versions qu'on veut éviter.

```js
const CACHE_VERSION = 'nora-v2.17.0';
```

**Toute nouvelle page ou ressource** doit être ajoutée à `STATIC_ASSETS`. Le test `tests/offline.spec.js` le vérifie (pages du dossier, fichiers utilisés par les pages, fichiers listés qui existent).

### Mémoire vide et tutoriel

`index.html` renvoie vers `tutoriel.html` quand ni `onboardingDone` ni `onboardingSkipped` n'existent. Nora ne peut pas distinguer une première ouverture d'une mémoire effacée par le téléphone. Le premier écran du tutoriel propose donc, dès la première ouverture, « Passer et aller à l'accueil » à côté de « Commencer » (décision du 10 décembre 2026) : une personne en crise arrive à l'accueil en un geste.

### Stockage persistant (`navigator.storage.persist()`)

`sw-register.js` demande au navigateur de ne pas effacer les données de Nora quand il fait de la place, **en silence** et **seulement depuis l'accueil hors crise** (Firefox peut afficher une question : jamais pendant une crise). Rien n'est affiché, quelle que soit la réponse (décision de Marine : pas de ligne dans les Paramètres). Cela ne protège pas d'un effacement fait à la main (« Effacer les données de navigation » avec les cookies, données de Chrome effacées) ni de la perte du téléphone : seule une sauvegarde protège de ça. Détail et cas iPhone : fiche Notion « Nora · Données et effacement ».

### Réinitialiser et copie hors ligne

« Réinitialiser toutes les données » (`parametres.html`) efface tout le stockage (`NoraStore.clearAll` : `localStorage` et `sessionStorage`, même en lecture seule). Si le téléphone se dit connecté, la page envoie aussi `REFAIRE_COPIE` au service worker (v2.33) : `refaireCopie()` télécharge d'abord une copie neuve complète dans un cache à part, puis remplace l'ancienne fichier par fichier et retire ce qui n'est pas dans la liste. Un seul échec (wifi sans internet, coupure) : l'ancienne copie reste, Nora s'ouvre toujours. Avant, la copie était effacée en premier, et `navigator.onLine` ne voit pas un wifi sans internet. Le cache des sons est gardé (pas de code dedans). But : un contenu piégé dans la copie hors ligne ne survit pas à une réinitialisation faite avec internet (suite du chantier sécurité).

### Tests hors ligne (`tests/offline.spec.js`)

- Le fichier lance **son propre serveur** (port 8095 et suivants), qui sert les adresses telles quelles, comme GitHub Pages. `npx serve` raccourcit `/index.html` en `/index`, ce qui fausse les tests du SW.
- « Réseau coupé » = `context.setOffline(true)` (règle `navigator.onLine`) **et** serveur qui refuse les connexions. `setOffline` seul ne coupe pas le réseau du Service Worker : un test passait à tort avec l'ancien code.
- Pour tester une mise à jour, le serveur publie une « version B » de `sw.js`. `context.route()` de Playwright n'intercepte pas le téléchargement du script du SW.
- Vérifié le 10 décembre 2026 : avec l'ancien `sw.js` et l'ancien `sw-register.js`, 7 des 13 tests échouent ; avec les nouveaux, les 13 passent (tests de mise à jour : 24 fois de suite, 6 en parallèle).
- Sous charge, le navigateur peut réinstaller une seconde fois la même nouvelle version : les tests vérifient donc que **le cache de l'ancienne version existe toujours** (une activation le supprimerait), et non l'état « en attente ».

### Cas particulier : sons des préréglages mixeur

Structure des préréglages dans localStorage (`mixerPresets`) :
```json
[
  {
    "id": "1234567890",
    "name": "Soir calme",
    "volumes": {
      "pluie sur la fenêtre": 60,
      "feu de cheminée": 40,
      "doux ronronnements": 0
    }
  }
]
```

Au chargement de n'importe quelle page, `sw-register.js` :
1. Lit `mixerPresets` dans localStorage
2. Collecte tous les sons avec `volume > 0`
3. Envoie `{ type: 'CACHE_AUDIO', urls: [...] }` au SW
4. Le SW les télécharge et les met en cache dans `AUDIO_CACHE`

### Cas particulier : pre-cache complet depuis sons.html (v2.9)

Au chargement de `sons.html`, tous les fichiers audio (28 sons) sont envoyés au SW via le même message `CACHE_AUDIO`. Depuis la v2.32, le SW n'accepte que les `.opus` et `.mp3` du dossier `assets/audio/` de Nora (`estSonDeNora`) : la CSP des pages ne s'applique pas à ses téléchargements, une autre adresse pourrait servir à faire sortir des données. Cela garantit que tous les sons sont disponibles hors-ligne après une première visite en ligne, même s'ils n'ont jamais été joués.

### Format audio — Opus avec fallback MP3

Les sons sont stockés en deux formats :
- **Opus** (`.opus`) — format principal, ~70% plus léger que MP3 — supporté par Chrome, Firefox, Safari iOS 17+
- **MP3** (`.mp3`) — fallback pour Safari iOS < 17

Au démarrage de `sons.html`, une détection `canPlayType('audio/ogg; codecs=opus')` détermine l'extension à utiliser (`AUDIO_EXT`). Tous les chargements audio utilisent cette variable — aucun fichier en dur.

---

## Données utilisateur — localStorage

Toutes les données sont stockées localement, jamais envoyées à un serveur.

| Clé | Contenu |
|---|---|
| `journalCrises` | Journal des crises (array JSON) |
| `journalCrisesIllisible` | Textes exacts d'un journal devenu illisible, copiés avant toute écriture par-dessus, import compris (liste, `local` : hors sauvegarde, effacée par « Réinitialiser »). Copie impossible : rien n'est écrit. Aucun écran ne la montre (v2.33) |
| `mixerPresets` | Préréglages du mixeur de sons |
| `mixer_[nom]` | Volume individuel de chaque son du mixeur |
| `cartesCommunication` | Phrases prêtes de la personne ; absente tant qu'elle n'a rien changé (`phrasesPretes()` renvoie alors `PHRASES_DEPART`, `nora-data.js`, v2.32) |
| `cartesShowIcons` | Affichage des icônes sur les cartes |
| `playlistName` / `lienPlaylist` | Playlist personnalisée |
| `profil_*` | Données du profil utilisateur |
| `breathingSessions` | Sessions de respiration (array `{date, programme, dureeMin}`) — V2.9 |
| `tutorielRetour` | Flag de navigation dans le tutoriel |
| `carteConfigured` | Flag de configuration de la carte d'urgence |
| `criseEnCours` | Flag booléen — crise active en cours |
| `crisisStartTime` | Timestamp du début de crise |
| `crisisEndTime` | Timestamp de fin, posé seulement par « C'est passé » puis « Plus tard » ; effacé par « Reprendre » et avec la crise (v2.27) |
| `calmSource` | D'où vient l'outil M'apaiser : `carte` = le bouton Retour ramène à Ma carte ; effacé à l'ouverture de l'accueil (v2.27) |
| `currentCapacites` / `currentBesoins` / `currentEtats` | Sélections faites pendant le flux de crise |
| `criseATraiter` | Flag — crise précédente à enregistrer avant d'en démarrer une nouvelle |
| `partageAvecPosition` | Réglage « Ajouter ma position » (Paramètres → Partage) — `'false'` = coupé ; absent = activé (v2.16.3) |
| `voixLecture` | Voix choisie (Paramètres → Voix), « nom\|langue » ; absent = automatique ; sauvegardé (v2.30) |
| `rappelSauvegarde` | Réglage « Me rappeler de sauvegarder » (Paramètres → Données) — `'false'` = coupé ; absent = activé ; sauvegardé (v2.19) |
| `rappelSauvegardePlusTard` / `rappelSauvegardeDepart` | Propres à l'appareil, non sauvegardés : rappel masqué jusqu'à cette date (« Plus tard ») ; date de première ouverture sans aucune sauvegarde (v2.19) |

**Sauvegarde** (`parametres.html`, carte « Sauvegarder et exporter mes données ») : depuis la v2.19, le fichier est fait par `NoraStore.exportBackup()` (nouveau format : `app: 'nora'`, `formatVersion`, `dateExport`, `stockage` = chaque clé sauvegardable telle qu'elle est rangée). L'ancien format « à plat » (champ `version`, 2.0 à 2.9) n'est plus produit, mais il reste lu par l'import. **Import** (v2.16.3) : passe par `NoraStore.importBackup` (`nora-store.js`), qui contrôle chaque clé avant d'écrire et remplace tout ce qui est sauvegardable (décision D11) — voir la section « Sécurité ». Le sélecteur de fichier accepte `.json` et `.txt`. Depuis la v2.20, on peut aussi restaurer dès le premier écran du tutoriel (« 📥 Restaurer une sauvegarde ») ; une donnée abîmée est mise de côté au lieu de bloquer tout l'import (détail dans « Import de sauvegarde »).

**Envoi hors du téléphone** (v2.19) : dans la fenêtre de sauvegarde, le bouton « ☁️ Envoyer (Drive, mail…) » ouvre le menu de partage du téléphone (`navigator.share({ files })`). Il n'apparaît que si `navigator.canShare` accepte le fichier ; on essaie `.json` (`application/json`, puis `text/plain`), puis `.txt`, car tous les navigateurs n'acceptent pas un `.json` en partage. Sinon, seul « 📥 Télécharger » reste, comme avant. Si le partage échoue (autre raison qu'une annulation), le fichier est téléchargé. Historique : un premier bouton « Sauvegarder hors du téléphone » avait été fusionné avec l'export en mars 2026 (commit `a1515ea`, « 2.13.4 ») et avait disparu de la page ; cette section le décrivait encore à tort jusqu'à la v2.18.10.

**Rappel de sauvegarde** (v2.19, `index.html`) : bandeau discret en haut de l'accueil, après 14 jours sans sauvegarde ou 3 crises commencées depuis la dernière (date `horodatage` des entrées du journal). Jamais pendant une crise en cours, ni tant que le bandeau « Terminer la configuration » est affiché. « Sauvegarder » ouvre `parametres.html#sauvegarder` (fenêtre de sauvegarde ouverte directement) ; « Plus tard » le masque 3 jours ; il se coupe dans Paramètres → Données. Sans aucune sauvegarde, le délai part de la première ouverture (`rappelSauvegardeDepart`). La date de sauvegarde étant rangée avec les données, elle disparaît si les données sont effacées.

**Filtres avancés des stats** (V2.9.2) : `statsNavFilters` stocké en `sessionStorage` (et non `localStorage`) — les filtres sont réinitialisés à chaque nouvelle session navigateur, mais partagés entre `stats.html` et `stats-approfondie.html` dans la même session. La période (days/from/to) reste en `localStorage` et persiste entre sessions.

**Export filtré du journal** (V2.9, `journal.html`) : la modale d'export embarque ses propres filtres (période + contexte). Toutes les fonctions d'export (`exportPDF`, `exportJSON`, `shareJournal`, `exportCSV`) acceptent un tableau en paramètre et sont appelées par `doExport()` avec le résultat de `getExportFilteredJournal()`. Le CSV utilise le séparateur `;` et un BOM UTF-8 pour la compatibilité Excel France.

**Suppression de l'enregistrement automatique** (post-V2.9.3) : la clé `autoRegisterCrise` et le toggle associé dans `parametres.html` ont été supprimés. Cette feature enregistrait les crises au journal sans passer par le formulaire de recap, produisant des entrées sans intensité, type, déclencheurs, énergie ni durée — dégradant la qualité des données d'analyse. Elle a été remplacée par une protection dans `startCrisis()` : si une crise est déjà en cours quand l'utilisatrice en démarre une nouvelle, une modale lui propose d'enregistrer la précédente en mode dégradé (données disponibles + `remarques = "Enregistrement automatique"`, durée vide) avant de continuer. Cette approche préserve la trace de la crise oubliée sans jamais bloquer l'accès à l'app.

---

## Page dédiée d'enregistrement de crise (V2.10)

### Pourquoi une page et non une modale

Avant V2.10, l'enregistrement d'une crise existait en trois versions distinctes (modales dans `index.html`, `recap.html` et `journal.html`) avec des structures et comportements légèrement différents. Toute correction devait être répercutée à trois endroits. La décision de créer `enregistrement-crise.html` comme page dédiée permet de centraliser toute la logique en un seul fichier.

### Routage par paramètres URL

La page reçoit ses instructions via paramètres d'URL :

```
enregistrement-crise.html?mode=nouveau&retour=index   → fin de crise (index.html)
enregistrement-crise.html?mode=nouveau&retour=recap   → ajout depuis recap.html
enregistrement-crise.html?mode=nouveau&retour=journal → ajout manuel depuis journal.html
enregistrement-crise.html?mode=edition&id=N&retour=journal → édition d'une entrée existante
```

- `mode` : `nouveau` (création) ou `edition` (modification)
- `id` : index dans `journalCrises` trié par date décroissante — la page trie elle-même avant d'indexer pour rester cohérente avec `journal.html`
- `retour` : détermine la page de destination après sauvegarde (`index.html` ou `journal.html`)
- Fenêtres Besoins, Je me sens, Capacités (mode `edition`, v2.22.3) : listes `NORA_V2` accordées par `accorder()`, mêmes réglages de situation que les écrans V2 (`visibles`, `ordre`, `personnalisees`) ; un choix est reconnu par son identifiant ou par son texte sous n'importe quel accord ; un choix non affiché est gardé tel quel. Statuts de `NORA_V2.STATUTS_CAPACITE`, « Peut-être » compris. Depuis la v2.31, les réglages lus sont ceux de la situation de la crise (`situationCrise`), pas de `profilActuel`.
- **Seul formulaire** (v2.31) : l'ancien `#formModal` de `journal.html`, que plus rien n'ouvrait, est retiré avec ses fenêtres.
- **Après l'enregistrement** (v2.32) : `versJournal()` revient en arrière (`NoraUI.goBack`) au lieu d'ouvrir une nouvelle page ; `journal.html` relit la liste au `pageshow` si elle vient du cache.
- **Ce qui n'est pas touché n'est pas réécrit** (mode `edition`, v2.31) : `champsCrise()` est comparé à son état d'ouverture (`auDepart`), seuls les champs changés sont écrits dans la crise. `choixValides()` garde l'objet enregistré d'un choix encore coché (texte d'origine) ; `validateCaps()` ne déplace que les capacités dont le statut a changé ; `declencheursModifies()` garde les déclencheurs inchangés, même en simple texte ; `choisirOption()` ajoute à la liste une ancienne valeur inconnue. `NoraStore.identifierCrise` ajoute toujours les identifiants, à côté. La date affichée est celle du téléphone (`jourLocal`), jamais `toISOString()`.
- Hors ligne : la page est dans `STATIC_ASSETS` et le SW cherche les pages sans tenir compte des paramètres (`ignoreSearch`) depuis le chantier fiabilité de décembre 2026. Avant, elle n'était pas en cache : une crise ne pouvait pas être enregistrée sans réseau.

### Données pré-remplies en mode nouveau

En mode `nouveau` depuis `index.html`, la page lit dans localStorage :
- Avec `retour=index` seulement (v2.33 ; un ajout depuis le journal s'ouvre vide, à la date du jour) : `crisisStartTime` → date, heure de début, durée estimée calculée automatiquement, jusqu'à `crisisEndTime` s'il existe, sinon jusqu'à maintenant (moins de 10 h, sinon vide)
- `currentCapacites`, `currentBesoins`, `currentEtats` → associés à l'entrée mais non affichés dans le formulaire (déjà remplis pendant la crise)
- `profilActuel` → pour associer le contexte à l'entrée

### Cleanup après sauvegarde

En mode `nouveau` avec `retour=index` (v2.33 : un ajout depuis le journal ne touche pas à la crise en cours), après sauvegarde, la page appelle `cleanupCrisisData()` qui supprime les clés temporaires de crise : `criseEnCours`, `crisisStartTime`, `crisisEndTime`, `currentCapacites`, `currentBesoins`, `currentEtats`, `currentSecurite`, `lastCrisisCheck`, `criseATraiter`.

### Confirmation avant de quitter (v2.16.3 ; flèche retour : v2.16.4)

« Annuler » et la flèche retour appellent `annuler()`. À la fin de l'initialisation, la page enregistre une empreinte du formulaire (`etatFormulaire()` : valeurs des champs de `<main>`, curseurs touchés, durée, déclencheurs, sélections des modales). Si l'empreinte n'a pas changé, on quitte directement ; sinon la fenêtre « Quitter sans enregistrer ? » s'ouvre (« Continuer à remplir » / « Quitter » en `--danger`). Ça marche aussi en mode `edition` : seules les vraies modifications comptent. Depuis la v2.30, le geste retour pose la même question (`NoraUI.protegerSaisie`, option `demander`).

### Section conditionnelle "Mon état pendant la crise"

Cette section (capacités, besoins, états) n'est affichée qu'en mode `edition`. En mode `nouveau`, ces données proviennent du flux de crise (localStorage) — elles n'ont pas besoin d'être re-saisies.

---

## Effacements protégés (v2.16.3)

### Appui long dans besoins, capacités, états
Un appui long (600 ms) retire une sélection. Pour que faire défiler n'efface jamais une ligne :
- le minuteur est annulé si le doigt bouge de plus de 10 px (`touchmove`) ou si le geste est interrompu (`touchcancel`) ;
- le faux clic de souris que le téléphone envoie après un toucher (`mousedown` → `click`) est ignoré pendant 1 s (`lastTouch`). Sans ça, ce faux clic remettait `isLongPress` à `false` et re-sélectionnait la ligne : l'appui long immobile n'avait aucun effet.

### Boutons qui effacent
Toujours en `--danger`, avec un libellé qui dit ce qu'il fait (« Effacer », « L'effacer », « Quitter »), jamais en `--accent`. Concerne « Réinitialiser ? » (besoins, capacités, états) et « Une crise est déjà en cours » (`index.html`).

---

## Partage du récapitulatif et position (v2.16.3)

> Historique : `recap.html` renvoie vers `ma-carte.html` depuis la v2.22. L'envoi et la position se font sur Ma carte depuis la v2.27, avec la même clé `partageAvecPosition`.

`recap.html` → « Partager » : si `partageAvecPosition` ne vaut pas `'false'`, la page demande la position (`navigator.geolocation`, 5 s maximum) et ajoute un lien Google Maps au texte ; en cas de refus ou d'échec, le message part sans. Si le réglage est coupé, la position n'est pas demandée du tout. La clé est déclarée dans le registre de `nora-store.js` et incluse dans l'export de `parametres.html`. Depuis la v2.27, c'est Ma carte qui envoie (section « Page V2 : Ma carte »).

---

## QR code de la carte et du récapitulatif (décembre 2026)

### Fichiers
- `assets/js/qrcodegen.js` : brique « QR Code generator library » de Project Nayuki, licence MIT, **v1.8.0** traduite de TypeScript en JavaScript le 10/12/2026 (fiche de traçabilité en tête du fichier : commit, empreinte, commande). Seule exception à la règle « aucune bibliothèque externe » (voir `CLAUDE.md`), créditée dans `a-propos.html`. Calcul seul, aucun appel réseau.
- `nora-qr.js` : fabrique le lien et le dessin, affiché dès l'ouverture de la fenêtre avec la consigne « Scannez avec l'appareil photo, puis touchez le lien pour voir la carte. » (canvas, `--dark` sur `--light`, marge de 4 modules, correction M).
- `lire.html` + `lire.js` + `lire.css` : page qui s'ouvre chez la personne qui scanne, même sans Nora.
- Remplace `qrcode.min.js` (qrcodejs, abandonné) et `api.qrserver.com` (qui recevait le texte). L'ancien QR ne contenait que l'adresse de la page : la personne qui scannait voyait sa propre carte, ou une carte vide.

### Le contenu voyage après le « # »
- Lien : `lire.html#1z.<contenu>`. Le contenu est un petit objet JSON (format décrit en tête de `nora-qr.js`), compressé par le navigateur (`CompressionStream('deflate-raw')`, sans bibliothèque) puis écrit en base64url. Sans compression possible : `#1j.` (non compressé).
- Ce qui suit `#` n'est jamais envoyé au serveur : GitHub voit seulement qu'on a ouvert `lire.html`. Ne **jamais** utiliser `?` (envoyé au serveur).
- Le numéro de format (`1`) permet de changer le format plus tard : `lire.js` doit continuer à lire tous les formats déjà publiés.
- Le contenu reste dans l'historique du téléphone qui a scanné : c'est une copie que la personne peut garder ou transmettre.

### Ce que contient le QR (décision de Marine du 11/12/2026, revue après le premier test sur téléphone)
- **Exactement ce que la page affiche** : la carte telle que réglée, ou le récap du contexte choisi, nom de famille compris. Pour retirer une information du QR, on la masque dans les réglages de la page (carte ou contexte) : elle disparaît de la page et du QR.
- Les contacts avec leurs numéros, s'ils sont affichés.
- Les infos médicales du récap si sa section est affichée, quel que soit le contexte. `carte.html` ne les met jamais : sur la carte, elles sont derrière un bouton à part, pas affichées.
- Plus d'aperçu « Ce code contient » ni de bouton intermédiaire : la page elle-même sert d'aperçu. Si la page est longue, le QR est dense ; au-delà de la capacité maximale (version 40), message demandant de raccourcir.
- Mode sombre : `nora-common.css` force le texte des pages en `--light` (`!important`). Toute fenêtre à fond `--light` doit donc fixer sa couleur de texte (`recap.html` : `.modal-content { color: var(--dark) }`), sinon le texte devient invisible.
- Lisibilité des textes (v2.18.5, vérifiée sur toutes les pages en mode sombre à 375 px) : texte secondaire en `rgba(--light ou --dark, 0.8)` au minimum, jamais en dessous ; jamais `--accent` comme couleur de texte sur fond `--light` (contraste 1,4), utiliser `--dark` et souligner les liens ; texte d'un bouton rouge (`--danger`) en `--dark` sur une fenêtre crème, en `--light` sur fond bleu foncé. Seule exception : la roulette du minuteur (`.carousel-item`), dont l'effet pâle est voulu.
- Le lien est long (il contient la carte) : certains lecteurs de QR l'affichent en entier, d'où la consigne « touchez le lien ». Un raccourcisseur de lien est exclu : il recevrait le contenu.

### Règles de `lire.html` (le contenu peut être fabriqué par n'importe qui)
- Ne charge aucun script de Nora, ne lit ni n'écrit le stockage, n'enregistre pas le Service Worker, n'a pas `nora-scroll.js` ni `sw-register.js` (exception notée dans `CLAUDE.md`). Elle est quand même pré-cachée par `sw.js`, pour s'ouvrir hors ligne chez une personne qui a Nora.
- Affichage uniquement avec `textContent` ; aucun lien fabriqué à partir du contenu (les numéros restent du texte).
- Les infos médicales sont repliées (`<details>`/`<summary>`, sans script) : on touche le titre pour les voir.
- Format strict : champs connus, longueurs plafonnées, taille limitée avant et après décompression ; sinon « Ce code n'est pas lisible ».
- Phrase fixe en haut : « Ces informations viennent de la personne qui vous a montré ce QR code. L'application Nora ne les vérifie pas. »
- C'est une photo de la carte au moment où le QR a été fabriqué : elle ne se met pas à jour.

## Défilement et flèche ▼ (v2.18.3)

- **La flèche est un simple repère, sur toutes les pages** (V2 depuis la v2.21.15, toutes depuis la v2.35) : `pointer-events: none` dans `nora-common.css`, `aria-hidden` posé par `nora-scroll.js`. Le toucher passe à travers, elle ne bloque jamais un bouton.
- Page avec sa propre barre fixe en bas, sans `.footer` (v2.35) : `hauteurBarre()` la mesure et place la flèche au-dessus.
- Pages V2 : le bouton Accueil `.header-icon` n'anime que fond, opacité et pression (pas `transition: all`), pour que le contour de focus de 3 px soit là tout de suite.
- `nora-scroll.js` ajoute à chaque page une flèche ▼ (`.scroll-indicator`) et lui met la classe `hidden` quand la page ne défile pas ou qu'on est en bas. Le masquage lui-même est fait par `nora-common.css` (`.scroll-indicator.hidden { display: none; }`) : sans cette règle, la flèche reste affichée.
- Espacement bas d'une page avec le pied de page commun : `padding-bottom: calc(var(--footer-height) + 16px)` ; sans pied de page : 16 px. Une page avec sa propre barre fixée en bas (ex. `carte.html`, barre du QR) réserve exactement la hauteur de cette barre.
- Hauteur d'écran : écrire `100vh` puis `100dvh` à la ligne suivante (les anciens navigateurs gardent la première). `100vh` seul compte la barre d'adresse d'un navigateur mobile et fait défiler une page courte.
- **`100dvh` peut aussi être trop grand** (v2.29) : le téléphone de Marine annonce 56 px de plus que la partie visible. Une barre `position: sticky; bottom: 0` se place au vrai bas, mais un élément poussé en bas par la hauteur de la page passe derrière elle. Un bouton qui doit rester visible en bas est donc collant lui aussi, jamais seulement « en bas de la page ». Test : gonfler `dvh` et `svh` de 56 px (`hauteurTropGrande` dans `tests/v2-accueil.spec.js`). Contrôlé sur toutes les pages le 24/12 : seul l'accueil était touché.
- Test : `tests/defilement.spec.js` (flèche, vide de 24 px au plus, contenu jamais caché sous la barre du bas). Toute nouvelle page est à ajouter à sa liste `PAGES`. Lancer avec `--workers=2` : davantage surcharge le serveur de test (fichiers audio de `sons.html`).

## Lisibilité, toucher et clavier (v2.35)

- **Zones à toucher** : 44 px au moins. Si l'aspect ne doit pas changer, agrandir seulement la zone avec un `::after` en `inset` négatif (flèches de la durée, `enregistrement-crise.html` : 38 px à l'œil, 44 au doigt).
- **`.nora-nu`** : un vrai `<button>` sans habillage, pour remplacer un `<div>` cliquable en gardant l'aspect de la page.
- **`<body class="nora-clavier">`** : contour de focus pour les pages sans `nora-v2`. Sur un fond crème, le conteneur donne `--contour: var(--dark)`. Un appui du doigt rend aussi un champ `:focus-visible` : le contour des champs demande donc `data-nora-clavier`, posé sur `<html>` par Tab et retiré par `pointerdown` (`nora-ui.js`).
- **Zoom à deux doigts** : jamais `user-scalable=no` ni `maximum-scale`. Le zoom des appuis rapides est déjà évité par `touch-action: manipulation` (`nora-common.css`) ; là où le doigt joue ou glisse (Pop-it, Slider) : `touch-action: pinch-zoom`.
- **Test** : `tests/v2-lisibilite.spec.js`. Le serveur de test perd la requête d'une adresse en `.html?…` : écrire `/contexte-detail?id=…`.

## Socle partagé — `nora-store.js` et `nora-ui.js` (chantier socle, terminé en v2.20.2)

- Depuis la v2.18.6 (lot 0), toutes les pages sauf `lire.html` et `preview-logo.html` chargent les deux fichiers dans le `<head>`, sans `defer`, juste après `nora-common.css` (dans `index.html`, avant le petit script qui lit `onboardingDone`). Les deux fichiers sont dans la liste de pré-cache de `sw.js`.
- `nora-store.js` : registre fermé des clés (une clé inconnue provoque une erreur volontaire), numéro de format (`noraFormatVersion`, format 1 = disposition historique inchangée, format 2 = identifiants dans le journal depuis la v2.21), migrations, sauvegarde et restauration. Toute nouvelle clé, y compris de `sessionStorage`, est déclarée dans son registre, sinon `node tests/socle/verifier-store.js` échoue (cas de `noraMajRechargee`).
- `nora-ui.js` : toast, modale avec piège de focus, confirmation, message, retour. Styles dans la fin de `nora-common.css` (classes `.nora-…`, sans conflit avec les `.modal` locales des pages). Le style commun `.toast` de `nora-common.css`, que plus aucune page n'utilisait, est retiré au lot 16.
- Migrés au lot 1 (v2.18.7) : `nora-data.js`, `sw-register.js` (garde ses `try` : il ne doit jamais casser), `fidgets`, `harmonie-visuelle`, `conseils`, `mon-profil`, `playlist`, `infos-medicales`, `a-propos`, `confidentialite`, `faq`, `cliqueur`, `Slider`, `Pop-it`. Bouton de retour ou d'accueil sans logique : attribut `data-nora-back="page.html"` ou `data-nora-go="page.html"`, sans écouteur dans la page. Dans `getProfileConfig`, la clé `contexte_<id>` est lue dans un `try` : un identifiant refusé par le registre donne les réglages par défaut.
- Migrés au lot 2 (v2.18.8) : `capacites`, `besoins`, `etats`, `profil-crise`, `recap-exemple`. Une fenêtre locale affichée par une autre classe que `visible` s'ouvre avec `NoraUI.openModal(id, { visibleClass: 'show' })`. `data-nora-back` sans valeur = page précédente de l'historique, sinon `index.html`. Avec une valeur (v2.22.2) : si la page d'avant (`document.referrer`, même site, nom de fichier avec ou sans « .html ») est celle-là, `history.back()` au lieu de l'empiler une 2e fois ; sinon on l'ouvre. Pas pour une adresse avec `#` ou `?` (ex. `index.html#calm`), qui s'ouvre toujours. Une page qui peut revenir du cache et dont l'état a pu changer ailleurs se remet à jour sur `pageshow` (`e.persisted`) : `parametres`, `contextes-liste`, `ma-carte`. Paramètres : la fenêtre de sauvegarde ajoute une entrée (`history.pushState`) ; `popstate` la ferme (raison `retour-telephone`), et une fermeture par bouton retire l'entrée (`history.back()` dans `onClose`).
- Migrés au lot 3 (v2.18.9) : `contacts-urgence`, `cartes-communication`, `cartes-com-config`. Confirmation : `NoraUI.confirm(message, onOk)` ou `{ onOk, danger: true, okLabel: 'Supprimer' }` pour une suppression ; plus de `confirm()` du navigateur sur ces pages. Fond de la fenêtre : `--overlay` = bleu marine à 50 % (choix de Marine). Effet de bord à la fermeture d'une fenêtre (ex. `editingId = null`) : option `onClose` de `NoraUI.openModal`.
- Migrés aux lots 4 à 6 (v2.18.10) : `carte`, `carte-config`, `contextes-liste`, `contexte-commun`, `coherence`, `sons`. Confirmation avant de quitter une page modifiée : `NoraUI.goBack(page, { confirmIf: () => hasUnsavedChanges, message })`. Une fenêtre qui ne doit pas se fermer par Échap (fin d'exercice de `coherence`) : `{ escape: false }`. Échap ne ferme que la fenêtre du dessus. Quand la fermeture doit couper le son (lecteur et mixeur de `sons`), la page fait le travail dans sa propre fonction de fermeture, et `onClose` ne l'appelle que si `raison === 'echap'`. À la fermeture, la fenêtre partagée rend le focus au bouton qui l'a ouverte : un champ qui valide par Entrée doit faire `e.preventDefault()`, sinon Entrée « clique » ce bouton et rouvre la fenêtre.
- Migré au lot 7 (v2.19) : `parametres`. Une fenêtre locale peut faire le ménage à sa fermeture (fichier d'import en attente oublié) par `onClose`, quelle que soit la façon de la fermer (bouton, Échap). Les fenêtres des Paramètres ont `overflow-y: auto` et `margin: auto` sur leur contenu : centrées si elles tiennent, défilables sinon.
- Migrés aux lots 8 à 11 (v2.20) : `tutoriel`, `enregistrement-crise`, `recap`, `index`, `contexte-detail`. `recap` ouvre ses fenêtres (classe `open`) avec `{ visibleClass: 'open' }`. Sur l'accueil, les fenêtres restent liées à l'historique (`history.pushState` puis `popstate`) pour que le bouton retour du téléphone les ferme ; seules l'ouverture et la fermeture passent par `NoraUI`. L'ancien formulaire de crise de l'accueil (`precrisisModal`, `pcmTriggersModal`), que plus rien n'ouvrait, est supprimé ; `createJournalEntry` reste (« Oui, l'enregistrer » quand une crise est déjà en cours). Dans `contexte-detail`, un contexte introuvable renvoie à la liste sans lire de données (sinon un identifiant hors règle ferait échouer le registre).
- Migrés aux lots 12 à 15 (v2.20.1) : `timer`, `stats-approfondie`, `journal`, `stats`. Plus aucune page HTML n'appelle `localStorage` ou `sessionStorage` directement. Fenêtre faite d'un panneau et d'un fond séparés (statistiques) : le panneau s'ouvre par `NoraUI.openModal`, le fond est retiré dans `onClose`, donc aussi par Échap. Journal : `closeOnBackdrop: true` seulement pour les fenêtres qui fermaient déjà au toucher du fond ; le bouton retour du téléphone ferme la fenêtre du dessus par `NoraUI.closeModal`. Une écriture refusée par le store (`NoraStore.set` renvoie `false`) est transformée en erreur dans le journal pour garder son message « stockage plein ? ». Code mort repéré, gardé jusqu'à la décision du lot 16 : `formModal` du journal et ses sous-fenêtres, `openProfileModal` de `stats-approfondie`.
- Famille `mixer_` : le nom de la clé est le nom du son tel quel (`mixer_nuit d'été`). Le registre accepte pour cette famille les lettres accentuées, les espaces et les apostrophes, en plus de lettres, chiffres, `_` et `-` (option `suffixe` de la famille). `contexte_` reste limitée à lettres sans accent, chiffres, `_` et `-`.
- Lot 16, finitions (v2.20.2) : plus aucune page ni script n'appelle `localStorage` ou `sessionStorage` en dehors de `nora-store.js` ; plus aucune fonction recopiée (`showToast`, `trapFocus`, `releaseTrap`, `showConfirm`, `escapeHtml`) ; les 37 pages concernées passent `verifier-page.js --migree`. Supprimés avec l'accord de Marine : le bloc « QUOTA GUARD » de `nora-scroll.js` (il remplaçait `Storage.prototype.setItem` pour afficher « stockage plein » ; `nora-store.js` garde la vraie fonction d'écriture et `NoraUI` affiche ce message), la copie d'`escapeHtml` de `nora-data.js` (celle de `nora-ui.js`, qui échappe aussi l'apostrophe, est chargée dans le `<head>` de toutes les pages), le style `.toast` commun et le fichier de proposition `audits/socle-complements-nora-common.css`. Gardés volontairement (choix de Marine, pour s'en inspirer dans la V2) : l'ancien formulaire `formModal` du journal et ses sous-fenêtres, la fenêtre `openProfileModal` de `stats-approfondie`, même si rien ne les ouvre.
- Sécurité reprise de l'ancien formulaire du journal (v2.20.2) : dans `enregistrement-crise.html`, si `NoraStore.set('journalCrises', …)` échoue (stockage plein), le formulaire ne quitte pas la page et n'efface pas la crise en cours ; un message d'alerte le dit (test dans `tests/journal.spec.js`). Avant, la page partait quand même et, en fin de crise, effaçait la crise en cours. Depuis la v2.33, même règle sur l'accueil (`ajouterAuJournal` renvoie `false`, rien n'est effacé). `NoraUI.criseEnAttente()` affiche « Ta crise n'est pas perdue : elle reste en attente sur l'accueil » : à appeler seulement si c'est vrai ; une crise ajoutée ou modifiée depuis le journal garde le message général.
- **`NoraStore.set` renvoie `false` si rien n'est écrit** : ne jamais afficher « enregistré », ni fermer une fenêtre de saisie, sans l'avoir vérifié (v2.33 : `infos-medicales`, `contacts-urgence`).
- **Redessiner une fenêtre ouverte** : ne pas rappeler `openModal`. Le faire ajoutait une étape à l'historique, et une crise en double (déclencheurs, v2.33).
- État : chantier terminé. Règle pour toute page nouvelle ou modifiée : passer par `NoraStore` et `NoraUI` (voir `CLAUDE.md`). La migration 2 de format (identifiants dans le journal) est faite en v2.21 (section suivante).
- Tests : `node tests/socle/verifier-store.js`, `node tests/socle/verifier-page.js [--migree page.html]`, et `tests/socle-ui.spec.js` (page `tests/socle/page-test-ui.html`).

---

## Geste retour du téléphone — `nora-ui.js` (v2.30)

- **Principe** : chaque fenêtre ouverte par `NoraUI.openModal` pose un repère dans l'historique (`{ noraRetour: n }`). Le geste retour enlève le repère ; l'écouteur `popstate` de `nora-ui.js` ferme la fenêtre (raison `'retour-telephone'`) et arrête l'événement, pour que les écouteurs de la page ne le voient pas.
- **Fenêtre fermée autrement** (bouton, Échap, fond) : son repère reste. Pas de `history.back()` à ce moment : il est différé et annulerait un départ vers une autre page. Le repère est repris par la fenêtre suivante, ou sauté au prochain geste retour.
- **Saisie** : les champs de texte de la fenêtre sont comparés à leur valeur d'ouverture. S'ils ont changé, une question est posée (`confirm` avec `garder: true` : le bouton qui ne perd rien est en pêche, au-dessus). Seulement pour le geste retour, pas pour « Annuler », Échap ou le fond.
- **Panneau sans `openModal`** (filtres des statistiques, volets et alarme du minuteur, formulaire de la playlist, modification de Comment m'aider) : `var fin = NoraUI.garderRetour(fermer, { modifie, demander })`, puis `fin()` quand il se ferme autrement.
- **Page à remplir** (Informations médicales, enregistrement d'une crise) : `NoraUI.protegerSaisie(modifie, { demander })`, posé au premier appui ou à la première lettre.
- **Pages qui gèrent déjà le geste** (accueil, Ma carte, Répondre, `enregistrement-crise`, export des Paramètres, réglages d'une situation) : inchangées. Un `history.pushState` fait par la page juste avant `openModal` est reconnu ; sinon, option `retour: false`.
- **Limites** : Chrome sur Android peut ignorer un repère posé sans appui sur l'écran ; deux gestes retour de suite, sans toucher l'écran, peuvent donc quitter la page malgré la question. Si Nora est ouverte directement sur l'écran où une fenêtre a été fermée par son bouton, un geste de plus peut être nécessaire pour sortir de l'appli.
- **Tests** : `tests/v2-geste-retour.spec.js`.

## Voix de lecture — `nora-voix.js` (v2.30)

- **Chargé par** Ma carte, Écrire, Répondre, Phrases prêtes (v2.34), le Minuteur (v2.31) et Paramètres, dans le `<head>` après `nora-ui.js` ; dans le pré-cache de `sw.js`.
- **Voix proposées** : langue française et `localService` vrai. Automatique = la première voix `fr-FR`, sinon la première voix française (Ma carte prenait avant la première voix française, quel que soit le pays).
- **Android** : Chrome donne une entrée par pays (« français France »), jamais la voix elle-même, et lit d'après `utterance.lang`, pas d'après `utterance.voice`. `NoraVoix.regler(enonce, voix)` règle donc toujours les deux. Chrome y déclare toutes les voix `localService` : ce n'est pas une preuve absolue que la voix marche sans internet.
- **Clé `voixLecture`** : « nom|langue ». Voix absente du téléphone : la clé est gardée (la voix peut revenir), la lecture prend l'automatique, Paramètres le dit.
- **Féminine / masculine** : écrit seulement si le nom de la voix contient le mot (`female`, `femme`, `male`, `homme`…).
- **Minuteur** (v2.31) : `dire()` dans `timer.html` prend `NoraVoix.choisie()` ; sans choix, ou voix absente, `lang = 'fr-FR'` sans voix imposée, comme avant.
- **Fin du Minuteur** (v2.32) : `timerFinMode` absent = `vibration`, écran fixe. `flash` seulement s'il est choisi, et jamais avec `prefers-reduced-motion: reduce`. Un minuteur lancé avant la mise à jour ne compte pas comme un choix.
- **Tests** : `tests/v2-voix.spec.js`.

---

## Identifiants dans le journal — format 2 (chantier fiabilité, partie 2, v2.21)

- **Principe : ajouter, jamais remplacer.** Chaque besoin, état, capacité et déclencheur d'une crise garde son texte d'origine ; l'identifiant (nom court stable, ex. `etre-seule`) est ajouté à côté. Les accords de la V2 (féminin, masculin, « (e) ») ne changeront que l'affichage.
- **Où il est rangé** : champ `id` dans chaque objet de `besoins` (`{ label, icon, id }`), `etats` et `declencheurs` (`{ nom, intensite, id }`) ; pour les capacités, rangées en colonnes de textes, un champ `capacitesIds` à côté de `capacites` (mêmes colonnes, même ordre, identifiant ou `null`), recalculé à chaque enregistrement. La liste d'origine (besoin ou capacité) est donnée par l'endroit où l'élément est rangé : `attendre` et `asseoir` existent dans les deux listes sans se mélanger.
- **Table texte → identifiant** : `ID_TEXTES` dans `nora-store.js` (la migration a besoin d'elle avant le chargement de `nora-data.js`). Source : `table-correspondance-1f.md` (validée le 12/12/2026). Recherche sur le texte exact ; le déclencheur libre (« Divers — » + texte tapé) donne `divers-autre`, texte gardé mot pour mot ; « Déclencheur flou » donne `divers-flou`. Un texte non reconnu (tout premiers déclencheurs sans catégorie, anciennes capacités « Manger » et « Regarder dans les yeux », éléments personnalisés) n'a pas d'identifiant. On peut ajouter des textes à la table, jamais en retirer ni changer l'identifiant d'un texte.
- **Fonctions** : `NoraStore.identifiant(liste, texte)` (`liste` = `besoin`, `etat`, `capacite`, `declencheur`) et `NoraStore.identifierCrise(crise)`. Cette même fonction sert à la migration 2, à l'import d'une ancienne sauvegarde (par les migrations) et aux pages qui enregistrent une crise (`index`, `enregistrement-crise`).
- **Migration 2** : copie complète du journal dans `journalCrisesAvantMigration2` (catégorie `local` : sur le téléphone, hors sauvegardes), une seule fois, puis journal converti. La copie est écrite avant le journal (l'ordre de la table est l'ordre d'écriture). Depuis la v2.21, `init()` s'arrête à la première écriture ratée : téléphone plein = rien de converti, lecture seule, nouvel essai à l'ouverture suivante. Une page servie depuis un ancien cache (format 1) voit le format 2 et passe en lecture seule (règle D7).
- **Statistiques** : `stats.html`, `stats-approfondie.html` et `profil-crise.html` lisent le journal à travers `vueStats` (`nora-data.js`) : chaque élément porte son nom de comptage (`nomStat` : nom actuel de son identifiant, sinon texte enregistré ; `NOMS_HORS_LISTES` pour `expliquer-situation`), les états de `ETATS_HORS_STATS` (`ressenti-inconnu`) sont retirés ; le reste du calcul est inchangé. L'export CSV reprend les textes d'origine (`_origine`). Dans le journal, colonne « États » à « — » si seul `ressenti-inconnu` est choisi ; les cases du formulaire sont cochées par identifiant, sinon par texte (`correspond()`). `ressentiInconnu(crise)` (v2.31) sert à la phrase à part d'Analyse. Durées : `dureeEnMinutes()` (`nora-data.js`, v2.32), seul calcul des trois pages (« 1h30 », « 47 min », « 2h », nombre seul = minutes).
- **Pas dans le format 2** : la conversion des situations (nouveaux éléments ajoutés d'office, Mode simplifié → Extérieur) est la migration 3, activée à la bascule V2 (décision de Marine du 12/12/2026), voir la section suivante.
- Tests : `tests/socle/verifier-store.js` (section 11) et `tests/identifiants.spec.js`.

## Bascule V2 — format 3 et pages renommées (v2.22, chantier 7, lot 16)

- **Format 3 actif** : `FORMAT_VERSION = 3` dans `nora-store.js`. La migration 3 (section suivante) tourne au premier démarrage et à l'import d'une sauvegarde de format 0, 1 ou 2. Une ancienne page servie par un ancien service worker (ancien `nora-store.js`, format 2) trouve des données au format 3 et passe en lecture seule (testé dans `verifier-store.js`, section 12). La copie `situationsAvantMigration3` reste sur le téléphone : une restauration n'écrit que des clés de sauvegarde, elle ne l'écrase jamais.
- **Pages renommées** : les pages V2 portent maintenant les noms des pages V1 (`index`, `besoins`, `etats`, `capacites`, `mon-profil`, `contextes-liste`, `contexte-detail`) ; la première prise en main V2 est `tutoriel.html`. Les scripts `nora-profil-v2.js` et `nora-situations-v2.js` gardent leur nom jusqu'au lot 17. Les titres des sections « Page V2 » plus bas portent les noms actuels ; leur texte garde les anciens noms en `-v2` et des phrases comme « construite à côté » ou « aucune page n'y pointe », vraies seulement avant la bascule.
- **Pages de renvoi** (jusqu'au lot 17) : `carte.html` → `urgence.html`, `recap.html` → `ma-carte.html`, `carte-config.html`, `contexte-commun.html`, `recap-exemple.html` → `contextes-liste.html`. Petite page (CSP, socle, `location.replace`, lien de secours, deux scripts de fin) ; gardée dans `sw.js` pour qu'un vieux raccourci marche hors ligne. Leur contenu V1 est dans Git (étiquette locale `v1-avant-bascule`).
- **Message de passage** : l'accueil lit `signalementBasculeV2` hors crise, montre `NoraUI.alert` avec les seules phrases utiles, et efface la clé à la fermeture.
- **Fin de crise** : `currentSecurite` est effacé avec les autres choix de la crise (accueil et `enregistrement-crise.html`). Il n'est jamais écrit dans le journal (décision de Marine du 24/12/2026).
- **Journal et saisie** : un seul formulaire, `enregistrement-crise.html`, aux listes V2 (v2.22.3 et v2.31) ; à la validation, un choix absent de la fenêtre est gardé (`gardesNonAffiches`).
- **Paramètres** : interrupteur `uneSeuleCarte` ; le réglage `partageAvecPosition`, retiré à la bascule, est de nouveau affiché et lu par Ma carte depuis la v2.27.
- Tests : `tests/bascule.spec.js` (aucun lien vers une page remplacée ni vers un nom en `-v2`, hors commentaires ; le parcours page par page de `nora-data.js`, plus appelé, est toléré jusqu'au lot 17).

## Situations V2 — migration 3 (v2.21.1, activée en v2.22)

- **Activée en v2.22** (bascule) : `FORMAT_VERSION` vaut 3, elle tourne au démarrage et à l'import. Écrite en v2.21.1 sans être activée tout de suite ; raison (choix B de Marine) : en V1, les nouveaux identifiants fausseraient les compteurs des réglages de situation, « Tout cocher / décocher » les retirerait, et `contexte-commun.html` les afficherait bruts.
- **Listes figées dans la migration** (`NOUVEAUX`, `FUSION`, `SITUATIONS_DEPART`), sans lire `nora-data.js` : même résultat quel que soit l'état futur des listes.
- **Ce qu'elle fait** : copie `situationsAvantMigration3` (`local`, hors sauvegardes) avant tout ; Mode simplifié (`contexte_messageUnique` vrai) → `contexte_commun` copié dans `contexte_exterieur`, ancienne Extérieur dans `contexteExterieurAvantV2` (`donnee`), `uneSeuleCarte` à vrai (`reglage`) ; nouveaux identifiants ajoutés à `visibles` (sauf liste absente, ou vide et jamais réglée, que la V1 lit comme « tout ») ; sous-objet `carte` avec seulement `medical: 'replie'` (si caché), `consignes` (si écrites), `modele: 'exterieur'` (situation créée), `aPropos` (anciens textes libres écrits par la personne, v2.21.13 : présentation de la situation, et pour Extérieur `cartePresentation`, `carteInformations`, `carteRemarques` ; les textes proposés autrefois par Nora sont figés dans la migration et ignorés ; les clés d'origine restent) ; `signalementBasculeV2` (`etat`) : `{ medical: [...], consignesMasquees, textesMasques }` (`textesMasques` seulement s'il est vrai), message à montrer une fois ; `contextes` dans l'ordre Extérieur, Travail, Secours, Maison, puis les autres. Rien n'est effacé, sauf `contexte_exterieur` quand le Mode simplifié n'a jamais été rempli (gardé dans `contexteExterieurAvantV2` et dans la copie).
- **Ordre d'écriture** : la copie est posée en premier, chaque clé changée est remise en fin de table ; `init()` s'arrête à la première écriture ratée. Rejouable sans dégât.
- Ce que les pages V2 doivent lire : `audits/plan-technique-v2.md`, partie 1.7 B. Tests : `tests/socle/verifier-store.js` (section 12, avec une répétition de la bascule au format 3).

---

## Listes V2 et accords — `nora-data.js` (v2.21.3, en ligne depuis la v2.22)

- **À côté des listes actuelles** : `NORA_DATA.BESOINS`, `ETATS`, `CAPACITES` restent celles de Nora en ligne et ne changent pas avant la bascule. Les listes V2 sont dans un seul objet, `NORA_V2`, pour ne gêner aucune variable des 18 pages qui chargent `nora-data.js`.
- **Contenu** : `GROUPES_BESOINS` / `BESOINS` (34), `GROUPES_ETATS` / `ETATS` (35, « Je ne sais pas ce que je ressens » avec `groupe: null`), `GROUPES_CAPACITES` / `CAPACITES` (19), `STATUTS_CAPACITE` (identifiants inchangés, « Peut-être » affiché pour `incertain`), `TEXTES` et `TEXTES_A_RELIRE`, `TITRES_CARTE`, `REGLAGES_DEPART` (par situation, dans l'ordre de l'accueil V2). Élément : `{ id, groupe, emoji, nom }` ; groupes sans image.
- **Accords** : `nom` est un texte, ou un objet `{ feminin, masculin, neutre }` écrit à la main (le code ne fabrique jamais une forme). `accorder(texte, accord)` renvoie la forme demandée ; sans `accord`, celle du profil (`profilAccord`, lue une fois par page) ; absente, invalide ou illisible : `neutre`. `profilAccord` est déclarée dans le registre depuis v2.21.4 (lot 2) ; la lecture reste protégée et donne `neutre` en cas d'erreur. Affichage toujours par `textContent`.
- **Identifiants** : ceux de `ID_TEXTES` (`nora-store.js`) ; chaque forme accordée y est reconnue. « Supporter le bruit » et « Supporter la lumière » n'y sont pas encore (enregistrées avec leur identifiant).
- Tests : `node tests/v2-listes.js` (compare aussi les listes actuelles au dernier commit).
- **Clés du profil V2 (v2.21.4, lot 2)** : déclarées dans le registre de `nora-store.js`, lues par aucune page pour l'instant. Sauvegardées : `profilAccord` (`feminin`, `masculin`, `neutre`), `profilAccordDemande`, `profilAdaptations` (objet `{ actif, vue, parole: 'parle'|'peu'|'non', audition, urgenceSms }`, tous champs facultatifs, aucun autre champ accepté), `profilPictos` (`couleur`, `sans`), `carteQuestionAutisteFaite` ; `repondreVoix` s'y est ajoutée en v2.21.17. Non sauvegardée : `currentSecurite` (catégorie `crise`). Absente = réglage de départ, donc aucune migration. `valide` est appelée à l'import, sur le texte pour une clé texte et sur l'objet lu pour une clé JSON ; une valeur refusée est mise de côté avec une phrase simple. `userNaissance` n'est pas déclarée (question 7).

---

## Styles communs V2 — `nora-common.css` (v2.21.5, en ligne depuis la v2.22)

- **Isolés des pages actuelles** : classes nouvelles seulement. Le focus visible et le mouvement réduit ne s'appliquent que sous `body.nora-v2` (à lever à la bascule). Vérifié : `index`, `besoins`, `parametres` identiques au pixel près avant et après.
- **Composants** : `.nora-choix` / `.nora-choix-item` (bouton `aria-pressed`, structure `.nora-choix-emoji` + `.nora-choix-nom` + `.nora-choix-coche`), `.nora-radios` / `.nora-radio` (`role="radiogroup"` / `role="radio"`, `aria-checked`), `.nora-groupe` / `.nora-groupe-titre` (aucune image), `.nora-choix-compteur`. Les flèches ← → du groupe radio sont du JavaScript, pas encore écrit.
- **Choisi sans la couleur** : coche dessinée par masque SVG (la forme seule, aucune couleur dans l'image) et bordure de 3 px en `--dark`, déjà présente (transparente) quand le choix n'est pas fait.
- **Réglages portés par des classes sur `<body>`** : `nora-sans-image` (masque les emojis, `profilPictos` = `sans`), `nora-vue` (boutons rouges gros et gras, adaptation « vue »). `.nora-btn--danger-gros` pour la suppression ultime.
- **Tailles en `rem`** (la zone de l'emoji aussi) : sinon le texte à 150 % déborde.
- **Test commun** : `tests/v2-accessibilite.spec.js` sur `tests/socle/page-test-v2.html`. axe-core est une dépendance de développement (`node_modules`, jamais publiée ni chargée par l'appli).

## Page V2 : J'ai besoin de — `besoins.html` (v2.21.6, en ligne depuis la v2.22)

- **Construite à côté** : aucune page actuelle n'y pointe (un test le vérifie). Remplacera `besoins.html` à la bascule.
- **Lit** : `profilActuel` (défaut Extérieur), `contexte_<id>.besoins` (`visibles`, `ordre`, `personnalisees`), `currentBesoins`, `currentSecurite`, `profilAccord`, `profilPictos`. **Écrit** : `currentBesoins` (`{ id, label, icon }`, seulement les besoins affichés) et `currentSecurite` (`{ id, label }`), à chaque appui.
- **Affichage** : éléments fabriqués par `createElement` + `textContent` (noms et emojis des besoins ajoutés compris).
- **Tout enlever / Les remettre** : la copie n'est gardée qu'en mémoire de la page, oubliée au premier autre appui.
- **En-tête et bas** : `position: sticky`, remis dans le flux (classe `libre`) s'ils dépassent un quart de l'écran. `tests/defilement.spec.js` traite une barre sticky comme une barre fixe.
- **Test** : `tests/v2-choix.spec.js`.

## Page V2 : Comment je me sens — `etats.html` (v2.21.7, en ligne depuis la v2.22)

- **Construite à côté**, copie du composant de `besoins-v2.html` ; remplacera `etats.html` à la bascule. Aucune page actuelle n'y pointe (test).
- **Lit** : `profilActuel`, `contexte_<id>.etats` (`visibles`, `ordre`, `personnalisees`), `currentEtats`, `profilAccord`, `profilPictos`. **Écrit** : `currentEtats` (`{ id, label, icon }`, seulement les états affichés), à chaque appui.
- **Tête de liste** : l'état sans groupe (`ressenti-inconnu`) est affiché seul, plus grand ; `ETATS_HORS_STATS` (`nora-data.js`) l'exclut des statistiques.
- **Lien Urgence** : `<a>` dessiné comme un bouton, sous « J'ai du mal à respirer » (`difficulte-respirer`), caché tant que l'état n'est pas choisi ; cible `urgence.html` (lot 11, absente pour l'instant).
- **Test** : `tests/v2-etats.spec.js`.

## Page V2 : Ce que je peux faire maintenant — `capacites.html` (v2.21.8, en ligne depuis la v2.22)

- **Construite à côté**, même structure que `besoins-v2.html` ; remplacera `capacites.html` à la bascule. Aucune page actuelle n'y pointe (test).
- **Lit** : `profilActuel`, `contexte_<id>.capacites` (`visibles`, `ordre`, `personnalisees`), `currentCapacites`, `profilAccord`, `profilPictos`. **Écrit** : `currentCapacites` au format de la V1 (`{ impossible, difficile, possible, incertain }`, des listes de textes, seulement les capacités affichées), à chaque appui. Un texte enregistré est retrouvé par toutes ses formes d'accord, ou par son identifiant (`NoraStore.identifiant`).
- **Grille** : un `radiogroup` par capacité (nommé par le nom), 4 `role="radio"` au nom complet (« Parler : possible »), `tabindex` mobile (un arrêt de Tab par capacité), flèches en boucle. Statuts et mots dans `NORA_V2.STATUTS_CAPACITE`.
- **Mise en page** : tailles en `rem`. Une requête de conteneur (`@container cap`, 20 rem) choisit entre la grille (ronds de 2,75 rem, écart 0,5 rem ; au-dessus, par colonne, le mot puis le symbole plus gros, centrés sur le rond depuis v2.22.3 ; 0,1875 rem réservé à droite pour « Peut-être » ; collés sous le titre) et la disposition étroite (nom au-dessus, ronds 2×2 avec le mot). Un `ResizeObserver` met la classe `cap-etroit` sur `<body>`.
- **Couleurs** : les 4 teintes d'état sont déclarées dans la page (exception de `CLAUDE.md`) ; un test vérifie qu'il n'y en a pas d'autres.
- **Flèche ▼** (`nora-scroll.js`) : elle cacherait à l'œil la colonne de droite ; sur cette page elle passe à gauche, et disparaît en zone étroite.
- **Test** : `tests/v2-capacites.spec.js`.

## Ajouts personnels — `nora-ajouts.js` (v2.24)

- **Où** : écrans Besoins, Comment je me sens, Capacités. Bouton « Ajouter » sous la liste, crayon de 48 px à côté de chaque élément de « Ajoutés par moi ». Une seule fenêtre (fabriquée par le script, `NoraUI.openModal`) pour ajouter et modifier ; la suppression passe par `NoraUI.confirm`.
- **Rangement (celui de la V1)** : `contexte_<situation>.<type>.personnalisees`, `<type>` = `besoins`, `etats` ou `capacites` ; chaque ajout `{ id: 'custom_<nombre>', emoji, nom, custom: true }`. Situation = `profilActuel` (`commun` → Extérieur). Aucune nouvelle clé : les ajouts sont sauvegardés et importés avec la situation.
- **Piège** : `visibles` absente, ou vide sans `_userConfigured`, veut dire « tout visible ». L'identifiant d'un ajout n'y est mis que si la liste filtre vraiment, sinon tout le reste disparaîtrait. Une suppression retire l'identifiant de `visibles` ; `ordre` n'est pas touché.
- **API** : `NoraAjouts.ajouter / modifier / supprimer` (renvoient l'identifiant ou `true`, `null` / `false` si l'écriture échoue), `boutonAjouter(type, fini)`, `boutonModifier(type, item, fini)`. `fini({ action: 'ajoute' | 'modifie' | 'supprime', id })` : la page redessine sa liste (`construire()`), coche un besoin ou un état ajouté, réécrit le choix en cours (nouveau nom) ou l'enlève (supprimé). Une capacité ajoutée n'a pas de statut d'office.
- **Ailleurs** : Ma carte et le QR (`nora-carte.js`) écrivent le texte enregistré d'un élément inconnu sans l'accorder ; le journal copie les choix tels quels ; les statistiques comptent par texte. Renommer un ajout ne change pas les crises passées (ancien et nouveau nom comptés à part).
- **Sécurité** : noms et emojis posés par `textContent`, `escapeHtml` dans les fenêtres du journal ; nom limité à 50 caractères, emoji tapé à 16.
- **Test** : `tests/v2-ajouts.spec.js`.

## Masquer des éléments — réglages d'une situation (v2.25)

- **Où** : `contexte-detail.html`, trois parties Besoins, Capacités, Je me sens (après « Éviter les urgences »). « Inclure les … » en Oui / Non ; « Gérer les … (n/total) » déplie la liste (repliée au départ) ; « Tout afficher » / « Tout masquer » ; une case (`role="checkbox"`) par élément, groupes de l'écran de crise, « Ajoutés par moi » en dernier. Enregistrement immédiat.
- **Clés (celles de la V1)** : `contexte_<situation>.<type>.inclure` (absent = oui ; ancien format `<type>: false` = non), `.visibles` (identifiants affichés), `_userConfigured`. Règle de lecture partout (écrans de crise, `nora-carte.js`, `nora-situations-v2.js`) : `visibles` absente, ou vide sans `_userConfigured`, = tout affiché ; vide avec `_userConfigured` = tout masqué.
- **Écriture** (`nora-situations-v2.js`) : `afficherElement(id, type, elId, oui)` écrit la liste complète (éléments V2 + ajouts) moins les masqués si elle était absente ; `toutAfficher` ajoute tous les identifiants sans retirer les anciens (identifiants V1 gardés) ; `toutMasquer` met `[]`. Avant de poser `_userConfigured`, `marquerReglee` remplace une liste vide jamais réglée par la liste complète (même sens), sinon une autre partie se viderait. `listeElements(id, type)` donne groupes, total, affichés et `inclure`. `inclure(id, type, oui)`, `inclus(id, type)`.
- **Carte et QR** : `NoraCarte.situationDe` renvoie `listes` (par type : `inclure`, `visibles`, `ajouts`) ; `composer` filtre la crise avant de composer (respiration comprise). Élément reconnu par son identifiant, ou par son texte (capacités, anciens choix) ; un identifiant inconnu est gardé. Le choix enregistré (`currentBesoins`…) n'est pas modifié.
- **Ma carte** : `partiesIncluses()` cache le bouton d'une partie non incluse ; les trois cachées, « Ajouter à ma carte » aussi.
- **Choix faits dans une autre situation** (v2.33) : les écrans ne réécrivent que ce qu'ils montrent, le reste est gardé tel quel (`horsEcran`). Ce que Ma carte montre sans que la situation le connaisse (`NoraAjouts.venusDAilleurs` : ajout d'une autre situation, ancien texte) est affiché dans « Ajoutés par moi », sans crayon, et n'entre pas dans les réglages.
- **Écrans de crise** : rien ne s'affiche quand tout est masqué, sauf le bouton « Ajouter » et la phrase `masquer.tout-masque` (`NoraAjouts.signalerVide`). Un ajout fait pendant la crise est mis dans `visibles` si la liste filtre (v2.24).
- **Limite** : un élément que Nora ajoutera plus tard ne sera pas dans une liste `visibles` déjà réglée ; il faudra une migration (comme la migration 3).
- **« Remettre les réglages de départ »** ne touche pas aux masquages.
- **Test** : `tests/v2-masquer.spec.js`.

## Accueil, contacts et « À propos de moi » d'une situation (v2.26)

- **Où** : `contexte-detail.html`, enregistrement immédiat. Logique dans `nora-situations-v2.js`, textes `situation.…` dans `NORA_V2.TEXTES`.
- **Accueil** : `contextes[].visible === false` = cachée (champ de la V1). `liste()` le recopie, sinon toute écriture de la liste l'effacerait. `index.html` montre `surAccueil()` ; liste vide = même affichage que « Une seule carte » (Extérieur). Mes situations, Urgence et la crise en cours ne filtrent jamais.
- **Contacts** : `contexte_<id>.contacts.selection` (identifiants, ou nom pour un contact ancien sans identifiant ; à défaut `contactsVisibles`). Vide = tous les contacts ; non vide mais tous supprimés = aucun. `choisirContact` refuse le 4e, retire les contacts disparus et pose les identifiants manquants.
- **« À propos de moi »** : `aProposAffiche(id)` lit `carte.aProposAffiche` (choix fait en V2), sinon le choix de la V1 : caché seulement si tous les textes de `carte.aPropos` sont ceux cachés en V1 (`presentation.inclure`, ancien format, et pour Extérieur `carteShowPresentation`, `carteShowInformations`, `carteShowRemarques`), non modifiés. `afficherAPropos` écrit aussi `presentation.inclure`. `NoraSituationsV2.reglages(id)` transmet la valeur au moteur, donc Ma carte et le QR suivent ensemble.
- **Test** : `tests/v2-manques-v1.spec.js`.

## Derniers petits manques V1 (v2.28)

- **Emoji libre** : `NoraSituationsV2.emojiPropre(e)` garde le premier emoji affiché (`Intl.Segmenter`, sinon 16 caractères) ; vide = 📍.
- **Aller et retour** : `contexte-detail.html` écrit `returnTo = 'contexte-detail?id=<id>&a=<réglage>'` avant d'ouvrir `infos-medicales.html` ou `contacts-urgence.html`. Au retour, `a` (`r-medical` ou `r-contacts`) place le focus sur le réglage. `contacts-urgence.html` n'accepte que cette forme exacte. `contexte-detail` efface `returnTo` à son affichage (retour par le téléphone).
- **Textes cachés un par un** : `carte.aProposMasques`, tableau de booléens dans l'ordre de `carte.aPropos` (vrai = caché). Filtré dans `NoraCarte.situationDe`. `ecrireAPropos(id, textes, masques)` écrit les deux ensemble, pour qu'un texte retiré ne décale rien.
- **Consignes cachées** : `carte.consignesAffiche` (absent = oui). `carteShowConsignes` (V1) n'est pas relu : le message de la bascule a prévenu que ces consignes étaient de nouveau sur la carte. La phrase « éviter les urgences » a son propre réglage et reste.
- **Phrase des contacts** : `carteContactsNote` (vide = `TEXTES['carte.contacts-phrase']`), passée au moteur dans `contactsNote`, rendue dans `note` du bloc `contacts` ; dans le QR, premier élément de `k`, déjà lu par `lire.js`. Retirée si elle contient le mot « autiste » et que la carte ne doit pas le dire.
- **Exemple** : `nora-exemple.js`, `NoraExemple.dessiner(id, zone)`. Même `NoraCarte.composer` que Ma carte, choix inventés en mémoire, aucune écriture. Sans les couleurs des capacités ni les boutons de la carte.
- **Installer** : `parametres.html` garde l'événement `beforeinstallprompt` et montre `#cardInstaller` ; caché après `appinstalled` ou une réponse. Safari n'envoie pas cet événement.
- **Réglages de départ** : `remettreDepart` appelle aussi `renommer` avec `identiteDepart(id)` (situations fournies seulement).
- **Test** : `tests/v2-petits-manques.spec.js`.

## Pages V2 : situations — `contextes-liste.html`, `contexte-detail.html` (v2.21.11, en ligne depuis la v2.22)

- Construites à côté, sans lien depuis les pages actuelles (`contextes-liste.html`, `contexte-detail.html` ne bougent pas). `contexte-detail-v2.html` s'ouvre avec `?id=<identifiant>` ; un identifiant inconnu donne un message et un lien vers la liste.
- `nora-situations-v2.js` (`NoraSituationsV2`) porte toute la logique : liste (`contextes`), réglages (`contexte_<id>.carte`), actions (créer, dupliquer, renommer, déplacer, supprimer), remise à zéro, première question. Les pages ne touchent jamais le stockage ailleurs que par `NoraStore`.
- Réglages : sous-objet `carte` de `contexte_<id>` : `titre`, `connaissent`, `direAutiste`, `nomFamille`, `medical` (`ouvert` ou `replie`, jamais « caché »), `contacts`, `consignes` (texte, une consigne par ligne), `eviterUrgences`, `modele`. Pas de nouvelle clé dans le registre. Un champ absent reprend `NORA_V2.REGLAGES_DEPART` : le moteur de carte (lot 10) fait de même. Le réglage « contacts » est écrit aussi dans `contacts.inclure` (pages actuelles).
- Règles : Extérieur ne se supprime pas et reste « ne me connaissent pas » ; « me connaissent » met `direAutiste` à `null` (sans objet) et grise « nom de famille » sans effacer sa valeur ; sans accord donné, `direAutiste` vaut faux ; « éviter les urgences » est grisé dans Secours (3c, 3.5).
- Une situation créée part des réglages de départ d'Extérieur (`modele: 'exterieur'`). Une copie garde tout (réglages, listes, contacts), reçoit `modele` = le départ dont elle vient, et sert à « Remettre les réglages de départ », qui remplace les 8 réglages de cette situation seulement (besoins, états, capacités et contacts choisis ne bougent pas).
- Chaque consigne est un `textarea` qui grandit avec le texte (v2.35), sans retour à la ligne possible, même collé : une consigne = une ligne sur la carte.
- Les consignes se changent ou s'enlèvent une par une ; « Remettre les consignes de départ » n'ajoute que les manquantes, une consigne écrite par la personne n'est jamais écrasée.
- « À propos de moi » (v2.21.15) : les anciens textes repris par la migration 3 (`carte.aPropos`, liste de textes) se modifient (fenêtre) ou se retirent (`NoraUI.confirm`) un par un, via `NoraSituationsV2.aPropos(id)` / `ecrireAPropos(id, textes)`. Partie cachée s'il n'y a aucun texte ; pas de bouton « Ajouter » ; « Remettre les réglages de départ » n'y touche pas ; depuis la v2.26, on peut les cacher sans les effacer.
- La phrase `REGLAGES_PHRASES.direAutiste.libre` est un objet `{ feminin, masculin, neutre }` affiché avec `accorder()`.
- Première fois : la question « dire que je suis autiste » avec aperçu (`carteQuestionAutisteFaite`, `NORA_V2.APERCU_AUTISTE`) ; « Non, jamais » passe toutes les situations à non.
- Textes dans `nora-data.js` : `TITRES_CARTE`, `REGLAGES_DEPART`, `REGLAGES_PHRASES`, `APERCU_AUTISTE`. `NORA_V2` est une `const` : elle n'est pas dans `window`, on l'appelle par son nom.
- Après les essais (v2.22.2) : boutons d'action en icônes SVG construites par `createElementNS` (`currentColor`, `aria-hidden`, nom sur le bouton : « Renommer Travail »), 48 px ; interrupteur « Une seule carte » (`role="switch"`, clé `uneSeuleCarte`) en bas de la liste ; la liste suit `profilPictos` (`nora-sans-image`). Phrase de la carte `TEXTES['situations.phrase-carte']` (`.phrase-carte`, aux deux écrans de `contexte-detail`). Titre du bandeau : `.nora-v2 .entete h1:focus { outline: none }`, plus forte que le contour commun. Pages V2 à bandeau : la phrase d'explication est dans `main` (`.consigne`), jamais dans `#entete`. Tests : `tests/v2-retours-essais.spec.js`.
- Tests : `tests/v2-situations.spec.js` (28 tests) ; l'adresse des réglages s'écrit sans « .html » dans les tests (le serveur de test perdrait le `?id=`).

## Moteur de Ma carte — `nora-carte.js` (v2.21.13, en ligne depuis la v2.22)

- **Fonction pure** `NoraCarte.composer(entree)` : ne lit pas le stockage, ne touche pas à la page. Ma carte (lot 12), le QR et les tests calculent ainsi exactement la même carte. À charger après `nora-data.js`.
- **Entrée** : `situation` (`NoraCarte.situationDe(id, contexte_<id>)` : `id`, `modele`, `aPropos`, `contactsSelection`), `reglages` (`NoraSituationsV2.reglages(id)` ; un champ absent ou invalide reprend `REGLAGES_DEPART` de la situation, ou de son `modele`), `crise` (`currentBesoins`, `currentEtats`, `currentCapacites`, `currentSecurite`), `profil` (`userPrenom`, `userNom`, `profilAccord`, `profilAdaptations`, `carteQuestionAutisteFaite`), `medical` (`infosMedicales`), `contacts` (`contactsUrgence`), `contactsNote` (`carteContactsNote`, v2.28).
- **Sortie** : liste ordonnée de blocs `{ id, titre, lignes }` (plus `replie`, `champs`, `contacts`, `groupes`, `aRelire` selon le bloc). Uniquement des chaînes, jamais de HTML : la page les affiche avec `textContent`. Jamais d'emoji (la carte est lue par l'autre, 4b).
- **Ordre** (4a, décision du 12/12 ; consignes montées avant les choix de la crise par Marine le 20/12, v2.22.3) : titre, respiration, prénom et nom, phrases d'adaptation (sauf Maison et ses copies, seulement si `actif`), risque, À savoir, consignes (+ « éviter les urgences »), À propos de moi, besoins, capacités (une ligne par statut : « ✕ Impossible : Parler, Lire »), je me sens, contacts, infos médicales, crise autistique (si autiste), merci. Un bloc vide n'apparaît pas.
- **Règles de 3c** : respiration ou risque cochés effacent « Cela passe généralement… » et « éviter les urgences » ; la ligne du 15 reste ; « éviter les urgences » jamais dans Secours. La respiration n'est pas répétée dans « Je me sens ». Doublon de Secours retiré seulement pour « Je ne parle pas » et la phrase de départ non modifiée.
- **Mot « autiste »** : version « oui » seulement si `direAutiste` est vrai ET la question a été posée. Sinon, filtre final sur toutes les lignes (`/autis/i`), textes de la personne compris (consignes, anciens textes, éléments perso, champs médicaux) ; un bloc vidé disparaît.
- **Accords** : un élément connu est réaccordé selon le profil (capacités retrouvées par toutes leurs formes) ; un élément perso ou ancien garde son texte.
- **Textes** dans `nora-data.js` : `A_SAVOIR`, `RESPIRATION`, `BLOCS_CARTE`, `CONSIGNE_DOUBLON_PAROLE`, `MEDICAL_CARTE`, `CRISE_AUTISTIQUE` (validé le 19/12/2026 ; `TEXTES_A_RELIRE` vide ; `tests/bascule-textes.spec.js` bloque la bascule si un texte est marqué `aRelire` ou listé).
- **`NoraCarte.message(entree)`** (v2.27) : `{ titre, texte, risque }`, texte de « Envoyer ma carte » et du SMS, construit à partir des blocs de `composer` (donc masquages et accords respectés). Version « neutre » si le mot « autiste » n'est pas permis ; Maison (`connaissent`) garde la phrase de la V1. Sans contacts, infos médicales ni « Peut-être ». `risque` vrai : le bouton l'annonce.
- **`NoraCarte.numeroSur(tel)`** : numéro nettoyé pour `tel:` et `sms:`, ou chaîne vide ; même règle que `urgence.html` (un test compare les deux).
- **`horsQR`** : positions des lignes de `CRISE_AUTISTIQUE` montrées sur la carte mais pas dans le QR (avec elles, 153 carreaux par côté au lieu de 141 sur une carte remplie).
- **Test** : `tests/v2-carte.js` (Node, 82 vérifications sur 33 cartes, chaque carte rejouée avec le réglage « non »).

## Page V2 : Accueil — `index.html` (v2.21.18, en ligne depuis la bascule v2.22, revue en v2.23 et v2.29)

- **Proposition J (v2.23, retours des essais V2, groupe 6 ; décisions dans `audits/accueil-ux.md`).** En-tête : `assets/images/logo.png` tel quel, recadré par le code (`.logo` 96×22 px, `img` absolue, `mix-blend-mode: lighten` efface son fond ; jamais redessiné) et bouton « Menu ». Trois blocs de même forme (`.bloc`) : Ma carte (pêche plein), Communiquer (contour), M'apaiser (contour, en bas). Grilles en `minmax(0, 1fr)`.
- **Menu** : `nav#menu` dans l'en-tête, en `position: absolute` sous le bouton (`aria-expanded`), voile `#voile-menu` dessous. Journal, Statistiques (`stats.html`), trait (`li.apres-trait`), Mes situations (`contextes-liste.html`), Paramètres, À propos. Ouvrir ajoute une entrée d'historique (`{ modal: 'menu' }`) : le geste retour, le voile, Échap et le bouton referment par `history.back()`. Un lien choisi : `history.back()` d'abord, puis `NoraUI.goTo` au `popstate` (l'historique ne garde pas d'entrée « Menu ouvert »). Le point rose de nouveauté (`NoraProfilV2.aDesNouveautes()`) est sur « Menu » (description lue) et sur Paramètres dans le Menu.
- **Ma carte** : situations de 60 à 76 px selon la hauteur de l'écran, même taille avec ou sans bandeau. À partir de 5 situations (classe `trois`) : 3 par ligne, dessin au-dessus du mot ; `auto-fit` passe à 2 par ligne si le texte est trop agrandi, et `ajusterCases()` (classe `deux`, v2.35) dès qu'un mot ne tient plus dans sa case. Les 4 situations de départ (`exterieur`, `travail`, `secours`, `maison`) ont une icône au trait (SVG `currentColor` fabriqué par `createElementNS`, table `DESSINS`) ; une situation créée garde son emoji (`textContent`). « Sans image » (`profilPictos`) : ni icône ni emoji. « Une seule carte » : un grand bouton pêche « Montrer ma carte ».
- **Communiquer** : Répondre (`repondre.html?de=accueil`) et Écrire, chacun avec une petite ligne lue dans `NORA_V2.TEXTES['accueil.repondre-ligne' / 'accueil.ecrire-ligne']` (la page charge `nora-data.js`), reliée par `aria-describedby`. Plus de bouton Phrases prêtes sur l'accueil (elles sont dans Répondre).
- **Textes** : deux tailles, titres des blocs 1,125 rem gras 800, tout le reste 0,9375 rem, petites lignes 0,8125 rem. Le `h1` caché est en `position: absolute` (il ne prend pas d'écart entre les blocs). M'apaiser fait 64 px, 56 px sur un écran court, pour que tout tienne à 130 % avec un bandeau.
- **Fenêtre M'apaiser** : une colonne (présentation de la V1), voile marine à 92 %, croix « Fermer » de 48 px ; seule la liste `#outils-apaiser` défile, le titre et la croix restent visibles.
- **Ouvrir une situation** : écrit `profilActuel`, `criseEnCours`, `crisisStartTime`, vide `currentBesoins/Etats/Capacites`, puis `ma-carte.html?s=<id>`. Si une crise est déjà en cours (v2.32) : même situation → `continuer(id)`, la carte se rouvre avec ses choix (sauf si `criseATraiter`) ; autre situation → fenêtre « Une crise est déjà en cours », « Continuer avec la carte … » en premier (`continuer`, choix et heure de début gardés), puis « L'enregistrer » (entrée de journal « Enregistrement automatique ») ou « L'effacer », qui vident les choix.
- **Crise restée ouverte** (v2.33) : même situation, commencée un autre jour et il y a plus de 6 heures (`jourOublie`) → la fenêtre s'ouvre, titre avec la date. « L'enregistrer » inscrit la durée si `crisisEndTime` existe (même arrondi que le formulaire, vide à partir de 10 h).
- **Bandeau** : visible si `criseEnCours`, phrase centrée, « Reprendre » et « C'est passé » ; `criseATraiter` → « Crise à enregistrer », avec « Reprendre » (efface `criseATraiter` et `crisisEndTime` : la crise continue) et « Enregistrer » (v2.27).
- **Espaces et coins (v2.29)** : variables sur `body` : `--e` (16 px, 12 sur écran court ; entre Menu, Ma carte, Communiquer, et entre M'apaiser et Minuteur), `--i` (marge en haut des blocs), `--c` (12 px sur les côtés, partout), calculées avec `--hv` (`1svh`, ou `1vh`). Coins : 12 px pour tout ce qui se touche, 22 px pour un cadre qui contient des boutons. Menu sans cadre.
- **M'apaiser toujours visible (v2.29)** : `position: sticky` au-dessus du pied (`--pied` : hauteur du pied, tenue à jour par `ResizeObserver`), fond et ombre de la couleur de la page pour masquer ce qui passe dessous. `.vide` absorbe la hauteur en trop. S'il prend avec le pied plus d'un tiers de l'écran : classe `apaiser-libre`, il défile avec la page. Classes `passe-haut` et `passe-bas` : lignes de l'en-tête et du pied, seulement si la page passe dessous. `scroll-padding-bottom` : au clavier, le bouton choisi n'est jamais caché derrière.
- **Mise en page** : hauteurs de boutons en px (≥ 48), textes en rem ; pied de page `position: sticky`. Sous 20 rem : en-tête non collant, une colonne, mots longs coupés.
- **Test** : `tests/v2-accueil.spec.js`.

## Page V2 : Comment m'aider — `comment-m-aider.html` (v2.21.19, en ligne depuis la v2.22)

- **Construite à côté.** Liens : bouton « Comment m'aider » de `ma-carte.html` (visible si `reglages.connaissent === true`), lien de `mon-profil-v2.html` (`?de=profil`, retour « ‹ Mon profil »). Charge `nora-data.js` (`defer`).
- **Textes** : `NORA_V2.COMMENT_AIDER` (rubriques, groupes, noms stables) et `NORA_V2.TEXTES['comment-aider.*']`, lus par `accorder()`. Tout est écrit avec `textContent`.
- **Clé `commentAider`** (objet JSON, catégorie `donnee`, sauvegardée, `valide` : noms `comment-aider.[a-z-]`, textes de 600 caractères au plus). Elle ne contient que les phrases changées ; une phrase vide ou identique au modèle du moment n'est pas gardée.
- **Envoi** : `navigator.share({ title, text })` au clic seulement ; sans partage, message simple.
- **Test** : `tests/v2-comment-aider.spec.js`. Le serveur de test (`serve`) perd la partie `?…` d'une adresse en `.html` : les tests ouvrent `/comment-m-aider?de=profil`.

## Page V2 : Répondre — `repondre.html` (v2.21.17, revue en v2.22.1, fusionnée avec les Phrases prêtes en v2.23)

- **Un seul écran (v2.23).** En-tête des pages V2 : titre « Répondre » et bouton Accueil (`data-nora-go="index.html"`) ; plus de bouton « ‹ Accueil ». « ‹ Ma carte » (`#btn-retour`, `data-nora-back="ma-carte.html"`) n'est montré que si `document.referrer` est `ma-carte` (même site) : sur iPhone, l'appli installée n'a souvent pas de geste retour. Retoucher la même réponse la remet dans le cadre et la redit si le son est allumé. Atteinte depuis le bouton du bas de `ma-carte.html` et depuis l'accueil.
- **Cadre** (`#cadre`) à hauteur fixe (9,5 rem). Consigne (1,45 rem) ou réponse touchée (`#grand-texte`, `role="status"`) ; `ajusterTaille()` baisse la taille de la consigne et du mot seulement s'ils ne tiennent pas (appelée à l'ouverture, au `resize` et à chaque réponse). En haut à droite, « Agrandir » (double flèche, zone de 48 px, visible dès qu'une réponse est montrée) ; en bas à droite, le bouton de son.
- **Consigne** (`#consigne`, un bouton depuis la v2.29) : la toucher la lit à voix haute, même si le son est coupé (décision de Marine, 24/12) ; `#consigne-parle` dit seulement qu'une voix manque.
- **Les 7 réponses** : tableau `REPONSES`, `textContent`, `aria-current="true"` sur la réponse montrée, le focus reste sur le bouton touché.
- **Bouton de son** : un seul réglage, clé `repondreVoix` (bool, `reglage`, sauvegardée ; absente = coupé). Deux boutons `.son` (cadre et plein écran) avec `aria-pressed`, nom « Dire à voix haute », aucun mot visible. Coupé : haut-parleur barré ; allumé : haut-parleur avec ondes, fond `--accent` (la forme change, pas seulement la couleur). Toucher le bouton ne dit rien ; son allumé, chaque réponse ou phrase ouverte est dite une fois. `speechSynthesis` : voix `fr` avec `localService` seulement, `lang` `fr-FR` ; messages si pas de voix française ou pas de synthèse.
- **Phrases prêtes dans la page** : sous les réponses, titre « Phrases prêtes », une ligne par phrase (`.ph`, même fond que les réponses). Lues de `cartesCommunication` (jamais écrites ; clé absente : `PHRASES_DEPART` de `nora-data.js`, par `phrasesPretes()`). « Modifier mes phrases › » ouvre `cartes-communication.html`.
- **Code partagé** (v2.34) : plein écran, bouton de son, lecture et Wake Lock sont dans `nora-plein.js` et `nora-plein.css` (section suivante).
- **Plein écran** (`#plein`, ouvert par `NoraUI.openModal`) : une phrase prête touchée, ou le mot du cadre par « Agrandir ». Bouton de son et « Fermer » ; Échap et le geste retour ferment (entrée d'historique `{ repondre: 'plein' }`) ; le focus revient au bouton touché. `ajusterPlein()` réduit le texte s'il ne tient pas.
- **Aucune autre écriture que `repondreVoix`.** **Wake Lock** comme Ma carte.
- **Test** : `tests/v2-repondre.spec.js`.

## Phrases prêtes — `cartes-communication.html` et `nora-plein.js` (v2.34)

- **Une seule page.** L'adresse `cartes-communication.html` est gardée : les raccourcis déjà installés y mènent. `cartes-com-config.html` renvoie vers elle (`location.replace`).
- **Deux états**, jamais mémorisés : liste à montrer (`.com-card`), puis « Modifier » (`#btnMode`) → `.card-row` avec ses 4 boutons de 48 px, les icônes et les phrases de départ (`#reglages`).
- **`nora-plein.js`** : `NoraPlein.preparer()` (à appeler une fois, au `DOMContentLoaded`) ajoute `#plein` à la page, relie tous les boutons `.son` à la clé `repondreVoix` et garde l'écran allumé. Puis `ouvrir(texte, bouton)`, `dire(texte, sortie, suite)`, `sonAllume()`, `texteDe(phrase)` (sous-texte, sinon titre), `dessinAgrandir()`. Style dans `nora-plein.css` et non dans `nora-common.css` : `.plein` et `.son` ont un autre sens dans d'autres pages.
- **Écriture** : `enregistrer()` renvoie faux si `NoraStore.set` échoue ; rien n'est alors redessiné, et la fenêtre reste ouverte. `place()` retrouve la phrase par son `id` avant d'écrire.
- **Déplacer** : la page défile de la hauteur du déplacement, pour que la flèche reste sous le doigt.
- **Retour** : `goBack(null)` si `document.referrer` est une page de Nora, sinon l'accueil. `history.length` ne suffit pas : une fenêtre ouverte l'augmente.
- **Reprise par le navigateur** (`pageshow` avec `persisted`) : Répondre et Phrases prêtes relisent les phrases et le son.
- **Tests** : `tests/v2-mes-phrases.spec.js`, ancienne adresse dans `tests/bascule.spec.js` et `tests/offline.spec.js`.

## Page V2 : Ma carte — `ma-carte.html` (v2.21.16, en ligne depuis la v2.22)

- **Construite à côté.** Appelle `NoraCarte.composer(entreeCarte())` ; `entreeCarte()` rassemble situation (`NoraCarte.situationDe`), réglages (`NoraSituationsV2.reglages`), crise, profil, médical, contacts. La page ne décide rien de ce qui apparaît.
- **Situation** : `?s=<id>` si elle existe (puis écrite dans `profilActuel` pour que les écrans de choix la suivent), sinon `profilActuel`, sinon Extérieur. Seule écriture de la page. Le serveur de test perd `?s=` sur une adresse en `.html` : les tests écrivent `/ma-carte?s=secours`.
- **Affichage** : `createElement` et `textContent` ; chaque bloc porte `data-bloc`. Retour depuis un écran de choix : redessinée au `pageshow` si la page revient du cache.
- **Haut fixe** (v2.27) : `header#haut` (Fermer, Partager), `--haut-hauteur` mesurée, `.libre` au-dessus d'un quart de l'écran.
- **Bas fixe** : `nav#bas`, `--bas-hauteur` mesurée (resize et `ResizeObserver`) ; au-dessus d'un quart de l'écran il passe en `.libre` (défile avec la page). Ligne de pliage de 24 px dépliée (écart à R4, à noter dans la déclaration d'accessibilité), 44 px repliée. `plierSiTropHaut()` replie « Ajouter à ma carte » si, dépliée, elle dépasse ce quart et que la replier suffit ; recalculé seulement si la largeur ou la taille du texte change, jamais après un appui de la personne, jamais mémorisé (v2.27).
- **Fenêtres** (v2.27) : `ouvrirFenetre(id)` ajoute une entrée d'historique, le geste retour ferme la fenêtre ; `partir(url)` sort d'abord cette entrée, puis navigue au `popstate`. Ouvrir une fenêtre arrête la lecture.
- **Envoyer ma carte** (v2.27) : `navigator.share`, sinon copie du texte. Position demandée seulement à l'appui, 5 s maximum, si `partageAvecPosition` ne vaut pas `false`. `navigator.share` exige un appui récent : s'il refuse après l'attente (`NotAllowedError`), le message reste prêt et un second appui l'envoie. Fenêtre fermée pendant la recherche : rien ne part.
- **Contacts** (v2.27) : `tel:` et `sms:<numéro>?&body=…` (forme `?&` prévue pour iPhone et Android, à confirmer sur de vrais téléphones). Jamais la position dans le SMS.
- **M'apaiser** (v2.27) : écrit `calmSource = 'carte'` ; les 6 outils lisent cette clé pour leur bouton Retour.
- **QR** : `donneesQR()` transforme les blocs en format 1 (`t`, parties `s` y compris l'identité, `k`, `m` seulement si la racine de la situation est Secours, `f`). Tout est coupé aux longueurs de `lire.js`. `lire.js` et `lire.css` ne changent pas ; `lire.js` range lui-même contacts et médical, donc la « crise autistique » passe avant le contact.
- **Voix** : `speechSynthesis`, voix `fr` avec `localService` seulement ; une phrase par énoncé. Depuis v2.22.3, chaque bloc (sauf « merci ») est dans un `div.section` avec un bouton `.lire-partie` (SVG `currentColor` par `createElementNS`, 44 px depuis v2.27, nom « Lire à voix haute : <titre> ») qui lit ce bloc, même replié ; depuis v2.27, les blocs du début (`DEBUT`) partagent un seul bouton, et retoucher un bouton arrête la lecture. « Tout lire » saute les blocs repliés et toujours le bloc `medical`. **Wake Lock** : demandé à l'ouverture, redemandé au retour, relâché au `pagehide`.
- **Fermer** (v2.27) : fenêtre « Non, garder la carte », « Mettre en pause », « C'est passé » (enregistrer maintenant, plus tard, ne pas enregistrer). Sans crise en cours : « Oui, fermer » seulement. L'enregistrement passe par `enregistrement-crise.html?mode=nouveau&retour=index`, seule adresse qui reprend besoins, capacités et états.
- **Durée** : jamais affichée sur la carte (décision de Marine, 24/12).
- **Test** : `tests/v2-carte.spec.js`. Les tests « construite à côté » des écrans de choix autorisent `ma-carte.html`.

## Page V2 : Urgence — `urgence.html` (v2.21.14, en ligne depuis la v2.22)

- **Construite à côté** ; seule `etats-v2.html` y pointe (bouton « Si ça ne passe pas : Urgence »). Ma carte l'ouvre en sens inverse (lien « Ma carte pour les secours ») ; l'accueil la liera à la bascule (test : aucune page actuelle n'y pointe).
- **Lit, n'écrit rien** : `userPrenom`, `userNom`, `userNaissance`, `infosMedicales`, `contactsUrgence`, `profilAdaptations`, `profilPictos`. Le contact choisi parmi plusieurs ne vit que dans la page.
- **Ordre** : normal 18, 15 (+ « Quand appeler le 15 ? »), 17, 112, 114, contact ; SMS en premier (114, contact, puis 18, 15, 17, 112 ; ordre de la v2.35) si `profilAdaptations.actif` est vrai et que `urgenceSms` est vrai ou `parole` vaut `peu` (sans clé `urgenceSms` : `parole` `non` ou `audition` suffisent). `urgenceSms` explicitement faux l'emporte sur `non`.
- **Liens `tel:` et `sms:` des contacts** : fabriqués seulement si le numéro correspond à `+?` puis chiffres, espaces, points, tirets (3 à 20 chiffres) ; le lien ne garde que `+` et les chiffres. Sinon : pas de lien, le numéro est affiché en texte. Les parenthèses sont refusées (« +33 (0)6 » donnerait un faux numéro).
- **Affichage** : la page est fabriquée en `createElement` et `textContent` (aucun `innerHTML`, aucun accès direct au stockage ; un test le vérifie).
- **Bloc du contact** (`li.contact`, `ligneContact()`, v2.35) : « Contact personnel », le nom une seule fois, « Écrire un SMS » à gauche et « Appeler » à droite, sous le pouce (décision de Marine). Le nom est répété en `.nora-sr-only` dans chaque bouton. Dessins cachés avec `nora-sans-image`.
- **Lien du contact** (v2.29) : `lireContacts()` ajoute « (époux) » au nom (`lien`, ou `relation`, ancien nom), donc partout où le contact est écrit ou choisi, comme sur Ma carte.
- **Lien d'accès rapide** « Aller aux numéros d'appel » : premier arrêt au clavier, hors écran jusqu'au focus.
- **Test** : `tests/v2-urgence.spec.js` (ordre selon les adaptations, liens, « Non renseigné », contact choisi, clavier, 375×667, zoom 200 %, axe-core, données piégées).

## Page V2 : Écrire — `ecrire.html` (v2.21.10, en ligne depuis la v2.22)

- **Construite à côté** ; elle sera liée depuis Ma carte et l'accueil au lot 12 / à la bascule. Aucune page actuelle n'y pointe (test).
- **Lit et écrit** : `ecrireTexte` (texte de crise, **stockage de session** par `NoraStore`, `valide` : texte de 5000 signes au plus). Il reste tant que l'appli est ouverte, y compris après un aller-retour vers une autre page, et disparaît à la fermeture. Il n'est pas dans la sauvegarde et un fichier importé ne peut pas le remplir (test dans `verifier-store.js`). Champ vide : la clé est retirée.
- **Affichage** : le texte tapé passe seulement par `value` et `textContent` (champ et vue en grand).
- **Tout effacer** : pas de fenêtre ; le texte est gardé en mémoire de la page pour « Le remettre » (perdu si l'on quitte la page ou retape du texte).
- **Montrer en grand** : un second `<main>` (caché par `hidden`) remplace la saisie ; aucune fermeture par toucher ou Échap, seulement « Retour au texte » ou le geste retour (entrée d'historique `{ ecrire: 'grand' }`, v2.29). Texte centré en hauteur ; `ajusterGrand()` met la classe `court` (centré en largeur) jusqu'à 4 lignes.
- **Voix** : `speechSynthesis`, voix donnée par `nora-voix.js` (choix de Paramètres, sinon automatique ; toujours `localService` et française). Aucune voix en ligne n'est jamais utilisée : le texte écrit ne doit pas quitter le téléphone. Sans voix locale française, ou sans synthèse, une phrase (`#sans-voix`) remplace le bouton (v2.30). Pause / Reprendre par `pause()` / `resume()` (pas toujours fiable selon les téléphones : à essayer sur un vrai téléphone). La lecture s'arrête en quittant la page.
- **En-tête** : il défile avec la page s'il dépasse un quart de l'écran (R9).
- **Test** : `tests/v2-ecrire.spec.js` (fausse synthèse vocale injectée).

## Pages V2 : première prise en main et Mon profil — `tutoriel.html`, `mon-profil.html` (v2.21.9, en ligne depuis la v2.22)

- **Construites à côté** ; elles remplaceront `tutoriel.html` et `mon-profil.html` à la bascule (lot 16), avec la redirection d'`index.html`. Aucune page actuelle n'y pointe (test).
- **Code commun** : `nora-profil-v2.js` (`window.NoraProfilV2`) : textes des choix (accord, images, parole), groupes de boutons radio (`role="radio"`, `tabindex` mobile, flèches en boucle), liste d'adaptations (Vue, Parole, Audition, Urgence ; « Urgence : le SMS en premier » cochée d'office avec « Je ne parle pas » ou l'audition, annoncée), contrôle de la date. Tout est posé avec `textContent`.
- **Prise en main** : 3 écrans dans une page. Chaque écran est écrit au moment de « Continuer » ; « Passer » n'écrit que `onboardingSkipped` (pas si `onboardingDone` existe déjà) ; la fin écrit `profilPictos`, `profilAdaptations`, `onboardingDone` et enlève `onboardingSkipped`. Sans choix d'accord, rien n'est écrit (absent = sans accord) et `profilAccordDemande` reste absent.
- **Mon profil** : chaque champ est gardé dès qu'on le quitte, chaque choix dès qu'on le touche. Si `profilAccordDemande` est absent, une note s'affiche une fois et la clé passe à vrai à l'ouverture. Sur « Non », `profilAdaptations.actif` passe à faux, les cases restent.
- **`userNaissance`** : `NoraStore.set` ne contrôle pas les valeurs ; la page vérifie la date avec la même règle que le `valide` du registre (`naissanceValide`).
- **Depuis v2.22.4 (retours des essais, groupe 5)** — remplace les points ci-dessus là où ils diffèrent :
  - Textes dans `NORA_V2.TEXTES` (`profil.*`, `tutoriel.*`) : les deux pages chargent `nora-data.js` et posent les éléments `data-texte` avec `NoraProfilV2.poserTextes()` (`textContent`). L'exemple d'accord est un texte accordé (`profil.accord-exemple`).
  - Accord : `radios(..., segment = true)` dessine un sélecteur sur une ligne (`.pv2-segment` / `.pv2-seg`, `nora-common.css`). Tutoriel : rien de coché sauf si `profilAccord` existe ; « Continuer » sans choix reste sur l'écran (accord obligatoire, « Passer » toujours possible).
  - Illustrations : `apercuPictos()` construit un seul exemple « Ex : » (`aria-hidden`), la classe `pv2-apercu--sans` cache les emojis.
  - Tutoriel : un pied de page `position: sticky` porte « ‹ Retour » et « Continuer › » ; glissement horizontal de plus de 60 px (et 1,5 fois plus large que haut) = mêmes fonctions `suite()` / `retour()`, champs de saisie exclus.
  - Points roses (`nouveautes()`, `aDesNouveautes()`, `marquerNouveau()`) : une question compte comme répondue dès que sa clé existe (`profilAccord`, `profilPictos`, `profilAdaptations`) ; toucher un choix, même déjà coché, écrit la clé. Aucune nouvelle clé. Accueil : le bouton garde son `aria-label` « Paramètres » (l'icône de `nora-common.css` en dépend), « nouveau » passe par `aria-describedby`. Mon profil n'affiche plus de note et n'écrit plus `profilAccordDemande` (encore écrite par `ecrireAccord`).
- **Test** : `tests/v2-profil.spec.js`.

---

## Animations Lottie

Certaines pages utilisent des animations Lottie (format JSON + webm de fallback) :
- `Glitter-Star` — effet paillettes dans Harmonie visuelle
- `Space-Man` — illustration de chargement
- `Search-Empty404` / `SearchEmpty404` — page 404 et états vides
- `Sunrise - Breathe in Breathe out` — animation de cohérence cardiaque

> Note : les noms de fichiers JSON et webm sont légèrement inconsistants (`Search-Empty404.webm` vs `SearchEmpty404.json`). Ne pas renommer sans vérifier toutes les références.

---

## Sécurité — données de l'utilisatrice (v2.16.3)

**Objectif :** rien de ce que l'utilisatrice écrit (noms, textes, fichier de sauvegarde, lien de playlist) ne doit pouvoir s'exécuter comme du code. Détail du chantier : revue de décembre 2026 (dossier `audits/`, non publié).

### Affichage
- Tout texte venant du stockage est inséré avec `textContent`, ou avec `escapeHtml()` s'il passe par `innerHTML` (y compris les emojis, identifiants et valeurs d'attributs `data-…`).
- `escapeHtml` est défini dans `nora-data.js`, et aussi rendu disponible partout par `nora-ui.js` (chargé dans le `<head>`). Les pages migrées au socle n'en ont plus de copie locale (`verifier-page.js --migree` le contrôle).
- **`escapeHtml` :** depuis la v2.20.2, elle vient uniquement de `nora-ui.js`, chargé sans `defer` dans le `<head>` ; elle existe donc pour tout script de la page, même si `nora-data.js` est en `defer` (l'ancien piège du `defer` n'existe plus).
- Jamais de donnée collée dans un attribut `on…="…"` : mettre la donnée dans un attribut `data-…` échappé, puis brancher l'événement avec `addEventListener` (cas des curseurs de déclencheurs dans `index.html` et `journal.html`).

### Import de sauvegarde
- `parametres.html` et le premier écran de `tutoriel.html` (bouton « Restaurer une sauvegarde », v2.20) → `NoraStore.importBackup(fichier)`. Tout est vérifié avant la moindre écriture. Un fichier qui n'est pas une sauvegarde Nora (mauvais format, JSON illisible, version trop récente) est refusé en entier ; en cas de stockage plein, retour à l'état d'avant.
- **Fichier sans donnée de Nora** (v2.32) : `importBackup` renvoie `aucune-donnee` sans rien écrire. Un ancien fichier doit contenir `journalCrises` ou `infosMedicales` (toujours présents de 1.0 à 2.9) ; `version` seul ne suffit plus. Il faut aussi au moins une donnée ou un réglage utile (`porteDonnee`) : l'avancement du tutoriel, les valeurs vides et les situations de départ inchangées ne comptent pas. `NoraStore.checkBackup(fichier)` fait le même contrôle dès le choix du fichier.
- **Éléments illisibles d'une liste** (v2.32) : retirés un par un (`trierListe`, `lireCrise`), le reste est gardé tel quel ; la clé est dans `partielles`, et `messagesRefus(refusees, partielles)` dit où.
- **Donnée abîmée mise de côté** (décision de Marine du 12 décembre 2026, v2.20 ; remplace pour ce cas le « tout ou rien » de la décision D12) : une donnée connue mais invalide (forme fausse, booléen ou volume impossible, `lienPlaylist` qui ne commence pas par `https://`) n'est pas écrite, et tout le reste est restauré. `importBackup` la liste dans `refusees` ; `NoraStore.messagesRefus(refusees)` donne une phrase simple par donnée, sans nom technique et sans doublon (« Le lien de ta playlist n'a pas pu être repris (il doit commencer par https://). »). Les deux pages l'affichent dans la fenêtre de message (`NoraUI.alert`, une ligne par donnée grâce à `white-space: pre-line` sur `.nora-modal-text`) et ne continuent (rechargement, accueil) qu'à sa fermeture. Comme l'import remplace tout (D11), la valeur que l'appareil avait pour cette clé disparaît aussi.
- **Textes gardés tels quels** (v2.20) : le retrait des balises (`stripTags`) ne s'applique plus qu'aux anciennes sauvegardes (format à plat). Au nouveau format, un texte revient exactement comme il est parti (« Pouls < 60 ou > 120 : appeler le 15 » perdait ses signes à chaque restauration). Rien ne peut s'exécuter, car l'affichage passe par `textContent` ou `escapeHtml`.
- **Sauvegarde notée** (v2.33) : `lastExportDate` n'est écrit que si la personne répond « Oui, je l'ai » (`demanderFichier`, `parametres.html`) ; une page web ne sait pas si un téléchargement est arrivé.
- Un import réussi écrit `lastExportDate` (date de maintenant) : les données existent dans un fichier, le rappel de l'accueil ne doit pas dire « pas encore de sauvegarde » (v2.20).
- Règles ajoutées au registre : `lienPlaylist` doit commencer par `https://` ; les clés de la famille `contexte_…` n'acceptent que lettres, chiffres, `_` et `-` après le préfixe ; celles de `mixer_…` acceptent en plus lettres accentuées, espaces et apostrophes, car elles portent le nom du son (v2.18.10) ; une clé hors règle est ignorée.
- `importBackup` efface les clés sauvegardables avant d'écrire. Les anciennes sauvegardes ne contiennent pas `onboardingDone` : `parametres.html` conserve donc les repères du tutoriel et de la carte (`ETATS_A_GARDER`) quand le fichier ne les fournit pas, sinon l'import renverrait vers le tutoriel.
- L'import contrôle la forme (liste, objet, lien), pas le contenu des textes libres : la protection principale reste l'affichage échappé.

### Liens
`playlist.html` n'enregistre et n'ouvre que des liens `https://`, avec `noopener`.

### CSP (Content Security Policy)
Balise `<meta http-equiv="Content-Security-Policy">` placée juste après `<meta charset>` (avant tout script) dans chaque page :
```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'
```
- GitHub Pages ne permet pas d'en-têtes HTTP : la balise `<meta>` est le seul moyen.
- Ce qu'elle bloque : l'envoi de données vers un autre serveur (requêtes, images), les scripts extérieurs, les plugins, le détournement des adresses (`<base>`).
- Ce qu'elle ne bloque pas : un code injecté dans la page (`'unsafe-inline'` est nécessaire tant que les scripts et quelques `oninput` sont écrits dans les pages), ni une fuite par changement d'adresse (`location`, `window.open`).
- `lire.html` (page de lecture du QR code) a une CSP stricte, sans `'unsafe-inline'` : `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'`. C'est le premier pas de la réflexion « CSP stricte ».
- `preview-logo.html` (page de travail, polices Google) n'a pas de CSP.

### Test automatique
`tests/securite.spec.js` charge des données piégées (« Bob <ami> », « a < b & c », balise image piégée, guillemets, apostrophes) et vérifie sur chaque page : rien ne s'exécute, rien n'est bloqué par la CSP, les textes s'affichent tels quels, aucune erreur JavaScript. Il teste aussi la playlist et l'import piégé.
- Lancement : `npx playwright test tests/securite.spec.js` (utilise le Google Chrome installé, aucun téléchargement).
- Le serveur de test (`serve`) raccourcit les adresses en retirant `.html` et perd alors les paramètres : écrire les adresses à paramètres sans `.html` dans le test.

### Pour toute nouvelle page
1. Afficher les données avec `textContent` ou `escapeHtml` ; aucune donnée dans un `on…="…"`.
2. Copier la balise CSP d'une autre page, juste après `<meta charset>`.
3. Déclarer toute nouvelle clé de stockage dans le registre de `nora-store.js`.
4. Ajouter la page à `PAGES` dans `tests/securite.spec.js` (avec les textes piégés qu'elle doit afficher) et lancer le test.

---

## GitHub Pages — considérations de déploiement

L'app est servie depuis `https://optimiz8.github.io/Nora-2/` (sous-répertoire, pas la racine).
Le `manifest.webmanifest` et `sw.js` utilisent des chemins relatifs (`./`) pour fonctionner quel que soit le chemin de base — pas de configuration spécifique nécessaire.

Logo et icônes (v2.21.2) : `logo.svg` est fait de tracés (lettres vectorisées), sans police ni ressource extérieure, donc compatible avec la CSP et hors ligne. Dans le manifeste, l'icône `maskable` est `favicone.png` (le « n » seul), dont le dessin tient dans le cercle central qu'Android garde (80 %). `logo.png` (mot entier) reste l'`apple-touch-icon` et l'image du tutoriel.

Push sur `main` → déploiement automatique GitHub Pages.

---

## Docs de support — synchronisation avec git

### Le problème
Claude Code n'a pas de mémoire entre deux sessions. À chaque nouvelle conversation, il repart de zéro et ne sait pas si des commits ont eu lieu depuis la dernière fois qu'on a travaillé ensemble.

### La solution : marqueur de version dans chaque doc

Chaque doc de support contient une ligne de ce type :
```
> Dernière mise à jour : mars 2026 — couvre jusqu'à v2.12.2
```

Ce marqueur indique jusqu'à quel commit le doc a été mis à jour.

### Ce que Claude fait en début de session

1. Il lit le marqueur dans les docs de support
2. Il lance `git log --oneline -10` pour voir les commits récents
3. Il compare : est-ce que le commit référencé dans le marqueur est le plus récent, ou y a-t-il des commits plus récents ?
4. Si oui → il propose de mettre les docs à jour (en début ou fin de session)

### Ce que Marine n'a pas à faire

Rien. Elle commit et push depuis VS Code comme d'habitude. Claude détecte automatiquement le décalage et propose la mise à jour.

### Convention de mise à jour en fin de session

L'ordre de mise à jour des docs avant un commit :
1. `a-propos.html` — numéro de version
2. `CHANGELOG.md` — entrée pour la nouvelle version
3. `ROADMAP.md` — si une fonctionnalité est livrée ou planifiée
4. `ARCHITECTURE.md` — si un choix technique a été fait
5. `PRODUCT-OVERVIEW.md` — si une fonctionnalité majeure a été ajoutée

Après la mise à jour, le marqueur `couvre jusqu'au commit X` est mis à jour avec le nouveau hash de commit (récupéré via `git log --oneline -1` après le commit).
