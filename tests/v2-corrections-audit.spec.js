import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import vm from 'node:vm';

// Corrections des audits du 25/12/2026 (sécurité et forme) : un test au moins par correction.
// Lancement : npx playwright test tests/v2-corrections-audit.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 }, timezoneId: 'Europe/Paris', locale: 'fr-FR' });

let erreurs;
test.beforeEach(async ({ page }) => {
  erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  // Le serveur de test retire « .html » et perd les paramètres (?mode=…) : pages servies telles quelles.
  await page.route(/\.html(\?|#|$)/, (r) => r.fulfill({ path: path.resolve('.' + new URL(r.request().url()).pathname), contentType: 'text/html; charset=utf-8' }));
});
test.afterEach(() => { expect(erreurs, 'aucune erreur JavaScript').toEqual([]); });

async function poser(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries({ onboardingDone: 'true', ...d })) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
const tout = (page) => page.evaluate(() => ({ ...localStorage }));
const lire = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle);
async function choisirFichier(page, contenu) {
  await page.goto('/parametres.html');
  const choix = page.waitForEvent('filechooser');
  await page.click('#cardImport');
  await (await choix).setFiles({ name: 'fichier.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(contenu)) });
}
async function importer(page, contenu) {
  await choisirFichier(page, contenu);
  await page.locator('#importModal.visible').waitFor();
  await page.click('#btnDoImport');
}
const crise = (plus = {}) => ({ horodatage: '2026-12-01T10:00:00.000Z', profil: 'maison', intensite: 5, duree: '30 min', remarques: 'Ma remarque',
  declencheurs: [], besoins: [], etats: [], capacites: { impossible: [], difficile: [], possible: [], incertain: [] }, ...plus });
const MIENNES = { userPrenom: 'Alice', journalCrises: [crise()], contactsUrgence: [{ id: 1, nom: 'Léo', telephone: '0600000000' }] };

/* ---------- 1. Import : un mauvais fichier est refusé sans rien toucher ---------- */

const REFUS = "Ce fichier ne contient aucune donnée de Nora. Rien n'a changé sur ton téléphone. Choisis un fichier de sauvegarde de Nora.";
const MAUVAIS = {
  'fichier d\'un autre logiciel (package.json)': JSON.parse(fs.readFileSync('package.json', 'utf8')),
  'fichier étranger avec « version » et « nom »': { version: '1.2', nom: 'Mon projet', contacts: [{ nom: 'X' }] },
  'fichier sans « version »': { bonjour: 1 },
  'ancienne sauvegarde vide': { version: '2.9', prenom: '', nom: '', contacts: [], carteShowIdentity: 'true', carteMedical: 'true', infosMedicales: {}, contextes: { messageUnique: false, liste: [], commun: {}, configs: {} }, journalCrises: [] },
  'sauvegarde Nora vide': { app: 'nora', formatVersion: 3, stockage: { onboardingDone: 'true', journalCrises: '[]', infosMedicales: '{"groupeSanguin":""}' } },
  'sauvegarde Nora dont tout est illisible': { app: 'nora', formatVersion: 3, stockage: { journalCrises: '[null,3]', contactsUrgence: 'cassé' } },
};
for (const [quoi, contenu] of Object.entries({ ...MAUVAIS, 'package.json': { ...MAUVAIS['fichier d\'un autre logiciel (package.json)'], version: '1.0.0' } })) {
  test(`import refusé, rien ne change : ${quoi}`, async ({ page }) => {
    await poser(page, MIENNES);
    await page.goto('/parametres.html');
    const avant = await tout(page);
    await choisirFichier(page, contenu);
    await expect(page.locator('#noraDialogMsg')).toHaveText(REFUS);
    await expect(page.locator('#importModal')).toBeHidden();
    expect(await tout(page)).toEqual(avant);
    // Le stockage refuse aussi, même si une page oublie de vérifier.
    expect(await page.evaluate((f) => NoraStore.importBackup(f).ok, contenu)).toBe(false);
    expect(await tout(page)).toEqual(avant);
  });
}

const CRISE_V1 = { horodatage: '2026-03-10T14:30:00', profil: 'maison', profilNom: 'Maison', profilEmoji: '🏠', typeCrise: 'Sensorielle', typeManifestation: 'Meltdown', intensite: '7', duree: '1h30',
  declencheurs: [{ nom: 'Sensoriel — Bruit', intensite: 8 }, 'Social — Appel téléphonique'], remarques: 'Trop de bruit', besoins: [{ label: 'Boire', icon: '💧' }], etats: [{ label: 'Anxieux(se)', icon: '😰' }],
  capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: ['Marcher'] }, energie: '3', chargeMentale: '8', chargeSociale: '6', manual: false };
const VRAIES = {
  'V1, premier format (1.0)': { version: '1.0', dateExport: '2026-02-05T10:00:00.000Z', prenom: 'Bob', textePresentationDefaut: '', contacts: [{ id: 1, nom: 'Léa', telephone: '0600000001' }], infosMedicales: { groupeSanguin: 'A+' },
    contextes: { messageUnique: false, maison: {}, exterieur: {}, travail: {}, secours: {} }, journalCrises: [CRISE_V1] },
  'V1, format 2.9': { version: '2.9', dateExport: '2026-03-20T10:00:00.000Z', prenom: 'Bob', nom: 'Martin', contacts: [{ id: 1, nom: 'Léa', telephone: '0600000001' }], carteContacts: [1], carteConsignes: 'Rester calme',
    carteShowIdentity: 'true', carteMedical: 'true', infosMedicales: { groupeSanguin: 'A+' }, contextes: { messageUnique: false, liste: [{ id: 'maison', emoji: '🏠', nom: 'Maison', default: true }], commun: {}, configs: {} },
    journalCrises: [CRISE_V1], cartesCommunication: [{ id: 'c1', emoji: '✋', text: 'Stop', sousTexte: '' }], cartesShowIcons: 'true', listeConseils: null, timerFinMode: 'flash' },
  'V1, dernière version (2.21.20)': { app: 'nora', type: 'sauvegarde', formatVersion: 2, dateExport: '2026-12-20T10:00:00.000Z', stockage: { userPrenom: 'Bob', infosMedicales: '{"groupeSanguin":"A+"}', onboardingDone: 'true',
    contactsUrgence: JSON.stringify([{ id: 1, nom: 'Léa', telephone: '0600000001' }]), journalCrises: JSON.stringify([CRISE_V1]) } },
  'V2': { app: 'nora', type: 'sauvegarde', formatVersion: 3, dateExport: '2026-12-25T10:00:00.000Z', stockage: { userPrenom: 'Bob', infosMedicales: '{"groupeSanguin":"A+"}', profilAccord: 'neutre', onboardingDone: 'true',
    contactsUrgence: JSON.stringify([{ id: 1, nom: 'Léa', telephone: '0600000001' }]), journalCrises: JSON.stringify([CRISE_V1]) } },
};
for (const [quoi, contenu] of Object.entries(VRAIES)) {
  test(`vraie sauvegarde acceptée : ${quoi}`, async ({ page }) => {
    await poser(page, MIENNES);
    await importer(page, contenu);
    await expect(page.locator('.nora-toast')).toContainText('importées avec succès');
    expect(await lire(page, 'userPrenom')).toBe('Bob');
    const [c] = JSON.parse(await lire(page, 'journalCrises'));
    expect(c).toMatchObject({ remarques: 'Trop de bruit', duree: '1h30', capacites: CRISE_V1.capacites });
    expect(c.declencheurs[0].intensite).toBe(8);
    expect(JSON.parse(await lire(page, 'contactsUrgence'))[0].nom).toBe('Léa');
    expect(JSON.parse(await lire(page, 'infosMedicales')).groupeSanguin).toBe('A+');
  });
}
test('vraie sauvegarde avec seulement des réglages : acceptée', async ({ page }) => {
  await poser(page, {});
  await importer(page, { app: 'nora', formatVersion: 3, stockage: { profilAccord: 'feminin', onboardingDone: 'true' } });
  await expect(page.locator('.nora-toast')).toContainText('importées avec succès');
  expect(await lire(page, 'profilAccord')).toBe('feminin');
});

/* ---------- 2. Sauvegarde piégée ---------- */

test('intensité piégée : rien ne s\'exécute dans la fenêtre des déclencheurs', async ({ page }) => {
  const code = '"><img src=x onerror="window.__pirate=1">';
  await poser(page, {});
  await importer(page, { app: 'nora', formatVersion: 3, stockage: { onboardingDone: 'true', journalCrises: JSON.stringify([crise({ declencheurs: [{ nom: 'Social — Appel téléphonique', intensite: code }] })]) } });
  await expect(page.locator('.nora-toast')).toContainText('importées');
  await page.goto('/enregistrement-crise.html?mode=edition&id=0&retour=journal');
  await page.click('#btnOpenTriggers');
  await expect(page.locator('#triggersContent .trig-item[data-key="Social — Appel téléphonique"] .trig-intensity-block')).toHaveCount(1);
  await page.waitForTimeout(200);
  expect(await page.locator('#triggersContent img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test('service worker : seuls les sons de Nora sont téléchargés à la demande', async () => {
  const demandes = [], ecoute = {}, attentes = [];
  const cache = { put: async () => {}, match: async () => null, addAll: async () => {} };
  const self = { location: new URL('https://exemple.github.io/Nora-2/sw.js'), addEventListener: (t, f) => { ecoute[t] = f; }, clients: { claim() {} } };
  vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), { self, URL, console, Request, Response, caches: { open: async () => cache }, fetch: async (u) => { demandes.push(String(u)); return { ok: true }; } });
  const envoyer = async (urls) => { ecoute.message({ data: { type: 'CACHE_AUDIO', urls }, waitUntil: (p) => attentes.push(p) }); await Promise.all(attentes); };
  await envoyer(['assets/audio/pluie.mp3', "./assets/audio/nuit d'été.mp3", 'assets/audio/pluie.opus', "./assets/audio/nuit d'été.opus"]);
  expect(demandes.map((u) => decodeURI(new URL(u, self.location).pathname))).toEqual(['/Nora-2/assets/audio/pluie.mp3', "/Nora-2/assets/audio/nuit d'été.mp3", '/Nora-2/assets/audio/pluie.opus', "/Nora-2/assets/audio/nuit d'été.opus"]);
  demandes.length = 0;
  await envoyer(['https://pirate.example/?d=secret', '//pirate.example/assets/audio/a.mp3', 'https://pirate.example/Nora-2/assets/audio/a.mp3', './assets/audio/../../autre/a.mp3', './assets/audio/%2e%2e/a.mp3',
    './journal.html', './assets/audio/a.mp3?d=secret', 'data:audio/mp3,x', 'blob:https://exemple.github.io/x', 'https://exemple.github.io/autre/assets/audio/a.mp3', null, {}, 'http://[']);
  await envoyer(['https://pirate.example/Nora-2/assets/audio/a.opus', '//pirate.example/assets/audio/a.opus', './assets/audio/../../autre/a.opus', './assets/audio/%2e%2e/a.opus', './assets/audio/a.opus?d=secret', './assets/audio/a.opus#x',
    'https://exemple.github.io/autre/assets/audio/a.opus', './a.opus', 'data:audio/ogg,x.opus', './assets/audio/a.opus.html', './assets/audio/aopus', './assets/audio/a.mp3#x', './assets/audio/a.ogg']);
  await envoyer('https://pirate.example/'); await envoyer(undefined);
  expect(demandes).toEqual([]);
});

/* ---------- 3. Fichier abîmé ---------- */

test('éléments illisibles : retirés, le reste est repris, Nora dit où ; journal et contacts s\'ouvrent', async ({ page }) => {
  await poser(page, {});
  await importer(page, { app: 'nora', formatVersion: 3, stockage: { onboardingDone: 'true',
    journalCrises: JSON.stringify([null, crise(), 'texte', crise({ remarques: 12, declencheurs: [null, 'Social — Appel téléphonique'], besoins: [null, { label: 'Boire' }], etats: 'cassé', capacites: { impossible: 'Parler', difficile: [null, 'Lire'], incertain: ['Marcher'] } })]),
    contactsUrgence: JSON.stringify([null, { id: 1, nom: 'Léo', telephone: '0600000000' }]) } });
  const message = page.locator('#noraDialogMsg');
  await expect(message).toContainText('Une partie de ton journal des crises était illisible. Le reste est repris.');
  await expect(message).toContainText("Une partie de tes contacts d'urgence était illisible. Le reste est repris.");
  const journal = JSON.parse(await lire(page, 'journalCrises'));
  expect(journal).toHaveLength(2);
  expect(journal[0]).toEqual(crise());   // une crise saine n'est pas touchée
  expect(journal[1]).toMatchObject({ remarques: '12', declencheurs: [{ nom: 'Social — Appel téléphonique' }].map((d) => d.nom), capacites: { difficile: ['Lire'], incertain: ['Marcher'] } });
  await page.goto('/journal.html');
  await expect(page.locator('#journalTableBody .date-cell')).toHaveCount(2);
  for (const i of [0, 1]) { await page.locator('#journalTableBody .date-cell').nth(i).click(); await expect(page.locator('#detailModal')).toBeVisible(); await page.click('#btnCloseDetailModal'); }
  for (const p of ['contacts-urgence', 'urgence', 'ma-carte', 'stats', 'stats-approfondie', 'profil-crise']) await page.goto(`/${p}.html`);
});

/* ---------- 4. Page du QR code ---------- */

const qr = (titre) => '/lire.html#1j.' + Buffer.from(JSON.stringify({ t: titre, n: titre + ' N.' })).toString('base64url');
test('lire.html : un second QR dans le même onglet remplace la première carte', async ({ page }) => {
  await page.goto(qr('Carte A'));
  await expect(page.locator('#carte h1')).toHaveText('Carte A');
  await page.goto(qr('Carte B'));
  await expect(page.locator('#carte h1')).toHaveText('Carte B');
  await expect(page.locator('#carte')).not.toContainText('Carte A');
  await page.goto('/lire.html#1j.casse!');
  await expect(page.locator('#erreur')).toBeVisible();
  await expect(page.locator('#carte')).toBeHidden();
});

/* ---------- 5. Changer de situation pendant une crise ---------- */

const EN_CRISE = { criseEnCours: 'true', profilActuel: 'exterieur', crisisStartTime: String(Date.now() - 600000), journalCrises: [crise()],
  currentBesoins: [{ id: 'boire', label: 'Boire' }], currentEtats: [{ id: 'epuise', label: 'Épuisé(e)' }], currentCapacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] }, currentSecurite: [] };
const CHOIX = ['crisisStartTime', 'currentBesoins', 'currentEtats', 'currentCapacites', 'journalCrises'];
const choix = (page) => page.evaluate((c) => c.map((k) => localStorage.getItem(k)), CHOIX);

test('situation déjà ouverte : la carte se rouvre tout de suite, choix gardés', async ({ page }) => {
  await poser(page, EN_CRISE);
  await page.goto('/index.html');
  const avant = await choix(page);
  await page.click('[data-situation="exterieur"]');
  await page.waitForURL(/ma-carte\.html\?s=exterieur/);
  expect(await choix(page)).toEqual(avant);
  await expect(page.locator('body')).toContainText('Boire');
});

test('autre situation : « Continuer avec la carte Secours » en premier, choix gardés, aucune crise en plus', async ({ page }) => {
  await poser(page, EN_CRISE);
  await page.goto('/index.html');
  const avant = await choix(page);
  await page.click('[data-situation="secours"]');
  const fenetre = page.getByRole('dialog', { name: 'Une crise est déjà en cours' });
  await expect(fenetre).toBeVisible();
  expect(await fenetre.locator('button').evaluateAll((l) => l.map((b) => b.innerText.replace(/\s*\n\s*/g, ' / ')))).toEqual(
    ['Continuer avec la carte Secours / Tes choix sont gardés', "L'enregistrer", "L'effacer / Elle ne sera pas dans ton journal", 'Annuler']);
  await expect(fenetre).toContainText('Ou c\'est une nouvelle crise. Que faire de la précédente ?');
  await fenetre.getByRole('button', { name: /^Continuer/ }).click();
  await page.waitForURL(/ma-carte\.html\?s=secours/);
  expect(await choix(page)).toEqual(avant);
  expect(await lire(page, 'profilActuel')).toBe('secours');
  await expect(page.locator('body')).toContainText('Boire');
});

for (const [bouton, crises] of [['#btn-nouvelle-oui', 2], ['#btn-nouvelle-non', 1]]) {
  test(`nouvelle crise (${bouton}) : comme avant, carte vide et ${crises} crise(s) au journal`, async ({ page }) => {
    await poser(page, EN_CRISE);
    await page.goto('/index.html');
    await page.click('[data-situation="secours"]');
    await page.click(bouton);
    await page.waitForURL(/ma-carte\.html\?s=secours/);
    expect(JSON.parse(await lire(page, 'journalCrises'))).toHaveLength(crises);
    expect(JSON.parse(await lire(page, 'currentBesoins') || '[]')).toEqual([]);
  });
}

test('après « Plus tard » : la fenêtre s\'ouvre même pour la même situation ; Continuer reprend la crise', async ({ page }) => {
  await poser(page, { ...EN_CRISE, criseATraiter: 'true', crisisEndTime: String(Date.now()) });
  await page.goto('/index.html');
  await page.click('[data-situation="exterieur"]');
  await expect(page.locator('#modale-nouvelle')).toBeVisible();
  await page.click('#btn-nouvelle-continuer');
  await page.waitForURL(/ma-carte\.html\?s=exterieur/);
  expect([await lire(page, 'criseATraiter'), await lire(page, 'crisisEndTime')]).toEqual([null, null]);
  expect(JSON.parse(await lire(page, 'currentBesoins'))).toHaveLength(1);
});

test('la fenêtre tient sur un petit écran, texte à 130 %, avec un nom de situation long', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await poser(page, { ...EN_CRISE, contextes: [{ id: 'custom_1', emoji: '🛒', nom: 'Supermarché du samedi matin', default: false }] });
  await page.goto('/index.html');
  await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
  await page.click('[data-situation="custom_1"]');
  const boite = page.locator('#modale-nouvelle .nora-modal-box');
  const m = await boite.evaluate((b) => ({ large: b.scrollWidth - b.clientWidth, haut: b.getBoundingClientRect().top }));
  expect(m.large).toBeLessThanOrEqual(0);
  expect(m.haut).toBeGreaterThanOrEqual(0);
  await page.locator('#btn-nouvelle-annuler').scrollIntoViewIfNeeded();
  await expect(page.locator('#btn-nouvelle-annuler')).toBeInViewport();
});

/* ---------- 6. Fin du Minuteur ---------- */

const FINI = (plus) => ({ timerRunningState: { endTimestamp: Date.now() - 1000, totalDuration: 60, announcedSet: [], sonMode: 'mute', ...plus } });
const alarme = (page) => page.evaluate(() => {
  const o = document.getElementById('alarmOverlay');
  return { clignote: getComputedStyle(o).animationName !== 'none', icone: getComputedStyle(o.querySelector('.alarm-icon')).animationName !== 'none', vibre: window.__vibre || 0 };
});
async function finir(page, donnees, reduit) {
  await page.emulateMedia({ reducedMotion: reduit ? 'reduce' : 'no-preference' });
  await page.addInitScript(() => { Object.defineProperty(navigator, 'vibrate', { value: (p) => { if (Array.isArray(p)) window.__vibre = (window.__vibre || 0) + 1; return true; } }); });
  await poser(page, donnees);
  await page.goto('/timer.html');
  await expect(page.locator('#alarmOverlay')).toBeVisible();
  return alarme(page);
}
test('Minuteur jamais réglé : écran fixe et vibration, même avec un minuteur lancé avant la mise à jour', async ({ page }) => {
  expect(await finir(page, FINI({ finMode: 'flash' }))).toEqual({ clignote: false, icone: false, vibre: 1 });
  await expect(page.locator('#finLabel')).toHaveText('VIB');
  expect(await lire(page, 'timerFinMode')).toBeNull();   // rien n'est choisi à la place de la personne
});
test('Minuteur : FLASH déjà choisi est gardé', async ({ page }) => {
  const a = await finir(page, { ...FINI({ finMode: 'flash' }), timerFinMode: 'flash' });
  expect(a.clignote).toBe(true);
  expect(a.vibre).toBe(0);
});
test('Minuteur : jamais de clignotement si le téléphone demande de réduire les animations', async ({ page }) => {
  expect(await finir(page, { ...FINI({ finMode: 'flash' }), timerFinMode: 'flash' }, true)).toEqual({ clignote: false, icone: false, vibre: 0 });
  expect(await lire(page, 'timerFinMode')).toBe('flash');
});
for (const mode of ['voix', 'vibration', 'rien']) {
  test(`Minuteur : « ${mode} » déjà choisi est gardé`, async ({ page }) => {
    await finir(page, { ...FINI({ finMode: mode }), timerFinMode: mode });
    expect(await lire(page, 'timerFinMode')).toBe(mode);
    await expect(page.locator('#finLabel')).toHaveText({ voix: 'VOIX', vibration: 'VIB', rien: 'RIEN' }[mode]);
  });
}
for (const reduit of [false, true]) {
  test(`Minuteur : FLASH reste au choix, animations ${reduit ? 'réduites : Nora prévient' : 'normales'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduit ? 'reduce' : 'no-preference' });
    await poser(page, { timerFinMode: 'rien' });
    await page.goto('/timer.html');
    await page.click('#btnFin');
    await expect(page.locator('#finLabel')).toHaveText('FLASH');
    await expect(page.locator('.nora-toast')).toHaveText(reduit ? "Ton téléphone demande de réduire les animations : l'écran ne clignotera pas." : "Fin : écran clignotant jusqu'à arrêt");
  });
}

/* ---------- 7. Durées des statistiques ---------- */

test('durées : un seul calcul, qui comprend toutes les écritures', async ({ page }) => {
  await poser(page, {});
  await page.goto('/stats.html');
  const cas = { '1h30': 90, '1h05': 65, '47 min': 47, '2h': 120, '1 h 30': 90, '1h30min': 90, '1 heure 15': 75, '1H30': 90, '45': 45, '5 mn': 5, '1,5 h': 90, '10h': 600, '': null, 'longtemps': null, '0 min': null };
  expect(await page.evaluate((l) => l.map((x) => dureeEnMinutes(x)), Object.keys(cas))).toEqual(Object.values(cas));
  expect(await page.evaluate(() => [dureeEnMinutes(30), dureeEnMinutes(null), dureeEnMinutes({}), dureeEnMinutes(undefined)])).toEqual([30, null, null, null]);
  for (const f of ['stats.html', 'stats-approfondie.html', 'profil-crise.html']) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/function parseDuration|parseFloat\(e\.duree\)/);
});
for (const [duree, attendu] of [['1h30', '1h30'], ['47 min', '47 min'], ['2h', '2h']]) {
  test(`10 crises de ${duree} : « ${attendu} » dans les trois pages`, async ({ page }) => {
    const j = Array.from({ length: 10 }, (_, i) => crise({ duree, horodatage: new Date(Date.now() - (i + 1) * 3600000 * 15).toISOString(), typeManifestation: i % 2 ? 'Meltdown' : 'Shutdown' }));
    await poser(page, { journalCrises: j });
    for (const p of ['stats', 'stats-approfondie', 'profil-crise']) {
      await page.goto(`/${p}.html`);
      const gras = page.locator('strong', { hasText: new RegExp('^' + attendu + '$') });
      await expect(gras.first(), p).toBeAttached();
    }
  });
}

/* ---------- 8 et 9. Phrases prêtes ---------- */

const PAGES_PHRASES = ['cartes-communication', 'repondre'];
test('phrases de départ : une seule liste, les mêmes textes dans les deux pages, rien d\'écrit à l\'ouverture', async ({ page }) => {
  await poser(page, {});
  await page.goto('/cartes-communication.html');
  const liste = await page.evaluate(() => PHRASES_DEPART);
  expect(liste.map((p) => p.text)).toEqual(['Ne me touchez pas svp', 'Je ne peux pas parler', 'Besoin de silence', "Besoin de m'isoler", "J'ai besoin d'aide", 'Passage prioritaire CMI', 'Ouvrir une caisse', 'Laissez-moi svp', 'Je suis en surcharge']);
  expect(liste[1].sousTexte).toMatch(/C'est involontaire et ça peut être transitoire\.$/);
  expect(liste[3].sousTexte).toMatch(/endroit calme svp\.$/);
  for (const p of PAGES_PHRASES) {
    await page.goto(`/${p}.html`);
    for (const t of liste) await expect(page.locator('body'), p).toContainText(t.text);
    expect(await lire(page, 'cartesCommunication'), p).toBeNull();
    expect(fs.readFileSync(p + '.html', 'utf8'), p).not.toContain('Passage prioritaire CMI');
  }
});
test('phrases déjà enregistrées : jamais changées par l\'ouverture des pages, liste vide comprise', async ({ page }) => {
  for (const miennes of [[{ id: '1', emoji: '🚫', text: 'Ne me touchez pas', sousTexte: 'Ancien texte' }, { id: '99', emoji: '✨', text: 'À moi', sousTexte: '' }], []]) {
    await poser(page, { cartesCommunication: miennes });
    for (const p of PAGES_PHRASES) { await page.goto(`/${p}.html`); expect(await lire(page, 'cartesCommunication'), p).toBe(JSON.stringify(miennes)); }
  }
});
test('modifier, déplacer, ajouter ou supprimer à partir des phrases de départ enregistre toute la liste', async ({ page }) => {
  await poser(page, {});
  await page.goto('/cartes-communication.html');
  await page.click('#btnMode');
  await page.locator('.btn-down-card').first().click();
  let l = JSON.parse(await lire(page, 'cartesCommunication'));
  expect(l).toHaveLength(9);
  expect(l.slice(0, 2).map((p) => p.id)).toEqual(['2', '1']);
  await page.click('#btnReset');
  await page.locator('#noraDialog button').filter({ hasNotText: 'Annuler' }).click();
  l = JSON.parse(await lire(page, 'cartesCommunication'));
  expect(l.map((p) => p.id)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
});
for (const [w, pourcent] of [[375, 100], [320, 100], [360, 130]]) {
  test(`Phrases prêtes, « Modifier », à ${w} px, texte ${pourcent} % : titres et textes entiers, boutons de 44 px dessous`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 667 });
    await poser(page, {});
    await page.goto('/cartes-communication.html');
    await page.click('#btnMode');
    await page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` });
    const m = await page.evaluate(() => [...document.querySelectorAll('.card-row')].map((r) => {
      const t = r.querySelector('.card-row-title'), s = r.querySelector('.card-row-sub'), b = [...r.querySelectorAll('button')].map((x) => x.getBoundingClientRect());
      return { coupe: Math.max(t.scrollWidth - t.clientWidth, s.scrollWidth - s.clientWidth, t.scrollHeight - t.clientHeight - 1, s.scrollHeight - s.clientHeight - 1), nowrap: getComputedStyle(t).whiteSpace,
        dessous: b.every((x) => x.top >= s.getBoundingClientRect().bottom), taille: Math.min(...b.map((x) => Math.min(x.width, x.height))), nb: b.length };
    }));
    expect(m).toHaveLength(9);
    for (const x of m) { expect(x.coupe).toBeLessThanOrEqual(0); expect(x.nowrap).toBe('normal'); expect(x.dessous).toBe(true); expect(x.taille).toBeGreaterThanOrEqual(44); expect(x.nb).toBe(4); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

/* ---------- 10. Bandeau d'une crise de la veille ---------- */

for (const [w, h] of [[360, 640], [375, 667]]) for (const pourcent of [100, 130]) {
  test(`crise de la veille à ${w}×${h}, texte ${pourcent} % : rien ne déborde, quelle que soit l'heure`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const heure of ['2026-12-25T00:05:00', '2026-12-25T14:00:00']) {
      await page.clock.setFixedTime(new Date(heure + '+01:00'));
      await poser(page, { ...EN_CRISE, crisisStartTime: String(new Date('2026-12-24T23:55:00+01:00').getTime()) });
      await page.goto('/index.html');
      await page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` });
      await expect(page.locator('#bandeau-texte')).toHaveText('Carte ouverte depuis le 24/12 à 23 h 55');
      const m = await page.evaluate(() => ({ trop: document.documentElement.scrollHeight - innerHeight, boutons: [...document.querySelectorAll('#bandeau button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect().height) }));
      expect(m.trop).toBeLessThanOrEqual(0);
      for (const b of m.boutons) expect(b).toBeGreaterThanOrEqual(48);
    }
  });
}

/* ---------- 11. Journal : retour après une modification ---------- */

for (const fenetres of [false, true]) {
  test(`modifier une crise puis geste retour : on quitte le journal, le formulaire ne revient pas${fenetres ? ' (fenêtres ouvertes entre-temps)' : ''}`, async ({ page }) => {
    await poser(page, { journalCrises: [crise()] });
    await page.goto('/conseils.html');
    await page.goto('/journal.html');
    await page.locator('#journalTableBody .date-cell').click();
    await page.click('#btnEditFromDetail');
    await page.waitForURL(/enregistrement-crise/);
    if (fenetres) for (const n of ['Triggers', 'Bes', 'Caps']) { await page.click('#btnOpen' + n); await page.click('#btnValidate' + n); await page.waitForTimeout(150); }
    await page.fill('#crisisRemarks', 'Texte modifié');
    await page.click('#btnSave');
    await page.waitForURL('**/journal.html');
    await expect(page.locator('#journalTableBody')).toContainText('Texte modifié');   // liste à jour
    await page.waitForTimeout(200);
    await page.goBack();
    await expect.poll(() => new URL(page.url()).pathname).toBe('/conseils.html');
  });
}
test('ajouter une crise à la main puis geste retour : le formulaire ne revient pas non plus', async ({ page }) => {
  await poser(page, { journalCrises: [crise()] });
  await page.goto('/conseils.html');
  await page.goto('/journal.html');
  await page.click('#btnOpenFormModal');
  await page.waitForURL(/enregistrement-crise/);
  await page.fill('#crisisRemarks', 'Nouvelle crise');
  await page.click('#btnSave');
  await page.waitForURL('**/journal.html');
  await expect(page.locator('#journalTableBody .date-cell')).toHaveCount(2);
  await page.waitForTimeout(200);
  await page.goBack();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/conseils.html');
});

/* ---------- 12. « Peut-être » dans le journal ---------- */

test('journal et export : « Peut-être », jamais « Incertain » ; les données ne sont pas réécrites', async ({ page }) => {
  await poser(page, { journalCrises: [crise({ capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: ['Marcher'] } })] });
  await page.goto('/journal.html');
  const avant = await lire(page, 'journalCrises');
  await page.locator('#journalTableBody .date-cell').click();
  await expect(page.locator('#detailContent')).toContainText('Peut-être : Marcher');
  expect(await page.locator('#detailContent').innerText()).not.toMatch(/incertain/i);
  expect(fs.readFileSync('journal.html', 'utf8')).toContain('peut-être : ${entry.capacites.incertain');
  expect(fs.readFileSync('journal.html', 'utf8')).not.toMatch(/Incertain :|`incertain :/);
  expect(await lire(page, 'journalCrises')).toBe(avant);
});
