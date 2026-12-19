/* Nora V2 : briques communes à la liste des situations et aux réglages d'une situation (lot 8).
   Tout passe par NoraStore. Les réglages de Ma carte sont dans contexte_<id>.carte ; un réglage
   absent reprend le réglage de départ (nora-data.js, NORA_V2.REGLAGES_DEPART). */
(function (global) {
    'use strict';

    var MAX = 6;                     // même plafond que la liste actuelle
    var NOM_MAX = 30;
    var NOM_LONG = 12;               // au-delà, Nora prévient (atelier 2b)
    var ID_VALIDE = /^[A-Za-z0-9_-]+$/;
    var DEPART = [
        { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
        { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
        { id: 'secours', emoji: '🚑', nom: 'Secours', default: true },
        { id: 'maison', emoji: '🏠', nom: 'Maison', default: true }
    ];
    var EMOJIS = ['🏠', '🌍', '💼', '🚑', '🎯', '📍', '🔔', '⚡', '🎧', '💡', '✨', '🌙'];
    var CHAMPS = ['titre', 'connaissent', 'direAutiste', 'nomFamille', 'medical', 'contacts', 'consignes', 'eviterUrgences'];

    function V2() { return NORA_V2; }   // « const » de nora-data.js : visible partout, mais pas dans window
    function estObjet(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
    function copie(v) { return JSON.parse(JSON.stringify(v)); }
    function lit(cle, defaut) {
        try { var v = NoraStore.get(cle, defaut); return v === null || v === undefined ? defaut : v; }
        catch (e) { return defaut; }
    }

    /* ---------- Liste ---------- */
    function liste() {
        var brut = lit('contextes', null);
        var l = Array.isArray(brut) ? brut.filter(function (c) {
            return estObjet(c) && typeof c.id === 'string' && ID_VALIDE.test(c.id) && typeof c.nom === 'string';
        }).map(function (c) {
            return { id: c.id, emoji: typeof c.emoji === 'string' && c.emoji ? c.emoji : '📍', nom: c.nom, default: c.default === true };
        }) : DEPART.map(copie);
        if (!l.some(function (c) { return c.id === 'exterieur'; })) l.unshift(copie(DEPART[0]));
        return l;
    }
    function ecrireListe(l) { NoraStore.set('contextes', l); }
    function trouver(id) {
        var r = liste().filter(function (c) { return c.id === id; });
        return r.length ? r[0] : null;
    }

    function nomValide(nom) {
        var n = String(nom === undefined || nom === null ? '' : nom).trim();
        return n.length >= 1 && n.length <= NOM_MAX ? n : null;
    }
    function nomLong(nom) { return String(nom).trim().length > NOM_LONG; }

    /* ---------- Réglages ---------- */
    function config(id) {
        var c = lit('contexte_' + id, null);
        return estObjet(c) ? c : {};
    }
    function racine(id, cfg) {
        if (REGLAGES()[id]) return id;
        var m = estObjet((cfg || config(id)).carte) ? (cfg || config(id)).carte.modele : null;
        return typeof m === 'string' && REGLAGES()[m] ? m : 'exterieur';
    }
    function REGLAGES() { return V2().REGLAGES_DEPART; }
    function depart(id, cfg) { return copie(REGLAGES()[racine(id, cfg)]); }

    function titreConnu(t) { return typeof t === 'string' && V2().TITRES_CARTE.some(function (x) { return x.id === t; }); }
    function reglages(id) {
        var cfg = config(id);
        var r = depart(id, cfg);
        var c = estObjet(cfg.carte) ? cfg.carte : {};
        if (titreConnu(c.titre)) r.titre = c.titre;
        ['connaissent', 'nomFamille', 'eviterUrgences'].forEach(function (k) { if (typeof c[k] === 'boolean') r[k] = c[k]; });
        if (typeof c.direAutiste === 'boolean') r.direAutiste = c.direAutiste;
        if (c.medical === 'ouvert' || c.medical === 'replie') r.medical = c.medical;   // « cachée » n'existe plus
        if (typeof c.contacts === 'boolean') r.contacts = c.contacts;
        else if (estObjet(cfg.contacts) && typeof cfg.contacts.inclure === 'boolean') r.contacts = cfg.contacts.inclure;
        if (typeof c.consignes === 'string') r.consignes = c.consignes;
        if (id === 'exterieur') r.connaissent = false;
        if (r.connaissent) r.direAutiste = null;
        else if (r.direAutiste === null) r.direAutiste = false;   // rien n'est révélé sans accord
        return r;
    }
    function ecrire(id, patch) {
        var cfg = config(id);
        var carte = Object.assign({}, estObjet(cfg.carte) ? cfg.carte : {}, patch);
        cfg.carte = carte;
        if (typeof patch.contacts === 'boolean') {
            cfg.contacts = Object.assign({}, estObjet(cfg.contacts) ? cfg.contacts : {}, { inclure: patch.contacts });
        }
        NoraStore.set('contexte_' + id, cfg);
    }
    // « À propos de moi » (anciens textes repris par la migration 3) : liste de textes de carte.aPropos.
    function aPropos(id) {
        var c = config(id).carte;
        return estObjet(c) && Array.isArray(c.aPropos) ? c.aPropos.filter(function (t) { return typeof t === 'string'; }) : [];
    }
    function ecrireAPropos(id, textes) { ecrire(id, { aPropos: textes }); }
    // « Remettre les réglages de départ » : les 8 réglages et les consignes de cette situation seulement.
    // Les besoins, états, capacités et contacts choisis ne bougent pas.
    function remettreDepart(id) {
        var d = depart(id);
        var patch = {};
        CHAMPS.forEach(function (k) { patch[k] = d[k]; });
        if (!REGLAGES()[id]) patch.modele = racine(id);
        ecrire(id, patch);
    }

    /* ---------- Consignes : une par ligne ---------- */
    function lignes(texte) {
        return String(texte || '').split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l !== ''; });
    }
    // Remet les consignes de départ qui manquent. Une consigne déjà là (de départ ou écrite par la personne)
    // n'est jamais changée ni retirée : les manquantes sont ajoutées à la fin.
    function consignesRemises(actuelles, id) {
        var a = lignes(actuelles);
        lignes(depart(id).consignes).forEach(function (l) { if (a.indexOf(l) === -1) a.push(l); });
        return a.join('\n');
    }

    /* ---------- Actions sur la liste ---------- */
    function idNeuf() {
        var l = liste().map(function (c) { return c.id; });
        var t = Date.now(), id;
        do { id = 'custom_' + t; t++; } while (l.indexOf(id) !== -1 || NoraStore.has('contexte_' + id));
        return id;
    }
    function creer(emoji, nom) {
        var n = nomValide(nom), l = liste();
        if (!n || l.length >= MAX) return null;
        var id = idNeuf();
        l.push({ id: id, emoji: emoji || '📍', nom: n, default: false });
        var d = depart('exterieur');
        d.modele = 'exterieur';
        NoraStore.set('contexte_' + id, { carte: d, contacts: { inclure: d.contacts, selection: [] } });
        ecrireListe(l);
        return id;
    }
    // Copie tout (réglages, listes, contacts) ; seul le nom change. Placée juste après l'originale.
    function dupliquer(id, nom) {
        var n = nomValide(nom), l = liste();
        var source = trouver(id);
        if (!source || !n || l.length >= MAX) return null;
        var cfg = copie(config(id));
        if (!estObjet(cfg.carte)) cfg.carte = {};
        cfg.carte.modele = racine(id, config(id));
        if (typeof cfg.nom === 'string') cfg.nom = n;
        var nouveau = idNeuf();
        if (typeof cfg.id === 'string') cfg.id = nouveau;
        NoraStore.set('contexte_' + nouveau, cfg);
        var i = l.map(function (c) { return c.id; }).indexOf(id);
        l.splice(i + 1, 0, { id: nouveau, emoji: source.emoji, nom: n, default: false });
        ecrireListe(l);
        return nouveau;
    }
    function renommer(id, nom, emoji) {
        var n = nomValide(nom), l = liste();
        if (!n) return false;
        var ok = false;
        l.forEach(function (c) {
            if (c.id !== id) return;
            c.nom = n; if (emoji) c.emoji = emoji; ok = true;
        });
        if (ok) ecrireListe(l);
        return ok;
    }
    function deplacer(id, pas) {
        var l = liste();
        var i = l.map(function (c) { return c.id; }).indexOf(id), j = i + pas;
        if (i === -1 || j < 0 || j >= l.length) return false;
        var x = l[i]; l[i] = l[j]; l[j] = x;
        ecrireListe(l);
        return true;
    }
    function supprimer(id) {
        if (id === 'exterieur') return false;
        var l = liste();
        var reste = l.filter(function (c) { return c.id !== id; });
        if (reste.length === l.length) return false;
        ecrireListe(reste);
        NoraStore.remove('contexte_' + id);
        if (lit('profilActuel', null) === id) NoraStore.set('profilActuel', 'exterieur');
        return true;
    }

    /* ---------- Première question : « dire que je suis autiste » ---------- */
    function questionFaite() { return lit('carteQuestionAutisteFaite', false) === true; }
    // « Non, jamais » : toutes les situations passent à non, titres neutres compris (atelier 2a).
    function repondreAutiste(oui) {
        if (!oui) {
            liste().forEach(function (c) {
                var r = reglages(c.id), patch = { direAutiste: false };
                var t = V2().TITRES_CARTE.filter(function (x) { return x.id === r.titre; })[0];
                if (t && t.autiste) patch.titre = depart(c.id).titre;
                ecrire(c.id, patch);
            });
        }
        NoraStore.set('carteQuestionAutisteFaite', true);
    }
    function titreContientAutiste(titreId) {
        var t = V2().TITRES_CARTE.filter(function (x) { return x.id === titreId; })[0];
        return !!t && /autiste/i.test(t.nom + ' ' + (t.sousTitre || ''));
    }

    global.NoraSituationsV2 = {
        MAX: MAX, NOM_MAX: NOM_MAX, EMOJIS: EMOJIS, CHAMPS: CHAMPS,
        liste: liste, trouver: trouver, nomValide: nomValide, nomLong: nomLong,
        reglages: reglages, depart: depart, ecrire: ecrire, aPropos: aPropos, ecrireAPropos: ecrireAPropos, remettreDepart: remettreDepart,
        lignes: lignes, consignesRemises: consignesRemises,
        creer: creer, dupliquer: dupliquer, renommer: renommer, deplacer: deplacer, supprimer: supprimer,
        questionFaite: questionFaite, repondreAutiste: repondreAutiste, titreContientAutiste: titreContientAutiste
    };
})(window);
