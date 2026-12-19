const CACHE_VERSION = 'nora-v2.21.19';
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
  './besoins-v2.html',
  './etats-v2.html',
  './capacites-v2.html',
  './prise-en-main-v2.html',
  './mon-profil-v2.html',
  './contextes-liste-v2.html',
  './contexte-detail-v2.html',
  './ecrire.html',
  './urgence.html',
  './ma-carte.html',
  './repondre.html',
  './comment-m-aider.html',
  './index-v2.html',
  './capacites.html',
  './carte.html',
  './carte-config.html',
  './cartes-com-config.html',
  './cartes-communication.html',
  './cliqueur.html',
  './coherence.html',
  './confidentialite.html',
  './conseils.html',
  './contacts-urgence.html',
  './contexte-commun.html',
  './contexte-detail.html',
  './contextes-liste.html',
  './enregistrement-crise.html',
  './etats.html',
  './faq.html',
  './fidgets.html',
  './harmonie-visuelle.html',
  './infos-medicales.html',
  './journal.html',
  './mon-profil.html',
  './parametres.html',
  './playlist.html',
  './Pop-it.html',
  './profil-crise.html',
  './recap.html',
  './recap-exemple.html',
  './Slider.html',
  './sons.html',
  './stats.html',
  './stats-approfondie.html',
  './timer.html',
  './tutoriel.html',
  './404.html',
  // CSS, JS partagés & manifest
  './nora-common.css',
  './lire.css',
  './lire.js',
  './nora-qr.js',
  './nora-carte.js',
  './nora-data.js',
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

/* ---------- MESSAGES ---------- */
self.addEventListener('message', event => {
  // Mise à jour demandée par sw-register.js (accueil, aucune crise en cours)
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  // Cache à la demande pour les sons de préréglages
  if (event.data?.type === 'CACHE_AUDIO') {
    const urls = event.data.urls || [];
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
