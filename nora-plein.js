/**
 * NORA-PLEIN.JS
 * Une phrase en plein écran, le bouton de son et la lecture à voix haute : les mêmes pour Répondre et Phrases prêtes.
 * À charger dans le <head>, après nora-ui.js et nora-voix.js, avec nora-plein.css. N'écrit que la clé repondreVoix.
 * La page appelle NoraPlein.preparer() une fois son contenu prêt.
 */
(function (global) {
'use strict';

function preparer() {
  document.body.insertAdjacentHTML('beforeend', PLEIN);
  var plein = document.getElementById('plein');
  var pleinTexte = document.getElementById('plein-texte');
  var pleinParle = document.getElementById('plein-parle');

  /* ---------- Voix : voix du téléphone seulement, jamais rien de lu sans appui sur une réponse ou une phrase (R11) ---------- */
  var synth = NoraVoix.synthese();
  function dire(texte, sortie, suite) {
    if (!synth) { sortie.textContent = 'Ce téléphone ne sait pas lire à voix haute.'; if (suite) suite(); return; }
    NoraVoix.pretes(function () {
      var v = NoraVoix.voix();
      if (!v) { sortie.textContent = "Ce téléphone n'a pas de voix française : rien n'est lu."; if (suite) suite(); return; }
      var u = NoraVoix.regler(new SpeechSynthesisUtterance(texte), v);
      try { synth.cancel(); synth.speak(u); } catch (e) { sortie.textContent = "Ce téléphone n'a pas pu lire à voix haute."; return; }
      sortie.textContent = suite ? '' : 'Dit à voix haute.';   // consigne : pas de message, le cadre garde sa taille
      if (suite) suite();
    });
  }
  function taireVoix() { if (synth) { try { synth.cancel(); } catch (e) { /* rien à faire */ } } }

  /* ---------- Bouton de son : un seul réglage, gardé d'une fois sur l'autre (clé repondreVoix), coupé au départ ---------- */
  var voix = NoraStore.get('repondreVoix', false) === true;
  function montrerSon() {
    document.querySelectorAll('.son').forEach(function (b) { b.setAttribute('aria-pressed', String(voix)); });
  }
  montrerSon();
  document.querySelectorAll('.son').forEach(function (b) {
    b.addEventListener('click', function () {
      voix = !voix;
      NoraStore.set('repondreVoix', voix);
      if (!voix) taireVoix();
      montrerSon();
    });
  });

  function ajusterPlein() {
    pleinTexte.style.fontSize = '';
    if (!plein.classList.contains('visible')) return;
    var taille = parseFloat(getComputedStyle(pleinTexte).fontSize);
    while (taille > 18 && (pleinTexte.scrollHeight > pleinTexte.clientHeight + 1 || pleinTexte.scrollWidth > pleinTexte.clientWidth + 1)) {
      taille -= 2;
      pleinTexte.style.fontSize = taille + 'px';
    }
  }
  window.addEventListener('resize', ajusterPlein);

  /* ---------- Plein écran : une phrase prête, ou le mot du cadre (« Agrandir ») ; Fermer, Échap ou le geste retour ---------- */
  var retourFocus = null;
  function ouvrirPlein(texte, depuis) {
    retourFocus = depuis || null;
    pleinTexte.textContent = texte;
    pleinTexte.classList.toggle('court', texte.length <= 25);
    pleinParle.textContent = '';
    history.pushState({ repondre: 'plein' }, '');
    NoraUI.openModal(plein, {
      initialFocus: document.getElementById('plein-fermer'),
      onClose: function (raison) {
        taireVoix();
        if (raison !== 'popstate' && history.state && history.state.repondre === 'plein') history.back();
        if (retourFocus && document.contains(retourFocus)) retourFocus.focus();
      }
    });
    ajusterPlein();
    if (voix) dire(texte, pleinParle);
  }
  document.getElementById('plein-fermer').addEventListener('click', function () { NoraUI.closeModal(plein); });
  window.addEventListener('popstate', function () {
    if (NoraUI.isOpen(plein)) NoraUI.closeModal(plein, 'popstate');
  });

  /* ---------- L'écran reste allumé tant que la page est montrée ---------- */
  var verrou = null;
  function demanderVerrou() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || verrou) return;
    try {
      navigator.wakeLock.request('screen').then(function (v) {
        verrou = v;
        v.addEventListener('release', function () { if (verrou === v) verrou = null; });
      }, function () {});
    } catch (e) {}
  }
  demanderVerrou();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') demanderVerrou();
  });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    demanderVerrou();
    voix = NoraStore.get('repondreVoix', false) === true;   // changé dans l'autre page entre-temps
    montrerSon();
  });
  window.addEventListener('pagehide', function () {
    if (verrou) { try { verrou.release(); } catch (e) {} verrou = null; }
    taireVoix();
  });

  api.dire = dire;
  api.ouvrir = ouvrirPlein;
  api.sonAllume = function () { return voix; };
}

/* ---------- Le texte montré et dit : le sous-texte, sinon le titre ---------- */
function texteDe(carte) {
  return typeof carte.sousTexte === 'string' && carte.sousTexte.trim() ? carte.sousTexte : carte.text;
}

/* ---------- Dessins ---------- */
var NS = 'http://www.w3.org/2000/svg';
function dessinAgrandir() {
  var svg = document.createElementNS(NS, 'svg');
  [['width', '20'], ['height', '20'], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2.2'],
    ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true'], ['focusable', 'false']].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
  ['M14 4h6v6', 'M20 4l-7 7', 'M10 20H4v-6', 'M4 20l7-7'].forEach(function (d) {
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  });
  return svg;
}

var PLEIN = `<div class="plein" id="plein" aria-labelledby="plein-texte">
  <div class="plein-haut">
    <button type="button" class="icone son" aria-pressed="false" aria-label="Dire à voix haute"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 9.5h4l5-4.5v14l-5-4.5H3z" fill="currentColor"/><g class="ondes"><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11"/></g><g class="coupe"><line x1="15.5" y1="9.5" x2="21" y2="15"/><line x1="21" y1="9.5" x2="15.5" y2="15"/></g></svg></button>
  </div>
  <div class="plein-texte" id="plein-texte" tabindex="-1"></div>
  <p class="parle" id="plein-parle" role="status"></p>
  <button type="button" class="fermer" id="plein-fermer">Fermer</button>
</div>`;

var api = { preparer: preparer, texteDe: texteDe, dessinAgrandir: dessinAgrandir };
global.NoraPlein = api;
})(window);
