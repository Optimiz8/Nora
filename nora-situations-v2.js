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
            var s = { id: c.id, emoji: typeof c.emoji === 'string' && c.emoji ? c.emoji : '📍', nom: c.nom, default: c.default === true };
            if (c.visible === false) s.visible = false;   // cachée de l'accueil (champ de la V1)
            return s;
        }) : DEPART.map(copie);
        if (!l.some(function (c) { return c.id === 'exterieur'; })) l.unshift(copie(DEPART[0]));
        return l;
    }
    function ecrireListe(l) { NoraStore.set('contextes', l); }
    function trouver(id) {
        var r = liste().filter(function (c) { return c.id === id; });
        return r.length ? r[0] : null;
    }

    // Accueil : une situation cachée reste dans Mes situations, et sa carte s'ouvre toujours.
    function surAccueil() { return liste().filter(function (c) { return c.visible !== false; }); }
    function montrerAccueil(id, oui) {
        var l = liste(), ok = false;
        l.forEach(function (c) {
            if (c.id !== id) return;
            if (oui) delete c.visible; else c.visible = false;
            ok = true;
        });
        if (!ok) return false;
        try { return NoraStore.set('contextes', l) !== false; } catch (e) { return false; }
    }

    function nomValide(nom) {
        var n = String(nom === undefined || nom === null ? '' : nom).trim();
        return n.length >= 1 && n.length <= NOM_MAX ? n : null;
    }
    // Emoji libre : le premier caractère affiché seulement (un emoji peut en contenir plusieurs). Vide : 📍, comme en V1.
    function emojiPropre(e) {
        var t = String(e === undefined || e === null ? '' : e).trim();
        if (!t) return '📍';
        if (typeof Intl !== 'undefined' && Intl.Segmenter) {
            return Array.from(new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(t))[0].segment.slice(0, 32);
        }
        return t.slice(0, 16);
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
        r.aProposAffiche = aProposAffiche(id, cfg);
        r.consignesAffiche = c.consignesAffiche !== false;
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
    // Textes cachés un par un : carte.aProposMasques, dans le même ordre que carte.aPropos (true = caché).
    function aProposMasques(id) {
        var c = config(id).carte, m = estObjet(c) && Array.isArray(c.aProposMasques) ? c.aProposMasques : [];
        return aPropos(id).map(function (t, i) { return m[i] === true; });
    }
    // Des textes cachés le restent quand on en modifie ou en retire un.
    function ecrireAPropos(id, textes, masques) {
        var patch = { aPropos: textes, aProposMasques: masques || aProposMasques(id) };
        if (!aProposAffiche(id)) patch.aProposAffiche = false;
        ecrire(id, patch);
    }

    /* ---------- « À propos de moi » : afficher ou cacher, sans effacer (V1 : « Afficher la présentation ») ---------- */
    function propre(t) { return typeof t === 'string' ? t.replace(/\r\n?/g, '\n').trim() : ''; }
    // Textes que la personne avait cachés en V1 : présentation de la situation et, pour Extérieur, textes de
    // l'ancienne carte d'urgence. La migration 3 les a copiés dans carte.aPropos sans changer ces champs.
    function masquesEnV1(id, cfg) {
        var p = cfg.presentation, l = [];
        if (estObjet(p)) { if (p.inclure === false) l.push(propre(p.texte)); }
        else if (p === false || cfg.afficherPresentation === false) l.push(propre(cfg.textePresentation));
        if (id === 'exterieur') {
            [['cartePresentation', 'carteShowPresentation'], ['carteInformations', 'carteShowInformations'],
                ['carteRemarques', 'carteShowRemarques']].forEach(function (k) {
                if (lit(k[1], true) === false) l.push(propre(lit(k[0], '')));
            });
        }
        return l.filter(Boolean);
    }
    // Choix fait en V2 (carte.aProposAffiche), sinon choix de la V1 : caché seulement si tous les textes
    // de la carte étaient cachés et n'ont pas été modifiés depuis.
    function aProposAffiche(id, config_) {
        var cfg = config_ || config(id);
        var c = estObjet(cfg.carte) ? cfg.carte : {};
        if (typeof c.aProposAffiche === 'boolean') return c.aProposAffiche;
        var textes = aPropos(id), masques = masquesEnV1(id, cfg);
        return !(textes.length && textes.every(function (t) { return masques.indexOf(propre(t)) !== -1; }));
    }
    function afficherAPropos(id, oui) {
        var cfg = config(id);
        cfg.carte = Object.assign({}, estObjet(cfg.carte) ? cfg.carte : {}, { aProposAffiche: !!oui });
        cfg.presentation = estObjet(cfg.presentation) ? cfg.presentation : { texte: typeof cfg.textePresentation === 'string' ? cfg.textePresentation : '' };
        cfg.presentation.inclure = !!oui;
        return ecrireConfig(id, cfg);
    }
    // Message de passage à la V2 : vrai seulement si un texte caché en V1 est écrit sur la carte Extérieur.
    function textesMasquesMontres() {
        var masques = masquesEnV1('exterieur', config('exterieur'));
        var caches = aProposMasques('exterieur');
        return aProposAffiche('exterieur') && aPropos('exterieur').some(function (t, i) { return !caches[i] && masques.indexOf(propre(t)) !== -1; });
    }

    /* ---------- Contacts de la carte : 3 au plus par situation (contacts.selection, clé de la V1) ---------- */
    var MAX_CONTACTS = 3;
    function selectionDe(cfg) {
        if (estObjet(cfg.contacts) && Array.isArray(cfg.contacts.selection)) return cfg.contacts.selection;
        return Array.isArray(cfg.contactsVisibles) ? cfg.contactsVisibles : [];
    }
    function contactsBruts() {
        var l = lit('contactsUrgence', []);
        return Array.isArray(l) ? l : [];
    }
    function estChoisi(c, sel) { return sel.indexOf(c.id || c.nom) !== -1 || sel.indexOf(c.nom) !== -1; }
    // disparus : tous les contacts choisis ont été supprimés (la carte n'en montre alors aucun).
    function contactsDe(id) {
        var sel = selectionDe(config(id)), r = [];
        contactsBruts().forEach(function (c, i) {
            if (!estObjet(c)) return;
            r.push({ index: i, nom: propre(c.nom) || 'Contact', lien: propre(c.lien) || propre(c.relation), remarque: propre(c.remarque), choisi: estChoisi(c, sel) });
        });
        var n = r.filter(function (c) { return c.choisi; }).length;
        return { contacts: r, choisis: n, disparus: sel.length > 0 && n === 0 };
    }
    // Rend 'ok', 'max' (déjà 3 contacts) ou 'echec'. Un contact supprimé ne compte plus et sort de la sélection.
    function choisirContact(id, index, oui) {
        var bruts = contactsBruts(), cible = bruts[index];
        if (!estObjet(cible)) return 'echec';
        var cfg = config(id), sel = selectionDe(cfg);
        var choisis = bruts.filter(function (c) { return estObjet(c) && c !== cible && estChoisi(c, sel); });
        if (oui && choisis.length >= MAX_CONTACTS) return 'max';
        if (oui) choisis.push(cible);
        var sansId = false;
        bruts.forEach(function (c) {   // contact très ancien : identifiant posé comme sur la page des contacts
            if (estObjet(c) && !c.id) { c.id = 'contact_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11); sansId = true; }
        });
        try { if (sansId && NoraStore.set('contactsUrgence', bruts) === false) return 'echec'; } catch (e) { return 'echec'; }
        cfg.contacts = Object.assign({}, estObjet(cfg.contacts) ? cfg.contacts : {}, { selection: choisis.map(function (c) { return c.id; }) });
        return ecrireConfig(id, cfg) ? 'ok' : 'echec';
    }
    /* ---------- Phrase au-dessus des contacts : la même pour toutes les situations (carteContactsNote, V1) ---------- */
    function phraseContacts() { return propre(lit('carteContactsNote', '')) || V2().TEXTES['carte.contacts-phrase']; }
    // Vide, ou identique à la phrase de départ : enregistrée vide, comme en V1.
    function ecrirePhraseContacts(t) {
        t = propre(t).replace(/\s*\n\s*/g, ' ');
        try { return NoraStore.set('carteContactsNote', t === V2().TEXTES['carte.contacts-phrase'] ? '' : t) !== false; } catch (e) { return false; }
    }
    // Nom et emoji de départ d'une situation fournie par Nora ; null pour une situation créée.
    function identiteDepart(id) {
        var d = DEPART.filter(function (c) { return c.id === id; })[0];
        return d ? { nom: d.nom, emoji: d.emoji } : null;
    }
    // « Remettre les réglages de départ » : les 8 réglages, les consignes, et le nom et l'emoji de départ (V1)
    // de cette situation seulement. Les besoins, états, capacités et contacts choisis ne bougent pas.
    function remettreDepart(id) {
        var d = depart(id);
        var patch = {};
        CHAMPS.forEach(function (k) { patch[k] = d[k]; });
        if (!REGLAGES()[id]) patch.modele = racine(id);
        patch.consignesAffiche = true;
        ecrire(id, patch);
        var d0 = identiteDepart(id), c = trouver(id);
        if (d0 && c && (c.nom !== d0.nom || c.emoji !== d0.emoji)) renommer(id, d0.nom, d0.emoji);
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
        if (!aProposAffiche(id)) cfg.carte.aProposAffiche = false;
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

    /* ---------- Masquer un besoin, un état, une capacité (clés de la V1, contexte-detail.html) ---------- */
    // contexte_<id>.<type> = { inclure, visibles, personnalisees } ; type : besoins, etats, capacites.
    // « visibles » absente, ou vide sans _userConfigured : tout est affiché (règle des écrans de crise).
    var TYPES_LISTES = ['besoins', 'etats', 'capacites'];
    var LISTE_V2 = { besoins: 'BESOINS', etats: 'ETATS', capacites: 'CAPACITES' };
    var GROUPES_V2 = { besoins: 'GROUPES_BESOINS', etats: 'GROUPES_ETATS', capacites: 'GROUPES_CAPACITES' };
    function ajoutsDe(cfg, type) {
        var s = estObjet(cfg[type]) && Array.isArray(cfg[type].personnalisees) ? cfg[type].personnalisees : [];
        return s.filter(function (p) { return estObjet(p) && typeof p.id === 'string' && typeof p.nom === 'string'; });
    }
    function tousIds(cfg, type) {
        return V2()[LISTE_V2[type]].map(function (x) { return x.id; })
            .concat(ajoutsDe(cfg, type).map(function (p) { return p.id; }));
    }
    function visiblesDe(cfg, type) {
        var v = estObjet(cfg[type]) && Array.isArray(cfg[type].visibles) ? cfg[type].visibles : null;
        if (v && v.length === 0 && cfg._userConfigured !== true) v = null;
        return v;
    }
    function inclusDe(cfg, type) {
        return cfg[type] !== false && !(estObjet(cfg[type]) && cfg[type].inclure === false);
    }
    // Ancien format (booléen) : repris comme « inclure », comme la V1.
    function sectionDe(cfg, type) {
        if (!estObjet(cfg[type])) cfg[type] = { inclure: cfg[type] !== false };
        return cfg[type];
    }
    // _userConfigured est posé (comme l'« Enregistrer » de la V1) pour que « tout masquer » (liste vide)
    // soit compris. Avant, une liste vide jamais réglée, qui voulait dire « tout affiché », devient la liste
    // complète : même sens, et rien ne disparaît d'une autre partie.
    function marquerReglee(cfg) {
        if (cfg._userConfigured === true) return;
        TYPES_LISTES.forEach(function (t) {
            if (estObjet(cfg[t]) && Array.isArray(cfg[t].visibles) && cfg[t].visibles.length === 0) cfg[t].visibles = tousIds(cfg, t);
        });
        cfg._userConfigured = true;
    }
    function ecrireConfig(id, cfg) {
        try { return NoraStore.set('contexte_' + id, cfg) !== false; } catch (e) { return false; }
    }
    // Pour la page des réglages : chaque élément, rangé par groupe comme dans l'écran de crise.
    function listeElements(id, type) {
        if (TYPES_LISTES.indexOf(type) === -1) return null;
        var cfg = config(id), v = visiblesDe(cfg, type);
        function vu(x) { return !v || v.indexOf(x) !== -1; }
        var connus = V2()[LISTE_V2[type]];
        var groupes = [];
        var tete = connus.filter(function (x) { return !x.groupe; });
        if (tete.length) groupes.push({ id: 'tete', nom: null, items: tete });
        V2()[GROUPES_V2[type]].forEach(function (g) {
            groupes.push({ id: g.id, nom: g.nom, items: connus.filter(function (x) { return x.groupe === g.id; }) });
        });
        groupes = groupes.map(function (g) {
            return { id: g.id, nom: g.nom, items: g.items.map(function (x) {
                return { id: x.id, emoji: x.emoji || '', nom: accorder(x.nom), perso: false, affiche: vu(x.id) };
            }) };
        });
        var ajouts = ajoutsDe(cfg, type).map(function (p) {
            return { id: p.id, emoji: typeof p.emoji === 'string' ? p.emoji : '', nom: p.nom, perso: true, affiche: vu(p.id) };
        });
        if (ajouts.length) groupes.push({ id: 'ajoutes', nom: 'Ajoutés par moi', items: ajouts });
        groupes = groupes.filter(function (g) { return g.items.length; });
        var total = 0, affiches = 0;
        groupes.forEach(function (g) { g.items.forEach(function (x) { total++; if (x.affiche) affiches++; }); });
        return { inclure: inclusDe(cfg, type), groupes: groupes, total: total, affiches: affiches };
    }
    function afficherElement(id, type, elId, oui) {
        if (TYPES_LISTES.indexOf(type) === -1 || typeof elId !== 'string') return false;
        var cfg = config(id), s = sectionDe(cfg, type);
        var v = visiblesDe(cfg, type);
        v = v === null ? tousIds(cfg, type) : v.slice();
        if (oui && v.indexOf(elId) === -1) v.push(elId);
        if (!oui) v = v.filter(function (x) { return x !== elId; });
        marquerReglee(cfg);
        s.visibles = v;
        return ecrireConfig(id, cfg);
    }
    // « Tout afficher » : tous les éléments de Nora et les ajouts ; les anciens identifiants déjà là restent.
    function toutAfficher(id, type) {
        if (TYPES_LISTES.indexOf(type) === -1) return false;
        var cfg = config(id), s = sectionDe(cfg, type);
        var v = Array.isArray(s.visibles) ? s.visibles.filter(function (x) { return typeof x === 'string'; }) : [];
        tousIds(cfg, type).forEach(function (x) { if (v.indexOf(x) === -1) v.push(x); });
        marquerReglee(cfg);
        s.visibles = v;
        return ecrireConfig(id, cfg);
    }
    function toutMasquer(id, type) {
        if (TYPES_LISTES.indexOf(type) === -1) return false;
        var cfg = config(id), s = sectionDe(cfg, type);
        marquerReglee(cfg);
        s.visibles = [];
        return ecrireConfig(id, cfg);
    }
    function inclure(id, type, oui) {
        if (TYPES_LISTES.indexOf(type) === -1) return false;
        var cfg = config(id);
        sectionDe(cfg, type).inclure = !!oui;
        return ecrireConfig(id, cfg);
    }
    function inclus(id, type) { return inclusDe(config(id), type); }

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
        reglages: reglages, depart: depart, ecrire: ecrire, aPropos: aPropos, aProposMasques: aProposMasques, ecrireAPropos: ecrireAPropos, remettreDepart: remettreDepart,
        lignes: lignes, consignesRemises: consignesRemises,
        creer: creer, dupliquer: dupliquer, renommer: renommer, deplacer: deplacer, supprimer: supprimer,
        questionFaite: questionFaite, repondreAutiste: repondreAutiste, titreContientAutiste: titreContientAutiste,
        listeElements: listeElements, afficherElement: afficherElement, toutAfficher: toutAfficher, toutMasquer: toutMasquer,
        inclure: inclure, inclus: inclus,
        surAccueil: surAccueil, montrerAccueil: montrerAccueil, contactsDe: contactsDe, choisirContact: choisirContact,
        aProposAffiche: aProposAffiche, afficherAPropos: afficherAPropos, textesMasquesMontres: textesMasquesMontres,
        phraseContacts: phraseContacts, ecrirePhraseContacts: ecrirePhraseContacts, identiteDepart: identiteDepart, emojiPropre: emojiPropre
    };
})(window);
