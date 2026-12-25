/**
 * Vérification de nora-store.js, sans navigateur et sans rien installer.
 * Lancer depuis la racine du projet :  node tests/socle/verifier-store.js
 * (Le nom du fichier évite volontairement « .spec » / « .test » pour ne pas être pris par Playwright.)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', '..', 'nora-store.js'), 'utf8');
const ROOT = path.join(__dirname, '..', '..');
// Numéro de format actuel du code (2 depuis le chantier 1f).
const FV = Number(/var FORMAT_VERSION = (\d+);/.exec(SOURCE)[1]);

function fakeStorage(initial, quota) {
    const data = new Map(Object.entries(initial || {}));
    return {
        get length() { return data.size; },
        key(i) { return Array.from(data.keys())[i] ?? null; },
        getItem(k) { return data.has(k) ? data.get(k) : null; },
        setItem(k, v) {
            const size = Array.from(data.entries()).reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), 0) + k.length + String(v).length;
            if (quota && size > quota) { const e = new Error('plein'); e.name = 'QuotaExceededError'; throw e; }
            data.set(k, String(v));
        },
        removeItem(k) { data.delete(k); },
        clear() { data.clear(); },
        dump() { return Object.fromEntries(data); }
    };
}

function load(initial, quota) {
    const win = { localStorage: fakeStorage(initial, quota), sessionStorage: fakeStorage() };
    win.window = win;
    vm.runInNewContext(SOURCE, win);
    return { store: win.NoraStore, local: win.localStorage, session: win.sessionStorage };
}

let passed = 0, failed = 0;
function check(label, condition) {
    if (condition) { passed++; }
    else { failed++; console.log('  ÉCHEC : ' + label); }
}
function sorted(v) {
    if (Array.isArray(v)) return v.map(sorted);
    if (v && typeof v === 'object') return Object.keys(v).sort().reduce((o, k) => { o[k] = sorted(v[k]); return o; }, {});
    return v;
}
function same(a, b) { return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b)); }

/* ---------- 1. Installation neuve ---------- */
{
    const { store, local } = load();
    check('neuf : statut ok', store.status === 'ok');
    check('neuf : numéro de format posé', local.getItem('noraFormatVersion') === String(FV));
    check('neuf : clé absente → null', store.get('userPrenom') === null);
    check('neuf : clé absente → repli', same(store.get('journalCrises', []), []));
}

/* ---------- 2. Équivalence avec l'accès direct ---------- */
{
    const { store, local, session } = load();
    store.set('userPrenom', 'Alice');
    check('texte : stocké tel quel', local.getItem('userPrenom') === 'Alice');
    check('texte : relu tel quel', store.get('userPrenom') === 'Alice');
    store.set('timerLastDuration', 900);
    check('nombre : stocké comme setItem', local.getItem('timerLastDuration') === '900');
    check('nombre : relu en texte', store.get('timerLastDuration') === '900');
    store.set('carteConsignes', '');
    check('texte vide : conservé', store.get('carteConsignes') === '' && store.has('carteConsignes'));

    store.set('criseEnCours', true);
    check('booléen : true → "true"', local.getItem('criseEnCours') === 'true');
    store.set('criseEnCours', 'false');
    check('booléen : "false" accepté', store.get('criseEnCours', true) === false);
    local.setItem('carteShowIdentity', 'nimportequoi');
    check('booléen illisible → repli true', store.get('carteShowIdentity', true) === true);
    check('booléen illisible → repli false', store.get('carteShowIdentity', false) === false);
    let threw = false;
    try { store.set('criseEnCours', 'oui'); } catch (e) { threw = true; }
    check('booléen : valeur refusée', threw);

    const journal = [{ horodatage: '2026-01-01T10:00:00', intensite: 7 }];
    store.set('journalCrises', journal);
    check('json : même texte que JSON.stringify', local.getItem('journalCrises') === JSON.stringify(journal));
    check('json : relu', same(store.get('journalCrises', []), journal));
    local.setItem('contextes', '{cassé');
    check('json illisible → repli', same(store.get('contextes', []), []));
    local.setItem('listeConseils', 'null');
    check('json "null" → repli', store.get('listeConseils', null) === null && same(store.get('listeConseils', []), []));

    store.set('contexte_custom_123', { besoins: { inclure: true } });
    store.set('mixer_pluie', 40);
    check('famille contexte_', same(store.get('contexte_custom_123'), { besoins: { inclure: true } }));
    check('famille mixer_', store.get('mixer_pluie') === '40');
    store.set('contexte_messageUnique', true);
    store.set('contexte_commun', { a: 1 });
    check('listFamily exclut les clés exactes', same(store.listFamily('contexte_'), ['contexte_custom_123']));
    check('listFamily mixer_', same(store.listFamily('mixer_'), ['mixer_pluie']));

    store.set('statsNavFilters', { contexte: [] });
    check('session : écrit en sessionStorage', session.getItem('statsNavFilters') !== null && local.getItem('statsNavFilters') === null);

    store.remove(['criseEnCours', 'crisisStartTime']);
    check('remove (liste)', !store.has('criseEnCours'));
    check('getRaw', store.getRaw('contexte_messageUnique') === 'true');

    threw = false;
    try { store.get('noraContextes'); } catch (e) { threw = true; }
    check('clé inconnue → erreur', threw);
    threw = false;
    try { store.get('mixer_'); } catch (e) { threw = true; }
    check('famille sans identifiant → erreur', threw);

    // Les volumes du mixeur portent le nom du son tel quel (espaces, accents, apostrophes).
    store.set('mixer_pluie sur la fenêtre', 40);
    store.set("mixer_nuit d'été", 20);
    store.set('mixer_l\u2019appel lointain', 10);
    check('mixer_ : vrais noms de sons', store.get('mixer_pluie sur la fenêtre') === '40' && store.get("mixer_nuit d'été") === '20' && store.get('mixer_l\u2019appel lointain') === '10');
    check('mixer_ : listFamily voit les vrais noms', store.listFamily('mixer_').length === 4);
    check('mixer_ : export garde les vrais noms', store.exportBackup().stockage["mixer_nuit d'été"] === '20');
    threw = false;
    try { store.get('mixer_<b>'); } catch (e) { threw = true; }
    check('mixer_ : caractère interdit → erreur', threw);
    threw = false;
    try { store.get('contexte_a b'); } catch (e) { threw = true; }
    check('contexte_ reste strict (pas d\'espace)', threw);
    store.remove(['mixer_pluie sur la fenêtre', "mixer_nuit d'été", 'mixer_l\u2019appel lointain']);

    local.setItem('cleEtrangere', 'x');
    check('unknownKeys', same(store.unknownKeys(), ['cleEtrangere']));
}

/* ---------- 3. Migration 0 → 1 ---------- */
{
    const old = { bloodType: 'A+', drugAllergies: 'pénicilline', currentTreatment: 'aucun' };
    const { store, local } = load({ userPrenom: 'Alice', medicalData: JSON.stringify(old) });
    check('migration : statut ok', store.status === 'ok');
    check('migration : numéro posé', local.getItem('noraFormatVersion') === String(FV));
    check('migration : medicalData convertie', same(store.get('infosMedicales'), {
        groupeSanguin: 'A+', allergiesMedic: 'pénicilline', autresAllergies: '', traitements: 'aucun', antecedents: '', autresInfos: ''
    }));
    check('migration : ancienne clé retirée', local.getItem('medicalData') === null);
    check('migration : le reste intact', local.getItem('userPrenom') === 'Alice');
}
{
    const { local } = load({ infosMedicales: '{"groupeSanguin":"B+"}', medicalData: '{"bloodType":"A+"}' });
    check('migration : infosMedicales existante jamais écrasée', local.getItem('infosMedicales') === '{"groupeSanguin":"B+"}');
    check('migration : medicalData laissée si non utilisée', local.getItem('medicalData') === '{"bloodType":"A+"}');
}
{
    const { store, local } = load({ medicalData: '{cassé' });
    check('migration : donnée illisible laissée en place', store.status === 'ok' && local.getItem('medicalData') === '{cassé');
}
{
    const m = load().store;
    const data = { medicalData: '{"bloodType":"O-"}' };
    m._migrateMap(data, 0);
    const once = JSON.stringify(data);
    m._migrateMap(data, 0);
    check('migration : rejouable sans dégât', JSON.stringify(data) === once);
}

/* ---------- 4. Données plus récentes que le code ---------- */
{
    const { store, local } = load({ noraFormatVersion: String(FV + 1), userPrenom: 'Alice' });
    let code = null;
    store.onProblem(c => { code = c; });
    check('obsolète : statut', store.status === 'obsolete' && store.readOnly === true);
    check('obsolète : lecture possible', store.get('userPrenom') === 'Alice');
    check('obsolète : écriture refusée', store.set('userPrenom', 'Bob') === false && local.getItem('userPrenom') === 'Alice');
    check('obsolète : problème signalé', code === 'lecture-seule');
    check('obsolète : import refusé', store.importBackup({ version: '2.9' }).erreur === 'lecture-seule');
    check('obsolète : export porte le bon numéro', store.exportBackup().formatVersion === FV + 1);
    // « Réinitialiser » doit effacer dans tous les cas, même quand Nora n'écrit plus rien.
    check('obsolète : clearAll efface quand même', store.clearAll() === true && same(local.dump(), { noraFormatVersion: String(FV) }) && store.set('userPrenom', 'Bob') === true);
}

/* ---------- 5. Stockage plein ---------- */
{
    const { store } = load({ noraFormatVersion: String(FV) }, 200);
    let code = null;
    store.onProblem(c => { code = c; });
    check('plein : set renvoie false', store.set('journalCrises', [{ remarques: 'x'.repeat(500) }]) === false);
    check('plein : problème signalé', code === 'stockage-plein');
}

/* ---------- 5 bis. Journal illisible : copié avant d'être remplacé ---------- */
{
    const ABIME = '[{"horodatage":"2026-12-01';
    const { store, local } = load({ noraFormatVersion: String(FV), journalCrises: ABIME });
    check('illisible : se lit comme un journal vide, rien n\'est écrit', same(store.get('journalCrises', []), []) && local.getItem('journalCrises') === ABIME && local.getItem('journalCrisesIllisible') === null);
    check('illisible : écriture acceptée', store.set('journalCrises', [{ remarques: 'a' }]) === true);
    check('illisible : texte exact copié', same(store.get('journalCrisesIllisible'), [ABIME]));
    store.set('journalCrises', [{ remarques: 'b' }]);
    check('illisible : un journal sain n\'est jamais copié', same(store.get('journalCrisesIllisible'), [ABIME]));
    store.setRaw('journalCrises', '{}');
    store.set('journalCrises', []);
    check('illisible : une 2e copie s\'ajoute à la première', same(store.get('journalCrisesIllisible'), [ABIME, '{}']));
    check('illisible : hors sauvegarde', !('journalCrisesIllisible' in store.exportBackup().stockage));
}
{
    const ABIME = '[' + 'x'.repeat(100);
    const { store, local } = load({ noraFormatVersion: String(FV), journalCrises: ABIME }, 180);
    check('illisible et plein : rien n\'est écrasé', store.set('journalCrises', []) === false && local.getItem('journalCrises') === ABIME);
}
{
    const { store, local } = load({ noraFormatVersion: String(FV), journalCrises: '[cassé' });
    const res = store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: 'Alice', journalCrises: '[{"remarques":"a"}]' } });
    check('illisible : copié aussi avant un import', res.ok === true && same(store.get('journalCrisesIllisible'), ['[cassé']) && local.getItem('journalCrises') === '[{"remarques":"a"}]');
}

/* ---------- 6. Export puis import : identique clé par clé ---------- */
const FULL = require('./donnees-exemple.js').DONNEES;
const TRANSIENT = {
    criseEnCours: 'true', crisisStartTime: '1700000000000', profilActuel: 'maison',
    returnTo: 'carte-config', lastExportDate: '2026-03-01T00:00:00.000Z'
};
{
    const a = load(Object.assign({}, FULL, TRANSIENT, { noraFormatVersion: String(FV) }));
    const file = JSON.parse(JSON.stringify(a.store.exportBackup()));
    check('export : pas de champ « version »', file.version === undefined && file.app === 'nora' && file.formatVersion === FV);
    check('export : crise en cours et navigation exclues', !('criseEnCours' in file.stockage) && !('returnTo' in file.stockage) && !('lastExportDate' in file.stockage));
    check('export : toutes les données présentes', Object.keys(FULL).every(k => file.stockage[k] === FULL[k]));

    const b = load({ userPrenom: 'Ancien', journalCrises: '[{"horodatage":"x"}]', mixer_feu: '80', criseEnCours: 'true', noraFormatVersion: String(FV) });
    const result = b.store.importBackup(file);
    check('import : ok', result.ok === true && result.importees === Object.keys(FULL).length);
    const after = b.local.dump();
    check('import : chaque clé identique à l\'origine', Object.keys(FULL).every(k => after[k] === FULL[k]));
    check('import : remplace (ancienne donnée absente du fichier retirée)', after.mixer_feu === undefined);
    check('import : crise en cours non touchée', after.criseEnCours === 'true');
    check('import : aucune clé en trop', Object.keys(after).every(k => k in FULL || k === 'criseEnCours' || k === 'noraFormatVersion' || k === 'lastExportDate'));
}

/* ---------- 7. Import : refus sans rien modifier ---------- */
{
    const start = { userPrenom: 'Alice', journalCrises: '[1]', noraFormatVersion: String(FV) };
    const cases = [
        ['fichier vide', {}, 'aucune-donnee'],
        ['fichier étranger avec « version »', { version: '1.0', nom: 'Projet' }, 'aucune-donnee'],
        ['sauvegarde sans donnée', { app: 'nora', formatVersion: FV, stockage: { onboardingDone: 'true', journalCrises: '[]' } }, 'aucune-donnee'],
        ['liste', [], 'fichier-invalide'],
        ['sauvegarde trop récente', { app: 'nora', formatVersion: 99, stockage: {} }, 'sauvegarde-trop-recente'],
        ['stockage qui n\'est pas un objet', { app: 'nora', formatVersion: FV, stockage: [] }, 'aucune-donnee']
    ];
    cases.forEach(([label, file, code]) => {
        const { store, local } = load(start);
        const r = store.importBackup(file);
        check('refus (' + label + ') : code', r.ok === false && r.erreur === code);
        check('refus (' + label + ') : rien modifié', same(local.dump(), start));
    });
}
{
    const { store, local } = load({ noraFormatVersion: String(FV) });
    const r = store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: '<b>Alice</b>', carteConsignes: 'Pouls < 60 ou > 120 : appeler le 15', criseEnCours: 'true', inconnue: 'x' } });
    check('import : nouveau format, textes simples gardés tels quels', local.getItem('userPrenom') === '<b>Alice</b>' && local.getItem('carteConsignes') === 'Pouls < 60 ou > 120 : appeler le 15');
    check('import : clés non sauvegardables ignorées', r.ok && same(r.ignorees.sort(), ['criseEnCours', 'inconnue']) && local.getItem('criseEnCours') === null);
}
{
    const start = { userPrenom: 'Alice', journalCrises: '[1]', noraFormatVersion: String(FV) };
    const { store, local } = load(start, 120);
    const r = store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: 'Bob', journalCrises: JSON.stringify([{ remarques: 'x'.repeat(400) }]) } });
    check('import + stockage plein : refusé', r.ok === false && r.erreur === 'stockage-plein');
    check('import + stockage plein : état d\'avant rétabli', same(local.dump(), start));
}
{
    const { store, local } = load({ noraFormatVersion: String(FV) });
    const r = store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: 'Bob' } });
    const t = Date.parse(local.getItem('lastExportDate'));
    check('import réussi : date de sauvegarde notée (pas de faux rappel)', r.ok && !isNaN(t) && Math.abs(Date.now() - t) < 5000);
    const r2 = store.importBackup({ app: 'nora', formatVersion: 99, stockage: {} });
    check('import refusé : date de sauvegarde inchangée', r2.ok === false && local.getItem('lastExportDate') !== null && Date.parse(local.getItem('lastExportDate')) === t);
}

/* ---------- 7 bis. Import : une donnée abîmée est mise de côté, le reste est restauré ---------- */
{
    const cases = [
        ['journal qui n\'est pas une liste', 'journalCrises', '{"a":1}', "Ton journal des crises n'a pas pu être repris."],
        ['booléen invalide', 'carteMedical', 'oui', "Un réglage d'affichage de ta carte d'urgence n'a pas pu être repris."],
        ['volume invalide', 'mixer_pluie', '250', "Le volume d'un son du mixeur n'a pas pu être repris."],
        ['valeur non textuelle', 'contactsUrgence', 12, "Tes contacts d'urgence n'ont pas pu être repris."],
        ['lien de playlist en http://', 'lienPlaylist', 'http://exemple.fr/playlist', "Le lien de ta playlist n'a pas pu être repris (il doit commencer par https://)."]
    ];
    cases.forEach(([label, key, value, phrase]) => {
        const { store, local } = load({ userPrenom: 'Alice', [key]: key === 'contactsUrgence' ? '[]' : 'ancien', noraFormatVersion: String(FV) });
        const stockage = { userPrenom: 'Bob', playlistName: 'Calme', [key]: value };
        const r = store.importBackup({ app: 'nora', formatVersion: FV, stockage });
        check('mise de côté (' + label + ') : import réussi', r.ok === true && same(r.refusees, [key]) && r.importees === 2);
        check('mise de côté (' + label + ') : le reste est restauré', local.getItem('userPrenom') === 'Bob' && local.getItem('playlistName') === 'Calme');
        check('mise de côté (' + label + ') : donnée refusée absente', local.getItem(key) === null);
        check('mise de côté (' + label + ') : phrase simple', same(store.messagesRefus(r.refusees), [phrase]));
    });
    const { store } = load({ noraFormatVersion: String(FV) });
    const r = store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: 'Bob' } });
    check('import sans souci : liste des refus vide', r.ok && same(r.refusees, []));
    check('phrases : sans doublon, jamais de nom technique', same(store.messagesRefus(['customInhale', 'customExhale', 'contexte_custom_17', 'inconnue']), ["Ton rythme de respiration personnalisé n'a pas pu être repris.", "Les réglages d'un de tes contextes n'ont pas pu être repris.", "Une donnée n'a pas pu être reprise."]));
}

/* ---------- 8. Anciennes sauvegardes (format à plat) ---------- */
{
    const { store, local } = load({ noraFormatVersion: String(FV) });
    const r = store.importBackup({ version: '2.9', prenom: '<b>Alice</b>', journalCrises: [] });
    check('ancien : balises toujours retirées des textes simples', r.ok && local.getItem('userPrenom') === 'Alice');
}
{
    // Aller-retour : exporter puis réimporter ne change aucun texte.
    const { store, local } = load({ noraFormatVersion: String(FV), carteConsignes: 'Pouls < 60 ou > 120 : appeler le 15', userPrenom: 'A <3 B' });
    const backup = JSON.parse(JSON.stringify(store.exportBackup()));
    const r = store.importBackup(backup);
    check('aller-retour : signes < et > conservés', r.ok && local.getItem('carteConsignes') === 'Pouls < 60 ou > 120 : appeler le 15' && local.getItem('userPrenom') === 'A <3 B');
}
function legacyFile(version) {
    return {
        version: version, dateExport: '2026-03-20T10:00:00.000Z',
        prenom: 'Alice', nom: 'Dupont',
        contacts: [{ id: 1, nom: 'Bob' }], carteContacts: [1],
        carteConsignes: 'Rester calme', carteInformations: '', carteRemarques: '', cartePresentation: '',
        carteShowIdentity: 'true', carteShowPresentation: 'true', carteShowConsignes: 'true', carteShowInformations: 'true',
        carteShowContacts: 'true', carteShowRemarques: 'false', carteMedical: 'true',
        carteContactsInitialized: 'false', carteContactsNote: '',
        infosMedicales: { groupeSanguin: 'A+' },
        contextes: {
            messageUnique: false,
            liste: [{ id: 'maison', emoji: '🏠', nom: 'Maison', default: true }, { id: 'custom_17', emoji: '🚆', nom: 'Train', default: false }],
            commun: { besoins: { inclure: true } },
            configs: { maison: { etats: { inclure: false } }, custom_17: { capacites: { inclure: true } } }
        },
        journalCrises: [{ horodatage: '2026-03-10T14:30:00', profil: 'custom_17' }],
        cartesCommunication: [{ id: 'c1', text: 'Stop' }], cartesShowIcons: 'true',
        mixerPresets: [{ id: 'p' }], mixerVolumes: { mixer_pluie: '60', mixer_orage: '0', "mixer_nuit d'été": '30', autre: '5' },
        playlistName: 'Calme', lienPlaylist: '', breathingSessions: [{ duree: 300 }],
        customInhale: '4', customExhale: '', listeConseils: null,
        timerLastDuration: '900', timerSonMode: '', timerFinMode: '', timerStyle: ''
    };
}
['2.0', '2.5', '2.9'].forEach(version => {
    const { store, local } = load({ noraFormatVersion: String(FV), userPrenom: 'Ancien' });
    const r = store.importBackup(legacyFile(version));
    check('ancien ' + version + ' : ok', r.ok === true);
    // Format 3 (bascule) : la migration 3 remet les situations de départ, dans l'ordre V2, puis les créées.
    check('ancien ' + version + ' : liste des contextes restaurée', same(store.get('contextes', []).map(c => c.id), ['exterieur', 'travail', 'secours', 'maison', 'custom_17']));
    check('ancien ' + version + ' : profil commun restauré', same(store.get('contexte_commun'), { besoins: { inclure: true } }));
    check('ancien ' + version + ' : réglages par contexte restaurés', same(store.get('contexte_custom_17').capacites, { inclure: true }) && same(store.get('contexte_maison').etats, { inclure: false }));
    check('ancien ' + version + ' : volumes 0–100 restaurés', local.getItem('mixer_pluie') === '60' && local.getItem('mixer_orage') === '0' && local.getItem("mixer_nuit d'été") === '30' && local.getItem('autre') === null);
    check('ancien ' + version + ' : identité et journal', store.get('userPrenom') === 'Alice' && store.get('journalCrises', []).length === 1);
    check('ancien ' + version + ' : champs vides non écrits (comme avant)', !store.has('carteInformations') && !store.has('customExhale') && !store.has('listeConseils'));
    check('ancien ' + version + ' : note de contacts vide écrite (comme avant)', store.get('carteContactsNote') === '');
});
{
    const { store } = load({ noraFormatVersion: String(FV) });
    const r = store.importBackup({ version: '1.0', prenom: 'Alice', journalCrises: [], contextes: { messageUnique: true, maison: { besoins: true }, travail: {} } });
    check('ancien v1 : contextes par identifiant', r.ok && store.get('contexte_maison').besoins === true && !store.has('contexte_travail'));
    check('ancien v1 : message unique', store.get('contexte_messageUnique', false) === true);
}
{
    const { store } = load({ noraFormatVersion: String(FV) });
    const file = legacyFile('2.9');
    file.infosMedicales = undefined;
    file.medicalData = undefined;
    const r = store.importBackup(file);
    check('ancien : champ manquant → valeur vide, pas d\'erreur', r.ok && same(store.get('infosMedicales'), {}));
}

/* ---------- 9. Réinitialisation ---------- */
{
    const { store, local } = load(Object.assign({ cleEtrangere: 'x' }, FULL));
    check('clearAll', store.clearAll() === true && same(local.dump(), { noraFormatVersion: String(FV) }));
}

/* ---------- 10. Le registre couvre toutes les clés utilisées par les pages ---------- */
{
    const { store } = load();
    const pattern = /(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*(['"`])((?:(?!\1).)+)\1/g;
    const files = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) || ['nora-data.js', 'sw-register.js'].includes(f));
    const missing = new Set();
    files.forEach(f => {
        const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
        let m;
        while ((m = pattern.exec(text))) {
            const key = m[2].replace(/\$\{[^}]+\}/g, 'x');
            try { store.has(key); } catch (e) { missing.add(key + ' (' + f + ')'); }
        }
    });
    check('registre complet — manquantes : ' + Array.from(missing).join(', '), missing.size === 0);
}

/* ---------- 11. Migration 2 : identifiants dans le journal (chantier 1f) ---------- */
const ANCIEN_JOURNAL = [
    {   // crise enregistrée par le récapitulatif : { label, icon }
        horodatage: '2026-02-20T10:00:00.000Z', profil: 'maison', intensite: '7',
        besoins: [
            { label: 'Attendre', icon: '⏳' }, { label: "Qu'on m'explique calmement", icon: '💬' },
            { label: 'Comprendre ce qui se passe', icon: '❓' }, { label: 'Être seule', icon: '🚪' },
            { label: 'Mon besoin perso', icon: '⭐' }, 'Boire'
        ],
        etats: [{ label: 'Surchargé(e)', icon: '🤯' }, { label: 'Un état inconnu', icon: '•' }],
        capacites: { impossible: ['Parler', 'Regarder dans les yeux'], difficile: ['Attendre'], possible: ['Manger'], incertain: [] },
        declencheurs: [
            { nom: 'Sensoriel — Auditif', intensite: 8 }, { nom: 'Divers — Bruit du voisin', intensite: null },
            { nom: 'Divers — Déclencheur flou ou non identifié', intensite: null },
            { nom: 'Social — Difficulté de compréhension sociale', intensite: 5 },
            { nom: 'Cognitif — Appel téléphonique', intensite: null }, { nom: "Social — Difficulté d'expression", intensite: null },
            { nom: 'Social — Épuisement du masking', intensite: null }, { nom: 'Zone Secure', intensite: null }, 'Auditif'
        ]
    },
    {   // crise saisie à la main : { label, value }
        horodatage: '2026-03-01T10:00:00.000Z', profil: 'commun',
        besoins: [{ label: 'Être seul(e)', value: 'etre-seule' }], etats: [], declencheurs: []
    },
    null
];
const ANCIEN_JOURNAL_BRUT = JSON.stringify(ANCIEN_JOURNAL);
// Retire ce que la migration ajoute : il doit rester exactement l'ancien journal.
function sansIdentifiants(v) {
    if (Array.isArray(v)) return v.map(sansIdentifiants);
    if (v && typeof v === 'object') {
        const o = {};
        Object.keys(v).forEach(k => { if (k !== 'id' && k !== 'capacitesIds') o[k] = sansIdentifiants(v[k]); });
        return o;
    }
    return v;
}
{
    const { store, local } = load({ noraFormatVersion: '1', journalCrises: ANCIEN_JOURNAL_BRUT, userPrenom: 'Alice' });
    const j = store.get('journalCrises', []);
    const a = j[0], b = j[1];
    check('m2 : format passé à ' + FV, store.status === 'ok' && local.getItem('noraFormatVersion') === String(FV));
    check('m2 : copie identique au journal d\'origine', local.getItem('journalCrisesAvantMigration2') === ANCIEN_JOURNAL_BRUT);
    check('m2 : aucun texte effacé ni modifié', same(sansIdentifiants(j), ANCIEN_JOURNAL));
    check('m2 : autres données intactes', local.getItem('userPrenom') === 'Alice');
    check('m2 : Attendre (besoin) → attendre', a.besoins[0].id === 'attendre');
    check('m2 : deux anciens besoins fusionnés → expliquer-situation', a.besoins[1].id === 'expliquer-situation' && a.besoins[2].id === 'expliquer-situation');
    check('m2 : ancien texte « Être seule » → etre-seule', a.besoins[3].id === 'etre-seule');
    check('m2 : besoin personnalisé sans identifiant', !('id' in a.besoins[4]));
    check('m2 : texte simple laissé tel quel', a.besoins[5] === 'Boire');
    check('m2 : état reconnu / inconnu', a.etats[0].id === 'surcharge' && !('id' in a.etats[1]));
    check('m2 : capacités : textes intacts, identifiants à côté', same(a.capacites, ANCIEN_JOURNAL[0].capacites) &&
        same(a.capacitesIds, { impossible: ['parler', null], difficile: ['attendre'], possible: [null], incertain: [] }));
    check('m2 : « Manger » capacité non reliée au besoin « Manger »', a.capacitesIds.possible[0] === null);
    const ids = a.declencheurs.map(d => (d && typeof d === 'object') ? (d.id || null) : 'chaine');
    check('m2 : déclencheurs', same(ids, ['sensoriel-auditif', 'divers-autre', 'divers-flou', 'social-codes-implicites',
        'social-appel-telephonique', 'social-difficulte-expression', 'social-epuisement-masking', null, 'chaine']));
    check('m2 : déclencheur libre : texte gardé mot pour mot', a.declencheurs[1].nom === 'Divers — Bruit du voisin');
    check('m2 : saisie à la main { label, value } reconnue', b.besoins[0].id === 'etre-seule' && b.besoins[0].value === 'etre-seule');
    check('m2 : élément non objet laissé tel quel', j[2] === null);
    check('m2 : copie hors sauvegarde', !('journalCrisesAvantMigration2' in store.exportBackup().stockage));

    // Rejouée deux fois : même résultat, copie d'origine conservée.
    const table = { journalCrises: local.getItem('journalCrises'), journalCrisesAvantMigration2: ANCIEN_JOURNAL_BRUT };
    store._migrations[2](table);
    const once = table.journalCrises;
    store._migrations[2](table);
    check('m2 : rejouée = même résultat', once === local.getItem('journalCrises') && table.journalCrises === once);
    check('m2 : rejouée = copie inchangée', table.journalCrisesAvantMigration2 === ANCIEN_JOURNAL_BRUT);
}
{
    const t = {};
    const { store } = load();
    store._migrations[2](t);
    check('m2 : sans journal, rien d\'ajouté', same(t, {}));
    const abime = { journalCrises: '{pas du json' };
    store._migrations[2](abime);
    check('m2 : journal illisible laissé tel quel, sans copie', same(abime, { journalCrises: '{pas du json' }));
}
{
    // Téléphone trop plein pour la copie : rien n'est converti, lecture seule, nouvel essai plus tard.
    const initial = { noraFormatVersion: '1', journalCrises: ANCIEN_JOURNAL_BRUT };
    const taille = Object.entries(initial).reduce((n, [k, v]) => n + k.length + v.length, 0);
    const { store, local } = load(initial, taille + 100);
    check('m2 + plein : lecture seule', store.status === 'erreur-migration' && store.readOnly === true);
    check('m2 + plein : journal non converti, numéro inchangé', local.getItem('journalCrises') === ANCIEN_JOURNAL_BRUT && local.getItem('noraFormatVersion') === '1');
}
{
    // Les anciennes sauvegardes passent par la même conversion.
    const s1 = load({ noraFormatVersion: String(FV) });
    const r1 = s1.store.importBackup({ app: 'nora', type: 'sauvegarde', formatVersion: 1, stockage: { journalCrises: ANCIEN_JOURNAL_BRUT } });
    const j1 = s1.store.get('journalCrises', []);
    check('m2 import format 1 : converti', r1.ok && j1[0].besoins[1].id === 'expliquer-situation' && same(sansIdentifiants(j1), ANCIEN_JOURNAL.filter(Boolean))   /* v2.32 : une crise vide est retirée à l'import */);
    check('m2 import format 1 : copie non restaurée (le fichier est la copie)', s1.local.getItem('journalCrisesAvantMigration2') === null);

    const s0 = load({ noraFormatVersion: String(FV) });
    const ancien = legacyFile('2.5');
    ancien.journalCrises = ANCIEN_JOURNAL;
    const r0 = s0.store.importBackup(ancien);
    const j0 = s0.store.get('journalCrises', []);
    check('m2 import ancien 2.5 : converti', r0.ok && j0[0].declencheurs[0].id === 'sensoriel-auditif' && same(sansIdentifiants(j0), ANCIEN_JOURNAL.filter(Boolean)));

    const s2 = load({ noraFormatVersion: String(FV) });
    const deja = JSON.stringify([{ besoins: [{ label: 'Boire', icon: '💧' }] }]);
    const r2 = s2.store.importBackup({ app: 'nora', type: 'sauvegarde', formatVersion: FV, stockage: { journalCrises: deja } });
    check('m2 import format ' + FV + ' : pas reconverti', r2.ok && s2.local.getItem('journalCrises') === deja);
}
{
    const { store } = load();
    // Nouvelle crise et crise modifiée : la même fonction que la migration.
    const c = store.identifierCrise({ besoins: [{ label: 'Boire', icon: '💧' }], etats: [{ label: 'Je ne sais pas ce que je ressens' }],
        capacites: { impossible: ['Parler'] }, declencheurs: [{ nom: 'Divers — Autre chose', intensite: null }] });
    check('crise : identifiants ajoutés', c.besoins[0].id === 'boire' && c.etats[0].id === 'ressenti-inconnu' &&
        same(c.capacitesIds, { impossible: ['parler'] }) && c.declencheurs[0].id === 'divers-autre');
    c.capacites.impossible = ['Lire', 'Inventé'];
    store.identifierCrise(c);
    check('crise modifiée : capacitesIds recalculé', same(c.capacitesIds, { impossible: ['lire', null] }));
    check('identifiant : « Auditif » seul non relié', store.identifiant('declencheur', 'Auditif') === null);
    check('identifiant : liste inconnue ou texte absent → null', store.identifiant('autre', 'Boire') === null && store.identifiant('besoin', undefined) === null);
    check('identifiants choisis par Marine', store.identifiant('besoin', 'Faire mes gestes de réassurance (stimming)') === 'gestes-stimming' &&
        store.identifiant('besoin', 'Rentrer chez moi') === 'rentrer-chez-soi' &&
        store.identifiant('etat', 'Agité(e), besoin de bouger') === 'besoin-bouger' &&
        store.identifiant('etat', "J'ai du mal à respirer") === 'difficulte-respirer');

    // Table : comptes de la table de correspondance, et aucun texte relié à deux identifiants.
    const T = store._idTextes;
    check('table : 34 besoins (+1 retiré, fusion comptée une fois)', Object.keys(T.besoin).length === 35);
    check('table : 35 états', Object.keys(T.etat).length === 35);
    check('table : 18 capacités', Object.keys(T.capacite).length === 18);
    check('table : 27 déclencheurs listés + retiré (divers-autre reconnu à part)', Object.keys(T.declencheur).length === 28);
    Object.keys(T).forEach(liste => {
        const vus = {};
        let doublon = null;
        Object.keys(T[liste]).forEach(id => T[liste][id].forEach(t => { if (vus[t]) doublon = t; vus[t] = true; }));
        check('table ' + liste + ' : aucun texte en double' + (doublon ? ' (' + doublon + ')' : ''), doublon === null);
        check('table ' + liste + ' : identifiants en minuscules sans accent', Object.keys(T[liste]).every(id => /^[a-z0-9-]+$/.test(id)));
    });
}

/* ---------- 12. Migration 3 : situations V2 (écrite, activée seulement à la bascule) ---------- */
// Répétition de la bascule : le même code, avec FORMAT_VERSION à 3.
function loadV3(initial, quota) {
    const win = { localStorage: fakeStorage(initial, quota), sessionStorage: fakeStorage() };
    win.window = win;
    vm.runInNewContext(SOURCE.replace(/var FORMAT_VERSION = \d+;/, 'var FORMAT_VERSION = 3;'), win);
    return { store: win.NoraStore, local: win.localStorage };
}
const NOUVEAUX_BESOINS = ['ne-pas-toucher', 'ne-pas-parler', 'questions-fermees', 'parler-doucement', 'sortir', 'annuler-prevu',
    'gestes-stimming', 'odeur-forte', 'retirer-gene', 'traitement', 'prendre-air', 'rentrer-chez-soi', 'ne-pas-deplacer',
    'rester-distance', 'serrer-fort'];
const ctx = (id, emoji, nom, def) => ({ id, emoji, nom, default: def });
const ANCIENNE_EXTERIEUR = JSON.stringify({ besoins: { inclure: true, visibles: ['manger'], personnalisees: [] }, medical: { inclure: true } });
function situationsV1() {
    return {
        userPrenom: 'Alice',
        journalCrises: JSON.stringify([{ horodatage: 'x', profil: 'commun' }]),
        contextes: JSON.stringify([ctx('maison', '🏠', 'Maison', true), ctx('exterieur', '🌍', 'Extérieur', true),
            ctx('travail', '💼', 'Travail', true), ctx('secours', '🚑', 'Secours', true), ctx('custom_17', '🚆', 'Train', false)]),
        contexte_messageUnique: 'true',
        contexte_commun: JSON.stringify({
            presentation: { inclure: true, texte: 'Bonjour' },
            besoins: { inclure: true, visibles: ['boire', 'comprendre-situation'], personnalisees: [{ id: 'custom_1', nom: 'Mon doudou' }] },
            etats: { inclure: true, visibles: ['triste'], personnalisees: [] },
            capacites: { inclure: true, visibles: ['parler'], personnalisees: [] },
            contacts: { inclure: true, selection: [1] }, medical: { inclure: false } }),
        contexte_exterieur: ANCIENNE_EXTERIEUR,
        contexte_maison: JSON.stringify({ besoins: { inclure: true, visibles: ['boire', 'dormir'] }, etats: { inclure: true, visibles: [] }, medical: { inclure: false } }),
        contexte_travail: JSON.stringify({ _userConfigured: true, besoins: { inclure: true, visibles: [] }, medical: { inclure: true } }),
        contexte_custom_17: JSON.stringify({ capacites: { inclure: true, visibles: ['parler'] } }),
        carteConsignes: 'Rester calme',
        carteShowConsignes: 'false'
    };
}
{
    // Depuis le lot 16 (bascule, 20/12/2026) : format 3, la migration 3 tourne au démarrage.
    const avant = Object.assign({ noraFormatVersion: '2' }, situationsV1());
    const { store, local } = load(avant);
    check('m3 : activée (format 3)', FV === 3 && store.status === 'ok' && local.getItem('noraFormatVersion') === '3');
    check('m3 : écrite (fonction présente)', typeof store._migrations[3] === 'function');
    check('m3 : copie faite avant la conversion', local.getItem('situationsAvantMigration3') !== null && local.getItem('uneSeuleCarte') === 'true');
    const v1 = load({ noraFormatVersion: '1', contexte_messageUnique: 'true', contexte_exterieur: ANCIENNE_EXTERIEUR });
    check('m3 : lancée aussi depuis le format 1 (1 → 2 → 3)', v1.local.getItem('noraFormatVersion') === '3' &&
        v1.local.getItem('uneSeuleCarte') === 'true' && v1.local.getItem('contexteExterieurAvantV2') === ANCIENNE_EXTERIEUR);
}
{
    const { store } = load();
    const origine = situationsV1();
    const t = Object.assign({}, origine);
    store._migrations[3](t);
    const lire = k => JSON.parse(t[k]);
    const copie = lire('situationsAvantMigration3');

    check('m3 : copie de tout ce qui est touché, avant conversion', copie.contexte_exterieur === ANCIENNE_EXTERIEUR &&
        copie.contexte_commun === origine.contexte_commun && copie.contextes === origine.contextes &&
        copie.carteConsignes === 'Rester calme' && copie.carteShowConsignes === 'false' && copie.contexte_maison === origine.contexte_maison);
    check('m3 : copie hors journal et identité', !('journalCrises' in copie) && !('userPrenom' in copie));
    const ordre = Object.keys(t);
    check('m3 : copie placée avant toute clé changée', ['contexte_exterieur', 'contexte_maison', 'contextes', 'uneSeuleCarte']
        .every(k => ordre.indexOf('situationsAvantMigration3') < ordre.indexOf(k)));
    check('m3 : rien d\'effacé', Object.keys(origine).every(k => k in t));
    check('m3 : journal et identité intacts', t.journalCrises === origine.journalCrises && t.userPrenom === 'Alice');

    // Mode simplifié
    check('m3 : ancienne Extérieur gardée à part', t.contexteExterieurAvantV2 === ANCIENNE_EXTERIEUR);
    check('m3 : interrupteur « Une seule carte » allumé', t.uneSeuleCarte === 'true');
    check('m3 : contenu commun et ancien interrupteur gardés', t.contexte_commun === origine.contexte_commun && t.contexte_messageUnique === 'true');
    const ext = lire('contexte_exterieur');
    check('m3 : Extérieur = contenu commun (présentation, contacts, personnalisés)', ext.presentation.texte === 'Bonjour' &&
        same(ext.contacts, { inclure: true, selection: [1] }) && same(ext.besoins.personnalisees, [{ id: 'custom_1', nom: 'Mon doudou' }]));
    check('m3 : Extérieur : anciens besoins gardés + fusion + 15 nouveaux', same(ext.besoins.visibles,
        ['boire', 'comprendre-situation', 'expliquer-situation'].concat(NOUVEAUX_BESOINS)));
    check('m3 : Extérieur : 19 nouveaux états', ext.etats.visibles.length === 20 && ext.etats.visibles[0] === 'triste' &&
        ext.etats.visibles.includes('ressenti-inconnu') && ext.etats.visibles.includes('difficulte-respirer') && ext.etats.visibles.includes('besoin-bouger'));
    check('m3 : Extérieur : 2 nouvelles capacités', same(ext.capacites.visibles, ['parler', 'supporter-bruit', 'supporter-lumiere']));
    check('m3 : médical caché → replié, ancien réglage gardé', ext.carte.medical === 'replie' && ext.medical.inclure === false);
    check('m3 : consignes écrites recopiées', ext.carte.consignes === 'Rester calme');
    check('m3 : situation de départ sans modèle', ext.carte.modele === undefined);

    const maison = lire('contexte_maison');
    check('m3 : Maison : ses propres réglages, besoins complétés', same(maison.besoins.visibles, ['boire', 'dormir'].concat(NOUVEAUX_BESOINS)));
    check('m3 : liste vide jamais réglée laissée vide (la V1 y montre tout)', same(maison.etats.visibles, []));
    check('m3 : Maison : médical caché → replié', maison.carte.medical === 'replie');
    const travail = lire('contexte_travail');
    check('m3 : liste vidée par la personne : nouveaux ajoutés, pas de fusion', same(travail.besoins.visibles, NOUVEAUX_BESOINS));
    check('m3 : médical montré : rien de forcé', travail.carte.medical === undefined);
    const secours = lire('contexte_secours');
    check('m3 : Secours jamais réglé : créé avec les consignes seulement', same(secours, { carte: { consignes: 'Rester calme' } }));
    const train = lire('contexte_custom_17');
    check('m3 : situation créée : modèle Extérieur, consignes, capacités', train.carte.modele === 'exterieur' &&
        train.carte.consignes === 'Rester calme' && same(train.capacites.visibles, ['parler', 'supporter-bruit', 'supporter-lumiere']));
    check('m3 : ordre Extérieur, Travail, Secours, Maison, puis les siennes',
        same(lire('contextes').map(c => c.id), ['exterieur', 'travail', 'secours', 'maison', 'custom_17']) &&
        same(lire('contextes')[4], ctx('custom_17', '🚆', 'Train', false)));
    check('m3 : signalement unique (médical, consignes masquées)', same(lire('signalementBasculeV2'), { medical: ['exterieur', 'maison'], consignesMasquees: true }));

    // Rejouée (migration interrompue puis relancée) : même résultat, copie et ancienne Extérieur inchangées.
    const une = JSON.stringify(t);
    store._migrations[3](t);
    check('m3 : rejouée = même résultat', same(JSON.parse(JSON.stringify(t)), JSON.parse(une)));
    check('m3 : rejouée = copie d\'origine gardée', JSON.parse(t.situationsAvantMigration3).contexte_exterieur === ANCIENNE_EXTERIEUR);
}
{
    const { store } = load();
    // Mode simplifié jamais rempli, consignes jamais écrites : Extérieur repart de ses réglages de départ.
    const t = { contexte_messageUnique: 'true', contexte_exterieur: ANCIENNE_EXTERIEUR, carteConsignes: '' };
    store._migrations[3](t);
    check('m3 : commun vide → Extérieur aux réglages de départ, ancienne gardée', !('contexte_exterieur' in t) &&
        t.contexteExterieurAvantV2 === ANCIENNE_EXTERIEUR && JSON.parse(t.situationsAvantMigration3).contexte_exterieur === ANCIENNE_EXTERIEUR);
    check('m3 : consignes jamais écrites → consignes de départ V2, pas de signalement', !('signalementBasculeV2' in t) && t.carteConsignes === '');
    check('m3 : liste des situations absente → laissée absente', !('contextes' in t));

    // Sans Mode simplifié : Extérieur garde ses réglages.
    const u = { contexte_messageUnique: 'false', contexte_exterieur: ANCIENNE_EXTERIEUR,
        contextes: JSON.stringify([ctx('maison', '🏠', 'Maison', true), ctx('custom_2', '📚', 'Fac', false)]), contexte_bizarre: '{pas du json' };
    store._migrations[3](u);
    check('m3 : sans Mode simplifié : pas d\'interrupteur, rien mis à part', !('uneSeuleCarte' in u) && !('contexteExterieurAvantV2' in u));
    check('m3 : sans Mode simplifié : Extérieur complétée', JSON.parse(u.contexte_exterieur).besoins.visibles.length === 16);
    check('m3 : situations de départ manquantes ajoutées à leur place', same(JSON.parse(u.contextes).map(c => c.id),
        ['exterieur', 'travail', 'secours', 'maison', 'custom_2']));
    check('m3 : situation créée jamais réglée : modèle Extérieur', same(JSON.parse(u.contexte_custom_2), { carte: { modele: 'exterieur' } }));
    check('m3 : situation illisible laissée telle quelle', u.contexte_bizarre === '{pas du json');
    const vide = {};
    store._migrations[3](vide);
    check('m3 : installation vide : seulement la copie (vide)', same(vide, { situationsAvantMigration3: '{}' }));

    // Anciens textes libres (question 6, lot 10) : rattachés, jamais effacés, textes de Nora ignorés.
    const a = { cartePresentation: 'Mon casque m\'aide.', carteRemarques: '  ', carteInformations: 'Je ne suis pas un danger. Je peux me figer, pleurer, crier, faire des gestes involontaires.\nNormalement, je vous entends et vous comprends mais peux avoir du mal à parler.',
        contexte_travail: JSON.stringify({ presentation: { inclure: false, texte: 'Bonjour à vous' } }) };
    store._migrations[3](a);
    check('m3 : textes de l\'ancienne carte → Extérieur (vide et texte de Nora ignorés)', same(JSON.parse(a.contexte_exterieur).carte, { aPropos: ['Mon casque m\'aide.'] }) &&
        a.cartePresentation === 'Mon casque m\'aide.');
    check('m3 : présentation d\'une situation → cette situation, masquée signalée', same(JSON.parse(a.contexte_travail).carte.aPropos, ['Bonjour à vous']) &&
        JSON.parse(a.signalementBasculeV2).textesMasques === true);
    const ap = JSON.stringify(a);
    store._migrations[3](a);
    check('m3 : anciens textes, rejouée = même résultat', JSON.stringify(a) === ap);
}
{
    // Répétition de la bascule sur le téléphone : format 2 → 3 au démarrage.
    const { store, local } = loadV3(Object.assign({ noraFormatVersion: '2' }, situationsV1()));
    check('bascule : format passé à 3', store.status === 'ok' && local.getItem('noraFormatVersion') === '3');
    check('bascule : copie écrite', JSON.parse(local.getItem('situationsAvantMigration3')).contexte_exterieur === ANCIENNE_EXTERIEUR);
    check('bascule : nouvelles clés lisibles par le store', store.get('uneSeuleCarte') === true &&
        store.get('signalementBasculeV2').medical.length === 2 && store.get('contexteExterieurAvantV2').medical.inclure === true);
    check('bascule : aucune clé inconnue', store.unknownKeys().length === 0);
    const s = store.exportBackup().stockage;
    check('bascule : sauvegarde avec interrupteur, ancienne Extérieur et signalement, sans la copie',
        'uneSeuleCarte' in s && 'contexteExterieurAvantV2' in s && 'signalementBasculeV2' in s && !('situationsAvantMigration3' in s));

    // Téléphone trop plein pour la copie : rien de converti, lecture seule.
    const initial = Object.assign({ noraFormatVersion: '2' }, situationsV1());
    const taille = Object.entries(initial).reduce((n, [k, v]) => n + k.length + v.length, 0);
    const plein = loadV3(initial, taille + 100);
    check('bascule + plein : lecture seule, rien converti', plein.store.status === 'erreur-migration' &&
        plein.local.getItem('contexte_exterieur') === ANCIENNE_EXTERIEUR && plein.local.getItem('noraFormatVersion') === '2');

    // Les anciennes sauvegardes passent par la même conversion.
    const a = loadV3({ noraFormatVersion: '3' });
    const ra = a.store.importBackup(legacyFile('2.5'));
    const la = a.store.get('contextes', []);
    check('bascule : import ancien 2.5 converti', ra.ok && same(la.map(c => c.id), ['exterieur', 'travail', 'secours', 'maison', 'custom_17']) &&
        a.store.get('contexte_custom_17').carte.modele === 'exterieur' && a.store.get('contexte_custom_17').carte.consignes === 'Rester calme');
    check('bascule : import ancien 2.5 : journal aussi converti (migration 2)', ra.ok && Array.isArray(a.store.get('journalCrises')));
    const b = loadV3({ noraFormatVersion: '3' });
    const rb = b.store.importBackup({ app: 'nora', type: 'sauvegarde', formatVersion: 1, stockage: situationsV1() });
    check('bascule : import format 1 converti', rb.ok && b.store.get('uneSeuleCarte') === true &&
        b.store.get('contexte_exterieur').carte.medical === 'replie' && b.local.getItem('situationsAvantMigration3') === null);
    const c = loadV3({ noraFormatVersion: '3' });
    const rc = c.store.importBackup({ app: 'nora', type: 'sauvegarde', formatVersion: 2, stockage: situationsV1() });
    check('bascule : import format 2 converti', rc.ok && c.store.get('contexteExterieurAvantV2').besoins.visibles[0] === 'manger' &&
        c.store.get('contexte_exterieur').besoins.visibles.includes('serrer-fort'));
    // Une page V1 restée en cache après la bascule : lecture seule, rien d'abîmé.
    // (ancien nora-store.js, format 2, qui trouve des données au format 3)
    const winV1 = { localStorage: fakeStorage({ noraFormatVersion: '3', contexte_exterieur: '{}' }), sessionStorage: fakeStorage() };
    winV1.window = winV1;
    vm.runInNewContext(SOURCE.replace(/var FORMAT_VERSION = \d+;/, 'var FORMAT_VERSION = 2;'), winV1);
    check('bascule : page V1 en cache → lecture seule', winV1.NoraStore.status === 'obsolete' && winV1.NoraStore.set('userPrenom', 'X') === false &&
        winV1.localStorage.getItem('contexte_exterieur') === '{}');
}

/* ---------- 13. Clés du profil V2 (lot 2 : déclarées, pas encore utilisées par les pages) ---------- */
{
    const ok = JSON.stringify({ actif: true, vue: true, parole: 'non', audition: false, urgenceSms: true });
    const { store, local } = load({ noraFormatVersion: String(FV) });
    check('profil V2 : le format ne change pas (reste 3)', FV === 3 && store.status === 'ok');
    ['profilAccord', 'profilAccordDemande', 'profilAdaptations', 'profilPictos', 'carteQuestionAutisteFaite', 'currentSecurite'].forEach(k => {
        check('profil V2 : ' + k + ' absente → null', store.get(k) === null);
        let declaree = true; try { store.has(k); } catch (e) { declaree = false; }
        check('profil V2 : ' + k + ' déclarée', declaree);
    });
    check('profil V2 : écriture et lecture', store.set('profilAccord', 'feminin') && store.get('profilAccord') === 'feminin' &&
        store.set('profilAdaptations', JSON.parse(ok)) && same(store.get('profilAdaptations'), JSON.parse(ok)));

    // Sauvegardées : les cinq du profil. Pas sauvegardée : currentSecurite (crise en cours).
    const a = load(Object.assign({}, FULL, { currentSecurite: '["risque-me-faire-mal"]', noraFormatVersion: String(FV) }));
    const file = JSON.parse(JSON.stringify(a.store.exportBackup()));
    ['profilAccord', 'profilAccordDemande', 'profilAdaptations', 'profilPictos', 'carteQuestionAutisteFaite'].forEach(k =>
        check('profil V2 : ' + k + ' dans la sauvegarde', file.stockage[k] === FULL[k]));
    check('profil V2 : currentSecurite hors sauvegarde', !('currentSecurite' in file.stockage));

    // Valeurs permises à l'import, toutes les trois formes d'accord comprises.
    ['feminin', 'masculin', 'neutre'].forEach(v => {
        const b = load({ noraFormatVersion: String(FV) });
        const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { profilAccord: v } });
        check('profil V2 : accord « ' + v + ' » accepté', r.ok && same(r.refusees, []) && b.local.getItem('profilAccord') === v);
    });
    {
        const b = load({ noraFormatVersion: String(FV) });
        const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userNaissance: '1990-05-14' } });
        check('profil V2 : date de naissance acceptée', r.ok && same(r.refusees, []) && b.local.getItem('userNaissance') === '1990-05-14');
    }
    ['couleur', 'sans'].forEach(v => {
        const b = load({ noraFormatVersion: String(FV) });
        const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { profilPictos: v } });
        check('profil V2 : images « ' + v + ' » accepté', r.ok && same(r.refusees, []));
    });
    ['peu', 'non', 'parle'].forEach(v => {
        const b = load({ noraFormatVersion: String(FV) });
        const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { profilAdaptations: JSON.stringify({ parole: v }) } });
        check('profil V2 : parole « ' + v + ' » acceptée', r.ok && same(r.refusees, []));
    });
    {
        const b = load({ noraFormatVersion: String(FV) });
        const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { profilAdaptations: '{}', profilAccord: 'neutre' } });
        check('profil V2 : adaptations vides acceptées (tout au départ)', r.ok && same(r.refusees, []));
    }

    // Valeurs fabriquées : mises de côté, le reste est restauré, phrase simple.
    const refus = [
        ['accord inconnu', 'profilAccord', 'feminine', "Ton choix d'accord (féminin, masculin ou sans accord) n'a pas pu être repris."],
        ['accord avec balise', 'profilAccord', '<b>feminin</b>', "Ton choix d'accord (féminin, masculin ou sans accord) n'a pas pu être repris."],
        ['images « trait » (abandonné)', 'profilPictos', 'trait', "Ton choix d'images dans les listes n'a pas pu être repris."],
        ['images vides', 'profilPictos', '', "Ton choix d'images dans les listes n'a pas pu être repris."],
        ['adaptations : parole inconnue', 'profilAdaptations', JSON.stringify({ parole: 'chante' }), "Tes adaptations n'ont pas pu être reprises."],
        ['adaptations : case non booléenne', 'profilAdaptations', JSON.stringify({ vue: 'oui' }), "Tes adaptations n'ont pas pu être reprises."],
        ['adaptations : champ inconnu', 'profilAdaptations', JSON.stringify({ vue: true, script: '<img onerror=x>' }), "Tes adaptations n'ont pas pu être reprises."],
        ['adaptations : une liste', 'profilAdaptations', '[]', "Tes adaptations n'ont pas pu être reprises."],
        ['adaptations : pas du JSON', 'profilAdaptations', 'oui', "Tes adaptations n'ont pas pu être reprises."],
        ['accord demandé : pas un booléen', 'profilAccordDemande', 'peut-être', "Ton choix d'accord n'a pas pu être repris."],
        ['question autiste : pas un booléen', 'carteQuestionAutisteFaite', '1', "Ta réponse sur le mot « autiste » n'a pas pu être reprise."],
        ['naissance : autre format', 'userNaissance', '14/05/1990', "Ta date de naissance n'a pas pu être reprise."],
        ['naissance : date impossible', 'userNaissance', '1990-02-31', "Ta date de naissance n'a pas pu être reprise."],
        ['naissance : dans le futur', 'userNaissance', '2999-01-01', "Ta date de naissance n'a pas pu être reprise."],
        ['naissance : avec balise', 'userNaissance', '<img onerror=x>', "Ta date de naissance n'a pas pu être reprise."]
    ];
    refus.forEach(([label, key, value, phrase]) => {
        const b = load({ userPrenom: 'Alice', noraFormatVersion: String(FV) });
        const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: 'Bob', [key]: value } });
        check('profil V2 refusé (' + label + ') : import réussi, donnée mise de côté', r.ok && same(r.refusees, [key]) && b.local.getItem(key) === null);
        check('profil V2 refusé (' + label + ') : le reste est restauré', b.local.getItem('userPrenom') === 'Bob');
        check('profil V2 refusé (' + label + ') : phrase simple', same(b.store.messagesRefus(r.refusees), [phrase]));
    });
}

/* ---------- 14. Texte de l'écran Écrire (lot 9) : gardé tant que l'appli est ouverte, jamais sauvegardé ---------- */
{
    const { store, local, session } = load({ noraFormatVersion: String(FV) });
    check('Écrire : ecrireTexte absente → null', store.get('ecrireTexte') === null);
    check('Écrire : écriture et lecture', store.set('ecrireTexte', '<script>x</script> bonjour') && store.get('ecrireTexte') === '<script>x</script> bonjour');
    check('Écrire : écrit en sessionStorage seulement (perdu à la fermeture)', session.getItem('ecrireTexte') !== null && local.getItem('ecrireTexte') === null);
    const file = JSON.parse(JSON.stringify(store.exportBackup()));
    check('Écrire : hors sauvegarde', !('ecrireTexte' in file.stockage));
    const b = load({ noraFormatVersion: String(FV) });
    const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { ecrireTexte: 'texte fabriqué' } });
    check('Écrire : un fichier importé ne la remplit pas', b.session.getItem('ecrireTexte') === null && b.local.getItem('ecrireTexte') === null);
    check('Écrire : la clé est déclarée en crise, session', store.describe().cles.ecrireTexte.cat === 'crise' && store.describe().cles.ecrireTexte.session === true);
}
/* ---------- 15. Phrases de « Comment m'aider » (lot 15) : sauvegardées, seulement des phrases changées ---------- */
{
    const { store } = load({ noraFormatVersion: String(FV) });
    const phrases = { 'comment-aider.faire-bruit': 'Baisse la musique <b>merci</b>.' };
    check('Comment m\'aider : absente → null', store.get('commentAider') === null);
    check('Comment m\'aider : écriture et lecture', store.set('commentAider', phrases) && same(store.get('commentAider'), phrases));
    check('Comment m\'aider : déclarée en donnée sauvegardée', store.describe().cles.commentAider.cat === 'donnee');
    const file = JSON.parse(JSON.stringify(store.exportBackup()));
    check('Comment m\'aider : dans la sauvegarde', file.stockage.commentAider === JSON.stringify(phrases));
    const b = load({ noraFormatVersion: String(FV) });
    const r = b.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { commentAider: JSON.stringify(phrases) } });
    check('Comment m\'aider : restaurée', r.ok && same(r.refusees, []) && same(b.store.get('commentAider'), phrases));
    const refus = [
        ['une liste', '[]'], ['pas du JSON', 'bonjour'], ['nom de phrase inconnu', JSON.stringify({ 'autre.chose': 'x' })],
        ['nom avec balise', JSON.stringify({ 'comment-aider.<img>': 'x' })], ['phrase pas en texte', JSON.stringify({ 'comment-aider.merci': 3 })],
        ['phrase trop longue', JSON.stringify({ 'comment-aider.merci': 'x'.repeat(601) })]
    ];
    refus.forEach(([label, value]) => {
        const c = load({ userPrenom: 'Alice', noraFormatVersion: String(FV) });
        const x = c.store.importBackup({ app: 'nora', formatVersion: FV, stockage: { userPrenom: 'Bob', commentAider: value } });
        check('Comment m\'aider refusée (' + label + ') : mise de côté, le reste restauré',
            x.ok && same(x.refusees, ['commentAider']) && c.local.getItem('commentAider') === null && c.local.getItem('userPrenom') === 'Bob');
        check('Comment m\'aider refusée (' + label + ') : phrase simple', same(c.store.messagesRefus(x.refusees), ["Tes phrases de « Comment m'aider » n'ont pas pu être reprises."]));
    });
}


console.log(failed === 0
    ? 'nora-store.js : ' + passed + ' vérifications réussies.'
    : 'nora-store.js : ' + failed + ' échec(s) sur ' + (passed + failed) + '.');
process.exit(failed === 0 ? 0 : 1);
