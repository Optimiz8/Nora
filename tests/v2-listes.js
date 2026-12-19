/**
 * Vérification des listes V2 et des accords (lot 1 du plan technique V2), sans navigateur.
 * Lancer depuis la racine du projet :  node tests/v2-listes.js
 * (Le nom du fichier évite « .spec » / « .test » pour ne pas être pris par Playwright.)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const STORE = fs.readFileSync(path.join(ROOT, 'nora-store.js'), 'utf8');
const DATA = fs.readFileSync(path.join(ROOT, 'nora-data.js'), 'utf8');

function fakeStorage() {
    const data = new Map();
    return {
        get length() { return data.size; },
        key(i) { return Array.from(data.keys())[i] ?? null; },
        getItem(k) { return data.has(k) ? data.get(k) : null; },
        setItem(k, v) { data.set(k, String(v)); },
        removeItem(k) { data.delete(k); },
        clear() { data.clear(); }
    };
}

// Charge nora-store.js (ou un faux NoraStore) puis nora-data.js, comme le ferait une page.
function charger(fauxStore) {
    const win = { localStorage: fakeStorage(), sessionStorage: fakeStorage(), console };
    win.window = win;
    const ctx = vm.createContext(win);
    if (fauxStore) win.NoraStore = fauxStore;
    else vm.runInContext(STORE, ctx);
    vm.runInContext(DATA, ctx);
    return vm.runInContext('({ V2: NORA_V2, accorder, V1: NORA_DATA, store: typeof NoraStore !== "undefined" ? NoraStore : null })', ctx);
}

let passed = 0, failed = 0;
function check(label, condition) {
    if (condition) { passed++; }
    else { failed++; console.log('  ✗ ' + label); }
}
function section(nom) { console.log('— ' + nom); }

const { V2, accorder, V1, store } = charger();
const ID_TEXTES = store._idTextes;
const formes = nom => typeof nom === 'string' ? [nom] : V2.ACCORDS.map(a => nom[a]);
const compte = (liste, g) => liste.filter(e => e.groupe === g).length;

/* ---------- 1. Nombres exacts ---------- */
section('1. Nombres exacts');
check('34 besoins', V2.BESOINS.length === 34);
check('8 groupes de besoins', V2.GROUPES_BESOINS.length === 8);
check('groupes de besoins dans l\'ordre de 3a',
    V2.GROUPES_BESOINS.map(g => g.nom).join('|') === 'Ambiance|Parole|Contact|Lieux|Présence|Mon corps|Le temps|Aide');
check('besoins par groupe : 5, 4, 4, 4, 4, 9, 3, 1',
    V2.GROUPES_BESOINS.map(g => compte(V2.BESOINS, g.id)).join(',') === '5,4,4,4,4,9,3,1');
check('35 états', V2.ETATS.length === 35);
check('« Je ne sais pas ce que je ressens » en tête, seul, sans groupe',
    V2.ETATS[0].id === 'ressenti-inconnu' && V2.ETATS[0].groupe === null &&
    V2.ETATS.filter(e => e.groupe === null).length === 1);
check('3 groupes d\'états : corps, saturation, émotions',
    V2.GROUPES_ETATS.map(g => g.nom).join('|') === 'Dans mon corps|Saturation et blocage|Émotions');
check('états par groupe : 15, 10, 9',
    V2.GROUPES_ETATS.map(g => compte(V2.ETATS, g.id)).join(',') === '15,10,9');
check('« J\'ai du mal à respirer » en dernier du groupe corps',
    V2.ETATS.filter(e => e.groupe === 'corps').pop().id === 'difficulte-respirer');
const idsV1Etats = V1.ETATS.map(e => e.id);
const nouveauxEtats = V2.ETATS.filter(e => !idsV1Etats.includes(e.id)).map(e => e.id);
check('19 nouveaux états', nouveauxEtats.length === 19);
check('les 16 états actuels sont tous gardés', idsV1Etats.every(id => V2.ETATS.some(e => e.id === id)));
check('19 capacités', V2.CAPACITES.length === 19);
check('5 groupes de capacités, dans l\'ordre de la V2',
    V2.GROUPES_CAPACITES.map(g => g.nom).join('|') === "Communiquer|Bouger|Avec les autres|Penser et décider|Ce qui m'entoure");
check('capacités par groupe : 5, 6, 2, 4, 2',
    V2.GROUPES_CAPACITES.map(g => compte(V2.CAPACITES, g.id)).join(',') === '5,6,2,4,2');
check('« M\'asseoir » n\'est plus une capacité, reste un besoin',
    !V2.CAPACITES.some(c => c.id === 'asseoir') && V2.BESOINS.some(b => b.id === 'asseoir'));
check('« Supporter le bruit » et « Supporter la lumière » présentes',
    ['supporter-bruit', 'supporter-lumiere'].every(id => V2.CAPACITES.some(c => c.id === id)));
check('4 statuts de capacité, identifiants inchangés, « Peut-être » affiché',
    V2.STATUTS_CAPACITE.map(s => s.id).join(',') === 'impossible,difficile,possible,incertain' &&
    V2.STATUTS_CAPACITE[3].nom === 'Peut-être');

/* ---------- 2. Identifiants ---------- */
section('2. Identifiants');
for (const [nom, liste, groupes] of [['besoins', V2.BESOINS, V2.GROUPES_BESOINS], ['états', V2.ETATS, V2.GROUPES_ETATS], ['capacités', V2.CAPACITES, V2.GROUPES_CAPACITES]]) {
    const ids = liste.map(e => e.id);
    check(nom + ' : identifiants uniques', new Set(ids).size === ids.length);
    check(nom + ' : identifiants en minuscules, sans accent', ids.every(id => /^[a-z0-9-]+$/.test(id)));
    check(nom + ' : identifiants de groupe uniques', new Set(groupes.map(g => g.id)).size === groupes.length);
    check(nom + ' : chaque élément est dans un groupe connu',
        liste.every(e => e.groupe === null ? nom === 'états' : groupes.some(g => g.id === e.groupe)));
    const ordre = liste.filter(e => e.groupe !== null).map(e => groupes.findIndex(g => g.id === e.groupe));
    check(nom + ' : éléments rangés groupe par groupe, dans l\'ordre', ordre.every((v, i) => i === 0 || v >= ordre[i - 1]));
    check(nom + ' : les groupes n\'ont pas d\'image (4b)', groupes.every(g => !('emoji' in g)));
}

// Identifiants égaux à ceux de la table 1f (ID_TEXTES de nora-store.js), et chaque forme affichée
// reconnue par elle : un texte enregistré sous n'importe quel accord retrouve son identifiant.
const HORS_TABLE = { capacite: ['supporter-bruit', 'supporter-lumiere'] };
for (const [liste, elements] of [['besoin', V2.BESOINS], ['etat', V2.ETATS], ['capacite', V2.CAPACITES]]) {
    for (const el of elements) {
        if ((HORS_TABLE[liste] || []).includes(el.id)) continue;
        const textes = ID_TEXTES[liste][el.id];
        check(liste + ' « ' + el.id + ' » : identifiant de la table 1f', Array.isArray(textes));
        if (!textes) continue;
        formes(el.nom).forEach(t => check(liste + ' « ' + el.id + ' » : forme « ' + t + ' » reconnue par la table', textes.includes(t)));
    }
}
check('anciens besoins gardés, sauf retiré et fusionnés',
    V1.BESOINS.map(b => b.id).filter(id => !['appeler-quelquun', 'comprendre-situation', 'expliquer-calmement'].includes(id))
        .every(id => V2.BESOINS.some(b => b.id === id)));
check('retiré et fusionnés absents de la V2',
    ['appeler-quelquun', 'comprendre-situation', 'expliquer-calmement'].every(id => !V2.BESOINS.some(b => b.id === id)));
check('anciennes capacités gardées, sauf « M\'asseoir »',
    V1.CAPACITES.map(c => c.id).filter(id => id !== 'asseoir').every(id => V2.CAPACITES.some(c => c.id === id)));
const NOUVEAUX_BESOINS = ['ne-pas-toucher', 'ne-pas-parler', 'questions-fermees', 'parler-doucement', 'sortir',
    'annuler-prevu', 'gestes-stimming', 'odeur-forte', 'retirer-gene', 'traitement', 'prendre-air',
    'rentrer-chez-soi', 'ne-pas-deplacer', 'rester-distance', 'serrer-fort'];
const idsV1Besoins = V1.BESOINS.map(b => b.id);
check('15 nouveaux besoins + la fusion, avec les identifiants du chantier 1f',
    JSON.stringify(V2.BESOINS.filter(b => !idsV1Besoins.includes(b.id)).map(b => b.id).sort()) ===
    JSON.stringify(NOUVEAUX_BESOINS.concat('expliquer-situation').sort()));
// Mêmes nouveaux identifiants que ceux que la migration 3 ajoute aux situations.
const m3 = /var NOUVEAUX = \{([\s\S]*?)\};/.exec(STORE)[1];
const idsM3 = cle => (new RegExp(cle + ':\\s*\\[([\\s\\S]*?)\\]').exec(m3)[1].match(/'([^']+)'/g) || []).map(s => s.slice(1, -1));
check('nouveaux besoins = ceux de la migration 3', JSON.stringify(idsM3('besoins').sort()) === JSON.stringify(NOUVEAUX_BESOINS.slice().sort()));
check('nouveaux états = ceux de la migration 3', JSON.stringify(idsM3('etats').sort()) === JSON.stringify(nouveauxEtats.slice().sort()));
check('nouvelles capacités = celles de la migration 3',
    JSON.stringify(idsM3('capacites').sort()) === JSON.stringify(V2.CAPACITES.filter(c => !V1.CAPACITES.some(v => v.id === c.id)).map(c => c.id).sort()));

/* ---------- 3. Textes et accords ---------- */
section('3. Textes et accords');
const tousLesNoms = [].concat(V2.BESOINS, V2.ETATS, V2.CAPACITES).map(e => [e.id, e.nom])
    .concat(Object.entries(V2.TEXTES))
    .concat(V2.TITRES_CARTE.map(t => [t.id, t.nom]));
for (const [id, nom] of tousLesNoms) {
    if (typeof nom === 'string') {
        check('« ' + id + ' » : texte non vide', nom.trim().length > 0);
        check('« ' + id + ' » : un texte simple ne contient pas d\'accord oublié', !/\((e|se)\)/.test(nom));
        check('« ' + id + ' » : sans point médian', !nom.includes('·'));
    } else {
        check('« ' + id + ' » : objet d\'accord avec exactement trois formes',
            nom && typeof nom === 'object' && Object.keys(nom).sort().join(',') === 'feminin,masculin,neutre');
        V2.ACCORDS.forEach(a => check('« ' + id + ' » : forme ' + a + ' écrite', typeof nom[a] === 'string' && nom[a].trim().length > 0));
        check('« ' + id + ' » : aucune forme avec point médian', V2.ACCORDS.every(a => !String(nom[a]).includes('·')));
        check('« ' + id + ' » : féminin et masculin sans « (e) »', !/\(/.test(nom.feminin.replace('(tension musculaire)', '')) && !/\(/.test(nom.masculin.replace('(tension musculaire)', '')));
        check('« ' + id + ' » : féminin et masculin différents', nom.feminin !== nom.masculin);
    }
}
const accordes = l => l.filter(e => typeof e.nom !== 'string').map(e => e.id).sort().join(',');
check('besoins accordés : Être seul(e), Être accompagné(e) seulement', accordes(V2.BESOINS) === 'etre-accompagnee,etre-seule');
check('capacités accordées : Être touché(e) seulement', accordes(V2.CAPACITES) === 'etre-touchee');
check('états accordés : les 14 de l\'atelier 3b',
    accordes(V2.ETATS) === 'anxieux,besoin-bouger,confus,epuise,etourdi,fatigue,fige-partiel,fige-total,impuissant,nausee,panique,stresse,surcharge,tendu,vide-deconnecte'.split(',').filter(x => x).sort().join(','));
const etat = id => V2.ETATS.find(e => e.id === id).nom;
check('« Incapable de parler » sans muet/muette ni accord', etat('muet') === 'Incapable de parler');
check('tournures sans accord de 3b', etat('surcharge').neutre === 'En surcharge' && etat('tendu').neutre === 'Mes muscles sont tendus' &&
    etat('etourdi').neutre === "J'ai la tête qui tourne" && etat('nausee').neutre === "J'ai la nausée");
check('textes à relire connus du catalogue', V2.TEXTES_A_RELIRE.every(k => k in V2.TEXTES));

// « Pour ma sécurité » (lot 4) : textes de 3c, sans accord, sans « · », pas encore « à relire ».
const SEC = V2.SECURITE;
check('Pour ma sécurité : identifiant, titre, consigne, ligne et 4 phrases de 3c',
    SEC.id === 'risque-me-faire-mal' && SEC.titre === 'Pour ma sécurité' && SEC.consigne === "Seulement si c'est vrai maintenant."
    && SEC.nom === 'Risque de me faire mal / de me frapper' && SEC.phrases.length === 4
    && SEC.phrases.every(p => typeof p === 'string' && p.length > 0 && !p.includes('·')));
check('Pour ma sécurité : aucun mot ne s\'accorde (simples textes)', [SEC.titre, SEC.consigne, SEC.nom].concat(SEC.phrases).every(t => typeof t === 'string'));
check('Pour ma sécurité : n\'est pas dans la liste des 34 besoins', !V2.BESOINS.some(b => b.id === SEC.id));

/* ---------- 4. accorder() ---------- */
section('4. accorder()');
const seule = V2.BESOINS.find(b => b.id === 'etre-seule').nom;
check('féminin', accorder(seule, 'feminin') === 'Être seule');
check('masculin', accorder(seule, 'masculin') === 'Être seul');
check('sans accord', accorder(seule, 'neutre') === 'Être seul(e)');
check('réglage invalide → sans accord', accorder(seule, 'autre') === 'Être seul(e)' && accorder(seule, null) === 'Être seul(e)');
check('texte simple renvoyé tel quel', accorder('Boire', 'feminin') === 'Boire' && accorder('Boire') === 'Boire');
check('valeur vide → texte vide', accorder(null) === '' && accorder(undefined, 'feminin') === '');
check('forme manquante → sans accord', accorder({ neutre: 'X(e)' }, 'feminin') === 'X(e)');
const libre = V2.REGLAGES_PHRASES.direAutiste.libre;
check('phrase « jamais obligé(e) » : suit l\'accord du profil',
    accorder(libre, 'feminin').startsWith("Tu n'es jamais obligée de le dire.") && accorder(libre, 'masculin').startsWith("Tu n'es jamais obligé de le dire.")
    && accorder(libre, 'neutre').startsWith("Tu n'es jamais obligé(e) de le dire.") && accorder(libre, 'autre') === accorder(libre, 'neutre'));
check('profil sans réglage (clé pas encore déclarée) → sans accord', accorder(seule) === 'Être seul(e)');
check('« (e) » jamais fabriqué : sans accord de « Surchargé » = « En surcharge »', accorder(etat('surcharge'), 'neutre') === 'En surcharge');
for (const [valeur, attendu] of [['feminin', 'Être seule'], ['masculin', 'Être seul'], ['neutre', 'Être seul(e)'], ['<img>', 'Être seul(e)'], [null, 'Être seul(e)']]) {
    let lectures = 0;
    const p = charger({ get(k) { lectures++; return k === 'profilAccord' ? valeur : null; } });
    const s = p.V2.BESOINS.find(b => b.id === 'etre-seule').nom;
    check('profil « ' + valeur + ' » → « ' + attendu + ' »', p.accorder(s) === attendu && p.accorder(s) === attendu);
    check('profil « ' + valeur + ' » : lu une seule fois par page', lectures === 1);
}
const p = charger({ get() { throw new Error('clé inconnue'); } });
check('lecture du profil qui échoue → sans accord', p.accorder(p.V2.BESOINS.find(b => b.id === 'etre-seule').nom) === 'Être seul(e)');

/* ---------- 5. Emojis (atelier 4b) ---------- */
section('5. Emojis');
check('chaque besoin a un emoji', V2.BESOINS.every(b => typeof b.emoji === 'string' && b.emoji.length > 0));
check('chaque état a un emoji', V2.ETATS.every(e => typeof e.emoji === 'string' && e.emoji.length > 0));
const em = (l, id) => l.find(e => e.id === id).emoji;
check('capacités : un emoji pour toutes ; bruit 🔊 et lumière 💡 (choix de Marine, 18/12)',
    V2.CAPACITES.every(c => c.emoji.length > 0) && em(V2.CAPACITES, 'supporter-bruit') === '🔊' && em(V2.CAPACITES, 'supporter-lumiere') === '💡');
check('changés par 4b : Incapable de parler 😶, Être seul(e) 👤, Rester avec moi 🧑‍🤝‍🧑, M\'expliquer… 💬',
    em(V2.ETATS, 'muet') === '😶' && em(V2.BESOINS, 'etre-seule') === '👤' &&
    em(V2.BESOINS, 'rester-avec-moi') === '🧑‍🤝‍🧑' && em(V2.BESOINS, 'expliquer-situation') === '💬');
check('choix de Marine : questions fermées ❓, besoin de pleurer 😭, mal à respirer 🫁',
    em(V2.BESOINS, 'questions-fermees') === '❓' && em(V2.ETATS, 'besoin-pleurer') === '😭' && em(V2.ETATS, 'difficulte-respirer') === '🫁');
check('« Me serrer fort » 🫂 et « Sortir d\'ici » 🚪 (repris d\'anciens besoins)',
    em(V2.BESOINS, 'serrer-fort') === '🫂' && em(V2.BESOINS, 'sortir') === '🚪');

/* ---------- 6. Réglages de départ ---------- */
section('6. Réglages de départ');
const R = V2.REGLAGES_DEPART;
check('4 situations, dans l\'ordre Extérieur, Travail, Secours, Maison', Object.keys(R).join(',') === 'exterieur,travail,secours,maison');
const CHAMPS = 'connaissent,consignes,contacts,direAutiste,eviterUrgences,medical,nomFamille,titre';
check('mêmes champs partout', Object.values(R).every(r => Object.keys(r).sort().join(',') === CHAMPS));
check('Extérieur : ne me connaissent pas, autiste oui, nom non, médical replié, contacts oui',
    R.exterieur.connaissent === false && R.exterieur.direAutiste === true && R.exterieur.nomFamille === false &&
    R.exterieur.medical === 'replie' && R.exterieur.contacts === true);
const titre = id => V2.TITRES_CARTE.find(t => t.id === id);
check('Travail : autiste non, titre « Je suis en difficulté » (décision 13/12), nom non, médical replié, contacts oui',
    R.travail.connaissent === false && R.travail.direAutiste === false && R.travail.nomFamille === false &&
    R.travail.medical === 'replie' && R.travail.contacts === true &&
    titre(R.travail.titre).nom === 'Je suis en difficulté');
check('Secours : autiste oui, nom oui, médical ouvert, contacts oui',
    R.secours.connaissent === false && R.secours.direAutiste === true && R.secours.nomFamille === true &&
    R.secours.medical === 'ouvert' && R.secours.contacts === true);
check('Maison : me connaissent, autiste sans objet, nom non, médical replié, contacts non',
    R.maison.connaissent === true && R.maison.direAutiste === null && R.maison.nomFamille === false &&
    R.maison.medical === 'replie' && R.maison.contacts === false);
check('médical : jamais « caché »', Object.values(R).every(r => ['replie', 'ouvert'].includes(r.medical)));
check('« éviter les urgences » décoché partout', Object.values(R).every(r => r.eviterUrgences === false));
check('titres : jamais « autiste » si le titre n\'est pas marqué autiste',
    V2.TITRES_CARTE.every(t => t.autiste || !/autiste/i.test(t.nom)));
check('titre choisi : connu de la liste', Object.values(R).every(r => V2.TITRES_CARTE.some(t => t.id === r.titre)));

/* Textes de départ (question 16, mot pour mot) */
const lignes = id => R[id].consignes.split('\n');
check('titres : Extérieur « J\'ai besoin d\'aide, svp » + sous-titre, Secours « J\'ai besoin d\'aide », Maison « J\'ai besoin de récupérer »',
    titre(R.exterieur.titre).nom === "J'ai besoin d'aide, svp" && titre(R.exterieur.titre).sousTitre === 'Je suis en difficulté.' &&
    titre(R.secours.titre).nom === "J'ai besoin d'aide" && titre(R.maison.titre).nom === "J'ai besoin de récupérer");
check('consignes : 5 pour Extérieur, Travail, Secours ; 3 pour Maison (4e non écrite, rien d\'affiché)',
    lignes('exterieur').length === 5 && lignes('travail').length === 5 && lignes('secours').length === 5 && lignes('maison').length === 3);
check('consignes : première d\'Extérieur, dernière de Travail, dernière de Secours, première de Maison',
    lignes('exterieur')[0] === 'Parlez-moi doucement et calmement.' &&
    lignes('travail')[4] === 'Ne me demandez pas de reprendre immédiatement mon activité.' &&
    lignes('secours')[4] === 'Consultez mes informations médicales ci-dessous.' &&
    lignes('maison')[0] === 'Réduis le bruit et les stimulations.');
check('consignes : aucune ligne vide, Maison au tutoiement, les autres sans tutoiement',
    Object.keys(R).every(id => lignes(id).every(l => l.trim() !== '')) &&
    lignes('maison').every(l => /Réduis|touche/.test(l)) && !lignes('travail').concat(lignes('exterieur'), lignes('secours')).some(l => /\b(Réduis|touche|Laisse-moi)\b/.test(l)));
check('consignes de Travail : sans le mot « autiste »', !/autiste/i.test(R.travail.consignes));
check('8 réglages avec leur phrase, tutoiement, sans point médian',
    Object.keys(V2.REGLAGES_PHRASES).sort().join(',') === 'connaissent,consignes,contacts,direAutiste,eviterUrgences,medical,nomFamille,titre' &&
    JSON.stringify(V2.REGLAGES_PHRASES).indexOf('·') === -1);
check('phrase « oui » de « dire que je suis autiste » ne parle pas du titre', !/titre/i.test(V2.REGLAGES_PHRASES.direAutiste.oui));

/* ---------- 7. Rien ne change pour Nora en ligne ---------- */
section('7. Listes actuelles inchangées');
check('NORA_DATA : 21 besoins, 16 états, 18 capacités', V1.BESOINS.length === 21 && V1.ETATS.length === 16 && V1.CAPACITES.length === 18);
let avant = null;
try {
    const src = execSync('git show HEAD:nora-data.js', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const c = vm.createContext({ NoraStore: { get() { return null; } } });
    vm.runInContext(src, c);
    avant = vm.runInContext('NORA_DATA', c);
} catch (e) { avant = null; }
if (avant) {
    check('BESOINS, ETATS, CAPACITES identiques au dernier commit', JSON.stringify(avant) === JSON.stringify(V1));
} else {
    console.log('  (comparaison avec le dernier commit impossible : git absent)');
}

console.log('\n' + passed + ' vérifications OK, ' + failed + ' en échec.');
process.exit(failed ? 1 : 0);
