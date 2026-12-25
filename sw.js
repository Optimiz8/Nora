const CACHE_VERSION = 'nora-v2.34';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const AUDIO_CACHE  = 'nora-audio-stable'; // Indépendant de la version — survit aux mises à jour

/* ---------- LISTE DES RESSOURCES STATIQUES À PRÉ-CACHER ---------- */
const STATIC_ASSETS = [
  // Pages HTML
  './',
  './index.html',
  './lire.html',
  './a-propos.html',
  './besoins.html',
  './etats.html',
  './capacites.html',
  './ma-carte.html',
  './repondre.html',
  './ecrire.html',
  './urgence.html',
  './comment-m-aider.html',
  './tutoriel.html',
  './mon-profil.html',
  './contextes-liste.html',
  './contexte-detail.html',
  './cartes-communication.html',
  './cliqueur.html',
  './coherence.html',
  './confidentialite.html',
  './conseils.html',
  './contacts-urgence.html',
  './enregistrement-crise.html',
  './faq.html',
  './fidgets.html',
  './harmonie-visuelle.html',
  './infos-medicales.html',
  './journal.html',
  './parametres.html',
  './playlist.html',
  './Pop-it.html',
  './profil-crise.html',
  './Slider.html',
  './sons.html',
  './stats.html',
  './stats-approfondie.html',
  './timer.html',
  './404.html',
  // Anciennes pages V1 qui renvoient vers la V2 (gardées pour un vieux raccourci, retirées au lot 17)
  './carte.html',
  './carte-config.html',
  './contexte-commun.html',
  './recap.html',
  './recap-exemple.html',
  // Ancienne page « Gérer mes phrases » (v2.34) : renvoie vers Phrases prêtes
  './cartes-com-config.html',
  // CSS, JS partagés & manifest
  './nora-common.css',
  './lire.css',
  './nora-plein.css',
  './lire.js',
  './nora-qr.js',
  './nora-ajouts.js',
  './nora-carte.js',
  './nora-voix.js',
  './nora-plein.js',
  './nora-data.js',
  './nora-exemple.js',
  './nora-profil-v2.js',
  './nora-situations-v2.js',
  './nora-scroll.js',
  './nora-store.js',
  './nora-ui.js',
  './sw-register.js',
  './manifest.webmanifest',
  './assets/js/qrcodegen.js',
  // Images
  './assets/images/logo.png',
  './assets/images/favicone.png',
  './assets/images/favicon-32.png',
  './assets/images/icon-180.png',
  './assets/images/icon-192.png',
  './assets/images/shortcut-cartes.svg',
  './assets/images/shortcut-cartes.png',
  './assets/images/shortcut-coherence.svg',
  './assets/images/shortcut-coherence.png',
  './assets/images/shortcut-timer.svg',
  './assets/images/shortcut-timer.png',
  './assets/images/shortcut-urgence.svg',
  './assets/images/shortcut-urgence.png',
  './assets/images/ruisseau.jpg',
  './assets/images/underwater.jpg',
  "./assets/images/arriv\u00e9e au refuge.jpg",
  './assets/images/chant des oiseaux.jpg',
  './assets/images/chant des grillons.jpg',
  './assets/images/chanter sous la pluie.jpg',
  './assets/images/chant nocturne.jpg',
  './assets/images/chant des baleines.jpg',
  './assets/images/bruits de bouche.jpg',
  './assets/images/doux ronronnements.jpg',
  './assets/images/gouttes du ciel.jpg',
  "./assets/images/\u00e9crire son histoire.jpg",
  './assets/images/feu de chemin\u00e9e.jpg',
  "./assets/images/l'appel lointain.jpg",
  "./assets/images/nuit d'\u00e9t\u00e9.jpg",
  "./assets/images/libre comme l'air.jpg",
  "./assets/images/l'appel de la for\u00eat.jpg",
  './assets/images/mar\u00e9e basse.jpg',
  './assets/images/orage.jpg',
  './assets/images/paisibles flottements.jpg',
  './assets/images/relaxation l\u00e9g\u00e8re.jpg',
  './assets/images/pluie sur la fen\u00eatre.jpg',
  './assets/images/promenade en bord de mer.jpg',
  './assets/images/balade au bord du ruisseau.jpg',
  './assets/images/train.jpg',
  './assets/images/sur le rivage.jpg',
  './assets/images/voyage interieur.jpg',
  './assets/images/vers les \u00e9toiles.jpg',
  './assets/images/pluie.jpg',
  // Animations Lottie / vidéos
  './assets/Glitter-Star.json',
  './assets/Glitter-Star.webm',
  './assets/SearchEmpty404.json',
  './assets/Search-Empty404.webm',
  './assets/Space-Man.json',
  './assets/Space-Man.webm',
  './assets/Sunrise-Breathe in Breathe out.json',
  './assets/Sunrise - Breathe in Breathe out.webm',
];

/* ---------- INSTALLATION : pré-cache complet ou rien ---------- */
// cache: 'reload' contourne le cache HTTP du navigateur : la nouvelle version
// ne peut pas être remplie avec des fichiers de l'ancienne.
// addAll échoue si un seul fichier manque : l'installation échoue alors,
// l'erreur apparaît dans la console, et l'ancienne version complète reste en place.
// Pas de skipWaiting() ici : une nouvelle version attend (voir sw-register.js).
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(cache =>
      cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })))
    )
  );
});

/* ---------- ACTIVATION : nettoyage des anciens caches ---------- */
// L'activation n'arrive que dans deux cas : première installation (aucune
// ancienne version), ou mise à jour demandée par sw-register.js depuis
// l'accueil hors crise, ou toutes les fenêtres de Nora fermées.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k !== STATIC_CACHE && k !== AUDIO_CACHE)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* ---------- FETCH : stratégie par type de ressource ---------- */
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Ignorer les requêtes externes (playlist, CDN…)
  if (url.origin !== self.location.origin) return;

  // Audio : cache-first dans le cache qui survit aux mises à jour
  if (url.pathname.includes('/assets/audio/')) {
    event.respondWith(cacheFirst(event.request, AUDIO_CACHE));
    return;
  }

  event.respondWith(fromVersionCache(event.request));
});

/* ---------- STRATÉGIES DE CACHE ---------- */

// Fichiers de la version : toujours ceux du cache de cette version.
// Les pages sont cherchées sans tenir compte de « ?… » (ignoreSearch) :
// enregistrement-crise.html?mode=nouveau s'ouvre hors ligne.
// Un fichier absent du cache (ex. vignette ajoutée plus tard) vient du réseau
// et il est gardé pour la prochaine fois.
async function fromVersionCache(request) {
  const cache = await caches.open(STATIC_CACHE);
  const isPage = request.mode === 'navigate' || request.destination === 'document';
  const cached = await cache.match(request, { ignoreSearch: isPage });
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok && !isPage) cache.put(request, response.clone());
    return response;
  } catch (e) {
    if (isPage) {
      const notFound = await cache.match('./404.html');
      if (notFound) return notFound;
    }
    return Response.error();
  }
}

// Retourne le cache si dispo, sinon va chercher sur le réseau
async function cacheFirst(request, cacheName) {
  const cache  = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request).catch(() => null);
  if (response && response.ok) cache.put(request, response.clone());
  return response || Response.error();
}

// Seulement un fichier .opus ou .mp3 du dossier des sons de Nora (sons.html choisit selon le navigateur),
// sans « ?… » ni « #… » : la CSP des pages ne s'applique pas ici, une autre adresse pourrait servir à envoyer des données dehors.
function estSonDeNora(adresse) {
  if (typeof adresse !== 'string') return false;
  try {
    const url = new URL(adresse, self.location.href);
    const dossier = new URL('./assets/audio/', self.location.href);
    return url.origin === dossier.origin && url.pathname.startsWith(dossier.pathname) &&
      /\.(opus|mp3)$/.test(url.pathname) && !url.search && !url.hash;
  } catch (e) {
    return false;
  }
}

/* ---------- COPIE HORS LIGNE REFAITE À NEUF (Paramètres → Réinitialiser) ---------- */
// La copie neuve est d'abord téléchargée en entier à côté. Si un seul fichier manque (wifi sans
// internet…), l'ancienne reste en place : Nora doit toujours pouvoir s'ouvrir, page Urgence comprise.
async function refaireCopie() {
  const nomNeuf = `${STATIC_CACHE}-neuve`;
  try {
    await caches.delete(nomNeuf);
    const neuve = await caches.open(nomNeuf);
    await neuve.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })));
    const copie = await caches.open(STATIC_CACHE);
    const gardes = new Set();
    for (const requete of await neuve.keys()) {
      await copie.put(requete, await neuve.match(requete));
      gardes.add(requete.url);
    }
    for (const requete of await copie.keys()) {
      if (!gardes.has(requete.url)) await copie.delete(requete);
    }
  } catch (e) {
    console.warn('Nora : copie hors ligne non refaite, l\'ancienne est gardée', e);
  }
  await caches.delete(nomNeuf);
}

/* ---------- MESSAGES ---------- */
self.addEventListener('message', event => {
  // Mise à jour demandée par sw-register.js (accueil, aucune crise en cours)
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (event.data?.type === 'REFAIRE_COPIE') {
    event.waitUntil(refaireCopie());
    return;
  }

  // Cache à la demande pour les sons de préréglages
  if (event.data?.type === 'CACHE_AUDIO') {
    const urls = Array.isArray(event.data.urls) ? event.data.urls.filter(estSonDeNora) : [];
    event.waitUntil(
      caches.open(AUDIO_CACHE).then(cache => Promise.all(
        urls.map(url =>
          fetch(url)
            .then(r => { if (r.ok) return cache.put(url, r); })
            .catch(err => console.warn('Nora : son non mis en cache', url, err))
        )
      ))
    );
  }
});
