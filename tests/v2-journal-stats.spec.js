import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot B (24/12/2026) : un seul formulaire pour les crises, rien de réécrit sans le vouloir,
// « Je ne sais pas ce que je ressens » à part dans Analyse, voix du Minuteur.
// Lancement : npx playwright test tests/v2-journal-stats.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 740 }, timezoneId: 'Europe/Paris', locale: 'fr-FR' });

let erreurs;
test.beforeEach(async ({ page }) => {
  erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  // Le serveur de test retire « .html » et perd les paramètres (?mode=…) ; GitHub Pages non : pages servies telles quelles.
  await page.route(/\.html(\?|#|$)/, (r) => r.fulfill({ path: path.resolve('.' + new URL(r.request().url()).pathname), contentType: 'text/html; charset=utf-8' }));
});
test.afterEach(() => { expect(erreurs, 'aucune erreur JavaScript').toEqual([]); });

async function poser(page, donnees, format = '3') {
  await page.goto('/robots.txt');
  await page.evaluate(([d, f]) => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('noraFormatVersion', f);
    for (const [k, v] of Object.entries({ onboardingDone: 'true', profilAccord: 'feminin', profilActuel: 'exterieur', ...d })) {
      localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
  }, [donnees, format]);
}
const journal = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('journalCrises')));
const EDITION = '/enregistrement-crise.html?mode=edition&id=0&retour=journal';
async function enregistrer(page) { await page.click('#btnSave'); await page.waitForURL('**/journal.html'); }
async function fenetre(page, nom, agir) {
  await page.click('#btnOpen' + nom);
  if (agir) await agir();
  await page.click('#btnValidate' + nom);
  await page.waitForTimeout(150);
}

// Une crise d'avant la V2 : textes simples, minuit passé, durée entre deux crans, valeurs et choix inconnus des listes.
const ANCIENNE = {
  horodatage: '2026-02-09T23:30:12.345Z', profil: 'maison', typeCrise: 'Émotionnelle', typeManifestation: 'Meltdown',
  intensite: 7, duree: '1h07', remarques: 'Ligne 1\nLigne 2', precrisis: { energie: 40, chargeMentale: 80, chargeSociale: 20 },
  besoins: ['Boire', { label: "Qu'on m'explique calmement", icon: '💬' }, { label: 'Mon doudou', icon: '🧸' }],
  etats: [{ label: 'Surchargé(e)', icon: '🤯' }, { label: 'Comme dans du coton', icon: '☁️' }],
  capacites: { impossible: ['Parler', 'Prendre le bus'], difficile: ['Être touché(e)'], possible: [], incertain: ['Marcher'] },
  declencheurs: ['Social — Appel téléphonique', { nom: 'Divers — Bruit du voisin', intensite: 0 }],
};
// Les identifiants s'ajoutent à côté : c'est voulu depuis la v2.21. Tout le reste doit être identique.
function sansIds(c) {
  const e = JSON.parse(JSON.stringify(c)); delete e.capacitesIds;
  for (const k of ['besoins', 'etats', 'declencheurs']) (e[k] || []).forEach((x) => { if (x && typeof x === 'object') delete x.id; });
  return e;
}

/* ---------- Modifier une ancienne crise ---------- */

for (const [format, quoi] of [['1', 'avant les identifiants'], ['3', 'déjà au format actuel']]) {
  test(`ancienne crise (${quoi}) : ouvrir toutes les listes, valider et enregistrer sans rien changer ne change rien`, async ({ page }) => {
    await poser(page, { journalCrises: [ANCIENNE] }, format);
    await page.goto(EDITION);
    await expect(page.locator('#crisisDate')).toHaveValue('2026-02-10');
    await expect(page.locator('#crisisTime')).toHaveValue('00:30');
    await expect(page.locator('#besPreview')).toHaveText("Boire, Qu'on m'explique calmement, Mon doudou");
    for (const n of ['Bes', 'Etats', 'Caps', 'Triggers']) await fenetre(page, n);
    await enregistrer(page);
    expect(sansIds((await journal(page))[0])).toEqual(ANCIENNE);
  });
}

test('ancienne crise venue d\'une sauvegarde importée : lisible et modifiable sans perte', async ({ page }) => {
  await poser(page, {});
  await page.goto('/parametres.html');
  const fichier = { app: 'nora', type: 'sauvegarde', formatVersion: 2, dateExport: new Date().toISOString(), stockage: { onboardingDone: 'true', journalCrises: JSON.stringify([ANCIENNE]) } };
  const choix = page.waitForEvent('filechooser');
  await page.click('#cardImport');
  await (await choix).setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fichier)) });
  await page.locator('#importModal.visible').waitFor();
  await page.click('#btnDoImport');
  await expect(page.locator('.nora-toast')).toContainText('importées', { timeout: 5000 });
  await page.goto('/journal.html');
  await page.locator('#journalTableBody .date-cell').click();
  for (const t of ['mardi 10 février 2026 à 00:30', "Qu'on m'explique calmement", 'Mon doudou', 'Comme dans du coton', 'Prendre le bus', '1h07', 'Émotionnelle']) {
    await expect(page.locator('#detailContent')).toContainText(t);
  }
  await page.click('#btnEditFromDetail');
  for (const n of ['Bes', 'Etats', 'Caps']) await fenetre(page, n);
  await enregistrer(page);
  expect(sansIds((await journal(page))[0])).toEqual(ANCIENNE);
});

test('un vrai changement est enregistré, et seulement lui', async ({ page }) => {
  await poser(page, { journalCrises: [ANCIENNE] });
  await page.goto(EDITION);
  await fenetre(page, 'Bes', async () => {
    await page.locator('#besContent .sel-item[data-id="boire"]').click();
    await page.locator('#besContent .sel-item[data-id="serrer-fort"]').click();
  });
  await fenetre(page, 'Caps', async () => {
    const parler = page.locator('#capsContent .cap-item', { has: page.getByText('Parler', { exact: true }) });
    await expect(parler).toHaveAttribute('data-status', 'impossible');
    await parler.click();
    const touchee = page.locator('#capsContent .cap-item', { hasText: 'Être touchée' });
    await expect(touchee).toHaveAttribute('data-status', 'difficile');   // reconnue par son identifiant, pas par son texte
    await touchee.click();
  });
  await page.click('#btnDurMUp');
  await enregistrer(page);
  const c = (await journal(page))[0];
  expect(c.besoins.map((b) => b.label || b)).toEqual(["Qu'on m'explique calmement", 'Mon doudou', 'Me serrer fort']);
  expect(c.capacites).toEqual({ impossible: ['Prendre le bus'], difficile: ['Parler'], possible: ['Être touché(e)'], incertain: ['Marcher'] });
  expect(c.capacitesIds.possible).toEqual(['etre-touchee']);
  expect(c.duree).toBe('1h10');
  expect(c.horodatage).toBe(ANCIENNE.horodatage);
  expect(c.etats.map((e) => e.label)).toEqual(ANCIENNE.etats.map((e) => e.label));
  expect(c.declencheurs[0]).toBe(ANCIENNE.declencheurs[0]);
});

test('changer l\'heure change bien la date enregistrée', async ({ page }) => {
  await poser(page, { journalCrises: [ANCIENNE] });
  await page.goto(EDITION);
  await page.fill('#crisisTime', '00:45');
  await enregistrer(page);
  expect((await journal(page))[0].horodatage).toBe('2026-02-09T23:45:00.000Z');
});

test('les listes sont celles de la situation de la crise, avec ses ajouts', async ({ page }) => {
  await poser(page, {
    journalCrises: [ANCIENNE],
    contexte_maison: { besoins: { inclure: true, personnalisees: [{ id: 'custom_1', nom: 'Ma couverture lestée', emoji: '🛏️' }] } },
  });
  await page.goto(EDITION);
  await page.click('#btnOpenBes');
  await expect(page.locator('#besContent')).toContainText('Ma couverture lestée');
});

test('fin de crise à minuit passé : la date proposée est celle du téléphone', async ({ page }) => {
  await poser(page, { criseEnCours: 'true', crisisStartTime: String(Date.parse('2026-02-09T23:30:00Z')) });
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await expect(page.locator('#crisisDate')).toHaveValue('2026-02-10');
  await expect(page.locator('#crisisTime')).toHaveValue('00:30');
});

test('un seul formulaire : le journal n\'en a plus, ses boutons ouvrent la page commune', async ({ page }) => {
  await poser(page, { journalCrises: [ANCIENNE] });
  await page.goto('/journal.html');
  expect(await page.locator('#formModal, #jBesModal, #jEtatsModal, #jCapsModal, #triggersModal').count()).toBe(0);
  await page.locator('.btn-edit-entry').click();
  await expect(page).toHaveURL(/enregistrement-crise\.html\?mode=edition&id=0/);
  await page.goto('/journal.html');
  await page.click('#btnOpenFormModal');
  await expect(page).toHaveURL(/enregistrement-crise\.html\?mode=nouveau&retour=journal/);
});

/* ---------- Décision du 24/12 : « Risque de me faire mal » n'est pas gardé ---------- */

test('« Risque de me faire mal » coché : jamais inscrit dans le journal', async ({ page }) => {
  await poser(page, { criseEnCours: 'true', crisisStartTime: String(Date.now()), currentSecurite: [{ id: 'risque-me-faire-mal', label: 'Risque de me faire mal / de me frapper' }] });
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await page.click('#btnSave');
  await page.waitForURL('**/index.html');
  expect(JSON.stringify(await journal(page))).not.toMatch(/risque/i);
});

/* ---------- Statistiques ---------- */

const JNSP = { label: 'Je ne sais pas ce que je ressens' };
const crise = (h, etats) => ({ horodatage: new Date(Date.now() - h * 3600000).toISOString(), profil: 'maison', intensite: '5', etats });
// Analyse demande au moins 5 crises sur la période.
const peurs = (n) => Array.from({ length: n }, (_, i) => crise(10 + i, [{ label: "J'ai peur" }]));

test('Analyse : la phrase est sous le classement, l\'état n\'est jamais classé', async ({ page }) => {
  await poser(page, { journalCrises: [crise(1, [JNSP]), crise(2, [{ label: 'Surchargé(e)' }, JNSP]), ...peurs(4)] });
  await page.goto('/stats-approfondie.html');
  await expect(page.locator('.ressenti-inconnu')).toHaveText('Dans 2 crises sur 6, tu ne savais pas ce que tu ressentais.');
  await expect(page.locator('.rank-name', { hasText: 'Je ne sais pas' })).toHaveCount(0);
  await expect(page.locator('.rank-name', { hasText: 'Surchargé' })).toHaveCount(1);
  for (const largeur of [360, 411]) {
    await page.setViewportSize({ width: largeur, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('Analyse : singulier, seul état coché de la période, et rien quand il n\'a jamais été coché', async ({ page }) => {
  await poser(page, { journalCrises: [crise(1, [JNSP]), ...[2, 3, 4, 5].map((h) => crise(h, []))] });
  await page.goto('/stats-approfondie.html');
  await expect(page.locator('.ressenti-inconnu')).toHaveText('Dans 1 crise sur 5, tu ne savais pas ce que tu ressentais.');
  await poser(page, { journalCrises: peurs(5) });
  await page.goto('/stats-approfondie.html');
  await expect(page.locator('.rank-name', { hasText: "J'ai peur" })).toHaveCount(1);
  await expect(page.locator('.ressenti-inconnu')).toHaveCount(0);
});

/* ---------- Minuteur ---------- */

const FR = { name: 'français France', lang: 'fr_FR', localService: true };
const CA = { name: 'français Canada', lang: 'fr_CA', localService: true };
for (const [cas, voix, choix, attendu] of [
  ['voix choisie', [FR, CA], 'français Canada|fr-CA', ['fr-CA', 'français Canada']],
  ['rien de choisi', [FR, CA], null, ['fr-FR', null]],
  ['voix choisie absente du téléphone', [FR], 'français Canada|fr-CA', ['fr-FR', null]],
]) {
  test(`Minuteur : ${cas}, pour les annonces et l'alarme`, async ({ page }) => {
    await page.addInitScript((v) => {
      window.__lu = [];
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = ''; this.voice = null; } };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
        getVoices: () => v, cancel() {}, addEventListener() {}, removeEventListener() {}, speak: (u) => window.__lu.push([u.lang, u.voice && u.voice.name]) } });
    }, voix);
    await poser(page, choix ? { voixLecture: choix } : {});
    await page.goto('/timer.html');
    const lu = await page.evaluate(() => {
      sonMode = 'voix'; totalDuration = 9999; timeRemaining = Math.max(...THRESHOLDS); announcedSet.clear(); checkAnnouncements();
      startAlarmVoice(); stopAlarmEffects();
      return window.__lu;
    });
    expect(lu).toEqual([attendu, attendu]);
  });
}
