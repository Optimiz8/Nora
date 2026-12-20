import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 16 de la V2 : la bascule (les pages V2 à la place des pages V1).
// Lancement : npx playwright test tests/bascule.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const RACINE = path.resolve('.');
// Anciennes pages V1 sans remplaçante du même nom : de petites pages de renvoi jusqu'au lot 17.
const RENVOIS = {
  'carte.html': 'urgence.html',
  'recap.html': 'ma-carte.html',
  'carte-config.html': 'contextes-liste.html',
  'contexte-commun.html': 'contextes-liste.html',
  'recap-exemple.html': 'contextes-liste.html',
};
// Restes connus, retirés au lot 17 : le parcours page par page de nora-data.js (plus appelé par aucune page).
const RESTES_LOT_17 = { 'nora-data.js': ['recap.html'] };

function sansCommentaires(src) {
  return src.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
}

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); sessionStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
const lire = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle);

/* ---------- Liens ---------- */

test('aucune page ni aucun script n\'a de lien vers une page V1 remplacée ou un nom en -v2', async () => {
  const fichiers = fs.readdirSync(RACINE).filter((f) => /\.(html|js|webmanifest)$/.test(f)
    && f !== 'sw.js' && f !== 'preview-logo.html' && !RENVOIS[f]);
  const vieux = new RegExp('(?<![-\\w])(' + Object.keys(RENVOIS).map((p) => p.replace('.', '\\.')).join('|') + ')', 'g');
  const trouves = [];
  for (const f of fichiers) {
    const src = sansCommentaires(fs.readFileSync(path.join(RACINE, f), 'utf8'));
    for (const m of src.match(vieux) || []) if (!(RESTES_LOT_17[f] || []).includes(m)) trouves.push(f + ' → ' + m);
    for (const m of src.match(/[\w-]+-v2\.html/g) || []) trouves.push(f + ' → ' + m);
  }
  expect(trouves).toEqual([]);
});

test('les pages -v2 n\'existent plus ; sw.js garde les pages de renvoi et ne cite aucun nom en -v2', async () => {
  expect(fs.readdirSync(RACINE).filter((f) => /-v2\.html$/.test(f))).toEqual([]);
  const sw = fs.readFileSync(path.join(RACINE, 'sw.js'), 'utf8');
  expect(sw).not.toMatch(/-v2\.html/);
  for (const p of Object.keys(RENVOIS)) expect(sw).toContain(`'./${p}'`);
});

test('le raccourci « Urgence » du téléphone ouvre urgence.html ; « Phrases prêtes » remplace « Communication »', async () => {
  const m = JSON.parse(fs.readFileSync(path.join(RACINE, 'manifest.webmanifest'), 'utf8'));
  const urls = m.shortcuts.map((s) => s.url);
  expect(urls).toContain('./urgence.html');
  expect(urls).not.toContain('./carte.html');
  expect(m.shortcuts.map((s) => s.name)).toContain('Phrases prêtes');
});

for (const [ancienne, nouvelle] of Object.entries(RENVOIS)) {
  test(`${ancienne} renvoie aussitôt vers ${nouvelle}, sans rien écrire`, async ({ page }) => {
    await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true', userPrenom: 'Alice' });
    const avant = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort()));
    await page.goto('/' + ancienne);
    await page.waitForURL((u) => u.pathname.replace(/\.html$/, '') === '/' + nouvelle.replace(/\.html$/, ''));
    expect(await lire(page, 'userPrenom')).toBe('Alice');
    expect(JSON.parse(avant)).toEqual(expect.arrayContaining(['userPrenom']));
  });
}

/* ---------- Format 3 ---------- */

test('une personne qui avait la V1 (format 2, Mode simplifié) : format 3, situations dans l\'ordre, une seule carte', async ({ page }) => {
  await preparer(page, {
    noraFormatVersion: '2', onboardingDone: 'true', userPrenom: 'Alice',
    contextes: [{ id: 'maison', emoji: '🏠', nom: 'Maison', default: true }, { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
      { id: 'travail', emoji: '💼', nom: 'Travail', default: true }, { id: 'secours', emoji: '🚑', nom: 'Secours', default: true },
      { id: 'custom_17', emoji: '🚆', nom: 'Train', default: false }],
    contexte_messageUnique: 'true',
    contexte_commun: { besoins: { inclure: true, visibles: ['boire'], personnalisees: [] } },
    journalCrises: [{ horodatage: '2026-12-01T10:00:00.000Z', profil: 'commun', besoins: [{ label: 'Boire', id: 'boire' }] }],
  });
  await page.goto('/index.html');
  expect(await lire(page, 'noraFormatVersion')).toBe('3');
  expect(JSON.parse(await lire(page, 'contextes')).map((c) => c.id)).toEqual(['exterieur', 'travail', 'secours', 'maison', 'custom_17']);
  await expect(page.locator('#btn-seule')).toBeVisible();
  expect(JSON.parse(await lire(page, 'journalCrises'))).toHaveLength(1);
  expect(await lire(page, 'situationsAvantMigration3')).not.toBeNull();
});

/* ---------- Message de passage à la V2 ---------- */

const AVANT_V2 = {
  noraFormatVersion: '2', onboardingDone: 'true',
  contexte_travail: { medical: { inclure: false } },
  carteConsignes: 'Parlez doucement', carteShowConsignes: 'false',
};

test('message de passage : montré une fois sur l\'accueil, seulement les phrases utiles, puis effacé', async ({ page }) => {
  await preparer(page, AVANT_V2);
  await page.goto('/index.html');
  const msg = page.locator('#noraDialogMsg');
  await expect(msg).toBeVisible();
  await expect(msg).toContainText('Nora a changé.');
  await expect(msg).toContainText('Tes infos médicales étaient cachées dans : Travail. Elles sont maintenant sur ta carte, repliées : il faut toucher pour les lire.');
  await expect(msg).toContainText('Tes consignes étaient masquées : elles sont maintenant sur la carte de chaque situation.');
  await expect(msg).toContainText('Tu peux tout changer dans Paramètres → Mes situations.');
  await expect(msg).not.toContainText('À propos de moi');
  await page.click('#noraDialog .nora-btn--primary');
  expect(await lire(page, 'signalementBasculeV2')).toBeNull();
  await page.reload();
  await page.waitForTimeout(400);
  await expect(page.locator('#noraDialog.visible')).toHaveCount(0);
});

test('message de passage : jamais pendant une crise (il attend la fin)', async ({ page }) => {
  await preparer(page, { ...AVANT_V2, criseEnCours: 'true', crisisStartTime: String(Date.now()) });
  await page.goto('/index.html');
  await page.waitForTimeout(400);
  await expect(page.locator('#noraDialog.visible')).toHaveCount(0);
  expect(await lire(page, 'signalementBasculeV2')).not.toBeNull();
});

/* ---------- « Risque de me faire mal » ---------- */

const SECU = [{ id: 'risque-me-faire-mal', label: 'Risque de me faire mal / de me frapper' }];

test('« Risque de me faire mal » est effacé à la fin d\'une crise (« C\'est passé » → Non)', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true', criseEnCours: 'true', crisisStartTime: String(Date.now()), currentSecurite: SECU });
  await page.goto('/index.html');
  await page.click('#btn-passe');
  await page.click('#btn-enregistrer-non');
  expect(await lire(page, 'currentSecurite')).toBeNull();
});

test('« Risque de me faire mal » resté d\'avant n\'apparaît pas au début d\'une nouvelle crise', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true', currentSecurite: SECU });
  await page.goto('/index.html');
  await page.locator('#situations button').first().click();
  await page.waitForURL(/ma-carte/);
  expect(await lire(page, 'currentSecurite')).toBeNull();
});

test('« Risque de me faire mal » est effacé quand la crise est enregistrée dans le journal', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true', criseEnCours: 'true', crisisStartTime: String(Date.now()), profilActuel: 'exterieur', currentSecurite: SECU });
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await page.evaluate(() => cleanupCrisisData());
  expect(await lire(page, 'currentSecurite')).toBeNull();
});

/* ---------- Paramètres ---------- */

test('Paramètres : Mon profil, Mes situations, « Une seule carte », Phrases prêtes, Tutoriel ; plus de carte d\'urgence ni de partage', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true' });
  await page.goto('/parametres.html');
  const texte = await page.locator('main').innerText();
  for (const t of ['Mon profil', 'Mes situations', 'Une seule carte pour toutes les situations', 'Phrases prêtes', 'Tutoriel']) expect(texte).toContain(t);
  for (const t of ['carte d\'urgence numérique', 'Cartes de communication', 'Ajouter ma position', 'Paramètres des contextes']) expect(texte).not.toContain(t);
  expect(await page.locator('[data-page="carte-config.html"]').count()).toBe(0);
  const carte = page.locator('#cardUneSeule');
  await expect(carte).toHaveAttribute('aria-checked', 'false');
  await carte.click();
  await expect(carte).toHaveAttribute('aria-checked', 'true');
  expect(await lire(page, 'uneSeuleCarte')).toBe('true');
  await page.goto('/index.html');
  await expect(page.locator('#btn-seule')).toBeVisible();
  await page.goto('/parametres.html');
  await page.locator('#cardUneSeule').press('Enter');
  expect(await lire(page, 'uneSeuleCarte')).toBe('false');
  await page.goto('/index.html');
  await expect(page.locator('#btn-seule')).toBeHidden();
  await expect(page.locator('#situations button')).toHaveCount(4);
});

/* ---------- Journal : garde-fou ---------- */

test('journal : valider la fenêtre des besoins, des états ou des capacités garde les choix absents des anciennes listes', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true' });
  await page.goto('/journal.html');
  const r = await page.evaluate(() => {
    jFormBes = [{ id: 'serrer-fort', label: 'Qu\'on me serre fort' }, { label: 'Boire', icon: '💧', id: 'boire' }];
    openJBesModal(); validerJBes();
    jFormEtats = [{ id: 'ressenti-inconnu', label: 'Je ne sais pas ce que je ressens' }];
    openJEtatsModal(); validerJEtats();
    jFormCaps = { impossible: ['Supporter le bruit'], difficile: [], possible: [], incertain: [] };
    openJCapsModal(); validerJCaps();
    return { b: jFormBes.map((x) => x.label), e: jFormEtats.map((x) => x.label), c: jFormCaps.impossible };
  });
  expect(r.b).toContain('Qu\'on me serre fort');
  expect(r.b).toContain('Boire');
  expect(r.e).toContain('Je ne sais pas ce que je ressens');
  expect(r.c).toContain('Supporter le bruit');
});

test('saisie d\'une crise : même garde-fou pour les besoins, les états et les capacités', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true' });
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=journal');
  const r = await page.evaluate(() => {
    formBes = [{ id: 'serrer-fort', label: 'Qu\'on me serre fort' }];
    openBesModal(); validateBes();
    formEtats = [{ id: 'ressenti-inconnu', label: 'Je ne sais pas ce que je ressens' }];
    openEtatsModal(); validateEtats();
    formCaps = { impossible: ['Supporter le bruit'], difficile: [], possible: [], incertain: [] };
    openCapsModal(); validateCaps();
    return { b: formBes.map((x) => x.label), e: formEtats.map((x) => x.label), c: formCaps.impossible };
  });
  // Depuis les essais V2 (20/12), la fenêtre montre les listes V2 : un choix reconnu par son identifiant reprend le mot V2.
  expect(r.b).toEqual(['Me serrer fort']);
  expect(r.e).toEqual(['Je ne sais pas ce que je ressens']);
  expect(r.c).toEqual(['Supporter le bruit']);
});

/* ---------- Sauvegarde de la V1 ---------- */

test('une sauvegarde faite avec la V1 (format 2) se restaure après la bascule et passe au format V2', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true' });
  await page.goto('/parametres.html');
  const fichier = {
    app: 'nora', type: 'sauvegarde', formatVersion: 2, dateExport: new Date().toISOString(),
    stockage: {
      userPrenom: 'Léa', onboardingDone: 'true',
      contextes: JSON.stringify([{ id: 'maison', emoji: '🏠', nom: 'Maison', default: true }, { id: 'custom_17', emoji: '🚆', nom: 'Train', default: false }]),
      contexte_maison: JSON.stringify({ besoins: { inclure: true, visibles: ['boire'], personnalisees: [] }, medical: { inclure: false } }),
      journalCrises: JSON.stringify([{ horodatage: '2026-12-01T10:00:00.000Z', profil: 'maison', besoins: [{ label: 'Boire', id: 'boire' }] }]),
    },
  };
  const choix = page.waitForEvent('filechooser');
  await page.click('#cardImport');
  await (await choix).setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fichier)) });
  await page.locator('#importModal.visible').waitFor();
  await page.click('#btnDoImport');
  await expect(page.locator('.nora-toast')).toContainText('importées', { timeout: 5000 });
  expect(await lire(page, 'userPrenom')).toBe('Léa');
  expect(JSON.parse(await lire(page, 'contextes')).map((c) => c.id)).toEqual(['exterieur', 'travail', 'secours', 'maison', 'custom_17']);
  const maison = JSON.parse(await lire(page, 'contexte_maison'));
  expect(maison.carte.medical).toBe('replie');
  expect(maison.besoins.visibles).toContain('serrer-fort');
  expect(JSON.parse(await lire(page, 'journalCrises'))).toHaveLength(1);
});

/* ---------- Phrase qui signale « Une seule carte » (décision du 12/12, texte validé le 20/12) ---------- */

const PHRASE_UNE_SEULE = 'Tu préfères une seule carte pour toutes les situations ? Tu peux l\'activer dans Paramètres.';

test('Mes situations : la phrase « Une seule carte » est affichée, lue par les lecteurs d\'écran, et masquée si l\'option est déjà active', async ({ page }) => {
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true' });
  await page.goto('/contextes-liste.html');
  const p = page.locator('#une-seule-carte');
  await expect(p).toBeVisible();
  await expect(p).toHaveText(PHRASE_UNE_SEULE);
  // Dans l'arbre d'accessibilité, comme texte simple (pas aria-hidden)
  await expect(page.getByText(PHRASE_UNE_SEULE, { exact: true })).toBeVisible();
  expect(await p.evaluate((e) => !!e.closest('[aria-hidden="true"]'))).toBe(false);
  await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true', uneSeuleCarte: 'true' });
  await page.goto('/contextes-liste.html');
  await expect(p).toBeHidden();
});

for (const [w, h] of [[375, 667], [360, 640]]) {
  for (const taille of ['100%', '130%']) {
    test(`Mes situations avec la phrase : aucun débordement latéral à ${w}×${h}, texte à ${taille}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await preparer(page, { noraFormatVersion: '3', onboardingDone: 'true' });
      await page.goto('/contextes-liste.html');
      await page.addStyleTag({ content: `html { font-size: ${taille} !important; }` });
      await expect(page.locator('#une-seule-carte')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      const b = await page.locator('#une-seule-carte').boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(w);
    });
  }
}
