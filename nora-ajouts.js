/* Nora V2 : ajouter ses propres besoins, états et capacités (écrans de crise).
   Rangement repris de la V1 (contexte-detail.html) : contexte_<situation>.<type>.personnalisees,
   chaque ajout { id: 'custom_<nombre>', emoji, nom, custom: true }. Aucune nouvelle clé de stockage.
   Le nom est gardé tel qu'il a été tapé (jamais accordé). Tout texte est posé avec textContent.
   À charger après nora-store.js, nora-ui.js et nora-data.js (NORA_V2.TEXTES). */
(function (global) {
    'use strict';

    var TYPES = ['besoins', 'etats', 'capacites'];
    var EMOJIS = ['🎯', '🤲', '😶', '💪', '🧠', '❤️'];
    var EMOJI_DEPART = { besoins: '🤲', etats: '😶', capacites: '🎯' };
    var NOM_MAX = 50;
    var EMOJI_MAX = 16;
    var CRAYON = ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'];

    // Textes dans NORA_V2.TEXTES (une clé par texte ; type : besoins, etats ou capacites).
    function T(cle, type) {
        return NORA_V2.TEXTES['ajouts.' + cle + (type ? '-' + type : '')];
    }
    function estObjet(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
    function estAjout(p) { return estObjet(p) && typeof p.id === 'string' && typeof p.nom === 'string'; }

    /* ---------- Rangement ---------- */
    function situation() {
        var s = NoraStore.get('profilActuel') || 'exterieur';
        return s === 'commun' ? 'exterieur' : s;
    }
    function lireConfig() {
        var cfg = null;
        try { cfg = NoraStore.get('contexte_' + situation(), null); } catch (e) { cfg = null; }
        return estObjet(cfg) ? cfg : {};
    }
    // Section besoins / etats / capacites, créée si besoin. Ancien format (booléen) : repris comme « inclure ».
    function section(cfg, type) {
        if (!estObjet(cfg[type])) cfg[type] = { inclure: cfg[type] !== false };
        if (!Array.isArray(cfg[type].personnalisees)) cfg[type].personnalisees = [];
        return cfg[type];
    }
    function ecrire(cfg) {
        try { return NoraStore.set('contexte_' + situation(), cfg) !== false; } catch (e) { return false; }
    }
    function nomPropre(n) { return typeof n === 'string' ? n.trim().slice(0, NOM_MAX) : ''; }
    function emojiPropre(e, type) {
        var v = typeof e === 'string' ? e.trim().slice(0, EMOJI_MAX) : '';
        return v || EMOJI_DEPART[type];
    }

    function ajouter(type, emoji, nom) {
        nom = nomPropre(nom);
        if (TYPES.indexOf(type) === -1 || !nom) return null;
        var cfg = lireConfig(), s = section(cfg, type);
        var t = Date.now(), id;
        do { id = 'custom_' + t; t++; } while (s.personnalisees.some(function (p) { return estAjout(p) && p.id === id; }));
        s.personnalisees.push({ id: id, emoji: emojiPropre(emoji, type), nom: nom, custom: true });
        // « visibles » absente, ou vide et jamais réglée, veut dire « tout est visible » : on n'y touche pas,
        // sinon le nouvel ajout serait le seul élément montré.
        if (Array.isArray(s.visibles) && (s.visibles.length > 0 || cfg._userConfigured) && s.visibles.indexOf(id) === -1) {
            s.visibles.push(id);
        }
        return ecrire(cfg) ? id : null;
    }
    function modifier(type, id, emoji, nom) {
        nom = nomPropre(nom);
        if (TYPES.indexOf(type) === -1 || !nom) return false;
        var cfg = lireConfig(), s = section(cfg, type);
        var p = s.personnalisees.filter(function (x) { return estAjout(x) && x.id === id; })[0];
        if (!p) return false;
        p.nom = nom;
        p.emoji = emojiPropre(emoji, type);
        return ecrire(cfg);
    }
    function supprimer(type, id) {
        if (TYPES.indexOf(type) === -1) return false;
        var cfg = lireConfig(), s = section(cfg, type);
        var avant = s.personnalisees.length;
        s.personnalisees = s.personnalisees.filter(function (x) { return !(estAjout(x) && x.id === id); });
        if (s.personnalisees.length === avant) return false;
        if (Array.isArray(s.visibles)) s.visibles = s.visibles.filter(function (v) { return v !== id; });
        return ecrire(cfg);
    }
    function trouver(type, id) {
        var cfg = lireConfig();
        var s = estObjet(cfg[type]) && Array.isArray(cfg[type].personnalisees) ? cfg[type].personnalisees : [];
        return s.filter(function (x) { return estAjout(x) && x.id === id; })[0] || null;
    }

    /* ---------- Fenêtre Ajouter / Modifier ---------- */
    var fen = null, courant = null;

    function el(tag, classe, texte) {
        var e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texte !== undefined) e.textContent = texte;
        return e;
    }
    function svgCrayon() {
        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        CRAYON.forEach(function (d) {
            var p = document.createElementNS(ns, 'path');
            p.setAttribute('d', d);
            svg.appendChild(p);
        });
        return svg;
    }

    function construireFenetre() {
        if (fen) return fen;
        var racine = el('div', 'nora-modal');
        racine.id = 'modale-ajout';
        racine.setAttribute('role', 'dialog');
        racine.setAttribute('aria-modal', 'true');
        racine.setAttribute('aria-labelledby', 'ajout-titre');
        var form = el('form', 'nora-modal-box nora-modal-box--compact ajout-boite');
        form.noValidate = true;
        var titre = el('h2', 'ajout-titre'); titre.id = 'ajout-titre';

        var blocEmoji = el('div', 'ajout-champ ajout-bloc-emoji');
        var etiq = el('span', 'ajout-etiquette', T('emoji')); etiq.id = 'ajout-etiq-emoji';
        var grille = el('div', 'ajout-emojis');
        grille.setAttribute('role', 'radiogroup');
        grille.setAttribute('aria-labelledby', 'ajout-etiq-emoji');
        var boutons = EMOJIS.map(function (e) {
            var b = el('button', 'ajout-emoji', e);
            b.type = 'button';
            b.setAttribute('role', 'radio');
            b.setAttribute('aria-checked', 'false');
            b.dataset.emoji = e;
            b.addEventListener('click', function () { champEmoji.value = e; cocherEmoji(); });
            grille.appendChild(b);
            return b;
        });
        var lblLibre = el('label', 'ajout-etiquette', T('emoji-libre')); lblLibre.htmlFor = 'ajout-emoji-libre';
        var champEmoji = el('input'); champEmoji.type = 'text'; champEmoji.id = 'ajout-emoji-libre';
        champEmoji.maxLength = EMOJI_MAX; champEmoji.autocomplete = 'off';
        champEmoji.addEventListener('input', cocherEmoji);
        blocEmoji.appendChild(etiq); blocEmoji.appendChild(grille); blocEmoji.appendChild(lblLibre); blocEmoji.appendChild(champEmoji);

        var blocNom = el('div', 'ajout-champ');
        var lblNom = el('label', 'ajout-etiquette', T('nom')); lblNom.htmlFor = 'ajout-nom';
        var champNom = el('input'); champNom.type = 'text'; champNom.id = 'ajout-nom';
        champNom.maxLength = NOM_MAX; champNom.autocomplete = 'off';
        champNom.setAttribute('aria-describedby', 'ajout-avert');
        blocNom.appendChild(lblNom); blocNom.appendChild(champNom);

        var avert = el('p', 'ajout-avert'); avert.id = 'ajout-avert';
        avert.setAttribute('role', 'status'); avert.setAttribute('aria-live', 'polite');

        var actions = el('div', 'nora-modal-actions');
        var annuler = el('button', 'nora-btn nora-btn--secondary', T('annuler')); annuler.type = 'button';
        var valider = el('button', 'nora-btn nora-btn--primary'); valider.type = 'submit'; valider.id = 'ajout-valider';
        actions.appendChild(annuler); actions.appendChild(valider);
        var suppr = el('button', 'nora-btn nora-btn--danger ajout-supprimer', T('supprimer'));
        suppr.type = 'button'; suppr.id = 'ajout-supprimer';

        form.appendChild(titre); form.appendChild(blocEmoji); form.appendChild(blocNom);
        form.appendChild(avert); form.appendChild(actions); form.appendChild(suppr);
        racine.appendChild(form);
        document.body.appendChild(racine);

        function cocherEmoji() {
            var v = champEmoji.value.trim();
            boutons.forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.emoji === v)); });
        }
        annuler.addEventListener('click', function () { NoraUI.closeModal(racine); });
        form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            var nom = nomPropre(champNom.value);
            if (!nom) { avert.textContent = T('nom-vide'); champNom.focus(); return; }
            var c = courant, id = null;
            if (c.id) id = modifier(c.type, c.id, champEmoji.value, nom) ? c.id : null;
            else id = ajouter(c.type, champEmoji.value, nom);
            if (!id) { avert.textContent = T('echec'); return; }
            NoraUI.closeModal(racine);
            if (!c.id) NoraUI.toast(T('ajoute'), 1500);
            if (c.fini) c.fini({ action: c.id ? 'modifie' : 'ajoute', id: id });
        });
        suppr.addEventListener('click', function () {
            var c = courant;
            NoraUI.confirm(T('supprimer-question'), {
                okLabel: T('supprimer'),
                danger: true,
                onOk: function () {
                    if (!supprimer(c.type, c.id)) { avert.textContent = T('echec'); return; }
                    NoraUI.closeModal(racine);
                    if (c.fini) c.fini({ action: 'supprime', id: c.id });
                }
            });
        });

        fen = { racine: racine, titre: titre, champNom: champNom, champEmoji: champEmoji, avert: avert,
                valider: valider, suppr: suppr, blocEmoji: blocEmoji, cocherEmoji: cocherEmoji };
        return fen;
    }

    // ouvrir(type, id ou null, fini) : id null = ajouter ; sinon modifier cet ajout.
    function ouvrir(type, id, fini) {
        var f = construireFenetre();
        var p = id ? trouver(type, id) : null;
        if (id && !p) return;
        courant = { type: type, id: p ? p.id : null, fini: fini };
        f.titre.textContent = p ? T('modifier-titre').replace('{nom}', p.nom) : T('titre', type);
        f.valider.textContent = p ? T('enregistrer') : T('ajouter');
        f.suppr.hidden = !p;
        f.champNom.value = p ? p.nom : '';
        f.champEmoji.value = p ? (typeof p.emoji === 'string' ? p.emoji : '') : EMOJI_DEPART[type];
        // Réglage « Sans image » (Mon profil) : pas de choix d'emoji ; l'emoji de départ est gardé.
        f.blocEmoji.hidden = document.body.classList.contains('nora-sans-image');
        f.avert.textContent = '';
        f.cocherEmoji();
        NoraUI.openModal(f.racine, { initialFocus: f.champNom });
    }

    function boutonAjouter(type, fini) {
        var b = el('button', 'nora-btn ajout-bouton', T('bouton', type));
        b.type = 'button';
        b.addEventListener('click', function () { ouvrir(type, null, fini); });
        return b;
    }
    // Tout est masqué dans les réglages de la situation : une phrase le dit, juste au-dessus du bouton « Ajouter ».
    function signalerVide(bouton, vide) {
        var p = document.getElementById('tout-masque');
        if (!p) {
            p = el('p', 'ajout-vide', NORA_V2.TEXTES['masquer.tout-masque']);
            p.id = 'tout-masque';
            bouton.insertAdjacentElement('beforebegin', p);
        }
        p.hidden = !vide;
    }
    /* ---------- Ajouts d'une autre situation ---------- */
    // Choix cochés que Nora et cette situation ne connaissent pas (ajout fait dans une autre situation, ancien texte) :
    // Ma carte les montre, l'écran aussi, pour pouvoir les enlever (Marine, 25/12). Rien n'entre dans les réglages.
    // Un choix connu mais masqué ici n'en fait pas partie : il n'est pas sur la carte non plus.
    var LISTES = { besoins: ['BESOINS', 'besoin'], etats: ['ETATS', 'etat'], capacites: ['CAPACITES', 'capacite'] };
    function venusDAilleurs(type, choix) {
        var connus = NORA_V2[LISTES[type][0]].map(function (x) { return x.id; });
        var cfg = lireConfig(), ici = (estObjet(cfg[type]) && Array.isArray(cfg[type].personnalisees) ? cfg[type].personnalisees : []).filter(estAjout);
        var vus = [];
        return (Array.isArray(choix) ? choix : []).map(function (c) {
            var nom = typeof c === 'string' ? c : estObjet(c) && typeof c.label === 'string' ? c.label : '';
            var id = estObjet(c) && typeof c.id === 'string' ? c.id : NoraStore.identifiant(LISTES[type][1], nom);
            if (!nom.trim() || connus.indexOf(id) !== -1 || ici.some(function (p) { return p.id === id || p.nom === nom; })) return null;
            id = id || 'ailleurs:' + nom;
            if (vus.indexOf(id) !== -1) return null;
            vus.push(id);
            return { id: id, emoji: estObjet(c) && typeof c.icon === 'string' ? c.icon : '', label: nom, formes: [nom], origine: c };
        }).filter(Boolean);
    }
    function boutonModifier(type, item, fini) {
        var b = el('button', 'nora-btn ajout-crayon');
        b.type = 'button';
        b.setAttribute('aria-label', T('modifier-bouton').replace('{nom}', item.label));
        b.dataset.ajoutId = item.id;
        b.appendChild(svgCrayon());
        b.addEventListener('click', function () { ouvrir(type, item.id, fini); });
        return b;
    }

    global.NoraAjouts = {
        ajouter: ajouter,
        modifier: modifier,
        supprimer: supprimer,
        ouvrir: ouvrir,
        boutonAjouter: boutonAjouter,
        boutonModifier: boutonModifier,
        signalerVide: signalerVide,
        venusDAilleurs: venusDAilleurs,
        NOM_MAX: NOM_MAX
    };
})(window);
