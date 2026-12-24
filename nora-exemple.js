/* Nora V2 : exemple de Ma carte, montré dans les réglages d'une situation (V1 : « Voir l'exemple »).
   Même moteur que Ma carte (nora-carte.js) : vrais réglages, choix inventés. N'écrit jamais dans le stockage.
   À charger après nora-data.js, nora-situations-v2.js et nora-carte.js. Tout texte est posé avec textContent. */
(function (global) {
    'use strict';

    function lit(cle, defaut) {
        try { var v = NoraStore.get(cle, defaut); return v === null || v === undefined ? defaut : v; }
        catch (e) { return defaut; }
    }
    function el(tag, classe, texte) {
        var e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texte !== undefined) e.textContent = texte;
        return e;
    }

    /* ---------- Choix inventés : les premiers éléments affichés de la situation ---------- */
    // Sans « J'ai du mal à respirer » (l'exemple ne montre pas d'alerte), ni les éléments placés avant les groupes
    // (« Je ne sais pas ce que je ressens » contredirait les autres), sauf s'il ne reste rien d'autre.
    function premiers(id, type, combien) {
        var r = [];
        var tete = [];
        NoraSituationsV2.listeElements(id, type).groupes.forEach(function (g) {
            var vus = g.items.filter(function (x) { return x.affiche && x.id !== NORA_V2.RESPIRATION.id; });
            if (g.id === 'tete') tete = vus; else r = r.concat(vus);
        });
        return (r.length ? r : tete).slice(0, combien)
            .map(function (x) { return { id: x.id, label: x.nom }; });
    }
    function criseInventee(id) {
        var caps = {}, choisies = premiers(id, 'capacites', NORA_V2.STATUTS_CAPACITE.length);
        choisies.forEach(function (c, i) { caps[NORA_V2.STATUTS_CAPACITE[i].id] = [c.label]; });
        return { besoins: premiers(id, 'besoins', 3), etats: premiers(id, 'etats', 3), capacites: caps, securite: [] };
    }
    function blocs(id) {
        return NoraCarte.composer({
            situation: NoraCarte.situationDe(id, lit('contexte_' + id, null)),
            reglages: NoraSituationsV2.reglages(id),
            crise: criseInventee(id),
            profil: {
                prenom: lit('userPrenom', ''), nom: lit('userNom', ''), accord: lit('profilAccord', 'neutre'),
                adaptations: lit('profilAdaptations', {}), questionAutisteFaite: lit('carteQuestionAutisteFaite', false)
            },
            medical: lit('infosMedicales', {}),
            contacts: lit('contactsUrgence', []),
            contactsNote: lit('carteContactsNote', '')
        });
    }

    /* ---------- Dessin ---------- */
    var EN_LISTE = ['besoins', 'etats', 'consignes', 'a-propos'];
    function noeud(b) {
        if (b.id === 'titre') {
            var t = el('div');
            b.lignes.forEach(function (l, i) { t.appendChild(el('p', i ? 'ex-sous-titre' : 'ex-titre', l)); });
            return t;
        }
        var replie = b.replie !== undefined;   // partie que la personne en face peut ouvrir ou fermer
        var n = el(replie ? 'details' : 'div');
        if (replie) { n.open = b.replie !== true; n.appendChild(el('summary', '', b.titre)); }
        else if (b.titre) n.appendChild(el('h3', '', b.titre));
        if (b.note) n.appendChild(el('p', '', b.note));
        var liste = EN_LISTE.indexOf(b.id) !== -1, zone = liste ? el('ul') : n;
        b.lignes.forEach(function (l) { zone.appendChild(el(liste ? 'li' : 'p', '', l)); });
        if (liste) n.appendChild(zone);
        return n;
    }
    function dessiner(id, zone) {
        zone.textContent = '';
        blocs(id).forEach(function (b) {
            var n = noeud(b);
            n.setAttribute('data-bloc', b.id);
            zone.appendChild(n);
        });
    }

    global.NoraExemple = { dessiner: dessiner, blocs: blocs };
})(window);
