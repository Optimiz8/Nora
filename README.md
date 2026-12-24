# Nora

**Application web d'aide à la communication et à la régulation en situation de surcharge ou de crise autistique.**

Créée par Marine, personne autiste SDI — pour les moments où les mots ne viennent plus.

---

## À quoi ça sert ?

Quand on est en pleine surcharge sensorielle ou en crise autistique, parler devient difficile ou impossible. Nora permet de :

- **Montrer Ma carte** plutôt que de parler : besoins, ressenti, capacités du moment, consignes et contacts, à montrer, à partager en QR code ou à envoyer par message
- **Choisir une situation** (Extérieur, Travail, Secours, Maison, ou les siennes), chacune avec sa propre carte
- **Communiquer** : répondre oui ou non, montrer une phrase prête, écrire un texte pour le montrer en grand ou le faire lire à voix haute
- **Trouver de l'aide vite** : la page Urgence réunit les numéros, le SMS au 114 et ses contacts
- **S'apaiser** : sons, respiration, fidgets, harmonie visuelle, conseils, minuteur visuel
- **Enregistrer et comprendre ses crises** dans un journal personnel, avec des statistiques et un profil de crise

---

## Accès

🌐 **[Ouvrir l'application](https://optimiz8.github.io/Nora-2/)**

L'app est installable sur Android et iOS via le navigateur (option "Ajouter à l'écran d'accueil").

---

## Stack technique

- **Langages** : HTML5, CSS3, JavaScript vanilla
- **Architecture** : une page = un fichier HTML autonome, aucun framework, aucun outil de construction
- **Données** : localStorage, 100 % sur l'appareil, aucun serveur
- **PWA** : manifest.webmanifest, Service Worker, installable
- **Tests** : Playwright (dossier `tests/`)
- **Hébergement** : GitHub Pages (statique, gratuit)
- **Dépendances** : aucune bibliothèque externe chargée depuis Internet. Une seule brique open source copiée dans le projet : « QR Code generator library » de Project Nayuki (v1.8.0, licence MIT), dans `assets/js/qrcodegen.js`

---

## Fonctionnement hors ligne

Dès la première ouverture, un **Service Worker** met en cache toutes les pages, le CSS et les images. Les sons sont mis en cache en arrière-plan au chargement de la page Sons. L'app fonctionne ensuite entièrement sans connexion internet.

---

## Confidentialité

Toutes les données sont stockées **localement sur ton appareil**.
Rien n'est envoyé vers un serveur. Aucun compte, aucune inscription. Une carte ou une sauvegarde ne sort du téléphone que si la personne choisit elle-même de l'envoyer.

---

## Roadmap

Voir [ROADMAP.md](ROADMAP.md) pour le détail des fonctionnalités prévues.

## Historique des versions

Voir [CHANGELOG.md](CHANGELOG.md).

---

## Statut du projet

- **V1** (mars 2026) : publiée, remplacée le 20 décembre 2026
- **V2** : en ligne depuis le 20 décembre 2026 (v2.22), dernière version dans [CHANGELOG.md](CHANGELOG.md)
- **En cours** : essais par sa créatrice sur téléphone, puis tests alpha avec un petit groupe
- **V3** : idées notées, rien d'engagé
