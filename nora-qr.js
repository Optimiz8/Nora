// QR code de Nora : fabrique le lien vers lire.html et le dessin.
// Le dessin utilise la brique de Project Nayuki (assets/js/qrcodegen.js), à charger avant ce fichier.
// Rien ne sort du téléphone : le contenu voyage après le « # » du lien, que le navigateur n'envoie jamais au serveur.
//
// Format du contenu (version 1), un objet JSON aux clés courtes :
//   t : titre principal          n : prénom et nom, comme sur la page
//   x : présentation (texte)     s : parties [[titre, [lignes], 'l' (liste) ou 't' (texte)]]
//   k : contacts [note, [[nom, lien, téléphone, remarque]]]
//   m : infos médicales [[libellé, valeur]]      f : phrase finale
// Lien : lire.html#1z.<JSON compressé (deflate-raw) en base64url>, ou #1j.<JSON en base64url>
// si le navigateur ne sait pas compresser. lire.js doit savoir lire toutes les versions déjà publiées.

var NoraQR = (function () {
    'use strict';

    function versBase64url(octets) {
        var bin = '';
        for (var i = 0; i < octets.length; i += 0x8000) {
            bin += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
        }
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    async function compresser(octets) {
        var flux = new Blob([octets]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        return new Uint8Array(await new Response(flux).arrayBuffer());
    }

    async function lien(donnees) {
        var octets = new TextEncoder().encode(JSON.stringify(donnees));
        var contenu = '1j.' + versBase64url(octets);
        if (typeof CompressionStream === 'function') {
            try {
                contenu = '1z.' + versBase64url(await compresser(octets));
            } catch (e) { /* navigateur sans deflate-raw : on garde la version non compressée */ }
        }
        return new URL('lire.html', location.href).href + '#' + contenu;
    }

    function couleur(nom) {
        return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
    }

    // Dessine le QR sur un canvas : modules en pixels entiers, marge claire de 4 modules.
    function dessiner(canvas, texte) {
        var qr = qrcodegen.QrCode.encodeText(texte, qrcodegen.QrCode.Ecc.MEDIUM);
        var marge = 4;
        var modules = qr.size + marge * 2;
        var ratio = window.devicePixelRatio || 1;
        var largeurCss = Math.min(320, (window.innerWidth || 360) - 72);
        var echelle = Math.max(1, Math.floor(largeurCss * ratio / modules));
        canvas.width = modules * echelle;
        canvas.height = modules * echelle;
        canvas.style.width = (modules * echelle / ratio) + 'px';
        canvas.style.height = (modules * echelle / ratio) + 'px';
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = couleur('--light');
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = couleur('--dark');
        for (var y = 0; y < qr.size; y++) {
            for (var x = 0; x < qr.size; x++) {
                if (qr.getModule(x, y)) ctx.fillRect((x + marge) * echelle, (y + marge) * echelle, echelle, echelle);
            }
        }
        return qr.version;
    }

    // Remplit une zone avec la consigne et le QR, tout de suite.
    var appel = 0;
    async function ouvrir(zone, donnees) {
        var numero = ++appel;
        zone.textContent = '';
        var adresse = await lien(donnees);
        if (numero !== appel) return;
        var consigne = document.createElement('p');
        consigne.className = 'nqr-consigne';
        consigne.textContent = 'Scannez avec l\'appareil photo, puis touchez le lien pour voir la carte.';
        var canvas = document.createElement('canvas');
        canvas.className = 'nqr-canvas';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', 'QR code de la carte');
        zone.append(consigne, canvas);
        try {
            dessiner(canvas, adresse);
        } catch (e) {
            canvas.remove();
            consigne.textContent = 'Cette page contient trop de texte pour un QR code. Raccourcis les textes les plus longs (remarques, présentation), puis réessaie.';
        }
    }

    return { lien: lien, dessiner: dessiner, ouvrir: ouvrir };
})();
