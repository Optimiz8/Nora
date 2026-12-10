(function () {
  // Moment sûr = page d'accueil ET aucune crise en cours.
  // Jamais de mise à jour ni de question du navigateur ailleurs : en pleine crise,
  // toutes les pages doivent rester de la même version.
  function isSafeMoment() {
    var onHome = /\/(index\.html)?$/.test(location.pathname);
    var inCrisis = false;
    try { inCrisis = localStorage.getItem('criseEnCours') === 'true'; } catch (e) {}
    return onHome && !inCrisis;
  }

  // Demande au navigateur de ne pas effacer les données de Nora quand il fait
  // de la place. En silence : rien n'est affiché, quelle que soit la réponse.
  function askPersistentStorage() {
    if (!navigator.storage || !navigator.storage.persist) return;
    navigator.storage.persisted().then(function (already) {
      if (!already) return navigator.storage.persist();
    }).catch(function (err) {
      console.warn('Nora : demande de stockage persistant impossible', err);
    });
  }

  if (isSafeMoment()) askPersistentStorage();

  if (!('serviceWorker' in navigator)) return;

  var updateRequested = false;

  // Une nouvelle version attend : on l'active seulement à l'ouverture de l'accueil
  // hors crise (jamais au milieu d'une visite), puis on recharge une seule fois.
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!updateRequested) return; // première installation : pas de rechargement
    updateRequested = false;
    location.reload();
  });

  // Garde-fou : au plus un rechargement pour mise à jour d'affilée. La page rechargée
  // n'en déclenche pas d'autre ; la suivante ouverture de l'accueil le pourra.
  var justReloaded = false;
  try {
    justReloaded = sessionStorage.getItem('noraMajRechargee') === '1';
    sessionStorage.removeItem('noraMajRechargee');
  } catch (e) {}

  navigator.serviceWorker.register('./sw.js').then(function (reg) {
    if (reg.waiting && navigator.serviceWorker.controller && isSafeMoment() && !justReloaded) {
      updateRequested = true;
      try { sessionStorage.setItem('noraMajRechargee', '1'); } catch (e) {}
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }

    // Une fois le SW prêt, pré-cacher les sons utilisés dans les préréglages enregistrés
    navigator.serviceWorker.ready.then(function (readyReg) {
      if (!readyReg.active) return;

      var presets = [];
      try { presets = JSON.parse(localStorage.getItem('mixerPresets') || '[]'); } catch (e) {}
      var soundNames = new Set();

      presets.forEach(function (preset) {
        Object.entries(preset.volumes || {}).forEach(function (entry) {
          if (entry[1] > 0) soundNames.add(entry[0]);
        });
      });

      if (soundNames.size > 0) {
        var urls = Array.from(soundNames).map(function (name) { return './assets/audio/' + name + '.mp3'; });
        readyReg.active.postMessage({ type: 'CACHE_AUDIO', urls: urls });
      }
    });
  }).catch(function (err) {
    console.error('Nora : Service Worker non enregistré, pas de mode hors ligne', err);
  });
})();
