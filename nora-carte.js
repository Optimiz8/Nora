/* Nora V2 : moteur de Ma carte (lot 10). Fonction pure : ne lit pas le stockage, ne touche pas à la page.
   Ma carte, le QR et les tests s'en servent pour calculer exactement la même carte.
   À charger après nora-data.js (NORA_V2, accorder).

   Entrée de NoraCarte.composer(e) :
   - e.situation : { id, modele, aPropos, contactsSelection, listes } ; situationDe(id, contexte_<id>) le fabrique
                   (listes : parties incluses et éléments masqués, retirés de la carte comme de l'écran de crise) ;
   - e.reglages  : les 8 réglages, aProposAffiche (false : « À propos de moi » caché, textes gardés)
                   et consignesAffiche (false : consignes cachées, gardées),
                   donnés par NoraSituationsV2.reglages(id) ; un champ absent ou invalide reprend
                   le réglage de départ ;
   - e.crise     : { besoins, etats, capacites, securite } (currentBesoins, currentEtats, currentCapacites,
                   currentSecurite) ;
   - e.profil    : { prenom, nom, accord, adaptations, questionAutisteFaite } (userPrenom, userNom,
                   profilAccord, profilAdaptations, carteQuestionAutisteFaite) ;
   - e.medical   : infosMedicales ; e.contacts : contactsUrgence ;
   - e.contactsNote : phrase au-dessus des contacts (carteContactsNote) ; vide : phrase de départ.
   Sortie : liste ordonnée de blocs { id, titre, lignes } (chaînes seulement, jamais de HTML ; la page
   les affiche avec textContent). Jamais d'image : la carte est lue par l'autre (atelier 4b). */
(function (global) {
    'use strict';

    var MOT_AUTISTE = /autis/i;   // autiste, autistes, autisme, autistique
    var CHAMPS_BOOL = ['connaissent', 'nomFamille', 'contacts', 'eviterUrgences'];

    function V2() { return NORA_V2; }
    function estObjet(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
    function texte(v) { return typeof v === 'string' ? v.trim() : ''; }
    function lignesDe(t) {
        return typeof t === 'string' ? t.replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.trim(); })
            .filter(function (l) { return l !== ''; }) : [];
    }
    function liste(v) { return Array.isArray(v) ? v : []; }

    /* ---------- Situation et réglages ---------- */
    function racine(situation) {
        var dep = V2().REGLAGES_DEPART;
        if (dep[situation.id]) return situation.id;
        return typeof situation.modele === 'string' && dep[situation.modele] ? situation.modele : 'exterieur';
    }
    // Ce qui sert au moteur dans contexte_<id> (objet brut, déjà lu).
    function situationDe(id, config) {
        var c = estObjet(config) ? config : {};
        var carte = estObjet(c.carte) ? c.carte : {};
        var contacts = estObjet(c.contacts) ? c.contacts : {};
        return {
            id: String(id),
            modele: typeof carte.modele === 'string' ? carte.modele : null,
            aPropos: liste(carte.aPropos).filter(function (t) { return typeof t === 'string'; })
                .filter(function (t, i) { return liste(carte.aProposMasques)[i] !== true; }),   // texte caché seul, pas effacé
            contactsSelection: Array.isArray(contacts.selection) ? contacts.selection : liste(c.contactsVisibles),   // contactsVisibles : V1 très ancienne
            listes: listesDe(c)
        };
    }

    /* ---------- Éléments masqués et parties non incluses (réglages de la situation, clés de la V1) ---------- */
    // contexte_<id>.<type> = { inclure, visibles, personnalisees }. « visibles » absente, ou vide sans
    // _userConfigured : tout est affiché (même règle que les écrans de crise et la V1).
    var TYPES_LISTES = ['besoins', 'etats', 'capacites'];
    function listesDe(c) {
        var r = {};
        TYPES_LISTES.forEach(function (t) {
            var s = estObjet(c[t]) ? c[t] : {};
            var v = Array.isArray(s.visibles) ? s.visibles.filter(function (x) { return typeof x === 'string'; }) : null;
            if (v && v.length === 0 && c._userConfigured !== true) v = null;
            r[t] = {
                inclure: c[t] !== false && s.inclure !== false,
                visibles: v,
                ajouts: liste(s.personnalisees).filter(function (p) {
                    return estObjet(p) && typeof p.id === 'string' && typeof p.nom === 'string';
                }).map(function (p) { return { id: p.id, nom: p.nom }; })
            };
        });
        return r;
    }
    function listesSures(l) {
        var r = {};
        l = estObjet(l) ? l : {};
        TYPES_LISTES.forEach(function (t) {
            var s = estObjet(l[t]) ? l[t] : {};
            r[t] = {
                inclure: s.inclure !== false,
                visibles: Array.isArray(s.visibles) ? s.visibles.filter(function (x) { return typeof x === 'string'; }) : null,
                ajouts: liste(s.ajouts).filter(function (p) { return estObjet(p) && typeof p.id === 'string' && typeof p.nom === 'string'; })
            };
        });
        return r;
    }
    function formes(n) {
        if (typeof n === 'string') return [n];
        return estObjet(n) ? [n.feminin, n.masculin, n.neutre].filter(function (x) { return typeof x === 'string'; }) : [];
    }
    var LISTE_V2 = { besoins: 'BESOINS', etats: 'ETATS', capacites: 'CAPACITES' };
    // Identifiant d'un élément choisi (objet { id } ou ancien texte). Inconnu : null (il est gardé).
    function idElement(type, el, l) {
        var connus = V2()[LISTE_V2[type]];
        var id = estObjet(el) && typeof el.id === 'string' ? el.id : null;
        if (id !== null) {
            var connu = connus.some(function (x) { return x.id === id; }) || l.ajouts.some(function (p) { return p.id === id; });
            return connu ? id : null;
        }
        var t = typeof el === 'string' ? el.trim() : (estObjet(el) ? texte(el.label) || texte(el.nom) : '');
        if (!t) return null;
        var c = connus.filter(function (x) { return formes(x.nom).indexOf(t) !== -1; })[0];
        if (c) return c.id;
        var p = l.ajouts.filter(function (x) { return x.nom.trim() === t; })[0];
        return p ? p.id : null;
    }
    function affiche(type, el, l) {
        if (l.visibles === null) return true;
        var id = idElement(type, el, l);
        return id === null || l.visibles.indexOf(id) !== -1;
    }
    // Retire de la crise ce que la situation masque : partie non incluse, élément masqué.
    // Le choix enregistré n'est pas touché (l'élément revient s'il est réaffiché).
    function criseFiltree(crise, listes) {
        var r = Object.assign({}, crise);
        ['besoins', 'etats'].forEach(function (t) {
            var l = listes[t];
            r[t] = l.inclure ? liste(crise[t]).filter(function (el) { return affiche(t, el, l); }) : [];
        });
        var lc = listes.capacites, caps = estObjet(crise.capacites) ? crise.capacites : {}, fc = {};
        if (lc.inclure) {
            Object.keys(caps).forEach(function (k) {
                fc[k] = liste(caps[k]).filter(function (t) { return affiche('capacites', t, lc); });
            });
        }
        r.capacites = fc;
        return r;
    }
    function reglagesSurs(situation, r) {
        var d = JSON.parse(JSON.stringify(V2().REGLAGES_DEPART[racine(situation)]));
        r = estObjet(r) ? r : {};
        if (V2().TITRES_CARTE.some(function (t) { return t.id === r.titre; })) d.titre = r.titre;
        CHAMPS_BOOL.forEach(function (k) { if (typeof r[k] === 'boolean') d[k] = r[k]; });
        if (typeof r.direAutiste === 'boolean' || r.direAutiste === null) d.direAutiste = r.direAutiste;
        if (r.medical === 'ouvert' || r.medical === 'replie') d.medical = r.medical;
        if (typeof r.consignes === 'string') d.consignes = r.consignes;
        if (situation.id === 'exterieur') d.connaissent = false;
        if (d.connaissent) d.direAutiste = null;
        return d;
    }

    /* ---------- Éléments choisis ---------- */
    function trouver(listeV2, id) {
        return typeof id === 'string' ? listeV2.filter(function (x) { return x.id === id; })[0] || null : null;
    }
    // Un élément connu est réaccordé selon le profil ; un élément perso ou ancien garde son texte.
    function nomElement(el, listeV2, accord) {
        if (typeof el === 'string') return el.trim();
        if (!estObjet(el)) return '';
        var connu = trouver(listeV2, el.id);
        if (connu) return accorder(connu.nom, accord);
        return texte(el.label) || texte(el.nom);
    }
    function aId(listeChoix, id) {
        return liste(listeChoix).some(function (el) { return estObjet(el) && el.id === id; });
    }
    // Capacités : textes rangés par statut (format V1) ; un texte connu, sous n'importe quelle forme, est réaccordé.
    function nomCapacite(t, accord) {
        if (typeof t !== 'string') return '';
        var c = V2().CAPACITES.filter(function (x) {
            var n = x.nom;
            return typeof n === 'string' ? n === t : estObjet(n) && (n.feminin === t || n.masculin === t || n.neutre === t);
        })[0];
        return c ? accorder(c.nom, accord) : t.trim();
    }

    /* ---------- Composition ---------- */
    function composer(e) {
        e = estObjet(e) ? e : {};
        var situation = estObjet(e.situation) && typeof e.situation.id === 'string' ? e.situation : situationDe('exterieur', {});
        var listes = listesSures(situation.listes);
        situation = situationDe(situation.id, { carte: { modele: situation.modele, aPropos: situation.aPropos },
                                                contacts: { selection: situation.contactsSelection } });
        situation.listes = listes;
        var r = reglagesSurs(situation, e.reglages);
        var crise = criseFiltree(estObjet(e.crise) ? e.crise : {}, listes);
        var profil = estObjet(e.profil) ? e.profil : {};
        var accord = V2().ACCORDS.indexOf(profil.accord) !== -1 ? profil.accord : 'neutre';
        var adapt = estObjet(profil.adaptations) ? profil.adaptations : {};
        var base = racine(situation);
        // Tant que la question n'a pas été posée, version « non » : rien n'est révélé sans accord (12/12).
        var autiste = r.direAutiste === true && profil.questionAutisteFaite === true;
        var B = V2().BLOCS_CARTE, T = V2().TEXTES;
        var blocs = [];
        function bloc(id, titre, lignes, extra) {
            var b = { id: id, titre: titre, lignes: lignes };
            if (extra) Object.keys(extra).forEach(function (k) { b[k] = extra[k]; });
            blocs.push(b);
        }

        var respiration = aId(crise.etats, V2().RESPIRATION.id);
        var securite = aId(crise.securite, V2().SECURITE.id);

        // 1. Titre
        var t = trouver(V2().TITRES_CARTE, r.titre);
        if (!t || (t.autiste && !autiste)) t = trouver(V2().TITRES_CARTE, V2().REGLAGES_DEPART[base].titre);
        bloc('titre', null, t.sousTitre ? [t.nom, t.sousTitre] : [t.nom]);

        // 2. Respiration (avant le prénom, 12/12)
        if (respiration) bloc('respiration', null, V2().RESPIRATION.lignes.slice());

        // 3. Prénom et nom, puis phrases d'adaptation (sauf Maison)
        if (!r.connaissent) {
            var nom = [texte(profil.prenom), r.nomFamille ? texte(profil.nom) : ''].filter(Boolean).join(' ');
            if (nom) bloc('identite', null, ["Je m'appelle " + nom + '.']);
        }
        var paroleNon = false;
        if (base !== 'maison' && adapt.actif === true) {
            var cles = [];
            if (adapt.parole === 'non') { cles.push('carte.parole-non'); paroleNon = true; }
            else if (adapt.parole === 'peu') cles.push('carte.parole-peu');
            if (adapt.vue === true) cles.push('carte.vue');
            if (adapt.audition === true) cles.push('carte.audition');
            if (cles.length) {
                var aRelire = cles.filter(function (k) { return V2().TEXTES_A_RELIRE.indexOf(k) !== -1; })
                    .map(function (k) { return T[k]; });
                bloc('adaptations', null, cles.map(function (k) { return T[k]; }), aRelire.length ? { aRelire: aRelire } : null);
            }
        }

        // 4. Risque de me faire mal (après le prénom et les phrases, 12/12)
        if (securite) bloc('securite', V2().SECURITE.nom, V2().SECURITE.phrases.slice());

        // 5. À savoir : toujours là ; la 2e ligne s'efface si respiration ou sécurité (3c)
        var A = V2().A_SAVOIR;
        var savoir = [autiste ? A.premiere.oui : A.premiere.non];
        if (!respiration && !securite) savoir.push(A.calme);
        savoir.push(A.gestes, A.quinze);
        bloc('a-savoir', A.titre, savoir, { fixe: true });

        // 6. Consignes, juste après « À savoir » (essais V2, Marine 20/12), puis la phrase « éviter les urgences » (jamais dans Secours, effacée par respiration ou sécurité)
        var consignes = estObjet(e.reglages) && e.reglages.consignesAffiche === false ? [] : lignesDe(r.consignes);   // cachées, pas effacées
        if (paroleNon) consignes = consignes.filter(function (l) { return l !== V2().CONSIGNE_DOUBLON_PAROLE; });
        if (r.eviterUrgences && base !== 'secours' && !respiration && !securite) consignes.push(V2().REGLAGES_PHRASES.eviterUrgences.oui);
        if (consignes.length) bloc('consignes', null, consignes);

        // 7. Anciens textes libres (question 6), juste après les consignes
        var aPropos = [];
        situation.aPropos.forEach(function (x) { aPropos = aPropos.concat(lignesDe(x)); });
        if (estObjet(e.reglages) && e.reglages.aProposAffiche === false) aPropos = [];   // caché, pas effacé
        if (aPropos.length) bloc('a-propos', B.aPropos, aPropos);

        // 8 à 10. Besoins, capacités, je me sens : seulement s'ils contiennent quelque chose
        var besoins = liste(crise.besoins).map(function (b) { return nomElement(b, V2().BESOINS, accord); }).filter(Boolean);
        if (besoins.length) bloc('besoins', B.besoins, besoins);
        var caps = estObjet(crise.capacites) ? crise.capacites : {};
        var groupes = [], lignesCaps = [];
        V2().STATUTS_CAPACITE.forEach(function (s) {
            var el = liste(caps[s.id]).map(function (c) { return nomCapacite(c, accord); }).filter(Boolean);
            if (!el.length) return;
            groupes.push({ statut: s.id, symbole: s.symbole, nom: s.nom, elements: el });
            lignesCaps.push(s.symbole + ' ' + s.nom + ' : ' + el.join(', '));   // une seule ligne par statut (essais V2, 20/12)
        });
        if (groupes.length) bloc('capacites', B.capacites, lignesCaps, { groupes: groupes });
        var etats = liste(crise.etats).filter(function (x) { return !(estObjet(x) && x.id === V2().RESPIRATION.id); })
            .map(function (x) { return nomElement(x, V2().ETATS, accord); }).filter(Boolean);
        if (etats.length) bloc('etats', B.etats, etats);

        // 11. Contacts : la sélection de la situation, ou tous si rien n'est choisi (comme recap.html)
        if (r.contacts) {
            var sel = situation.contactsSelection;
            var tous = liste(e.contacts).filter(estObjet);
            var choisis = sel.length ? tous.filter(function (c) { return sel.indexOf(c.id || c.nom) !== -1 || sel.indexOf(c.nom) !== -1; }) : tous;
            var cts = choisis.map(function (c) {
                return { nom: texte(c.nom) || 'Contact', lien: texte(c.lien) || texte(c.relation),
                         telephone: texte(c.telephone) || texte(c.tel), remarque: texte(c.remarque) };
            });
            if (cts.length) {
                bloc('contacts', cts.length > 1 ? B.contacts : B.contact, cts.map(function (c) {
                    return c.nom + (c.lien ? ' (' + c.lien + ')' : '') + (c.telephone ? ' : ' + c.telephone : '') +
                        (c.remarque ? ' — ' + c.remarque : '');
                }), { contacts: cts, note: texte(e.contactsNote) || T['carte.contacts-phrase'] });
            }
        }

        // 12. Infos médicales : ouvertes ou repliées, jamais cachées
        var med = estObjet(e.medical) ? e.medical : {};
        var champs = V2().MEDICAL_CARTE.map(function (m) {
            var v = m.cles.map(function (k) { return texte(med[k]); }).filter(Boolean).join(', ');
            return v ? [m.nom, v] : null;
        }).filter(Boolean);
        if (champs.length) {
            bloc('medical', B.medical, champs.map(function (c) { return c[0] + ' : ' + c[1]; }),
                { replie: r.medical !== 'ouvert', champs: champs });
        }

        // 13. Qu'est-ce qu'une crise autistique ? (seulement si autiste), puis merci
        if (autiste) {
            var C = V2().CRISE_AUTISTIQUE;
            bloc('crise-autistique', C.titre, C.lignes.slice(), { replie: true, horsQR: C.horsQR || [], aRelire: C.aRelire === true ? C.lignes.slice() : [] });
        }
        bloc('merci', null, [B.merci]);

        return autiste ? blocs : sansAutiste(blocs);
    }

    // Réglage « non » : aucune ligne ne contient le mot, textes écrits par la personne compris (lot 10, décision 3).
    // Un bloc vidé disparaît ; « À savoir » et le titre n'en contiennent jamais.
    function sansAutiste(blocs) {
        return blocs.map(function (b) {
            var garde = b.lignes.map(function (l) { return !MOT_AUTISTE.test(l); });
            var c = Object.assign({}, b, { lignes: b.lignes.filter(function (l, i) { return garde[i]; }) });
            if (b.champs) c.champs = b.champs.filter(function (ch, i) { return garde[i]; });
            if (b.contacts) c.contacts = b.contacts.filter(function (ct, i) { return garde[i]; });
            if (b.note && MOT_AUTISTE.test(b.note)) c.note = '';
            if (b.groupes) {
                c.groupes = b.groupes.map(function (g) {
                    return Object.assign({}, g, { elements: g.elements.filter(function (x) { return !MOT_AUTISTE.test(x); }) });
                }).filter(function (g) { return g.elements.length; });
                // Une ligne par statut : seule la capacité qui contient le mot s'en va, pas toute la ligne.
                c.lignes = c.groupes.map(function (g) { return g.symbole + ' ' + g.nom + ' : ' + g.elements.join(', '); });
            }
            return c;
        }).filter(function (b) { return b.lignes.length > 0 && (!b.titre || !MOT_AUTISTE.test(b.titre)); });
    }

    /* ---------- Message « Envoyer ma carte » (contenu de la V1, recap.html) ---------- */
    // Fait à partir de la carte : éléments masqués, accord et réglage « autiste » déjà appliqués.
    // Ni contacts ni infos médicales. La position est ajoutée par la page, jamais ici. Sortie : { titre, texte }.
    function message(e) {
        e = estObjet(e) ? e : {};
        var profil = estObjet(e.profil) ? e.profil : {};
        var situation = estObjet(e.situation) && typeof e.situation.id === 'string' ? e.situation : { id: 'exterieur' };
        var r = reglagesSurs(situation, e.reglages);
        // « Ils me connaissent » (Maison) : phrase de la V1 (Marine, 24/12). Sinon, seulement avec son accord.
        var dire = r.connaissent === true || (r.direAutiste === true && profil.questionAutisteFaite === true);
        var T = V2().TEXTES, forme = dire ? 'autiste' : 'neutre', prenom = texte(profil.prenom);
        var b = {};
        composer(e).forEach(function (x) { b[x.id] = x; });
        var parties = [prenom ? T['message.debut-' + forme].split('{prenom}').join(prenom) : T['message.sans-prenom-' + forme]];
        // Coché par la personne, et annoncé sur le bouton Envoyer (Marine, 24/12 ; absent du message de la V1).
        var risque = !!b.securite, S = V2().SECURITE;
        if (risque) parties.push(T['message.securite'] + '\n' + S.nom + '. ' + S.phrases[S.phrases.length - 1]);
        if (b.capacites) {
            var caps = b.capacites.groupes.filter(function (g) { return T['message.capacites-' + g.statut]; })
                .map(function (g) { return T['message.capacites-' + g.statut] + g.elements.join(', '); });
            if (caps.length) parties.push(T['message.capacites'] + '\n' + caps.join('\n'));
        }
        if (b.besoins) parties.push(T['message.besoins'] + '\n' + b.besoins.lignes.join(', '));
        // La carte sort la respiration des états : elle y revient ici, comme dans la V1.
        var etats = (b.respiration ? [V2().RESPIRATION.lignes[0].replace(/\.$/, '')] : []).concat(b.etats ? b.etats.lignes : []);
        if (etats.length) parties.push(T['message.etats'] + '\n' + etats.join(', '));
        return { titre: T['message.titre-' + forme], texte: parties.join('\n\n'), risque: risque };
    }

    /* ---------- Numéro d'un contact : même règle que urgence.html ---------- */
    // Un lien seulement s'il ne contient que des chiffres, des espaces (ou points, tirets) et un + au début. Sinon : ''.
    function numeroSur(tel) {
        if (typeof tel !== 'string' || !/^\+?[0-9][0-9 .\-]*$/.test(tel)) return '';
        var chiffres = tel.replace(/\D/g, '');
        if (chiffres.length < 3 || chiffres.length > 20) return '';
        return (tel.charAt(0) === '+' ? '+' : '') + chiffres;
    }

    global.NoraCarte = { message: message, numeroSur: numeroSur, composer: composer, situationDe: situationDe, reglages: reglagesSurs, racine: racine, listes: listesDe };
})(typeof window !== 'undefined' ? window : this);
