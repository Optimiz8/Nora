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
    check('neuf : numéro de format posé', local.getItem('noraFormatVersion') === '1');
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
    check('migration : numéro posé', local.getItem('noraFormatVersion') === '1');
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
    const { store, local } = load({ noraFormatVersion: '2', userPrenom: 'Alice' });
    let code = null;
    store.onProblem(c => { code = c; });
    check('obsolète : statut', store.status === 'obsolete' && store.readOnly === true);
    check('obsolète : lecture possible', store.get('userPrenom') === 'Alice');
    check('obsolète : écriture refusée', store.set('userPrenom', 'Bob') === false && local.getItem('userPrenom') === 'Alice');
    check('obsolète : problème signalé', code === 'lecture-seule');
    check('obsolète : import refusé', store.importBackup({ version: '2.9' }).erreur === 'lecture-seule');
    check('obsolète : export porte le bon numéro', store.exportBackup().formatVersion === 2);
}

/* ---------- 5. Stockage plein ---------- */
{
    const { store } = load({ noraFormatVersion: '1' }, 200);
    let code = null;
    store.onProblem(c => { code = c; });
    check('plein : set renvoie false', store.set('journalCrises', [{ remarques: 'x'.repeat(500) }]) === false);
    check('plein : problème signalé', code === 'stockage-plein');
}

/* ---------- 6. Export puis import : identique clé par clé ---------- */
const FULL = require('./donnees-exemple.js').DONNEES;
const TRANSIENT = {
    criseEnCours: 'true', crisisStartTime: '1700000000000', profilActuel: 'maison',
    returnTo: 'carte-config', lastExportDate: '2026-03-01T00:00:00.000Z'
};
{
    const a = load(Object.assign({}, FULL, TRANSIENT));
    const file = JSON.parse(JSON.stringify(a.store.exportBackup()));
    check('export : pas de champ « version »', file.version === undefined && file.app === 'nora' && file.formatVersion === 1);
    check('export : crise en cours et navigation exclues', !('criseEnCours' in file.stockage) && !('returnTo' in file.stockage) && !('lastExportDate' in file.stockage));
    check('export : toutes les données présentes', Object.keys(FULL).every(k => file.stockage[k] === FULL[k]));

    const b = load({ userPrenom: 'Ancien', journalCrises: '[{"horodatage":"x"}]', mixer_feu: '80', criseEnCours: 'true', noraFormatVersion: '1' });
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
    const start = { userPrenom: 'Alice', journalCrises: '[1]', noraFormatVersion: '1' };
    const cases = [
        ['fichier vide', {}, 'fichier-invalide'],
        ['liste', [], 'fichier-invalide'],
        ['sauvegarde trop récente', { app: 'nora', formatVersion: 99, stockage: {} }, 'sauvegarde-trop-recente'],
        ['stockage qui n\'est pas un objet', { app: 'nora', formatVersion: 1, stockage: [] }, 'fichier-invalide']
    ];
    cases.forEach(([label, file, code]) => {
        const { store, local } = load(start);
        const r = store.importBackup(file);
        check('refus (' + label + ') : code', r.ok === false && r.erreur === code);
        check('refus (' + label + ') : rien modifié', same(local.dump(), start));
    });
}
{
    const { store, local } = load({ noraFormatVersion: '1' });
    const r = store.importBackup({ app: 'nora', formatVersion: 1, stockage: { userPrenom: '<b>Alice</b>', carteConsignes: 'Pouls < 60 ou > 120 : appeler le 15', criseEnCours: 'true', inconnue: 'x' } });
    check('import : nouveau format, textes simples gardés tels quels', local.getItem('userPrenom') === '<b>Alice</b>' && local.getItem('carteConsignes') === 'Pouls < 60 ou > 120 : appeler le 15');
    check('import : clés non sauvegardables ignorées', r.ok && same(r.ignorees.sort(), ['criseEnCours', 'inconnue']) && local.getItem('criseEnCours') === null);
}
{
    const start = { userPrenom: 'Alice', journalCrises: '[1]', noraFormatVersion: '1' };
    const { store, local } = load(start, 120);
    const r = store.importBackup({ app: 'nora', formatVersion: 1, stockage: { userPrenom: 'Bob', journalCrises: JSON.stringify([{ remarques: 'x'.repeat(400) }]) } });
    check('import + stockage plein : refusé', r.ok === false && r.erreur === 'stockage-plein');
    check('import + stockage plein : état d\'avant rétabli', same(local.dump(), start));
}
{
    const { store, local } = load({ noraFormatVersion: '1' });
    const r = store.importBackup({ app: 'nora', formatVersion: 1, stockage: { userPrenom: 'Bob' } });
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
        const { store, local } = load({ userPrenom: 'Alice', [key]: key === 'contactsUrgence' ? '[]' : 'ancien', noraFormatVersion: '1' });
        const stockage = { userPrenom: 'Bob', playlistName: 'Calme', [key]: value };
        const r = store.importBackup({ app: 'nora', formatVersion: 1, stockage });
        check('mise de côté (' + label + ') : import réussi', r.ok === true && same(r.refusees, [key]) && r.importees === 2);
        check('mise de côté (' + label + ') : le reste est restauré', local.getItem('userPrenom') === 'Bob' && local.getItem('playlistName') === 'Calme');
        check('mise de côté (' + label + ') : donnée refusée absente', local.getItem(key) === null);
        check('mise de côté (' + label + ') : phrase simple', same(store.messagesRefus(r.refusees), [phrase]));
    });
    const { store } = load({ noraFormatVersion: '1' });
    const r = store.importBackup({ app: 'nora', formatVersion: 1, stockage: { userPrenom: 'Bob' } });
    check('import sans souci : liste des refus vide', r.ok && same(r.refusees, []));
    check('phrases : sans doublon, jamais de nom technique', same(store.messagesRefus(['customInhale', 'customExhale', 'contexte_custom_17', 'inconnue']), ["Ton rythme de respiration personnalisé n'a pas pu être repris.", "Les réglages d'un de tes contextes n'ont pas pu être repris.", "Une donnée n'a pas pu être reprise."]));
}

/* ---------- 8. Anciennes sauvegardes (format à plat) ---------- */
{
    const { store, local } = load({ noraFormatVersion: '1' });
    const r = store.importBackup({ version: '2.9', prenom: '<b>Alice</b>' });
    check('ancien : balises toujours retirées des textes simples', r.ok && local.getItem('userPrenom') === 'Alice');
}
{
    // Aller-retour : exporter puis réimporter ne change aucun texte.
    const { store, local } = load({ noraFormatVersion: '1', carteConsignes: 'Pouls < 60 ou > 120 : appeler le 15', userPrenom: 'A <3 B' });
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
    const { store, local } = load({ noraFormatVersion: '1', userPrenom: 'Ancien' });
    const r = store.importBackup(legacyFile(version));
    check('ancien ' + version + ' : ok', r.ok === true);
    check('ancien ' + version + ' : liste des contextes restaurée', same(store.get('contextes', []).map(c => c.id), ['maison', 'custom_17']));
    check('ancien ' + version + ' : profil commun restauré', same(store.get('contexte_commun'), { besoins: { inclure: true } }));
    check('ancien ' + version + ' : réglages par contexte restaurés', same(store.get('contexte_custom_17'), { capacites: { inclure: true } }) && same(store.get('contexte_maison'), { etats: { inclure: false } }));
    check('ancien ' + version + ' : volumes 0–100 restaurés', local.getItem('mixer_pluie') === '60' && local.getItem('mixer_orage') === '0' && local.getItem("mixer_nuit d'été") === '30' && local.getItem('autre') === null);
    check('ancien ' + version + ' : identité et journal', store.get('userPrenom') === 'Alice' && store.get('journalCrises', []).length === 1);
    check('ancien ' + version + ' : champs vides non écrits (comme avant)', !store.has('carteInformations') && !store.has('customExhale') && !store.has('listeConseils'));
    check('ancien ' + version + ' : note de contacts vide écrite (comme avant)', store.get('carteContactsNote') === '');
});
{
    const { store } = load({ noraFormatVersion: '1' });
    const r = store.importBackup({ version: '1.0', prenom: 'Alice', contextes: { messageUnique: true, maison: { besoins: true }, travail: {} } });
    check('ancien v1 : contextes par identifiant', r.ok && same(store.get('contexte_maison'), { besoins: true }) && !store.has('contexte_travail'));
    check('ancien v1 : message unique', store.get('contexte_messageUnique', false) === true);
}
{
    const { store } = load({ noraFormatVersion: '1' });
    const file = legacyFile('2.9');
    file.infosMedicales = undefined;
    file.medicalData = undefined;
    const r = store.importBackup(file);
    check('ancien : champ manquant → valeur vide, pas d\'erreur', r.ok && same(store.get('infosMedicales'), {}));
}

/* ---------- 9. Réinitialisation ---------- */
{
    const { store, local } = load(Object.assign({ cleEtrangere: 'x' }, FULL));
    check('clearAll', store.clearAll() === true && same(local.dump(), { noraFormatVersion: '1' }));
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

console.log(failed === 0
    ? 'nora-store.js : ' + passed + ' vérifications réussies.'
    : 'nora-store.js : ' + failed + ' échec(s) sur ' + (passed + failed) + '.');
process.exit(failed === 0 ? 0 : 1);
