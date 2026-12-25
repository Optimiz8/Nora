/**
 * NORA-STORE.JS
 * Seul point d'accès au stockage du navigateur (localStorage / sessionStorage).
 *
 * - Toutes les clés autorisées sont déclarées dans le registre ci-dessous.
 *   Une clé absente du registre provoque une erreur : c'est voulu (faute de frappe = bug visible).
 * - Le format des données porte un numéro (clé « noraFormatVersion »).
 *   Format 1 = disposition historique des clés, inchangée : les pages pas encore
 *   migrées et les pages migrées lisent et écrivent exactement les mêmes valeurs.
 *   Format 2 (chantier 1f) = le journal porte aussi des identifiants, à côté des textes
 *   (voir « IDENTIFIANTS DU JOURNAL » et la migration 2).
 *   Format 3 (bascule V2) = situations au modèle V2 (voir « SITUATIONS V2 » et la migration 3).
 *   Activée au lot 16 (bascule, 20/12/2026).
 * - Les migrations sont des fonctions qui transforment une table { clé: texte brut }.
 *   Elles servent au démarrage ET à l'import d'une ancienne sauvegarde.
 *
 * À charger dans le <head>, sans « defer », avant tout autre script :
 *   <script src="nora-store.js"></script>
 *
 * Mode d'emploi et règles de migration : audits/plan-socle.md
 */
(function (global) {
    'use strict';

    var FORMAT_VERSION = 3;
    var VERSION_KEY = 'noraFormatVersion';

    /* ---------- REGISTRE DES CLÉS ---------- */
    // type  : 'string' (texte tel quel) | 'bool' ('true' / 'false') | 'json'
    // forme : pour le json, contrôlée à l'import — 'liste' | 'objet' | 'libre'
    // cat   : 'donnee' | 'reglage' | 'etat'  → incluses dans la sauvegarde
    //         'crise' | 'navigation' | 'local' | 'herite' → jamais sauvegardées
    var S = 'string', B = 'bool', J = 'json';

    var KEYS = {
        // Identité
        userPrenom:               { type: S, cat: 'donnee' },
        userNom:                  { type: S, cat: 'donnee' },
        userNaissance:            { type: S, cat: 'donnee', valide: naissanceValide },     // AAAA-MM-JJ, facultative

        // Profil V2 (absent = réglage de départ ; lues seulement par les pages V2)
        profilAccord:             { type: S, cat: 'reglage', valide: accordValide },       // feminin | masculin | neutre
        profilAccordDemande:      { type: B, cat: 'etat' },                                // l'accord a déjà été demandé
        profilAdaptations:        { type: J, forme: 'objet', cat: 'reglage', valide: adaptationsValides },
        profilPictos:             { type: S, cat: 'reglage', valide: pictosValide },       // couleur | sans
        carteQuestionAutisteFaite: { type: B, cat: 'etat' },                               // « dire que je suis autiste » déjà posée
        repondreVoix:             { type: B, cat: 'reglage' },                             // interrupteur « Voix » de l'écran Répondre (absent = éteint)
        voixLecture:              { type: S, cat: 'reglage', valide: voixValide },         // voix choisie dans Paramètres, « nom|langue » (absent = automatique)
        commentAider:             { type: J, forme: 'objet', cat: 'donnee', valide: commentAiderValide }, // phrases de « Comment m'aider » changées par la personne : { 'comment-aider.xxx': texte } ; absent = le modèle

        // Contacts et informations médicales
        contactsUrgence:          { type: J, forme: 'liste', cat: 'donnee' },
        infosMedicales:           { type: J, forme: 'objet', cat: 'donnee' },

        // Carte d'urgence
        carteContacts:            { type: J, forme: 'liste', cat: 'donnee' },
        carteConsignes:           { type: S, cat: 'donnee' },
        carteInformations:        { type: S, cat: 'donnee' },
        carteRemarques:           { type: S, cat: 'donnee' },
        cartePresentation:        { type: S, cat: 'donnee' },
        carteContactsNote:        { type: S, cat: 'donnee' },
        carteShowIdentity:        { type: B, cat: 'reglage' },
        carteShowPresentation:    { type: B, cat: 'reglage' },
        carteShowConsignes:       { type: B, cat: 'reglage' },
        carteShowInformations:    { type: B, cat: 'reglage' },
        carteShowContacts:        { type: B, cat: 'reglage' },
        carteShowRemarques:       { type: B, cat: 'reglage' },
        carteMedical:             { type: B, cat: 'reglage' },
        carteContactsInitialized: { type: B, cat: 'etat' },
        carteConfigured:          { type: B, cat: 'etat' },

        // Contextes (les réglages par contexte sont la famille « contexte_ » plus bas)
        contextes:                { type: J, forme: 'liste', cat: 'donnee' },
        contexte_messageUnique:   { type: B, cat: 'reglage' },
        contexte_commun:          { type: J, forme: 'objet', cat: 'donnee' },
        // Posées par la migration 3 (bascule V2), lues seulement par les pages V2.
        uneSeuleCarte:            { type: B, cat: 'reglage' },   // « Une seule carte pour toutes les situations »
        contexteExterieurAvantV2: { type: J, forme: 'objet', cat: 'donnee' },  // ancienne Extérieur du Mode simplifié, non affichée
        signalementBasculeV2:     { type: J, forme: 'objet', cat: 'etat' },    // message à montrer une fois, puis à effacer

        // Journal
        journalCrises:            { type: J, forme: 'liste', cat: 'donnee' },

        // Phrases prêtes (anciennement « cartes de communication »)
        cartesCommunication:      { type: J, forme: 'liste', cat: 'donnee' },
        cartesShowIcons:          { type: B, cat: 'reglage' },

        // Partage du récapitulatif (absent = activé)
        partageAvecPosition:      { type: B, cat: 'reglage' },

        // Rappel de sauvegarde à l'accueil (absent = activé)
        rappelSauvegarde:         { type: B, cat: 'reglage' },

        // Outils d'apaisement
        mixerPresets:             { type: J, forme: 'liste', cat: 'donnee' },
        playlistName:             { type: S, cat: 'donnee' },
        lienPlaylist:             { type: S, cat: 'donnee', valide: lienHttps },
        breathingSessions:        { type: J, forme: 'liste', cat: 'donnee' },
        customInhale:             { type: S, cat: 'reglage' },
        customExhale:             { type: S, cat: 'reglage' },
        listeConseils:            { type: J, forme: 'libre', cat: 'donnee' },
        timerLastDuration:        { type: S, cat: 'reglage' },
        timerSonMode:             { type: S, cat: 'reglage' },
        timerFinMode:             { type: S, cat: 'reglage' },
        timerStyle:               { type: S, cat: 'reglage' },

        // Tutoriel
        onboardingDone:           { type: B, cat: 'etat' },
        onboardingSkipped:        { type: B, cat: 'etat' },
        tutorielContextesFait:    { type: B, cat: 'etat' },

        // Crise en cours
        criseEnCours:             { type: B, cat: 'crise' },
        criseATraiter:            { type: B, cat: 'crise' },
        crisisStartTime:          { type: S, cat: 'crise' },
        crisisEndTime:            { type: S, cat: 'crise' },   // « C'est passé » puis « Plus tard » : heure de fin, pour la durée au journal
        currentCapacites:         { type: J, forme: 'objet', cat: 'crise' },
        currentBesoins:           { type: J, forme: 'liste', cat: 'crise' },
        currentEtats:             { type: J, forme: 'liste', cat: 'crise' },
        currentSecurite:          { type: J, forme: 'liste', cat: 'crise' },   // « Pour ma sécurité », jamais dans le journal sans décision
        ecrireTexte:              { type: S, cat: 'crise', session: true, valide: ecrireTexteValide }, // texte de l'écran Écrire : gardé tant que l'appli est ouverte, jamais sauvegardé ni exporté
        profilActuel:             { type: S, cat: 'crise' },
        lastCrisisCheck:          { type: S, cat: 'crise' },

        // Passage d'une page à l'autre
        returnTo:                 { type: S, cat: 'navigation' },
        tutorielRetour:           { type: S, cat: 'navigation' },
        tutorielStep:             { type: S, cat: 'navigation' },
        calmSource:               { type: S, cat: 'navigation' },
        exempleCrise:             { type: J, forme: 'objet', cat: 'navigation' },
        statsNavDays:             { type: S, cat: 'navigation' },
        statsNavFrom:             { type: S, cat: 'navigation' },
        statsNavTo:               { type: S, cat: 'navigation' },
        statsNavFilters:          { type: J, forme: 'objet', cat: 'navigation', session: true },
        noraMajRechargee:         { type: S, cat: 'navigation', session: true },
        timerRunningState:        { type: J, forme: 'objet', cat: 'navigation' },

        // Propre à cet appareil
        lastExportDate:           { type: S, cat: 'local' },
        rappelSauvegardePlusTard: { type: S, cat: 'local' },   // rappel masqué jusqu'à cette date
        rappelSauvegardeDepart:   { type: S, cat: 'local' },   // première ouverture sans sauvegarde
        // Copie du journal faite par la migration 2, avant d'y ajouter les identifiants.
        // Gardée sur le téléphone, hors sauvegardes (elle en doublerait la taille).
        journalCrisesAvantMigration2: { type: J, forme: 'liste', cat: 'local' },
        // Journal devenu illisible : son texte exact, copié ici avant que Nora n'écrive par-dessus. Même règle.
        journalCrisesIllisible:   { type: J, forme: 'liste', cat: 'local' },
        // Copie des situations faite par la migration 3, avant toute conversion. Même règle.
        situationsAvantMigration3: { type: J, forme: 'objet', cat: 'local' },

        // Ancienne clé, convertie par la migration 1
        medicalData:              { type: J, forme: 'objet', cat: 'herite' }
    };

    // Clés dont le nom se termine par un identifiant. Une clé exacte du registre
    // (ex. contexte_commun) passe toujours avant la famille.
    // Le suffixe (identifiant) ne peut contenir que lettres, chiffres, « _ » et « - ».
    // Exception : mixer_ suit le nom du son tel quel (« mixer_nuit d'été ») :
    // lettres accentuées, espaces et apostrophes y sont aussi acceptés.
    var FAMILIES = [
        { prefix: 'contexte_', type: J, forme: 'objet', cat: 'donnee' },
        { prefix: 'mixer_',    type: S, cat: 'reglage', valide: volumeValide, suffixe: /^[\p{L}\p{N} '\u2019_-]+$/u }
    ];

    var BACKUP_CATS = { donnee: true, reglage: true, etat: true };

    // Seuls les liens https:// sont acceptés : refuse javascript:, data:, http:…
    function lienHttps(raw) {
        return raw === '' || /^https:\/\/[^\s]+$/i.test(raw);
    }

    function accordValide(raw) {
        return raw === 'feminin' || raw === 'masculin' || raw === 'neutre';
    }

    // Date réelle au format AAAA-MM-JJ (champ <input type="date">), entre 1900 et aujourd'hui.
    function naissanceValide(raw) {
        if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
        var a = +raw.slice(0, 4), m = +raw.slice(5, 7), j = +raw.slice(8, 10);
        var d = new Date(Date.UTC(a, m - 1, j));
        if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return false;
        return a >= 1900 && d.getTime() <= Date.now();
    }

    // Texte tapé dans l'écran Écrire : 5000 signes au plus (le champ de la page a la même limite).
    function ecrireTexteValide(raw) {
        return typeof raw === 'string' && raw.length <= 5000;
    }

    // « nom|langue » d'une voix française, telle que le téléphone la nomme.
    function voixValide(raw) {
        return typeof raw === 'string' && raw.length <= 200 && /^[^|<>]+\|fr(-[A-Za-z0-9-]+)?$/i.test(raw);
    }
    function pictosValide(raw) {
        return raw === 'couleur' || raw === 'sans';
    }

    // { actif, vue, parole: 'parle'|'peu'|'non', audition, urgenceSms } : rien d'autre.
    var ADAPT_BOOLEENS = ['actif', 'vue', 'audition', 'urgenceSms'];
    function adaptationsValides(v) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
        var k;
        for (k in v) {
            if (!has(v, k)) continue;
            if (ADAPT_BOOLEENS.indexOf(k) < 0 && k !== 'parole') return false;
        }
        for (var i = 0; i < ADAPT_BOOLEENS.length; i++) {
            k = ADAPT_BOOLEENS[i];
            if (has(v, k) && typeof v[k] !== 'boolean') return false;
        }
        return !has(v, 'parole') || v.parole === 'parle' || v.parole === 'peu' || v.parole === 'non';
    }

    // « Comment m'aider » : seulement des phrases changées, rangées par nom stable, en texte simple.
    function commentAiderValide(v) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
        for (var k in v) {
            if (!has(v, k)) continue;
            if (!/^comment-aider\.[a-z-]{1,40}$/.test(k)) return false;
            if (typeof v[k] !== 'string' || v[k].length > 600) return false;
        }
        return true;
    }

    var SUFFIXE_VALIDE = /^[A-Za-z0-9_-]+$/;

    function volumeValide(raw) {
        var n = parseFloat(raw);
        return isFinite(n) && n >= 0 && n <= 100;
    }

    function has(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    function findDef(key) {
        if (typeof key !== 'string' || key === '') return null;
        if (has(KEYS, key)) return KEYS[key];
        for (var i = 0; i < FAMILIES.length; i++) {
            var f = FAMILIES[i];
            if (key.length > f.prefix.length && key.indexOf(f.prefix) === 0) {
                return (f.suffixe || SUFFIXE_VALIDE).test(key.slice(f.prefix.length)) ? f : null;
            }
        }
        return null;
    }

    function def(key) {
        var d = findDef(key);
        if (!d) throw new Error('NoraStore : clé inconnue « ' + key + ' ». Déclare-la dans le registre de nora-store.js.');
        return d;
    }

    /* ---------- ACCÈS BRUT ---------- */
    // Capturé avant que nora-scroll.js ne remplace setItem par une version qui
    // avale les erreurs de stockage plein : le store doit savoir si l'écriture a échoué.
    var nativeSetItem = (typeof Storage !== 'undefined' && Storage.prototype && Storage.prototype.setItem) || null;

    var listeners = [];
    var state = { status: 'ok', version: FORMAT_VERSION, readOnly: false };

    function area(session) {
        try {
            return session ? global.sessionStorage : global.localStorage;
        } catch (e) {
            return null;
        }
    }

    function signal(code, detail) {
        for (var i = 0; i < listeners.length; i++) {
            try { listeners[i](code, detail); } catch (e) { /* un écouteur défaillant ne bloque pas les autres */ }
        }
    }

    function rawGet(key, session) {
        var st = area(session);
        if (!st) return null;
        try { return st.getItem(key); } catch (e) { return null; }
    }

    function rawWrite(key, raw, session) {
        var st = area(session);
        if (!st) { signal('indisponible', key); return false; }
        try {
            if (nativeSetItem) nativeSetItem.call(st, key, raw);
            else st.setItem(key, raw);
            return true;
        } catch (e) {
            var plein = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
            signal(plein ? 'stockage-plein' : 'ecriture-impossible', key);
            return false;
        }
    }

    function rawRemove(key, session) {
        var st = area(session);
        if (!st) return;
        try { st.removeItem(key); } catch (e) { /* rien à faire */ }
    }

    function allKeys(session) {
        var st = area(session), out = [];
        if (!st) return out;
        try {
            for (var i = 0; i < st.length; i++) {
                var k = st.key(i);
                if (k !== null) out.push(k);
            }
        } catch (e) { /* liste partielle */ }
        return out;
    }

    function writable(key) {
        if (!state.readOnly) return true;
        signal('lecture-seule', key);
        return false;
    }

    /* ---------- ENCODAGE / DÉCODAGE ---------- */
    function encode(d, key, value) {
        if (d.type === B) {
            if (value === true || value === 'true') return 'true';
            if (value === false || value === 'false') return 'false';
            throw new TypeError('NoraStore : « ' + key + ' » attend vrai ou faux.');
        }
        if (d.type === J) {
            var raw = JSON.stringify(value);
            if (raw === undefined) throw new TypeError('NoraStore : « ' + key + ' » ne peut pas enregistrer une valeur indéfinie.');
            return raw;
        }
        return String(value);
    }

    function decode(d, raw, fallback) {
        if (raw === null || raw === undefined) return fallback;
        if (d.type === B) {
            if (raw === 'true') return true;
            if (raw === 'false') return false;
            return fallback;
        }
        if (d.type === J) {
            try {
                var v = JSON.parse(raw);
                return (v === null || v === undefined) ? fallback : v;
            } catch (e) {
                return fallback;
            }
        }
        return raw;
    }

    /* ---------- API : LIRE / ÉCRIRE ---------- */
    // Renvoie la valeur décodée ; si la clé est absente ou illisible,
    // renvoie « fallback » (ou null si aucun repli n'est fourni).
    function get(key, fallback) {
        var d = def(key);
        var repli = fallback === undefined ? null : fallback;
        var v = decode(d, rawGet(key, d.session), repli);
        return key === 'journalCrises' && !Array.isArray(v) ? repli : v;
    }

    /* ---------- JOURNAL ILLISIBLE ---------- */
    // Un journal abîmé se lit comme un journal vide : la crise suivante l'écraserait.
    // Son texte est d'abord ajouté à journalCrisesIllisible. Renvoie false si la copie n'a pas pu être faite :
    // il ne faut alors rien écrire par-dessus.
    function garderIllisible(raw) {
        if (raw === null || raw === '') return true;
        try { if (Array.isArray(JSON.parse(raw))) return true; } catch (e) { /* illisible */ }
        var copies = decode(KEYS.journalCrisesIllisible, rawGet('journalCrisesIllisible', false), []);
        if (!Array.isArray(copies)) copies = [];
        if (copies.indexOf(raw) !== -1) return true;
        return rawWrite('journalCrisesIllisible', JSON.stringify(copies.concat([raw])), false);
    }
    function copieFaite(key) {
        return key !== 'journalCrises' || garderIllisible(rawGet(key, false));
    }

    // Renvoie true si la valeur a bien été enregistrée.
    function set(key, value) {
        var d = def(key);
        var raw = encode(d, key, value);
        if (!writable(key) || !copieFaite(key)) return false;
        return rawWrite(key, raw, d.session);
    }

    function remove(keyOrKeys) {
        var list = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
        var i, d;
        for (i = 0; i < list.length; i++) def(list[i]);
        if (!writable(list[0])) return false;
        for (i = 0; i < list.length; i++) {
            d = def(list[i]);
            rawRemove(list[i], d.session);
        }
        return true;
    }

    function exists(key) {
        var d = def(key);
        return rawGet(key, d.session) !== null;
    }

    // Texte exactement tel qu'il est stocké (null si absent). Équivalent strict de getItem.
    function getRaw(key) {
        var d = def(key);
        return rawGet(key, d.session);
    }

    // Équivalent strict de setItem, sans contrôle de type. À réserver aux cas
    // où le comportement d'origine doit être reproduit au caractère près.
    function setRaw(key, raw) {
        var d = def(key);
        if (!writable(key) || !copieFaite(key)) return false;
        return rawWrite(key, String(raw), d.session);
    }

    // Clés présentes appartenant à une famille (ex. 'mixer_'), hors clés exactes du registre.
    function listFamily(prefix) {
        var fam = null, i;
        for (i = 0; i < FAMILIES.length; i++) if (FAMILIES[i].prefix === prefix) fam = FAMILIES[i];
        if (!fam) throw new Error('NoraStore : famille inconnue « ' + prefix + ' ».');
        return allKeys(false).filter(function (k) { return findDef(k) === fam; }).sort();
    }

    // Efface tout (réinitialisation de l'app), y compris ce qui n'est gardé que tant que l'appli est ouverte
    // (texte de l'écran Écrire), puis remet le numéro de format.
    // Marche aussi en lecture seule : la demande est d'effacer, il n'y a plus rien à protéger.
    function clearAll() {
        var st = area(false), session = area(true);
        try { st.clear(); } catch (e) { signal('indisponible', VERSION_KEY); return false; }
        try { if (session) session.clear(); } catch (e) { /* rien à faire */ }
        state.status = 'ok';
        state.readOnly = false;
        state.version = FORMAT_VERSION;
        stamp(FORMAT_VERSION);
        return true;
    }

    /* ---------- IDENTIFIANTS DU JOURNAL (chantier 1f) ---------- */
    // Texte exact enregistré dans une crise → identifiant stable. Source :
    // audits/revue-postures-2026-12/table-correspondance-1f.md (validée par Marine le 12/12/2026).
    // On peut AJOUTER des textes (nouvelles formes d'accord de la V2), jamais en retirer ni
    // changer l'identifiant d'un texte : la migration 2 s'en sert.
    // Un texte absent de la table ne reçoit pas d'identifiant et reste tel quel.
    var ID_TEXTES = {
        besoin: {
            'reduire-bruit': ['Réduire le bruit'],
            'etre-noir': ['Être dans le noir / pénombre'],
            'etre-calme': ['Être au calme'],
            'casque': ['Casque / écouteurs'],
            'coucher': ["Me coucher / m'allonger"],
            'asseoir': ["M'asseoir"],
            'boire': ['Boire'],
            'manger': ['Manger'],
            'aller-wc': ['Aller aux WC'],
            'dormir': ['Dormir'],
            'calin': ['Un câlin'],
            'connaitre-heure': ["Connaître l'heure"],
            'appeler-secours': ['Appeler les secours', 'Appeler les secours pour moi'],
            'rester-avec-moi': ["Qu'on reste avec moi", 'Rester avec moi'],
            'attendre': ['Attendre', 'Me laisser du temps'],
            'appeler-pour-moi': ["Qu'on appelle quelqu'un pour moi", "Appeler quelqu'un pour moi"],
            'etre-seule': ['Être seul(e)', 'Être seule', 'Être seul', 'Être seul·e'],
            'etre-accompagnee': ['Être accompagné(e)', 'Être accompagnée', 'Être accompagné', 'Être accompagné·e'],
            'expliquer-situation': ['Comprendre ce qui se passe', "Qu'on m'explique calmement",
                                    "M'expliquer ce qui se passe et ce qui va se passer"],
            'appeler-quelquun': ["Appeler quelqu'un"],
            'ne-pas-toucher': ['Ne pas me toucher'],
            'ne-pas-parler': ['Ne pas me parler'],
            'questions-fermees': ['Me poser des questions fermées (oui / non)'],
            'parler-doucement': ['Me parler doucement, une phrase à la fois'],
            'sortir': ["Sortir d'ici"],
            'annuler-prevu': ['Annuler ce qui est prévu'],
            'gestes-stimming': ['Faire mes gestes de réassurance (stimming)'],
            'odeur-forte': ['Éloigner une odeur forte'],
            'retirer-gene': ['Retirer ce qui me gêne : vêtement, sac'],
            'traitement': ['Prendre mon traitement'],
            'prendre-air': ["Prendre l'air"],
            'rentrer-chez-soi': ['Rentrer chez moi'],
            'ne-pas-deplacer': ['Rester ici, ne pas me déplacer'],
            'rester-distance': ['Rester, mais à distance'],
            'serrer-fort': ['Me serrer fort']
        },
        etat: {
            'surcharge': ['Surchargé(e)', 'Surchargée', 'Surchargé', 'En surcharge'],
            'fatigue': ['Fatigué(e)', 'Fatiguée', 'Fatigué'],
            'confus': ['Confus(e)', 'Confuse', 'Confus'],
            'impuissant': ['Impuissant(e)', 'Impuissante', 'Impuissant'],
            'fige-partiel': ['Figé(e) partiellement', 'Figée partiellement', 'Figé partiellement'],
            'fige-total': ['Figé(e) totalement', 'Figée totalement', 'Figé totalement'],
            'muet': ['Incapable de parler (muet/muette)', 'Incapable de parler'],
            'tendu': ['Tendu(e) (tension musculaire)', 'Tendue (tension musculaire)', 'Tendu (tension musculaire)',
                      'Tendue', 'Tendu', 'Mes muscles sont tendus'],
            'anxieux': ['Anxieux(se)', 'Anxieuse', 'Anxieux'],
            'panique': ['Paniqué(e)', 'Paniquée', 'Paniqué'],
            'stresse': ['Stressé(e)', 'Stressée', 'Stressé'],
            'triste': ['Triste'],
            'colere': ['En colère'],
            'etourdi': ['Étourdi(e)', 'Étourdie', 'Étourdi', "J'ai la tête qui tourne"],
            'nausee': ['Nauséeux(se)', 'Nauséeuse', 'Nauséeux', "J'ai la nausée"],
            'mal-tete': ['Mal à la tête'],
            'coeur-rapide': ['Cœur qui bat vite'],
            'ventre-noue': ['Ventre noué'],
            'chaud': ["J'ai chaud"],
            'froid': ["J'ai froid"],
            'souffle-court': ['Souffle court'],
            'tremble': ['Je tremble'],
            'fourmillements': ['Fourmillements'],
            'besoin-bouger': ['Agité(e), besoin de bouger', 'Agitée, besoin de bouger', 'Agité, besoin de bouger', 'Agité(e)'],
            'besoin-pleurer': ['Besoin de pleurer'],
            'difficulte-respirer': ["J'ai du mal à respirer"],
            'saturation-sociale': ['Saturation sociale'],
            'saturation-cognitive': ['Saturation cognitive'],
            'ne-sais-plus-quoi-faire': ['Je ne sais plus quoi faire'],
            'epuise': ['Épuisé(e)', 'Épuisée', 'Épuisé'],
            'vide-deconnecte': ['Vide, déconnecté(e)', 'Vide, déconnectée', 'Vide, déconnecté'],
            'peur': ["J'ai peur"],
            'honte': ["J'ai honte"],
            'envie-fuir': ['Envie de fuir'],
            // Enregistré, mais jamais compté comme un état dans les statistiques.
            'ressenti-inconnu': ['Je ne sais pas ce que je ressens']
        },
        capacite: {
            'parler': ['Parler'],
            'etre-touchee': ['Être touché(e)', 'Être touchée', 'Être touché'],
            'bouger': ['Bouger'],
            'rester-ici': ['Rester ici'],
            'ecrire': ['Écrire / taper sur un clavier'],
            'lire': ['Lire'],
            'comprendre': ["Comprendre ce qu'on me dit"],
            'repondre': ['Répondre à des questions'],
            'marcher': ['Marcher'],
            'rester-debout': ['Rester debout'],
            'asseoir': ["M'asseoir"],
            'lever': ['Me lever'],
            'proche-autres': ['Être proche des autres'],
            'changer-endroit': ["Changer d'endroit"],
            'attendre': ['Attendre'],
            'concentrer': ['Me concentrer'],
            'prendre-decision': ['Prendre une décision'],
            'arreter': ['Arrêter ce que je fais']
        },
        // Texte enregistré = « Catégorie — Nom » (tiret long). Le déclencheur libre
        // (« Divers — » + texte tapé) est reconnu à part, voir identifiant().
        declencheur: {
            'sensoriel-auditif': ['Sensoriel — Auditif'],
            'sensoriel-visuel': ['Sensoriel — Visuel'],
            'sensoriel-tactile': ['Sensoriel — Tactile'],
            'sensoriel-olfactif': ['Sensoriel — Olfactif'],
            'sensoriel-gout': ['Sensoriel — Goût'],
            'social-conversation-superficielle': ['Social — Conversation superficielle'],
            'social-interaction-imposee': ['Social — Interaction sociale imposée'],
            'social-conflit-relationnel': ['Social — Conflit relationnel'],
            'social-codes-implicites': ['Social — Codes sociaux implicites / non-dits',
                                        'Social — Difficulté de compréhension sociale'],
            'social-appel-telephonique': ['Social — Appel téléphonique', 'Cognitif — Appel téléphonique'],
            'social-epuisement-masking': ['Social — Épuisement dû au masking', 'Social — Épuisement du masking'],
            'social-difficulte-expression': ["Social — Difficulté d'expression"],
            'changement-imprevu': ['Changement — Imprévu'],
            'changement-modification-plan': ['Changement — Modification / annulation de plan'],
            'changement-transition': ['Changement — Transition'],
            'changement-rupture-routine': ['Changement — Rupture de routine'],
            'changement-regle-modifiee': ['Changement — Règle modifiée'],
            'cadre-non-respect-regle': ["Cadre — Non-respect d'une règle établie"],
            'cadre-injustice': ['Cadre — Injustice'],
            'cadre-incoherence-logique': ['Cadre — Incohérence logique'],
            'cadre-limite-personnelle': ['Cadre — Limite personnelle non respectée'],
            'cadre-intrusion-espace': ["Cadre — Intrusion dans l'espace sécurisant"],
            'cadre-decision-imposee': ['Cadre — Décision imposée'],
            'cognitif-trop-informations': ["Cognitif — Trop d'informations simultanées"],
            'cognitif-instructions-floues': ['Cognitif — Instructions floues ou ambiguës'],
            'cognitif-demarches-administratives': ['Cognitif — Démarches administratives'],
            'cognitif-pression-resultat': ['Cognitif — Pression de résultat'],
            'divers-flou': ['Divers — Déclencheur flou ou non identifié']
        }
    };

    // Index inversé, construit une fois : { liste: { texte: identifiant } }.
    var ID_INDEX = {};
    Object.keys(ID_TEXTES).forEach(function (liste) {
        var idx = {};
        Object.keys(ID_TEXTES[liste]).forEach(function (id) {
            ID_TEXTES[liste][id].forEach(function (texte) { idx[texte] = id; });
        });
        ID_INDEX[liste] = idx;
    });

    var DIVERS_LIBRE = 'Divers — ';

    // Identifiant d'un texte du journal, ou null s'il n'est pas reconnu.
    // liste : 'besoin' | 'etat' | 'capacite' | 'declencheur'.
    function identifiant(liste, texte) {
        if (typeof texte !== 'string' || !has(ID_INDEX, liste)) return null;
        if (has(ID_INDEX[liste], texte)) return ID_INDEX[liste][texte];
        if (liste === 'declencheur' && texte.indexOf(DIVERS_LIBRE) === 0) return 'divers-autre';
        return null;
    }

    function estObjet(v) {
        return v !== null && typeof v === 'object' && !Array.isArray(v);
    }

    // Ajoute un identifiant à un élément { label… } ou { nom… } qui n'en a pas encore.
    // Rien n'est retiré ni renommé ; un texte simple (chaîne) est laissé tel quel.
    function marquer(liste, element, champ) {
        if (!estObjet(element) || has(element, 'id')) return;
        var id = identifiant(liste, element[champ]);
        if (id) element.id = id;
    }

    // Ajoute les identifiants à une crise du journal (modifie l'objet reçu et le renvoie).
    // Pour les capacités, rangées par colonnes de textes, on ajoute à côté « capacitesIds » :
    // mêmes colonnes, même ordre, identifiant ou null. Il est recalculé à chaque appel,
    // pour suivre une crise modifiée.
    function identifierCrise(crise) {
        if (!estObjet(crise)) return crise;
        if (Array.isArray(crise.besoins)) crise.besoins.forEach(function (b) { marquer('besoin', b, 'label'); });
        if (Array.isArray(crise.etats)) crise.etats.forEach(function (e) { marquer('etat', e, 'label'); });
        if (Array.isArray(crise.declencheurs)) crise.declencheurs.forEach(function (d) { marquer('declencheur', d, 'nom'); });
        if (estObjet(crise.capacites)) {
            var ids = {};
            Object.keys(crise.capacites).forEach(function (col) {
                var textes = crise.capacites[col];
                if (Array.isArray(textes)) ids[col] = textes.map(function (t) { return identifiant('capacite', t); });
            });
            crise.capacitesIds = ids;
        }
        return crise;
    }

    var COPIE_JOURNAL = 'journalCrisesAvantMigration2';

    /* ---------- SITUATIONS V2 (migration 3, activée à la bascule) ---------- */
    // Décisions de Marine du 11 et du 12/12/2026 (audits/revue-postures-2026-12/decisions-2026-12-11.md).
    // Listes figées ici, et non lues dans nora-data.js : une conversion doit donner le même
    // résultat le jour où elle tourne, quelles que soient les listes de ce moment-là.
    var NOUVEAUX = {
        besoins: ['ne-pas-toucher', 'ne-pas-parler', 'questions-fermees', 'parler-doucement', 'sortir',
                  'annuler-prevu', 'gestes-stimming', 'odeur-forte', 'retirer-gene', 'traitement',
                  'prendre-air', 'rentrer-chez-soi', 'ne-pas-deplacer', 'rester-distance', 'serrer-fort'],
        etats: ['ressenti-inconnu', 'coeur-rapide', 'ventre-noue', 'chaud', 'froid', 'souffle-court',
                'tremble', 'fourmillements', 'besoin-bouger', 'besoin-pleurer', 'difficulte-respirer',
                'saturation-sociale', 'saturation-cognitive', 'ne-sais-plus-quoi-faire', 'epuise',
                'vide-deconnecte', 'peur', 'honte', 'envie-fuir'],
        capacites: ['supporter-bruit', 'supporter-lumiere']
    };
    // Besoin fusionné : ajouté si l'un des deux anciens était coché.
    var FUSION = { id: 'expliquer-situation', anciens: ['comprendre-situation', 'expliquer-calmement'] };
    // Situations de départ, dans l'ordre de l'accueil V2 (atelier 2b).
    var SITUATIONS_DEPART = [
        { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
        { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
        { id: 'secours', emoji: '🚑', nom: 'Secours', default: true },
        { id: 'maison', emoji: '🏠', nom: 'Maison', default: true }
    ];
    var COPIE_SITUATIONS = 'situationsAvantMigration3';

    function lireObjet(raw) {
        if (typeof raw !== 'string') return null;
        try { var v = JSON.parse(raw); return estObjet(v) ? v : null; } catch (e) { return null; }
    }

    function estDepart(id) {
        return SITUATIONS_DEPART.some(function (s) { return s.id === id; });
    }

    // Ajoute les identifiants manquants à section.visibles. Rien n'est retiré.
    // Section absente, ancien booléen, ou liste vide jamais réglée : la V1 y montre déjà
    // tout (voir getProfileConfig), la V2 fera pareil ; on n'y touche pas, sinon la liste
    // ne montrerait plus que les nouveaux éléments.
    function completer(section, ajouts, configuree) {
        if (!estObjet(section) || !Array.isArray(section.visibles)) return;
        if (section.visibles.length === 0 && !configuree) return;
        ajouts.forEach(function (id) {
            if (section.visibles.indexOf(id) === -1) section.visibles.push(id);
        });
    }

    function medicalCache(cfg) {
        if (estObjet(cfg.medical)) return cfg.medical.inclure === false;
        return cfg.medical === false || cfg.afficherMedical === false;
    }

    // Anciens textes libres (question 6, lot 10) : repris seulement s'ils ont été écrits par la personne.
    // Textes proposés par Nora autrefois (figés ici : ils ne changeront plus) ; le prénom et le nom
    // de la présentation d'une situation varient, d'où l'expression régulière.
    var ANCIENS_DEFAUTS = [
        "Je suis une personne autiste verbale, sans déficience intellectuelle. Je suis actuellement en difficulté et je sollicite votre aide.",
        "Cette crise n'est pas un caprice, elle est involontaire. Durant celle-ci, je peux me figer, pleurer, crier, faire des gestes involontaires.\nNormalement, je vous entends et vous comprends mais peux avoir du mal à parler.",
        "Je ne suis pas un danger. Je peux me figer, pleurer, crier, faire des gestes involontaires.\nNormalement, je vous entends et vous comprends mais peux avoir du mal à parler."
    ];
    var PRESENTATION_DEFAUT = /^Bonjour,\nJe m'appelle [^\n]*\.\n\nSi vous voyez ce message, je suis actuellement en difficulté ou en crise autistique\.\nDans cet état, je peux être dans l'incapacité de parler ou de réagir normalement\.\n\nCe n'est pas volontaire\.\nCe n'est pas dangereux\.\nCe n'est pas un malaise médical classique\.\n\nMon état est involontaire et lié à une surcharge du système nerveux\.\nIl peut fluctuer : je peux aller un peu mieux puis moins bien\.\nUne crise peut durer de quelques dizaines de minutes à plusieurs heures\.\n\nJe peux pleurer, trembler, crier, me figer, avoir des mouvements involontaires ou de réassurance \(stim\)\.\.\.\nN'essayez pas de m'empêcher de bouger, cela m'aide à me réguler\.$/;

    function texteEcrit(t) {
        if (typeof t !== 'string') return null;
        var n = t.replace(/\r\n?/g, '\n').trim();
        if (n === '' || ANCIENS_DEFAUTS.indexOf(n) !== -1 || PRESENTATION_DEFAUT.test(n)) return null;
        return n;
    }
    function presentationDe(cfg) {
        if (estObjet(cfg.presentation)) {
            return { texte: texteEcrit(cfg.presentation.texte), masque: cfg.presentation.inclure === false };
        }
        return { texte: texteEcrit(cfg.textePresentation), masque: cfg.presentation === false || cfg.afficherPresentation === false };
    }

    // Convertit une situation (objet modifié et renvoyé). Les anciens champs restent tels quels :
    // la V2 lit « carte » ; la V1, si une ancienne page tourne encore, n'y voit aucune différence.
    function convertirSituation(cfg, id, consignes, signal, anciens) {
        var configuree = !!cfg._userConfigured;
        if (estObjet(cfg.besoins) && Array.isArray(cfg.besoins.visibles) &&
            FUSION.anciens.some(function (a) { return cfg.besoins.visibles.indexOf(a) !== -1; })) {
            completer(cfg.besoins, [FUSION.id], configuree);
        }
        completer(cfg.besoins, NOUVEAUX.besoins, configuree);
        completer(cfg.etats, NOUVEAUX.etats, configuree);
        completer(cfg.capacites, NOUVEAUX.capacites, configuree);

        if (!estObjet(cfg.carte)) cfg.carte = {};
        // Infos médicales cachées : repliées en V2 (« cachées » n'existe plus), et signalées une fois.
        if (medicalCache(cfg)) {
            if (cfg.carte.medical === undefined) cfg.carte.medical = 'replie';
            if (signal.medical.indexOf(id) === -1) signal.medical.push(id);
        }
        if (consignes !== null && cfg.carte.consignes === undefined) cfg.carte.consignes = consignes;
        // Anciens textes : la présentation de la situation, puis (Extérieur) ceux de l'ancienne carte
        // d'urgence. Masqués en V1 : repris quand même et signalés une fois, comme les consignes.
        // Recalculé à chaque passage (la migration peut être rejouée), écrit une seule fois.
        var p = presentationDe(cfg), aPropos = [];
        if (p.texte !== null) { aPropos.push(p.texte); if (p.masque) signal.textesMasques = true; }
        (anciens || []).forEach(function (a) { aPropos.push(a.texte); if (a.masque) signal.textesMasques = true; });
        if (aPropos.length > 0 && cfg.carte.aPropos === undefined) cfg.carte.aPropos = aPropos;
        // Situation créée par la personne : réglages de départ d'Extérieur.
        if (!estDepart(id) && cfg.carte.modele === undefined) cfg.carte.modele = 'exterieur';
        return cfg;
    }

    /* ---------- MIGRATIONS ---------- */
    // MIGRATIONS[n] fait passer une table { clé: texte brut } du format n-1 au format n.
    // Règles : modifier la table reçue, ne jamais toucher au stockage directement,
    // et pouvoir être rejouée sans dégât (une interruption relance la migration).
    var MIGRATIONS = {
        // 0 → 1 : reprise de l'ancienne clé « medicalData » (conversion faite jusqu'ici par carte.html).
        1: function (data) {
            if (data.infosMedicales || !data.medicalData) return;
            var old;
            try { old = JSON.parse(data.medicalData); } catch (e) { return; }
            if (!old || typeof old !== 'object') return;
            data.infosMedicales = JSON.stringify({
                groupeSanguin:   old.bloodType || '',
                allergiesMedic:  old.drugAllergies || '',
                autresAllergies: old.otherAllergies || '',
                traitements:     old.currentTreatment || '',
                antecedents:     old.medicalHistory || '',
                autresInfos:     old.otherInfo || ''
            });
            delete data.medicalData;
        },
        // 1 → 2 (chantier 1f) : identifiants dans le journal, à côté des textes, jamais à leur place.
        // Copie complète du journal d'abord, une seule fois. Journal illisible : laissé tel quel.
        2: function (data) {
            if (typeof data.journalCrises !== 'string') return;
            var journal;
            try { journal = JSON.parse(data.journalCrises); } catch (e) { return; }
            if (!Array.isArray(journal)) return;
            var converti = JSON.stringify(journal.map(identifierCrise));
            if (!has(data, COPIE_JOURNAL)) data[COPIE_JOURNAL] = data.journalCrises;
            // Le journal est remis en fin de table : init() écrit dans l'ordre de la table,
            // la copie est donc enregistrée avant le journal converti.
            delete data.journalCrises;
            data.journalCrises = converti;
        },
        // 2 → 3 (bascule V2) : situations au modèle V2. Activée au lot 16 (choix B de
        // Marine, 12/12/2026 : à la bascule, pas avant).
        3: function (data) {
            var k, i, changes = {}, suppressions = [];

            // 1. Copie de tout ce qui va être touché, une seule fois, avant toute conversion.
            var copie = null;
            if (!has(data, COPIE_SITUATIONS)) {
                var avant = {};
                for (k in data) {
                    if (has(data, k) && (k === 'contextes' || k.indexOf('contexte_') === 0 ||
                        k === 'carteConsignes' || k === 'carteShowConsignes')) avant[k] = data[k];
                }
                copie = JSON.stringify(avant);
            }

            // 2. Mode simplifié → Extérieur, et interrupteur « Une seule carte » allumé.
            //    L'ancienne Extérieur est gardée à part ; les autres situations ne bougent pas.
            //    contexte_commun et contexte_messageUnique restent stockés (plus lus en V2).
            var lus = {};
            if (data.contexte_messageUnique === 'true') {
                if (!has(data, 'contexteExterieurAvantV2') && lireObjet(data.contexte_exterieur)) {
                    changes.contexteExterieurAvantV2 = data.contexte_exterieur;
                }
                var commun = lireObjet(data.contexte_commun);
                // Contenu commun jamais réglé : Extérieur repart de ses réglages de départ.
                if (commun) lus.exterieur = commun;
                else if (has(data, 'contexte_exterieur')) suppressions.push('contexte_exterieur');
                changes.uneSeuleCarte = 'true';
            }

            // 3. Liste et ordre des situations : Extérieur, Travail, Secours, Maison, puis les autres.
            var liste = null;
            try { liste = JSON.parse(data.contextes); } catch (e) { liste = null; }
            var ids;
            if (Array.isArray(liste)) {
                var depart = SITUATIONS_DEPART.map(function (s) {
                    var trouve = null;
                    liste.forEach(function (c) { if (!trouve && estObjet(c) && c.id === s.id) trouve = c; });
                    return trouve || { id: s.id, emoji: s.emoji, nom: s.nom, default: true };
                });
                var autres = liste.filter(function (c) { return !(estObjet(c) && estDepart(c.id)); });
                var ordonnee = depart.concat(autres);
                var rawListe = JSON.stringify(ordonnee);
                if (rawListe !== data.contextes) changes.contextes = rawListe;
                ids = ordonnee.filter(estObjet).map(function (c) { return c.id; });
            } else {
                ids = SITUATIONS_DEPART.map(function (s) { return s.id; });
            }

            // 4. Chaque situation : nouveaux éléments, médical, consignes, modèle.
            //    Consignes : seulement celles que la personne a écrites ; sinon, consignes
            //    de départ de la V2 (« NE PAS M'EMMENER AUX URGENCES » n'en fait plus partie).
            var consignes = (typeof data.carteConsignes === 'string' && data.carteConsignes.trim() !== '')
                ? data.carteConsignes : null;
            var signal = { medical: [], consignesMasquees: consignes !== null && data.carteShowConsignes === 'false' };
            // Textes de l'ancienne carte d'urgence (pour un inconnu) : rattachés à Extérieur.
            var anciensCarte = [['cartePresentation', 'carteShowPresentation'], ['carteInformations', 'carteShowInformations'],
                ['carteRemarques', 'carteShowRemarques']].map(function (c) {
                return { texte: texteEcrit(data[c[0]]), masque: data[c[1]] === 'false' };
            }).filter(function (a) { return a.texte !== null; });
            ids.forEach(function (id) {
                if (typeof id !== 'string' || !SUFFIXE_VALIDE.test(id)) return;
                var cle = 'contexte_' + id;
                var cfg = has(lus, id) ? lus[id]
                        : suppressions.indexOf(cle) !== -1 ? null
                        : has(data, cle) ? lireObjet(data[cle]) : null;
                if (cfg === null && has(data, cle) && suppressions.indexOf(cle) === -1) return; // illisible : laissé tel quel
                var anciens = id === 'exterieur' ? anciensCarte : [];
                if (cfg === null) {
                    // Rien d'enregistré : les réglages de départ suffisent, sauf s'il y a à écrire.
                    if (consignes === null && anciens.length === 0 && estDepart(id)) return;
                    cfg = {};
                }
                var raw = JSON.stringify(convertirSituation(cfg, id, consignes, signal, anciens));
                if (raw !== data[cle]) changes[cle] = raw;
                i = suppressions.indexOf(cle);
                if (i !== -1) suppressions.splice(i, 1);
            });
            if (signal.medical.length > 0 || signal.consignesMasquees || signal.textesMasques) {
                changes.signalementBasculeV2 = JSON.stringify(signal);
            }

            // 5. Application. La copie est posée en premier, puis chaque clé changée est remise
            //    en fin de table : init() écrit dans l'ordre de la table et s'arrête à la
            //    première écriture ratée, la copie est donc toujours enregistrée avant le reste.
            if (copie !== null) data[COPIE_SITUATIONS] = copie;
            for (k in changes) {
                if (!has(changes, k)) continue;
                delete data[k];
                data[k] = changes[k];
            }
            suppressions.forEach(function (cle) { delete data[cle]; });
        }
    };

    function migrateMap(data, from) {
        for (var v = from + 1; v <= FORMAT_VERSION; v++) {
            if (typeof MIGRATIONS[v] !== 'function') throw new Error('NoraStore : migration ' + v + ' manquante.');
            MIGRATIONS[v](data);
        }
        return data;
    }

    function stamp(version) {
        return rawWrite(VERSION_KEY, String(version), false);
    }

    function readStoredVersion() {
        var raw = rawGet(VERSION_KEY, false);
        if (raw === null) return null;
        var n = parseInt(raw, 10);
        return (isFinite(n) && n >= 0) ? n : 0;
    }

    function init() {
        state.status = 'ok';
        state.readOnly = false;
        state.version = FORMAT_VERSION;

        if (!area(false)) {
            state.status = 'indisponible';
            return state.status;
        }

        var stored = readStoredVersion();
        if (stored === null) {
            // Aucun numéro : installation neuve (rien à convertir) ou données d'avant le socle (format 0).
            if (allKeys(false).length === 0) { stamp(FORMAT_VERSION); return state.status; }
            stored = 0;
        }

        if (stored > FORMAT_VERSION) {
            // Données écrites par une version plus récente de l'app que ce fichier
            // (page servie depuis un ancien cache) : on n'écrit plus rien.
            state.status = 'obsolete';
            state.readOnly = true;
            state.version = stored;
            return state.status;
        }

        if (stored < FORMAT_VERSION) {
            var before = {}, after = {}, k;
            allKeys(false).forEach(function (key) {
                var raw = rawGet(key, false);
                if (raw !== null) { before[key] = raw; after[key] = raw; }
            });
            try {
                migrateMap(after, stored);
            } catch (e) {
                state.status = 'erreur-migration';
                state.readOnly = true;
                state.version = stored;
                return state.status;
            }
            // Écritures d'abord, suppressions ensuite, numéro en dernier :
            // si quelque chose s'interrompt, le numéro reste l'ancien et la migration sera rejouée.
            // On s'arrête à la première écriture ratée : rien n'est écrit après elle
            // (la copie du journal de la migration 2 passe ainsi toujours avant le journal converti).
            var ok = true;
            for (k in after) {
                if (has(after, k) && k !== VERSION_KEY && after[k] !== before[k] && !rawWrite(k, after[k], false)) { ok = false; break; }
            }
            if (ok) {
                for (k in before) {
                    if (has(before, k) && k !== VERSION_KEY && !has(after, k)) rawRemove(k, false);
                }
                ok = stamp(FORMAT_VERSION);
            }
            if (!ok) {
                state.status = 'erreur-migration';
                state.readOnly = true;
                state.version = stored;
            }
        }
        return state.status;
    }

    /* ---------- SAUVEGARDE : EXPORT ---------- */
    function isBackupKey(key) {
        var d = findDef(key);
        return !!(d && BACKUP_CATS[d.cat] && !d.session);
    }

    // Pas de champ « version » dans le fichier : une ancienne page de paramètres encore
    // en cache le refuse alors (« Fichier invalide ») au lieu de l'importer de travers.
    function exportBackup() {
        var stockage = {};
        allKeys(false).sort().forEach(function (key) {
            if (!isBackupKey(key)) return;
            var raw = rawGet(key, false);
            if (raw !== null) stockage[key] = raw;
        });
        return {
            app: 'nora',
            type: 'sauvegarde',
            formatVersion: state.status === 'ok' ? FORMAT_VERSION : state.version,
            dateExport: new Date().toISOString(),
            stockage: stockage
        };
    }

    /* ---------- SAUVEGARDE : ANCIENS FICHIERS (2.0 à 2.9) ---------- */
    function stripTags(v) {
        return typeof v === 'string' ? v.replace(/<[^>]*>/g, '') : '';
    }

    // Convertit un fichier de l'ancien format « à plat » en table { clé: texte brut } (format 0).
    // Reprend les règles de l'ancien import de parametres.html, avec deux corrections :
    // les contextes sont reconnus à leur structure (et non au seul numéro '2.0'),
    // et les volumes du mixeur sont acceptés de 0 à 100 (échelle réellement utilisée).
    function legacyToMap(file) {
        var m = {};
        var arr = function (v) { return Array.isArray(v) ? v : []; };
        var obj = function (v) { return (v !== null && typeof v === 'object' && !Array.isArray(v)) ? v : {}; };
        var bool = function (v) { return (v === 'true' || v === 'false') ? v : 'false'; };
        var json = function (v) { return JSON.stringify(v); };

        m.userPrenom = stripTags(file.prenom);
        m.userNom = stripTags(file.nom);
        m.contactsUrgence = json(arr(file.contacts));
        m.carteContacts = json(arr(file.carteContacts));
        m.infosMedicales = json(obj(file.infosMedicales));
        m.journalCrises = json(arr(file.journalCrises));

        ['carteConsignes', 'carteInformations', 'carteRemarques', 'cartePresentation',
         'playlistName', 'lienPlaylist', 'customInhale', 'customExhale',
         'timerLastDuration', 'timerSonMode', 'timerFinMode', 'timerStyle'].forEach(function (k) {
            if (file[k]) m[k] = stripTags(String(file[k]));
        });
        if (file.carteContactsNote !== undefined) m.carteContactsNote = stripTags(file.carteContactsNote);

        ['carteShowIdentity', 'carteShowPresentation', 'carteShowConsignes', 'carteShowInformations',
         'carteShowContacts', 'carteShowRemarques', 'carteMedical', 'carteContactsInitialized',
         'cartesShowIcons', 'partageAvecPosition'].forEach(function (k) {
            if (file[k]) m[k] = bool(file[k]);
        });

        ['cartesCommunication', 'mixerPresets', 'breathingSessions', 'listeConseils'].forEach(function (k) {
            if (file[k]) m[k] = json(arr(file[k]));
        });

        var c = file.contextes;
        if (c && typeof c === 'object') {
            m.contexte_messageUnique = c.messageUnique ? 'true' : 'false';
            if (Array.isArray(c.liste)) {
                m.contextes = json(c.liste);
                var commun = obj(c.commun);
                if (Object.keys(commun).length > 0) m.contexte_commun = json(commun);
                var configs = obj(c.configs);
                Object.keys(configs).forEach(function (id) {
                    if (id === 'commun' || id === 'messageUnique') return;
                    var cfg = obj(configs[id]);
                    if (Object.keys(cfg).length > 0) m['contexte_' + id] = json(cfg);
                });
            } else {
                ['maison', 'exterieur', 'travail', 'secours'].forEach(function (id) {
                    if (c[id] && typeof c[id] === 'object' && Object.keys(c[id]).length > 0) {
                        m['contexte_' + id] = json(c[id]);
                    }
                });
            }
        }

        var vols = file.mixerVolumes;
        if (vols && typeof vols === 'object') {
            Object.keys(vols).forEach(function (k) {
                if (k.indexOf('mixer_') === 0 && k.length > 6 && volumeValide(vols[k])) m[k] = String(vols[k]);
            });
        }
        return m;
    }

    /* ---------- SAUVEGARDE : IMPORT ---------- */
    // Renvoie le texte à stocker, ou null si la valeur n'est pas acceptable pour cette clé.
    // nettoyer : true pour un fichier de l'ancien format seulement. Au nouveau format, le texte
    // est gardé tel quel (« Pouls < 60 ou > 120 » ne doit pas perdre ses signes) ; l'affichage
    // passe par textContent ou escapeHtml, donc rien ne peut s'exécuter.
    function validate(d, raw, nettoyer) {
        if (typeof raw !== 'string') return null;
        if (d.type === B) return (raw === 'true' || raw === 'false') ? raw : null;
        if (d.type === J) {
            var v;
            try { v = JSON.parse(raw); } catch (e) { return null; }
            if (d.forme === 'liste' && !Array.isArray(v)) return null;
            if (d.forme === 'objet' && (v === null || typeof v !== 'object' || Array.isArray(v))) return null;
            if (d.valide && !d.valide(v)) return null;
            return raw;
        }
        if (d.valide && !d.valide(raw)) return null;
        // Même nettoyage que l'ancien import, limité aux textes simples des anciens fichiers.
        return nettoyer ? stripTags(raw) : raw;
    }

    function fail(code, detail) {
        return { ok: false, erreur: code, detail: detail || null };
    }

    // Éléments illisibles d'une liste (vides, d'un autre type) : retirés, le reste est gardé.
    // Une seule crise ou un seul contact vide suffisait à bloquer la page qui les affiche.
    var MORCEAUX = {
        journalCrises: lireCrise, contactsUrgence: objetOuRien, contextes: objetOuRien, cartesCommunication: objetOuRien,
        mixerPresets: objetOuRien, breathingSessions: objetOuRien,
        carteContacts: function (v) { return typeof v === 'string' || typeof v === 'number' ? v : null; }
    };
    function objetOuRien(v) { return estObjet(v) ? v : null; }
    function texteSeul(v) { return typeof v === 'string'; }

    // Renvoie la crise telle quelle si elle est saine, sinon une copie sans ses parties illisibles.
    function lireCrise(crise) {
        if (!estObjet(crise)) return null;
        var c = {}, abimee = false, k;
        for (k in crise) if (has(crise, k)) c[k] = crise[k];
        function garder(objet, cle, valide) {
            var v = objet[cle];
            if (v === undefined || v === null) return;
            if (!Array.isArray(v)) { delete objet[cle]; abimee = true; return; }
            var sains = v.filter(valide);
            if (sains.length !== v.length) { objet[cle] = sains; abimee = true; }
        }
        ['besoins', 'etats', 'declencheurs'].forEach(function (cle) {
            garder(c, cle, function (v) { return texteSeul(v) || estObjet(v); });
        });
        if (c.capacites !== undefined && c.capacites !== null) {
            if (!estObjet(c.capacites)) { delete c.capacites; abimee = true; }
            else {
                var cols = {};
                for (k in c.capacites) if (has(c.capacites, k)) cols[k] = c.capacites[k];
                Object.keys(cols).forEach(function (col) { garder(cols, col, texteSeul); });
                c.capacites = cols;
            }
        }
        ['remarques', 'duree', 'typeCrise', 'typeManifestation'].forEach(function (cle) {
            if (typeof c[cle] === 'number') { if (cle !== 'duree') { c[cle] = String(c[cle]); abimee = true; } }
            else if (c[cle] !== undefined && c[cle] !== null && !texteSeul(c[cle])) { delete c[cle]; abimee = true; }
        });
        // capacitesIds suit l'ordre des capacités : recalculé quand on en a retiré.
        return abimee ? identifierCrise(c) : crise;
    }

    // Renvoie { raw, partielle } ; raw est null si rien n'est lisible, et inchangé si tout est sain.
    function trierListe(key, raw) {
        if (!has(MORCEAUX, key)) return { raw: raw, partielle: false };
        var avant = JSON.parse(raw);
        var apres = avant.map(MORCEAUX[key]).filter(function (v) { return v !== null; });
        var pareil = apres.length === avant.length && apres.every(function (v, i) { return v === avant[i]; });
        if (pareil) return { raw: raw, partielle: false };
        return apres.length === 0 ? { raw: null, partielle: false } : { raw: JSON.stringify(apres), partielle: true };
    }

    function estVide(v) {
        if (v === null || v === undefined || v === '') return true;
        if (Array.isArray(v)) return v.every(estVide);
        return typeof v === 'object' && Object.keys(v).every(function (k) { return estVide(v[k]); });
    }

    // Vrai si cette clé porte quelque chose que la personne a écrit ou réglé.
    // Ne comptent pas : l'avancement du tutoriel, une valeur vide, les situations de départ jamais changées,
    // et les oui / non des anciens fichiers (ils y étaient toujours écrits, même sans aucune donnée).
    function porteDonnee(key, raw, ancien) {
        var d = findDef(key);
        if (d.cat === 'etat' || (ancien && d.type === B)) return false;
        if (d.type !== J) return raw !== '';
        var v = JSON.parse(raw);
        if (key === 'contextes') {
            return v.some(function (c) {
                return c.visible === false || !SITUATIONS_DEPART.some(function (s) { return s.id === c.id && s.nom === c.nom && s.emoji === c.emoji; });
            });
        }
        return !estVide(v);
    }

    // Lit un fichier sans rien écrire. Renvoie { ok: true, clean, ignorees, refusees, partielles } ou un échec.
    function preparerImport(file) {
        if (!file || typeof file !== 'object' || Array.isArray(file)) return fail('fichier-invalide');

        var map = {}, from, k, ancien = false;
        if (file.app === 'nora' && file.stockage && typeof file.stockage === 'object' && !Array.isArray(file.stockage)) {
            from = parseInt(file.formatVersion, 10);
            if (!isFinite(from) || from < 0) return fail('fichier-invalide');
            for (k in file.stockage) if (has(file.stockage, k)) map[k] = file.stockage[k];
        } else if (file.version && (has(file, 'journalCrises') || has(file, 'infosMedicales'))) {
            // Beaucoup de fichiers étrangers ont un champ « version ». Toutes les anciennes sauvegardes
            // de Nora (1.0 à 2.9) contiennent aussi ces deux champs, même vides.
            from = 0;
            ancien = true;
            map = legacyToMap(file);
        } else {
            return fail('aucune-donnee');
        }
        if (from > FORMAT_VERSION) return fail('sauvegarde-trop-recente');

        try { migrateMap(map, from); } catch (e) { return fail('migration'); }

        var clean = {}, ignored = [], refused = [], partial = [], utile = false;
        for (k in map) {
            if (!has(map, k)) continue;
            if (!isBackupKey(k)) { ignored.push(k); continue; }
            var checked = validate(findDef(k), map[k], ancien);
            if (checked !== null) {
                var tri = trierListe(k, checked);
                checked = tri.raw;
                if (tri.partielle) partial.push(k);
            }
            if (checked === null) { refused.push(k); continue; }
            clean[k] = checked;
            if (porteDonnee(k, checked, ancien)) utile = true;
        }
        if (!utile) return fail('aucune-donnee');
        return { ok: true, clean: clean, ignorees: ignored, refusees: refused, partielles: partial };
    }

    // Pour prévenir dès le choix du fichier, avant la question « Tout remplacer ? ».
    function checkBackup(file) {
        var p = preparerImport(file);
        return p.ok ? { ok: true } : p;
    }

    // Remplace toutes les données sauvegardables par celles du fichier.
    // Ne touche ni à une crise en cours, ni aux clés de navigation.
    // Une donnée abîmée (ou un lien de playlist en http://) est mise de côté, le reste est
    // restauré (décision de Marine du 12 décembre 2026) : sa clé est listée dans « refusees »,
    // et libelleRefus(clé) donne la phrase à montrer.
    // Un fichier sans aucune donnée de Nora est refusé : l'importer effacerait tout.
    // Renvoie { ok: true, importees, ignorees, refusees, partielles } ou { ok: false, erreur, detail }.
    // Codes d'erreur : 'fichier-invalide', 'aucune-donnee', 'sauvegarde-trop-recente', 'migration',
    // 'stockage-plein', 'lecture-seule'.
    function importBackup(file) {
        if (state.readOnly) return fail('lecture-seule');
        // Tout est contrôlé avant la moindre écriture.
        var prepare = preparerImport(file);
        if (!prepare.ok) return prepare;
        var clean = prepare.clean, k;

        var snapshot = {};
        allKeys(false).forEach(function (key) {
            if (isBackupKey(key)) snapshot[key] = rawGet(key, false);
        });
        var copieAvant = rawGet('journalCrisesIllisible', false);
        for (k in snapshot) if (has(snapshot, k)) rawRemove(k, false);

        var ok = garderIllisible(has(snapshot, 'journalCrises') ? snapshot.journalCrises : null), count = 0;
        for (k in clean) {
            if (!ok) break;
            if (!has(clean, k)) continue;
            if (!rawWrite(k, clean[k], false)) { ok = false; break; }
            count++;
        }
        if (ok) ok = stamp(FORMAT_VERSION);

        if (!ok) {
            // Retour à l'état d'avant : ces valeurs tenaient déjà dans le stockage.
            for (k in clean) if (has(clean, k)) rawRemove(k, false);
            if (copieAvant === null) rawRemove('journalCrisesIllisible', false);
            else rawWrite('journalCrisesIllisible', copieAvant, false);
            for (k in snapshot) if (has(snapshot, k) && snapshot[k] !== null) rawWrite(k, snapshot[k], false);
            return fail('stockage-plein');
        }
        // Les données restaurées existent dans un fichier : c'est une sauvegarde récente,
        // le rappel de l'accueil ne doit pas dire « pas encore de sauvegarde ».
        rawWrite('lastExportDate', new Date().toISOString(), false);
        return { ok: true, importees: count, ignorees: prepare.ignorees, refusees: prepare.refusees, partielles: prepare.partielles };
    }

    /* ---------- DONNÉES MISES DE CÔTÉ À L'IMPORT ---------- */
    // Une phrase simple par donnée, sans nom technique.
    var REFUS = {
        userPrenom: "Ton prénom n'a pas pu être repris.",
        userNom: "Ton nom n'a pas pu être repris.",
        userNaissance: "Ta date de naissance n'a pas pu être reprise.",
        profilAccord: "Ton choix d'accord (féminin, masculin ou sans accord) n'a pas pu être repris.",
        profilAccordDemande: "Ton choix d'accord n'a pas pu être repris.",
        profilAdaptations: "Tes adaptations n'ont pas pu être reprises.",
        profilPictos: "Ton choix d'images dans les listes n'a pas pu être repris.",
        carteQuestionAutisteFaite: "Ta réponse sur le mot « autiste » n'a pas pu être reprise.",
        repondreVoix: "Ton choix de voix pour l'écran Répondre n'a pas pu être repris.",
        voixLecture: "Ton choix de voix pour la lecture n'a pas pu être repris.",
        commentAider: "Tes phrases de « Comment m'aider » n'ont pas pu être reprises.",
        contactsUrgence: "Tes contacts d'urgence n'ont pas pu être repris.",
        infosMedicales: "Tes informations médicales n'ont pas pu être reprises.",
        carteContacts: "Les contacts de ta carte d'urgence n'ont pas pu être repris.",
        carteConsignes: "Les consignes de ta carte d'urgence n'ont pas pu être reprises.",
        carteInformations: "Les informations de ta carte d'urgence n'ont pas pu être reprises.",
        carteRemarques: "Les remarques de ta carte d'urgence n'ont pas pu être reprises.",
        cartePresentation: "La présentation de ta carte d'urgence n'a pas pu être reprise.",
        carteContactsNote: "La note sur les contacts de ta carte d'urgence n'a pas pu être reprise.",
        contextes: "La liste de tes contextes n'a pas pu être reprise.",
        contexte_messageUnique: "Ton choix « un seul message pour tous les contextes » n'a pas pu être repris.",
        contexte_commun: "Ton profil commun n'a pas pu être repris.",
        uneSeuleCarte: "Ton choix « une seule carte pour toutes les situations » n'a pas pu être repris.",
        contexteExterieurAvantV2: "L'ancienne version de ta situation Extérieur n'a pas pu être reprise.",
        signalementBasculeV2: "Un message prévu pour le passage à la nouvelle version n'a pas pu être repris.",
        journalCrises: "Ton journal des crises n'a pas pu être repris.",
        cartesCommunication: "Tes phrases prêtes n'ont pas pu être reprises.",
        partageAvecPosition: "Ton réglage du partage de position n'a pas pu être repris.",
        rappelSauvegarde: "Ton réglage du rappel de sauvegarde n'a pas pu être repris.",
        mixerPresets: "Tes ambiances sonores enregistrées n'ont pas pu être reprises.",
        playlistName: "Le nom de ta playlist n'a pas pu être repris.",
        lienPlaylist: "Le lien de ta playlist n'a pas pu être repris (il doit commencer par https://).",
        breathingSessions: "Tes programmes de respiration n'ont pas pu être repris.",
        customInhale: "Ton rythme de respiration personnalisé n'a pas pu être repris.",
        customExhale: "Ton rythme de respiration personnalisé n'a pas pu être repris.",
        listeConseils: "Tes conseils n'ont pas pu être repris."
    };
    function libelleRefus(key) {
        if (has(REFUS, key)) return REFUS[key];
        if (key.indexOf('carteShow') === 0 || key === 'carteMedical') return "Un réglage d'affichage de ta carte d'urgence n'a pas pu être repris.";
        if (key.indexOf('carte') === 0) return "L'état de configuration de ta carte d'urgence n'a pas pu être repris.";
        if (key === 'cartesShowIcons') return "Un réglage de tes phrases prêtes n'a pas pu être repris.";
        if (key.indexOf('contexte_') === 0) return "Les réglages d'un de tes contextes n'ont pas pu être repris.";
        if (key.indexOf('mixer_') === 0) return "Le volume d'un son du mixeur n'a pas pu être repris.";
        if (key.indexOf('timer') === 0) return "Un réglage du minuteur n'a pas pu être repris.";
        if (key.indexOf('onboarding') === 0 || key.indexOf('tutoriel') === 0) return "L'avancement du tutoriel n'a pas pu être repris.";
        return "Une donnée n'a pas pu être reprise.";
    }
    var PARTIES = {
        journalCrises: 'ton journal des crises',
        contactsUrgence: "tes contacts d'urgence",
        carteContacts: "tes contacts d'urgence",
        contextes: 'tes situations',
        cartesCommunication: 'tes phrases prêtes',
        mixerPresets: 'tes ambiances sonores',
        breathingSessions: 'tes programmes de respiration'
    };
    // Phrases sans doublon, dans l'ordre des clés : données refusées, puis données reprises en partie.
    function messagesRefus(keys, partielles) {
        var out = [];
        function ajouter(t) { if (out.indexOf(t) === -1) out.push(t); }
        (keys || []).forEach(function (k) { ajouter(libelleRefus(k)); });
        (partielles || []).forEach(function (k) { ajouter('Une partie de ' + PARTIES[k] + ' était illisible. Le reste est repris.'); });
        return out;
    }

    /* ---------- DIAGNOSTIC ---------- */
    // Clés présentes dans le stockage mais absentes du registre (sert aux tests).
    function unknownKeys() {
        return allKeys(false).filter(function (k) { return k !== VERSION_KEY && !findDef(k); }).sort();
    }

    function describe() {
        var out = { cles: {}, familles: [] }, k;
        for (k in KEYS) if (has(KEYS, k)) out.cles[k] = { type: KEYS[k].type, cat: KEYS[k].cat, session: !!KEYS[k].session };
        FAMILIES.forEach(function (f) { out.familles.push({ prefix: f.prefix, type: f.type, cat: f.cat }); });
        return out;
    }

    // fn(code, detail) — codes : 'stockage-plein', 'ecriture-impossible', 'indisponible', 'lecture-seule'.
    function onProblem(fn) {
        if (typeof fn === 'function') listeners.push(fn);
    }

    init();

    global.NoraStore = {
        FORMAT_VERSION: FORMAT_VERSION,
        get: get,
        set: set,
        remove: remove,
        has: exists,
        getRaw: getRaw,
        setRaw: setRaw,
        listFamily: listFamily,
        clearAll: clearAll,
        messagesRefus: messagesRefus,
        identifiant: identifiant,
        identifierCrise: identifierCrise,
        exportBackup: exportBackup,
        checkBackup: checkBackup,
        importBackup: importBackup,
        unknownKeys: unknownKeys,
        describe: describe,
        onProblem: onProblem,
        // 'ok' | 'obsolete' | 'erreur-migration' | 'indisponible'
        get status() { return state.status; },
        get readOnly() { return state.readOnly; },
        get formatVersion() { return state.version; },
        _init: init,
        _migrations: MIGRATIONS,
        _migrateMap: migrateMap,
        _legacyToMap: legacyToMap,
        _idTextes: ID_TEXTES
    };
})(typeof window !== 'undefined' ? window : globalThis);
