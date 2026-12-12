/**
 * NORA-STORE.JS
 * Seul point d'accès au stockage du navigateur (localStorage / sessionStorage).
 *
 * - Toutes les clés autorisées sont déclarées dans le registre ci-dessous.
 *   Une clé absente du registre provoque une erreur : c'est voulu (faute de frappe = bug visible).
 * - Le format des données porte un numéro (clé « noraFormatVersion »).
 *   Format 1 = disposition historique des clés, inchangée : les pages pas encore
 *   migrées et les pages migrées lisent et écrivent exactement les mêmes valeurs.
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

    var FORMAT_VERSION = 1;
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

        // Journal
        journalCrises:            { type: J, forme: 'liste', cat: 'donnee' },

        // Cartes de communication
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
        currentCapacites:         { type: J, forme: 'objet', cat: 'crise' },
        currentBesoins:           { type: J, forme: 'liste', cat: 'crise' },
        currentEtats:             { type: J, forme: 'liste', cat: 'crise' },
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
        return decode(d, rawGet(key, d.session), fallback === undefined ? null : fallback);
    }

    // Renvoie true si la valeur a bien été enregistrée.
    function set(key, value) {
        var d = def(key);
        var raw = encode(d, key, value);
        if (!writable(key)) return false;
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
        if (!writable(key)) return false;
        return rawWrite(key, String(raw), d.session);
    }

    // Clés présentes appartenant à une famille (ex. 'mixer_'), hors clés exactes du registre.
    function listFamily(prefix) {
        var fam = null, i;
        for (i = 0; i < FAMILIES.length; i++) if (FAMILIES[i].prefix === prefix) fam = FAMILIES[i];
        if (!fam) throw new Error('NoraStore : famille inconnue « ' + prefix + ' ».');
        return allKeys(false).filter(function (k) { return findDef(k) === fam; }).sort();
    }

    // Efface tout le stockage local (réinitialisation de l'app), puis remet le numéro de format.
    function clearAll() {
        if (!writable(VERSION_KEY)) return false;
        var st = area(false);
        if (!st) return false;
        try { st.clear(); } catch (e) { return false; }
        stamp(FORMAT_VERSION);
        return true;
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
            var ok = true;
            for (k in after) {
                if (has(after, k) && k !== VERSION_KEY && after[k] !== before[k]) ok = rawWrite(k, after[k], false) && ok;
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
            return raw;
        }
        if (d.valide && !d.valide(raw)) return null;
        // Même nettoyage que l'ancien import, limité aux textes simples des anciens fichiers.
        return nettoyer ? stripTags(raw) : raw;
    }

    function fail(code, detail) {
        return { ok: false, erreur: code, detail: detail || null };
    }

    // Remplace toutes les données sauvegardables par celles du fichier.
    // Ne touche ni à une crise en cours, ni aux clés de navigation.
    // Une donnée abîmée (ou un lien de playlist en http://) est mise de côté, le reste est
    // restauré (décision de Marine du 12 décembre 2026) : sa clé est listée dans « refusees »,
    // et libelleRefus(clé) donne la phrase à montrer.
    // Renvoie { ok: true, importees, ignorees, refusees } ou { ok: false, erreur, detail }.
    // Codes d'erreur : 'fichier-invalide', 'sauvegarde-trop-recente', 'migration',
    // 'stockage-plein', 'lecture-seule'.
    function importBackup(file) {
        if (state.readOnly) return fail('lecture-seule');
        if (!file || typeof file !== 'object' || Array.isArray(file)) return fail('fichier-invalide');

        var map = {}, from, k, ancien = false;
        if (file.app === 'nora' && file.stockage && typeof file.stockage === 'object' && !Array.isArray(file.stockage)) {
            from = parseInt(file.formatVersion, 10);
            if (!isFinite(from) || from < 0) return fail('fichier-invalide');
            for (k in file.stockage) if (has(file.stockage, k)) map[k] = file.stockage[k];
        } else if (file.version) {
            from = 0;
            ancien = true;
            map = legacyToMap(file);
        } else {
            return fail('fichier-invalide');
        }
        if (from > FORMAT_VERSION) return fail('sauvegarde-trop-recente');

        try { migrateMap(map, from); } catch (e) { return fail('migration'); }

        // Tout est contrôlé avant la moindre écriture.
        var clean = {}, ignored = [], refused = [];
        for (k in map) {
            if (!has(map, k)) continue;
            if (!isBackupKey(k)) { ignored.push(k); continue; }
            var checked = validate(findDef(k), map[k], ancien);
            if (checked === null) { refused.push(k); continue; }
            clean[k] = checked;
        }

        var snapshot = {};
        allKeys(false).forEach(function (key) {
            if (isBackupKey(key)) snapshot[key] = rawGet(key, false);
        });
        for (k in snapshot) if (has(snapshot, k)) rawRemove(k, false);

        var ok = true, count = 0;
        for (k in clean) {
            if (!has(clean, k)) continue;
            if (!rawWrite(k, clean[k], false)) { ok = false; break; }
            count++;
        }
        if (ok) ok = stamp(FORMAT_VERSION);

        if (!ok) {
            // Retour à l'état d'avant : ces valeurs tenaient déjà dans le stockage.
            for (k in clean) if (has(clean, k)) rawRemove(k, false);
            for (k in snapshot) if (has(snapshot, k) && snapshot[k] !== null) rawWrite(k, snapshot[k], false);
            return fail('stockage-plein');
        }
        // Les données restaurées existent dans un fichier : c'est une sauvegarde récente,
        // le rappel de l'accueil ne doit pas dire « pas encore de sauvegarde ».
        rawWrite('lastExportDate', new Date().toISOString(), false);
        return { ok: true, importees: count, ignorees: ignored, refusees: refused };
    }

    /* ---------- DONNÉES MISES DE CÔTÉ À L'IMPORT ---------- */
    // Une phrase simple par donnée, sans nom technique.
    var REFUS = {
        userPrenom: "Ton prénom n'a pas pu être repris.",
        userNom: "Ton nom n'a pas pu être repris.",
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
        journalCrises: "Ton journal des crises n'a pas pu être repris.",
        cartesCommunication: "Tes cartes de communication n'ont pas pu être reprises.",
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
        if (key === 'cartesShowIcons') return "Un réglage de tes cartes de communication n'a pas pu être repris.";
        if (key.indexOf('contexte_') === 0) return "Les réglages d'un de tes contextes n'ont pas pu être repris.";
        if (key.indexOf('mixer_') === 0) return "Le volume d'un son du mixeur n'a pas pu être repris.";
        if (key.indexOf('timer') === 0) return "Un réglage du minuteur n'a pas pu être repris.";
        if (key.indexOf('onboarding') === 0 || key.indexOf('tutoriel') === 0) return "L'avancement du tutoriel n'a pas pu être repris.";
        return "Une donnée n'a pas pu être reprise.";
    }
    // Phrases sans doublon, dans l'ordre des clés.
    function messagesRefus(keys) {
        var out = [];
        (keys || []).forEach(function (k) { var t = libelleRefus(k); if (out.indexOf(t) === -1) out.push(t); });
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
        exportBackup: exportBackup,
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
        _legacyToMap: legacyToMap
    };
})(typeof window !== 'undefined' ? window : globalThis);
