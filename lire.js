// Page de lecture du QR code de Nora (lire.html).
// Elle affiche un texte que n'importe qui peut fabriquer (faux QR, lien envoyé par message) : tout est traité comme hostile.
// - Affichage avec textContent uniquement, aucun lien fabriqué à partir du contenu (un numéro reste du texte).
// - Aucun accès au stockage du téléphone, aucun autre script de Nora, pas de service worker enregistré ici.
// - Format strict (voir nora-qr.js) : champs connus, longueurs plafonnées, sinon « Ce code n'est pas lisible ».
// La carte est une photo prise au moment où le QR a été fabriqué : elle ne se met jamais à jour.
(function () {
    'use strict';

    var MAX_FRAGMENT = 12000;
    var MAX_OCTETS = 30000;

    function base64urlVersOctets(texte) {
        if (!/^[A-Za-z0-9_-]*$/.test(texte)) throw new Error('caractères');
        var b64 = texte.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        var bin = atob(b64);
        var octets = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
        return octets;
    }

    // Décompresse en s'arrêtant au-delà de MAX_OCTETS (protège contre un contenu piégé énorme une fois décompressé).
    async function decompresser(octets) {
        var lecteur = new Blob([octets]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        var morceaux = [];
        var total = 0;
        for (;;) {
            var r = await lecteur.read();
            if (r.done) break;
            total += r.value.length;
            if (total > MAX_OCTETS) { lecteur.cancel(); throw new Error('trop long'); }
            morceaux.push(r.value);
        }
        var resultat = new Uint8Array(total);
        var pos = 0;
        morceaux.forEach(function (m) { resultat.set(m, pos); pos += m.length; });
        return resultat;
    }

    function texte(v, max) {
        if (v === undefined || v === null) return '';
        if (typeof v !== 'string' || v.length > max) throw new Error('champ');
        return v;
    }

    function tableau(v, max) {
        if (v === undefined || v === null) return [];
        if (!Array.isArray(v) || v.length > max) throw new Error('liste');
        return v;
    }

    // Ne garde que les champs connus, vérifiés un par un.
    function valider(d) {
        if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('objet');
        var carte = {
            t: texte(d.t, 200),
            n: texte(d.n, 100),
            x: texte(d.x, 4000),
            f: texte(d.f, 200),
            s: tableau(d.s, 20).map(function (p) {
                p = tableau(p, 3);
                var style = texte(p[2], 1);
                if (style !== 'l' && style !== 't') throw new Error('style');
                return { titre: texte(p[0], 200), lignes: tableau(p[1], 80).map(function (l) { return texte(l, 2000); }), style: style };
            }),
            contacts: [],
            note: '',
            m: tableau(d.m, 20).map(function (r) {
                r = tableau(r, 2);
                return { libelle: texte(r[0], 100), valeur: texte(r[1], 2000) };
            })
        };
        if (d.k !== undefined) {
            var k = tableau(d.k, 2);
            carte.note = texte(k[0], 300);
            carte.contacts = tableau(k[1], 20).map(function (c) {
                c = tableau(c, 4);
                return { nom: texte(c[0], 200), lien: texte(c[1], 200), tel: texte(c[2], 60), remarque: texte(c[3], 500) };
            });
        }
        return carte;
    }

    async function lireFragment() {
        var brut = location.hash.slice(1);
        if (!brut || brut.length > MAX_FRAGMENT) throw new Error('vide');
        var point = brut.indexOf('.');
        if (point < 1) throw new Error('format');
        var format = brut.slice(0, point);
        var octets = base64urlVersOctets(brut.slice(point + 1));
        if (format === '1z') {
            if (typeof DecompressionStream !== 'function') throw new Error('navigateur');
            octets = await decompresser(octets);
        } else if (format !== '1j') {
            throw new Error('format');
        }
        if (octets.length > MAX_OCTETS) throw new Error('trop long');
        var json = new TextDecoder('utf-8', { fatal: true }).decode(octets);
        return valider(JSON.parse(json));
    }

    function el(balise, classe, contenu) {
        var e = document.createElement(balise);
        if (classe) e.className = classe;
        if (contenu !== undefined) e.textContent = contenu;
        return e;
    }

    // Même règle que carte.html : une ligne dont la partie principale est en MAJUSCULES s'affiche en gras.
    function ligneListe(ligne) {
        var div = el('div', 'list-item');
        var m = ligne.trim().match(/^([^(]+?)(\s*\(.+\))?$/);
        if (m) {
            var principal = m[1].trim();
            if (principal === principal.toUpperCase() && /[A-ZÀ-Ú]/.test(principal)) {
                div.appendChild(el('strong', '', principal));
                if (m[2]) div.appendChild(document.createTextNode(' ' + m[2].trim()));
                return div;
            }
        }
        div.textContent = ligne.trim();
        return div;
    }

    function afficher(c) {
        var zone = document.getElementById('carte');
        if (c.t) zone.appendChild(el('h1', 'main-title', c.t));
        if (c.n) {
            var id = el('div', 'identity');
            id.append("Je m'appelle ", el('strong', '', c.n), '.');
            zone.appendChild(id);
        }
        if (c.x) zone.appendChild(el('div', 'presentation', c.x));

        c.s.forEach(function (p) {
            var section = el('section', 'section');
            if (p.titre) section.appendChild(el('div', 'section-title', p.titre));
            var bloc = el('div', p.style === 'l' ? 'list' : '');
            p.lignes.filter(function (l) { return l.trim(); }).forEach(function (l) {
                bloc.appendChild(p.style === 'l' ? ligneListe(l) : el('div', 'text', l.trim()));
            });
            section.appendChild(bloc);
            zone.appendChild(section);
        });

        if (c.contacts.length) {
            var sc = el('section', 'section');
            sc.appendChild(el('div', 'section-title', c.contacts.length > 1 ? 'Contacts' : 'Contact'));
            if (c.note) sc.appendChild(el('div', 'contact-subtitle', c.note));
            c.contacts.forEach(function (ct) {
                var e = el('div', 'contact-entry');
                e.appendChild(el('div', 'contact-name', ct.nom + (ct.lien ? ' (' + ct.lien + ')' : '')));
                if (ct.tel) e.appendChild(el('div', 'contact-phone', ct.tel));
                if (ct.remarque) e.appendChild(el('div', 'contact-remarque', ct.remarque));
                sc.appendChild(e);
            });
            zone.appendChild(sc);
        }

        if (c.m.length) {
            var sm = el('details', 'section medical');
            sm.appendChild(el('summary', 'section-title', 'Informations médicales (pour les secours)'));
            c.m.forEach(function (r) {
                var row = el('div', 'medical-info-row');
                row.append(el('div', 'medical-info-label', r.libelle), el('div', 'medical-info-value', r.valeur));
                sm.appendChild(row);
            });
            zone.appendChild(sm);
        }

        if (c.f) zone.appendChild(el('div', 'thank-you', c.f));
        zone.hidden = false;
    }

    function erreur(message) {
        var e = document.getElementById('erreur');
        e.textContent = message;
        e.hidden = false;
    }

    // Second QR ouvert dans le même onglet : seule la partie après « # » change, la page ne se recharge pas d'elle-même.
    window.addEventListener('hashchange', function () {
        document.getElementById('carte').hidden = true;
        location.reload();
    });

    lireFragment().then(afficher, function (e) {
        if (e && e.message === 'navigateur') {
            erreur("Ce téléphone ne sait pas lire ce code : son navigateur est trop ancien. Demandez à voir l'écran de la personne.");
        } else {
            erreur("Ce code n'est pas lisible. Demandez à voir l'écran de la personne.");
        }
    });
})();
