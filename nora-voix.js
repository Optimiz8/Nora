/**
 * NORA-VOIX.JS
 * La voix qui lit à voix haute : même choix pour Ma carte, Écrire, Répondre et le Minuteur (réglage dans Paramètres).
 * À charger dans le <head>, après nora-store.js. N'écrit que la clé voixLecture.
 *
 * Seulement des voix françaises qui marchent sans internet (localService).
 * Android : Chrome donne une voix par pays et lit d'après la langue du texte, pas d'après la voix.
 * Il faut donc toujours régler les deux : regler(enonce, voix).
 */
(function (global) {
    'use strict';

    var CLE = 'voixLecture';
    var PAYS = { FR: 'France', CA: 'Canada', BE: 'Belgique', CH: 'Suisse', LU: 'Luxembourg', MC: 'Monaco' };

    function synthese() {
        return 'speechSynthesis' in global && typeof global.SpeechSynthesisUtterance === 'function' ? global.speechSynthesis : null;
    }
    function langue(v) { return String(v.lang).replace(/_/g, '-'); }
    function id(v) { return v.name + '|' + langue(v); }

    function liste() {
        var s = synthese(), toutes = [], vues = {};
        if (!s) return [];
        try { toutes = s.getVoices() || []; } catch (e) { toutes = []; }
        return Array.prototype.filter.call(toutes, function (v) {
            if (v.localService !== true || !/^fr(-|$)/i.test(langue(v)) || vues[id(v)]) return false;
            vues[id(v)] = true;
            return true;
        });
    }
    function automatique() {
        var l = liste();
        return l.filter(function (v) { return langue(v).toLowerCase() === 'fr-fr'; })[0] || l[0] || null;
    }
    // La voix choisie, ou null si rien n'est choisi ou si elle n'est pas sur ce téléphone.
    function choisie() {
        var cle = global.NoraStore.get(CLE);
        return (cle && liste().filter(function (v) { return id(v) === cle; })[0]) || null;
    }
    function voix() { return choisie() || automatique(); }

    // null = automatique. Renvoie faux si l'enregistrement n'a pas marché.
    function choisir(v) { return (v ? global.NoraStore.set(CLE, id(v)) : global.NoraStore.remove(CLE)) !== false; }

    function regler(enonce, v) {
        enonce.lang = langue(v);
        enonce.voice = v;
        return enonce;
    }

    // Appelle suite() dès que la liste des voix est prête (1 s au plus).
    function pretes(suite) {
        var s = synthese(), fait = false, deja = [];
        function fin() {
            if (fait) return;
            fait = true;
            if (s && typeof s.removeEventListener === 'function') s.removeEventListener('voiceschanged', fin);
            suite();
        }
        if (!s) { fin(); return; }
        try { deja = s.getVoices() || []; } catch (e) { deja = []; }
        if (deja.length) { fin(); return; }
        if (typeof s.addEventListener === 'function') s.addEventListener('voiceschanged', fin);
        setTimeout(fin, 1000);
    }

    // Féminine ou masculine : seulement si le nom de la voix le dit en toutes lettres.
    function genre(v) {
        var n = String(v.name);
        if (/(^|[^a-zà-ÿ])(female|f[ée]minine?|femme)(?![a-zà-ÿ])/i.test(n)) return 'voix féminine';
        if (/(^|[^a-zà-ÿ])(male|masculine?|homme)(?![a-zà-ÿ])/i.test(n)) return 'voix masculine';
        return '';
    }
    // [{ voix, nom, detail }] : « Français » + « France », « Thomas » + « France »… Deux noms pareils sont numérotés.
    function presentees() {
        var total = {}, rang = {};
        var l = liste().map(function (v) {
            var code = (langue(v).split('-').filter(function (p) { return /^[A-Za-z]{2}$/.test(p); })[1] || '').toUpperCase();
            var brut = String(v.name).split(/ [-–] /)[0].replace(/\s*\(.*$/, '').trim();
            var nom = !brut || /^(fran[cç]ais|french)/i.test(brut) ? 'Français' : brut;
            return { voix: v, nom: nom, detail: [PAYS[code] || code, genre(v)].filter(Boolean).join(', ') };
        });
        l.forEach(function (x) { var k = x.nom + '|' + x.detail; total[k] = (total[k] || 0) + 1; });
        l.forEach(function (x) {
            var k = x.nom + '|' + x.detail;
            if (total[k] > 1) { rang[k] = (rang[k] || 0) + 1; x.nom += ' ' + rang[k]; }
        });
        return l;
    }

    global.NoraVoix = {
        synthese: synthese, liste: liste, presentees: presentees, genre: genre, id: id,
        choisie: choisie, automatique: automatique, voix: voix, choisir: choisir, regler: regler, pretes: pretes
    };
})(window);
