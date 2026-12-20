/**
 * Vérification du moteur de Ma carte (lot 10 du plan technique V2), sans navigateur.
 * Lancer depuis la racine du projet :  node tests/v2-carte.js
 * (Le nom du fichier évite « .spec » / « .test » pour ne pas être pris par Playwright.)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// Le moteur ne doit jamais toucher au stockage : un faux NoraStore qui casse à chaque appel.
let appelsStore = 0;
const piege = { get() { appelsStore++; throw new Error('stockage lu'); }, set() { appelsStore++; throw new Error('stockage écrit'); } };
const ctx = vm.createContext({ console, NoraStore: piege });
vm.runInContext(lire('nora-data.js'), ctx);
vm.runInContext(lire('nora-carte.js'), ctx);
const { V2, C } = vm.runInContext('({ V2: NORA_V2, C: NoraCarte })', ctx);

// nora-store.js à part, pour la migration 3 (anciens textes).
function fakeStorage() {
    const d = new Map();
    return { get length() { return d.size; }, key(i) { return Array.from(d.keys())[i] ?? null; },
        getItem(k) { return d.has(k) ? d.get(k) : null; }, setItem(k, v) { d.set(k, String(v)); },
        removeItem(k) { d.delete(k); }, clear() { d.clear(); } };
}
const sctx = vm.createContext({ localStorage: fakeStorage(), sessionStorage: fakeStorage(), console });
sctx.window = sctx;
vm.runInContext(lire('nora-store.js'), sctx);
const STORE = vm.runInContext('NoraStore', sctx);

let passed = 0, failed = 0;
function check(label, ok) {
    if (ok) passed++;
    else { failed++; console.log('  ÉCHEC : ' + label); }
}

/* ---------- Fabrication des cas ---------- */
const PROFIL = { prenom: 'Camille', nom: 'Martin', accord: 'neutre', adaptations: {}, questionAutisteFaite: true };
const MEDICAL = { groupeSanguin: 'O+', allergiesMedic: 'Pénicilline', autresAllergies: 'Arachide', traitements: '', antecedents: 'Asthme', autresInfos: '' };
const CONTACTS = [{ id: 'c1', nom: 'Sam', lien: 'ami', telephone: '06 00 00 00 01' }, { id: 'c2', nom: 'Lou', telephone: '06 00 00 00 02', remarque: 'le soir' }];
const RESP = { id: 'difficulte-respirer', label: "J'ai du mal à respirer" };
const SECU = { id: 'risque-me-faire-mal', label: 'Risque de me faire mal / de me frapper' };

function deepFreeze(o) { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; }
const cartes = [];   // toutes les cartes composées, pour la vérification « autiste » finale
function carte(nom, o) {
    o = o || {};
    const id = o.id || 'exterieur';
    const entree = deepFreeze({
        situation: C.situationDe(id, o.config || {}),
        reglages: Object.assign({}, V2.REGLAGES_DEPART[C.racine(C.situationDe(id, o.config || {}))], o.reglages || {}),
        crise: Object.assign({ besoins: [], etats: [], capacites: {}, securite: [] }, o.crise || {}),
        profil: Object.assign({}, PROFIL, o.profil || {}),
        medical: o.medical === undefined ? MEDICAL : o.medical,
        contacts: o.contacts === undefined ? CONTACTS : o.contacts
    });
    const blocs = C.composer(entree);
    cartes.push({ nom, entree, blocs });
    return blocs;
}
const ids = b => b.map(x => x.id);
const bloc = (b, id) => b.find(x => x.id === id);
const pos = (b, id) => ids(b).indexOf(id);
const tout = b => JSON.stringify(b);
const autisteVisible = entree => {
    const r = C.reglages(entree.situation, entree.reglages);
    return r.direAutiste === true && entree.profil.questionAutisteFaite === true;
};

/* ---------- 1. Maison ---------- */
{
    const b = carte('Maison', { id: 'maison', profil: { adaptations: { actif: true, parole: 'non', vue: true } } });
    check('Maison : titre « J\'ai besoin de récupérer »', same(bloc(b, 'titre').lignes, ["J'ai besoin de récupérer"]));
    check('Maison : ni prénom ni nom (me connaissent)', !bloc(b, 'identite') && !tout(b).includes('Camille'));
    check('Maison : pas de phrase d\'adaptation', !bloc(b, 'adaptations'));
    check('Maison : consignes au tutoiement', bloc(b, 'consignes').lignes[0] === 'Réduis le bruit et les stimulations.' && bloc(b, 'consignes').lignes.length === 3);
    check('Maison : pas de contacts (réglage non)', !bloc(b, 'contacts'));
    check('Maison : À savoir version « non » (sans objet)', bloc(b, 'a-savoir').lignes[0] === V2.A_SAVOIR.premiere.non);
    check('Maison : infos médicales repliées', bloc(b, 'medical').replie === true);
    check('Maison : merci en dernier', ids(b)[ids(b).length - 1] === 'merci' && bloc(b, 'merci').lignes[0] === 'Merci pour votre aide.');
}

/* ---------- 2. Travail neutre ---------- */
{
    const b = carte('Travail', { id: 'travail' });
    check('Travail : titre « Je suis en difficulté »', same(bloc(b, 'titre').lignes, ['Je suis en difficulté']));
    check('Travail : prénom seul', same(bloc(b, 'identite').lignes, ["Je m'appelle Camille."]));
    check('Travail : À savoir version « non », 4 lignes', same(bloc(b, 'a-savoir').lignes, [V2.A_SAVOIR.premiere.non, V2.A_SAVOIR.calme, V2.A_SAVOIR.gestes, V2.A_SAVOIR.quinze]));
    check('Travail : pas de « Qu\'est-ce qu\'une crise autistique ? »', !bloc(b, 'crise-autistique'));
    check('Travail : contacts et médical replié', bloc(b, 'contacts').titre === 'Contacts' && bloc(b, 'medical').replie === true);
    check('Travail : aucun bloc vide', b.every(x => x.lignes.length > 0) && !bloc(b, 'besoins') && !bloc(b, 'capacites') && !bloc(b, 'etats'));
}

/* ---------- 3. Secours ---------- */
{
    const b = carte('Secours', { id: 'secours' });
    check('Secours : titre « J\'ai besoin d\'aide »', same(bloc(b, 'titre').lignes, ["J'ai besoin d'aide"]));
    check('Secours : prénom et nom', same(bloc(b, 'identite').lignes, ["Je m'appelle Camille Martin."]));
    check('Secours : infos médicales ouvertes', bloc(b, 'medical').replie === false);
    check('Secours : « ci-dessous » juste (médical sous les consignes)', pos(b, 'consignes') < pos(b, 'medical') &&
        bloc(b, 'consignes').lignes.includes('Consultez mes informations médicales ci-dessous.'));
    check('Secours : À savoir version « oui » et crise autistique repliée, plus à relire', bloc(b, 'a-savoir').lignes[0] === V2.A_SAVOIR.premiere.oui &&
        bloc(b, 'crise-autistique').replie === true && bloc(b, 'crise-autistique').aRelire.length === 0);
    check('Secours : allergies réunies', bloc(b, 'medical').lignes.includes('Allergies : Pénicilline, Arachide') && !bloc(b, 'medical').lignes.some(l => l.startsWith('Traitements')));
    check('Secours : ordre complet', same(ids(b), ['titre', 'identite', 'a-savoir', 'consignes', 'contacts', 'medical', 'crise-autistique', 'merci']));
    const e = carte('Secours éviter urgences', { id: 'secours', reglages: { eviterUrgences: true } });
    check('Secours : « éviter les urgences » jamais affiché', !tout(e).includes('évitez de m\'emmener'));
}

/* ---------- 4. Extérieur ---------- */
{
    const b = carte('Extérieur sans prénom', { profil: { prenom: '', nom: 'Martin' } });
    check('Extérieur sans prénom : pas de ligne « Je m\'appelle »', !bloc(b, 'identite'));
    check('Extérieur : titre et sous-titre', same(bloc(b, 'titre').lignes, ["J'ai besoin d'aide, svp", 'Je suis en difficulté.']));
    const q = carte('Extérieur question pas posée', { profil: { questionAutisteFaite: false } });
    check('Question « autiste » pas encore posée : version « non »', bloc(q, 'a-savoir').lignes[0] === V2.A_SAVOIR.premiere.non && !bloc(q, 'crise-autistique'));
    const v = carte('Extérieur éviter urgences', { reglages: { eviterUrgences: true } });
    const l = bloc(v, 'consignes').lignes;
    check('Éviter les urgences : dernière consigne, texte fixe de 3c', l[l.length - 1] === V2.REGLAGES_PHRASES.eviterUrgences.oui);
    const ext = carte('Extérieur forcé « me connaissent »', { reglages: { connaissent: true } });
    check('Extérieur : toujours « ne me connaissent pas »', !!bloc(ext, 'identite'));
}

/* ---------- 5. Adaptations ---------- */
{
    const b = carte('Profil je ne parle pas (Secours)', { id: 'secours', profil: { adaptations: { actif: true, parole: 'non' } } });
    check('« Je ne parle pas » : phrase sous le prénom', pos(b, 'adaptations') === pos(b, 'identite') + 1 && bloc(b, 'adaptations').lignes[0] === V2.TEXTES['carte.parole-non']);
    check('Pas de doublon avec « Je peux avoir des difficultés à parler »', !bloc(b, 'consignes').lignes.includes(V2.CONSIGNE_DOUBLON_PAROLE) && bloc(b, 'consignes').lignes.length === 4);
    const peu = carte('Profil je parle peu (Secours)', { id: 'secours', profil: { adaptations: { actif: true, parole: 'peu' } } });
    check('« Je parle peu » : consigne de Secours gardée', bloc(peu, 'consignes').lignes.includes(V2.CONSIGNE_DOUBLON_PAROLE) &&
        bloc(peu, 'adaptations').lignes[0] === V2.TEXTES['carte.parole-peu']);
    const modif = carte('Consigne de Secours modifiée', { id: 'secours', reglages: { consignes: 'Je peux avoir des difficultés à parler.\nRestez calme.' },
        profil: { adaptations: { actif: true, parole: 'non' } } });
    check('Consigne modifiée par la personne : jamais retirée', bloc(modif, 'consignes').lignes[0] === 'Je peux avoir des difficultés à parler.');
    const off = carte('Adaptations désactivées', { profil: { adaptations: { actif: false, parole: 'non', vue: true } } });
    check('Adaptations sur « Non » : aucune phrase', !bloc(off, 'adaptations'));
    const va = carte('Vue et audition', { profil: { adaptations: { actif: true, vue: true, audition: true } } });
    check('Vue et audition : phrases validées (plus à relire)', same(bloc(va, 'adaptations').lignes, [V2.TEXTES['carte.vue'], V2.TEXTES['carte.audition']]) &&
        !bloc(va, 'adaptations').aRelire);
}

/* ---------- 6. Règles de 3c ---------- */
{
    const r = carte('Respiration cochée', { reglages: { eviterUrgences: true }, crise: { etats: [RESP, { id: 'epuise', label: 'Épuisé(e)' }] } });
    check('Respiration : juste sous le titre, avant le prénom', same(ids(r).slice(0, 3), ['titre', 'respiration', 'identite']));
    check('Respiration : textes de 3c', same(bloc(r, 'respiration').lignes, V2.RESPIRATION.lignes));
    check('Respiration : « Cela passe généralement » effacé, ligne du 15 gardée', same(bloc(r, 'a-savoir').lignes, [V2.A_SAVOIR.premiere.oui, V2.A_SAVOIR.gestes, V2.A_SAVOIR.quinze]));
    check('Respiration : « éviter les urgences » effacé', !tout(r).includes('évitez de m\'emmener'));
    check('Respiration : pas répétée dans « Je me sens »', same(bloc(r, 'etats').lignes, ['Épuisé(e)']));
    const s = carte('Sécurité cochée', { reglages: { eviterUrgences: true }, crise: { securite: [SECU] }, profil: { adaptations: { actif: true, audition: true } } });
    check('Sécurité : après le prénom et les phrases, avant À savoir', pos(s, 'securite') === pos(s, 'adaptations') + 1 && pos(s, 'securite') === pos(s, 'a-savoir') - 1);
    check('Sécurité : titre et 4 phrases de 3c', bloc(s, 'securite').titre === V2.SECURITE.nom && same(bloc(s, 'securite').lignes, V2.SECURITE.phrases));
    check('Sécurité : « Cela passe » et « éviter les urgences » effacés', !bloc(s, 'a-savoir').lignes.includes(V2.A_SAVOIR.calme) && !tout(s).includes('évitez de m\'emmener'));
    const d = carte('Respiration et sécurité', { crise: { etats: [RESP], securite: [SECU] } });
    check('Les deux : respiration, prénom, sécurité, À savoir', same(ids(d).slice(0, 5), ['titre', 'respiration', 'identite', 'securite', 'a-savoir']));
    const seule = carte('Respiration seule cochée dans Je me sens', { crise: { etats: [RESP] } });
    check('Respiration seule : pas de bloc « Je me sens » vide', !bloc(seule, 'etats'));
}

/* ---------- 7. Choix de la crise et accords ---------- */
{
    const crise = { besoins: [{ id: 'etre-seule', label: 'Être seul(e)' }, { id: 'custom_9', label: 'Mon doudou', perso: true }, 'Ancien besoin V1'],
        etats: [{ id: 'epuise', label: 'Épuisé(e)' }], capacites: { impossible: ['Être touché'], incertain: ['Me lever'] } };
    const f = carte('Accord féminin', { crise, profil: { accord: 'feminin' } });
    check('Féminin : besoins réaccordés, perso et V1 gardés', same(bloc(f, 'besoins').lignes, ['Être seule', 'Mon doudou', 'Ancien besoin V1']));
    check('Féminin : état', same(bloc(f, 'etats').lignes, ['Épuisée']));
    check('Féminin : capacité réaccordée, symbole et mot', same(bloc(f, 'capacites').lignes, ['✕ Impossible : Être touchée', '? Peut-être : Me lever']) &&
        bloc(f, 'capacites').titre === 'Ce que je peux faire maintenant' && bloc(f, 'capacites').groupes.length === 2);
    const m = carte('Accord masculin', { crise, profil: { accord: 'masculin' } });
    check('Masculin', same(bloc(m, 'besoins').lignes.slice(0, 1), ['Être seul']) && same(bloc(m, 'etats').lignes, ['Épuisé']) && bloc(m, 'capacites').lignes[0] === '✕ Impossible : Être touché');
    const n = carte('Sans accord', { crise, profil: { accord: 'n_importe_quoi' } });
    check('Sans accord (ou accord invalide)', bloc(n, 'besoins').lignes[0] === 'Être seul(e)' && bloc(n, 'etats').lignes[0] === 'Épuisé(e)' && bloc(n, 'capacites').lignes[0] === '✕ Impossible : Être touché(e)');
    check('Ordre (essais V2, 20/12) : À savoir, consignes, besoins, capacités, je me sens', pos(f, 'a-savoir') < pos(f, 'consignes') && pos(f, 'consignes') < pos(f, 'besoins') && pos(f, 'besoins') < pos(f, 'capacites') && pos(f, 'capacites') < pos(f, 'etats'));
    const ap = carte('À propos collé aux consignes', { crise, config: { carte: { aPropos: ['Je porte un casque.'] } } });
    check('« À propos de moi » juste après les consignes, avant les besoins', pos(ap, 'a-propos') === pos(ap, 'consignes') + 1 && pos(ap, 'a-propos') < pos(ap, 'besoins'));
    const plusieurs = carte('Une ligne par statut', { crise: { capacites: { possible: ['Lire'], impossible: ['Parler', 'Être touché', 'Marcher'], incertain: ['Me lever'] } }, profil: { accord: 'feminin' } });
    check('Une seule ligne par statut, dans l\'ordre Impossible, Difficile, Possible, Peut-être', same(bloc(plusieurs, 'capacites').lignes,
        ['✕ Impossible : Parler, Être touchée, Marcher', '✓ Possible : Lire', '? Peut-être : Me lever']));
    const sans = carte('Capacité perso « autiste », réglage non', { reglages: { direAutiste: false }, crise: { capacites: { impossible: ['Parler', 'Dire que je suis autiste'] } } });
    check('Réglage non : seule la capacité qui contient le mot s\'en va, la ligne reste', same(bloc(sans, 'capacites').lignes, ['✕ Impossible : Parler']) &&
        same(bloc(sans, 'capacites').groupes[0].elements, ['Parler']));
    check('Jamais d\'image sur la carte (emoji du profil ignoré)', !tout(f).includes('👤') && !tout(f).includes('🪫'));
}

/* ---------- 8. Situations créées, réglages absents, titres ---------- */
{
    const cree = carte('Situation créée', { id: 'custom_1', config: { carte: { modele: 'exterieur' } } });
    check('Situation créée : réglages d\'Extérieur', bloc(cree, 'titre').lignes[0] === "J'ai besoin d'aide, svp" && !!bloc(cree, 'identite'));
    const copieMaison = carte('Copie de Maison', { id: 'custom_2', config: { carte: { modele: 'maison' } }, profil: { adaptations: { actif: true, parole: 'non' } } });
    check('Copie de Maison : pas de phrase d\'adaptation, pas de prénom', !bloc(copieMaison, 'adaptations') && !bloc(copieMaison, 'identite'));
    const vide = C.composer({});
    check('Entrée vide : carte d\'Extérieur, version « non »', vide[0].lignes[0] === "J'ai besoin d'aide, svp" && bloc(vide, 'a-savoir').lignes[0] === V2.A_SAVOIR.premiere.non);
    const bizarre = C.composer({ situation: { id: 'travail' }, reglages: { titre: 'inconnu', medical: 'cache', connaissent: 'oui' } });
    check('Réglages invalides : réglages de départ', bloc(bizarre, 'titre').lignes[0] === 'Je suis en difficulté' && !bloc(bizarre, 'medical'));
    // Un titre qui dit « autiste » (aucun n'existe : faux titre ajouté le temps du test).
    V2.TITRES_CARTE.push({ id: 'faux-autiste', nom: 'Je suis autiste', autiste: true });
    const ft = carte('Titre autiste sur Travail', { id: 'travail', reglages: { titre: 'faux-autiste' } });
    const fo = carte('Titre autiste sur Extérieur', { reglages: { titre: 'faux-autiste' } });
    V2.TITRES_CARTE.pop();
    check('Titre « autiste » avec réglage non : titre de départ', bloc(ft, 'titre').lignes[0] === 'Je suis en difficulté');
    check('Titre « autiste » avec réglage oui : gardé', bloc(fo, 'titre').lignes[0] === 'Je suis autiste');
    check('Aperçu de la question = première ligne d\'À savoir', V2.APERCU_AUTISTE.oui === V2.A_SAVOIR.premiere.oui && V2.APERCU_AUTISTE.non === V2.A_SAVOIR.premiere.non);
}

/* ---------- 9. Contacts et infos médicales ---------- */
{
    const un = carte('Un contact choisi', { config: { contacts: { inclure: true, selection: ['c2'] } } });
    check('Contact choisi seul, titre au singulier', bloc(un, 'contacts').titre === 'Contact' && same(bloc(un, 'contacts').lignes, ['Lou : 06 00 00 00 02 — le soir']));
    const tous = carte('Tous les contacts', {});
    check('Sans sélection : tous, avec le lien', bloc(tous, 'contacts').lignes[0] === 'Sam (ami) : 06 00 00 00 01');
    const sans = carte('Sans contact ni médical', { contacts: [], medical: {} });
    check('Aucun contact, aucune info : pas de bloc', !bloc(sans, 'contacts') && !bloc(sans, 'medical'));
}

/* ---------- 10. Mot « autiste » dans les textes de la personne ---------- */
{
    const t = carte('Consigne avec autisme sur Travail', { id: 'travail', reglages: { consignes: "Mon autisme me rend sensible au bruit.\nParlez doucement." },
        medical: { antecedents: 'Autisme (TSA)', groupeSanguin: 'A+' } });
    check('Travail : consigne avec « autisme » cachée, l\'autre gardée', same(bloc(t, 'consignes').lignes, ['Parlez doucement.']));
    check('Travail : champ médical avec « Autisme » caché, le reste gardé', same(bloc(t, 'medical').lignes, ['Groupe sanguin : A+']) && bloc(t, 'medical').champs.length === 1);
    const e = carte('Consigne avec autisme sur Extérieur (oui)', { reglages: { consignes: 'Mon autisme me rend sensible au bruit.' } });
    check('Extérieur (oui) : consigne gardée', bloc(e, 'consignes').lignes[0] === 'Mon autisme me rend sensible au bruit.');
    const p = carte('Besoin perso autistique sur Travail', { id: 'travail', crise: { besoins: [{ id: 'custom_3', label: 'Mon rituel autistique' }] } });
    check('Besoin perso avec le mot : retiré, bloc vide supprimé', !bloc(p, 'besoins'));
}

/* ---------- 11. Anciens textes libres (question 6) : migration 3 puis moteur ---------- */
{
    const DEF_PRES = 'Je suis une personne autiste verbale, sans déficience intellectuelle. Je suis actuellement en difficulté et je sollicite votre aide.';
    const DEF_INFO = "Je ne suis pas un danger. Je peux me figer, pleurer, crier, faire des gestes involontaires.\nNormalement, je vous entends et vous comprends mais peux avoir du mal à parler.";
    const DEF_RECAP = "Bonjour,\nJe m'appelle Alice DUPONT.\n\nSi vous voyez ce message, je suis actuellement en difficulté ou en crise autistique.\nDans cet état, je peux être dans l'incapacité de parler ou de réagir normalement.\n\nCe n'est pas volontaire.\nCe n'est pas dangereux.\nCe n'est pas un malaise médical classique.\n\nMon état est involontaire et lié à une surcharge du système nerveux.\nIl peut fluctuer : je peux aller un peu mieux puis moins bien.\nUne crise peut durer de quelques dizaines de minutes à plusieurs heures.\n\nJe peux pleurer, trembler, crier, me figer, avoir des mouvements involontaires ou de réassurance (stim)...\nN'essayez pas de m'empêcher de bouger, cela m'aide à me réguler.";
    const t = {
        contextes: JSON.stringify([{ id: 'maison', emoji: '🏠', nom: 'Maison', default: true }, { id: 'travail', emoji: '💼', nom: 'Travail', default: true }]),
        contexte_travail: JSON.stringify({ presentation: { inclure: true, texte: 'Je suis autiste.\nMerci de votre patience.' } }),
        contexte_maison: JSON.stringify({ presentation: { inclure: true, texte: DEF_RECAP } }),
        cartePresentation: 'Je porte un casque, ne me le retirez pas.',
        carteInformations: DEF_INFO,
        carteRemarques: 'Je peux mettre du temps à répondre.',
        carteShowRemarques: 'false'
    };
    STORE._migrations[3](t);
    const ext = JSON.parse(t.contexte_exterieur), trav = JSON.parse(t.contexte_travail);
    check('Migration : textes de l\'ancienne carte rattachés à Extérieur (sauf texte proposé par Nora)',
        same(ext.carte.aPropos, ['Je porte un casque, ne me le retirez pas.', 'Je peux mettre du temps à répondre.']));
    check('Migration : présentation d\'une situation rattachée à cette situation', same(trav.carte.aPropos, ['Je suis autiste.\nMerci de votre patience.']));
    check('Migration : présentation proposée par Nora (recap) pas reprise', !('aPropos' in (JSON.parse(t.contexte_maison).carte || {})));
    check('Migration : rien d\'effacé', t.cartePresentation === 'Je porte un casque, ne me le retirez pas.' && t.carteInformations === DEF_INFO &&
        JSON.parse(t.contexte_travail).presentation.texte === 'Je suis autiste.\nMerci de votre patience.');
    check('Migration : texte masqué repris et signalé une fois', JSON.parse(t.signalementBasculeV2).textesMasques === true);
    const une = JSON.stringify(t);
    STORE._migrations[3](t);
    check('Migration rejouée : même résultat', une === JSON.stringify(t));
    const t2 = { cartePresentation: DEF_PRES };
    STORE._migrations[3](t2);
    check('Migration : présentation par défaut seule → rien d\'écrit', !('contexte_exterieur' in t2) && !('signalementBasculeV2' in t2));

    const be = carte('Ancienne présentation reprise (Extérieur)', { config: ext });
    check('Carte : « À propos de moi » juste après les consignes', bloc(be, 'a-propos').titre === 'À propos de moi' && pos(be, 'a-propos') === pos(be, 'consignes') + 1 &&
        same(bloc(be, 'a-propos').lignes, ['Je porte un casque, ne me le retirez pas.', 'Je peux mettre du temps à répondre.']));
    const bt = carte('Ancienne présentation reprise (Travail, autiste non)', { id: 'travail', config: trav });
    check('Carte Travail : ligne avec « autiste » cachée, l\'autre gardée', same(bloc(bt, 'a-propos').lignes, ['Merci de votre patience.']));
}

/* ---------- 12. Aucune fabrication de HTML ---------- */
{
    const X = '<img src=x onerror=alert(1)>';
    const b = carte('Textes piégés', { profil: { prenom: X, nom: X }, reglages: { consignes: X, nomFamille: true },
        crise: { besoins: [{ id: 'custom_x', label: X }] }, contacts: [{ nom: X, telephone: X }], medical: { autresInfos: X } });
    check('Prénom piégé : simple chaîne, telle quelle', bloc(b, 'identite').lignes[0] === "Je m'appelle " + X + ' ' + X + '.');
    check('Consigne, besoin, contact, médical piégés : telles quelles', bloc(b, 'consignes').lignes[0] === X && bloc(b, 'besoins').lignes[0] === X &&
        bloc(b, 'contacts').lignes[0] === X + ' : ' + X && bloc(b, 'medical').lignes[0] === 'Informations utiles : ' + X);
    const types = blocs => blocs.every(x => x.lignes.every(l => typeof l === 'string') && (x.titre === null || typeof x.titre === 'string'));
    check('Sortie : chaînes seulement, aucun champ html', types(b) && !/"(html|innerHTML)"/.test(tout(b)));
}

/* ---------- 13. Vérifications sur toutes les cartes ---------- */
{
    let nonCount = 0, fuite = [];
    cartes.forEach(c => {
        if (autisteVisible(c.entree)) return;
        nonCount++;
        if (/autis/i.test(tout(c.blocs))) fuite.push(c.nom);
    });
    check('« autiste » absent de toute carte où le réglage est non (' + nonCount + ' cartes)', nonCount >= 5 && fuite.length === 0);
    if (fuite.length) console.log('    cartes concernées : ' + fuite.join(', '));
    // Tous les cas, rejoués avec le réglage sur non (et avec la question pas encore posée).
    const rejoues = [];
    cartes.forEach(c => {
        [{ reglages: { direAutiste: false } }, { profil: { questionAutisteFaite: false } }].forEach(v => {
            const e = JSON.parse(JSON.stringify(c.entree));
            Object.assign(e.reglages, v.reglages || {});
            Object.assign(e.profil, v.profil || {});
            if (/autis/i.test(tout(C.composer(e)))) rejoues.push(c.nom);
        });
    });
    check('Tous les cas rejoués avec le réglage non : « autiste » absent (' + cartes.length * 2 + ' cartes)', rejoues.length === 0);
    if (rejoues.length) console.log('    cartes concernées : ' + rejoues.join(', '));
    check('Chaque carte : titre en premier, À savoir présent avec la ligne du 15, merci en dernier', cartes.every(c =>
        c.blocs[0].id === 'titre' && bloc(c.blocs, 'a-savoir') && bloc(c.blocs, 'a-savoir').lignes.slice(-1)[0] === V2.A_SAVOIR.quinze &&
        c.blocs[c.blocs.length - 1].id === 'merci'));
    check('Moteur pur : aucun accès au stockage', appelsStore === 0);
    check('Moteur pur : entrées gelées acceptées (rien de modifié)', cartes.length >= 20);
    check('sw.js : nora-carte.js en cache', lire('sw.js').includes("'./nora-carte.js'"));
}

function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

console.log(failed === 0
    ? `nora-carte.js : ${passed} vérifications réussies (${cartes.length} cartes composées).`
    : `nora-carte.js : ${failed} échec(s), ${passed} réussite(s).`);
process.exit(failed === 0 ? 0 : 1);
