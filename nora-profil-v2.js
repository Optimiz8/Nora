/* Nora V2 : briques communes à la première prise en main et à Mon profil (lot 7),
   et points roses des nouveautés (accueil, Paramètres, Mon profil).
   Tout passe par NoraStore ; tous les textes sont posés avec textContent. */
(function (global) {
    'use strict';

    // Accord : sélecteur à trois cases sur une ligne, l'exemple est dessous (retours des essais, groupe 5).
    var ACCORDS = [
        { v: 'feminin', nom: 'Féminin' },
        { v: 'masculin', nom: 'Masculin' },
        { v: 'neutre', nom: 'Sans accord' }
    ];
    var PICTOS = [
        { v: 'couleur', nom: 'Avec emojis' },
        { v: 'sans', nom: 'Sans image' }
    ];
    // Faux boutons de l'exemple « Ex : » sous le choix des illustrations : deux vrais besoins de la liste.
    var EXEMPLES_PICTOS = [
        { emoji: '🎧', nom: 'Casque / écouteurs' },
        { emoji: '🍽️', nom: 'Manger' }
    ];
    var OUI_NON = [{ v: 'oui', nom: 'Oui' }, { v: 'non', nom: 'Non' }];
    var PAROLE = [
        { v: 'parle', nom: 'Je parle' },
        { v: 'peu', nom: 'Je parle peu, ou pas toujours', aide: 'Si tu hésites, prends celle-ci' },
        { v: 'non', nom: 'Je ne parle pas' }
    ];

    function lit(cle, defaut) {
        try { var v = NoraStore.get(cle, defaut); return v === null || v === undefined ? defaut : v; }
        catch (e) { return defaut; }
    }

    function lire() {
        var a = lit('profilAdaptations', {});
        return {
            prenom: lit('userPrenom', ''),
            nom: lit('userNom', ''),
            naissance: lit('userNaissance', ''),
            accord: lit('profilAccord', 'neutre'),
            accordDemande: lit('profilAccordDemande', false) === true,
            pictos: lit('profilPictos', 'couleur'),
            adaptations: a && typeof a === 'object' ? a : {}
        };
    }

    function ecrireTexte(cle, valeur) {
        var t = String(valeur || '').trim();
        if (t) NoraStore.set(cle, t); else NoraStore.remove(cle);
    }
    function ecrireNom(prenom, nom) {
        ecrireTexte('userPrenom', prenom);
        ecrireTexte('userNom', nom);
    }
    function ecrireAccord(v) {
        NoraStore.set('profilAccord', v);
        NoraStore.set('profilAccordDemande', true);
    }

    function el(tag, cls, texte) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (texte !== undefined) e.textContent = texte;
        return e;
    }
    function contenuChoix(bouton, o) {
        if (o.emoji) { var em = el('span', 'nora-choix-emoji', o.emoji); em.setAttribute('aria-hidden', 'true'); bouton.appendChild(em); }
        var nom = el('span', 'nora-choix-nom');
        nom.appendChild(document.createTextNode(o.nom));
        if (o.ex) { nom.appendChild(document.createTextNode(' ')); nom.appendChild(el('span', 'pv2-exemple', o.ex)); }
        if (o.aide) { nom.appendChild(el('span', 'pv2-aide', o.aide)); }
        bouton.appendChild(nom);
        var coche = el('span', 'nora-choix-coche'); coche.setAttribute('aria-hidden', 'true');
        bouton.appendChild(coche);
    }

    // Groupe de boutons radio (R2, R3) : un appui choisit, les flèches passent au voisin, un seul arrêt de Tab.
    // segment : vrai = cases côte à côte sur une ligne, le nom seul (sélecteur de l'accord).
    function radios(conteneur, options, valeur, onChange, segment) {
        var g = { valeur: valeur || null, boutons: [] };
        function dessiner() {
            var actif = g.valeur ? options.map(function (o) { return o.v; }).indexOf(g.valeur) : -1;
            g.boutons.forEach(function (b, i) {
                b.setAttribute('aria-checked', i === actif ? 'true' : 'false');
                b.tabIndex = (actif < 0 ? i === 0 : i === actif) ? 0 : -1;
            });
        }
        g.choisir = function (v, focus) {
            g.valeur = v;
            dessiner();
            if (focus) g.boutons[options.map(function (o) { return o.v; }).indexOf(v)].focus();
            if (onChange) onChange(v);
        };
        options.forEach(function (o, i) {
            var b = el('button', segment ? 'pv2-seg' : 'nora-radio');
            b.type = 'button';
            b.setAttribute('role', 'radio');
            b.dataset.valeur = o.v;
            if (segment) b.textContent = o.nom; else contenuChoix(b, o);
            b.addEventListener('click', function () { g.choisir(o.v); });
            b.addEventListener('keydown', function (ev) {
                var pas = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0);
                if (!pas) return;
                ev.preventDefault();
                g.choisir(options[(i + pas + options.length) % options.length].v, true);
            });
            conteneur.appendChild(b);
            g.boutons.push(b);
        });
        dessiner();
        return g;
    }

    // Case à cocher en bouton aria-pressed (R2).
    function caseACocher(conteneur, nom, coche, onChange) {
        var ul = el('ul', 'nora-choix');
        var li = el('li');
        var b = el('button', 'nora-choix-item');
        b.type = 'button';
        contenuChoix(b, { nom: nom });
        b.setAttribute('aria-pressed', coche ? 'true' : 'false');
        b.addEventListener('click', function () {
            var v = b.getAttribute('aria-pressed') !== 'true';
            b.setAttribute('aria-pressed', v ? 'true' : 'false');
            if (onChange) onChange(v);
        });
        li.appendChild(b); ul.appendChild(li); conteneur.appendChild(ul);
        return {
            bouton: b,
            valeur: function () { return b.getAttribute('aria-pressed') === 'true'; },
            mettre: function (v) { b.setAttribute('aria-pressed', v ? 'true' : 'false'); }
        };
    }

    var NUM = 0;
    function titre(conteneur, texte) {
        var h = el('h3', 'nora-groupe-titre', texte);
        h.id = 'pv2-t' + (++NUM);
        conteneur.appendChild(h);
        return h.id;
    }

    // Liste des adaptations (atelier 4b, partie 6) : Vue, Parole, Audition, Urgence.
    // « Urgence : le SMS en premier » se coche d'office avec « Je ne parle pas » ou l'audition ; elle reste décochable.
    function adaptations(conteneur, init, annonce, onChange) {
        init = init || {};
        function change() { if (onChange) onChange(); }
        function dire(t) { if (annonce) { annonce.textContent = ''; annonce.textContent = t; } }
        function urgenceDOffice() {
            if (!urgence.valeur()) { urgence.mettre(true); dire('« Urgence : le SMS en premier » est cochée aussi. Tu peux l\'enlever.'); }
        }
        titre(conteneur, 'Vue');
        var vue = caseACocher(conteneur, 'Je vois mal ou pas du tout', init.vue === true, change);
        var idParole = titre(conteneur, 'Parole');
        var boite = el('div', 'nora-radios');
        boite.setAttribute('role', 'radiogroup');
        boite.setAttribute('aria-labelledby', idParole);
        conteneur.appendChild(boite);
        var parole = radios(boite, PAROLE, init.parole || null, function (v) { if (v === 'non') urgenceDOffice(); change(); });
        titre(conteneur, 'Audition');
        var audition = caseACocher(conteneur, 'J\'entends mal ou pas du tout', init.audition === true, function (v) { if (v) urgenceDOffice(); change(); });
        titre(conteneur, 'Urgence');
        var urgence = caseACocher(conteneur, 'Urgence : le SMS en premier', init.urgenceSms === true, change);
        return {
            valeur: function () {
                var a = { vue: vue.valeur(), audition: audition.valeur(), urgenceSms: urgence.valeur() };
                if (parole.valeur) a.parole = parole.valeur;
                return a;
            }
        };
    }

    // Exemple « Ex : » des illustrations : l'emoji des faux boutons apparaît ou disparaît selon le choix.
    // Caché au lecteur d'écran : ce n'est pas un vrai bouton, le nom du choix suffit.
    function apercuPictos(conteneur, valeur) {
        var boite = el('div', 'pv2-apercu');
        boite.setAttribute('aria-hidden', 'true');
        boite.appendChild(el('span', 'pv2-apercu-ex', 'Ex :'));
        EXEMPLES_PICTOS.forEach(function (x) {
            var f = el('span', 'pv2-faux');
            f.appendChild(el('span', 'nora-choix-emoji', x.emoji));
            f.appendChild(el('span', '', x.nom));
            boite.appendChild(f);
        });
        conteneur.appendChild(boite);
        function mettre(v) { boite.classList.toggle('pv2-apercu--sans', v === 'sans'); }
        mettre(valeur);
        return { mettre: mettre };
    }

    // Textes validés (NORA_V2.TEXTES, nora-data.js), accordés au profil, posés avec textContent.
    function texte(cle, accord) {
        if (typeof NORA_V2 === 'undefined' || typeof accorder !== 'function') return '';
        return accorder(NORA_V2.TEXTES[cle], accord);
    }
    function poserTextes(racine) {
        Array.prototype.forEach.call((racine || document).querySelectorAll('[data-texte]'), function (e) {
            var t = texte(e.getAttribute('data-texte'));
            if (t) e.textContent = t;
        });
    }

    // Nouveautés de la V2 (points roses) : une question compte comme répondue dès que sa clé existe.
    // Toucher un choix, même celui déjà coché, écrit la clé.
    function nouveautes() {
        function manque(cle) { try { return !NoraStore.has(cle); } catch (e) { return false; } }
        return { accord: manque('profilAccord'), pictos: manque('profilPictos'), adapt: manque('profilAdaptations') };
    }
    function aDesNouveautes() {
        var n = nouveautes();
        return n.accord || n.pictos || n.adapt;
    }
    // Point rose, caché au lecteur d'écran : le mot « nouveau » est donné à part (texte masqué ou aria-label).
    function point(classe) {
        var p = el('span', 'nora-point-nouveau' + (classe ? ' ' + classe : ''));
        p.setAttribute('aria-hidden', 'true');
        return p;
    }

    // Pose un point rose et le mot « nouveau » (lu seulement par le lecteur d'écran) à la fin d'un élément.
    // Renvoie la fonction qui les enlève.
    function marquerNouveau(cible, classe) {
        var p = point(classe), lu = el('span', 'nora-sr-only', ' (nouveau)');
        cible.appendChild(p);
        cible.appendChild(lu);
        return function () { p.remove(); lu.remove(); };
    }

    // Même règle que la clé userNaissance de nora-store.js : vraie date AAAA-MM-JJ, entre 1900 et aujourd'hui.
    function dateValide(raw) {
        if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
        var a = +raw.slice(0, 4), m = +raw.slice(5, 7), j = +raw.slice(8, 10);
        var d = new Date(Date.UTC(a, m - 1, j));
        if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return false;
        return a >= 1900 && d.getTime() <= Date.now();
    }

    global.NoraProfilV2 = {
        ACCORDS: ACCORDS, PICTOS: PICTOS, OUI_NON: OUI_NON, PAROLE: PAROLE,
        lire: lire, dateValide: dateValide, ecrireNom: ecrireNom, ecrireAccord: ecrireAccord, ecrireTexte: ecrireTexte,
        radios: radios, adaptations: adaptations, apercuPictos: apercuPictos,
        texte: texte, poserTextes: poserTextes, nouveautes: nouveautes, aDesNouveautes: aDesNouveautes, point: point, marquerNouveau: marquerNouveau
    };
})(window);
