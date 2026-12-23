import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

// Ajouter ses propres besoins, états et capacités dans les écrans de crise (nora-ajouts.js).
// Rangement repris de la V1 : contexte_<situation>.<type>.personnalisees, identifiants custom_<nombre>.
// Lancement : npx playwright test tests/v2-ajouts.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const CRISE = { profilActuel: 'maison', criseEnCours: 'true', crisisStartTime: String(Date.now() - 600000) };
// Ajouts tels que la V1 les rangeait (données réelles d'avant la bascule).
const ANCIEN_BESOIN = { id: 'custom_1700000000000', emoji: '🎧', nom: 'Mon casque rouge', custom: true };
const ANCIEN_ETAT = { id: 'custom_1700000000001', emoji: '😶', nom: 'Dans le brouillard', custom: true };
const ANCIENNE_CAP = { id: 'custom_1700000000002', emoji: '🎯', nom: 'Taper sur mon téléphone', custom: true };
const PIEGE = '<img src=x onerror="window.__piege=1">Piège';

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { ...CRISE, ...donnees });
}
async function ouvrir(page, url, donnees = {}) {
  await preparer(page, donnees);
  await page.goto(url);
  await expect(page.locator('#btn-ajout')).toBeVisible();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const fenetre = (page) => page.locator('#modale-ajout');

async function ajouter(page, nom, emoji) {
  await page.locator('#btn-ajout').click();
  await expect(fenetre(page)).toBeVisible();
  if (emoji) await page.locator('.ajout-emoji', { hasText: emoji }).click();
  await page.locator('#ajout-nom').fill(nom);
  await page.locator('#ajout-valider').click();
  await expect(fenetre(page)).toBeHidden();
}
function groupeAjoutes(page) { return page.locator('section[aria-labelledby="groupe-ajoutes"]'); }

/* ---------- Ajouter ---------- */

test('Besoins : bouton et fenêtre de la V1, textes validés le 23/12, nom vide refusé, l\'ajout va dans « Ajoutés par moi », coché d\'office', async ({ page }) => {
  await ouvrir(page, '/besoins.html');
  await expect(page.locator('#btn-ajout')).toHaveText('➕ Ajouter un besoin personnalisé');
  await expect(groupeAjoutes(page)).toHaveCount(0);
  await page.locator('#btn-ajout').click();
  await expect(page.locator('#ajout-titre')).toHaveText('Ajouter un besoin');
  await expect(page.locator('#ajout-emoji-libre')).toHaveValue('🤲');
  await expect(page.locator('.ajout-emoji[aria-checked="true"]')).toHaveText('🤲');
  await expect(page.locator('#ajout-supprimer')).toBeHidden();
  await expect(page.locator('label[for="ajout-nom"]')).toHaveText('Nom');
  await expect(page.locator('label[for="ajout-emoji-libre"]')).toHaveText('Ou tape directement :');
  await expect(page.locator('#ajout-valider')).toHaveText('Ajouter');
  await expect(page.locator('#ajout-nom')).toBeFocused();
  await page.locator('#ajout-valider').click();
  await expect(page.locator('#ajout-avert')).toHaveText('⚠️ Entre un nom');
  await expect(fenetre(page)).toBeVisible();
  await page.locator('.ajout-emoji', { hasText: '💪' }).click();
  await page.locator('#ajout-nom').fill('  Ma couverture lestée  ');
  await page.locator('#ajout-valider').click();
  await expect(fenetre(page)).toBeHidden();
  await expect(page.locator('.nora-toast')).toHaveText('✅ Ajouté');
  const ligne = groupeAjoutes(page).locator('.nora-choix-item');
  await expect(ligne).toHaveText(/Ma couverture lestée/);
  await expect(ligne).toBeFocused();
  await expect(ligne).toHaveAttribute('aria-pressed', 'true'); // choisi d'office (Marine, 23/12)
  await expect(page.locator('#compteur')).toHaveText('1 choisi');
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.besoins.personnalisees).toHaveLength(1);
  const p = cfg.besoins.personnalisees[0];
  expect(p).toMatchObject({ emoji: '💪', nom: 'Ma couverture lestée', custom: true });
  expect(p.id).toMatch(/^custom_\d+$/);
  // « visibles » absente = tout visible : on n'y touche pas (sinon tout le reste disparaîtrait).
  expect(cfg.besoins.visibles).toBeUndefined();
  await expect(page.locator('.nora-choix-item')).toHaveCount(34 + 1 + 1);
  expect(await stocke(page, 'currentBesoins')).toEqual([{ id: p.id, label: 'Ma couverture lestée', icon: '💪' }]);
  // Puis s'enlève et se choisit comme les autres.
  await ligne.click();
  await expect(ligne).toHaveAttribute('aria-pressed', 'false');
  expect(await stocke(page, 'currentBesoins')).toEqual([]);
  await ligne.click();
  await expect(ligne).toHaveAttribute('aria-pressed', 'true');
});

test('« visibles » qui filtre : l\'ajout y est mis ; vide jamais réglée : laissée telle quelle', async ({ page }) => {
  await ouvrir(page, '/besoins.html', { contexte_maison: { besoins: { visibles: ['boire', 'manger'] } } });
  await ajouter(page, 'Mon doudou');
  let cfg = await stocke(page, 'contexte_maison');
  const id = cfg.besoins.personnalisees[0].id;
  expect(cfg.besoins.visibles).toEqual(['boire', 'manger', id]);
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveText(/Mon doudou/);

  await ouvrir(page, '/besoins.html', { contexte_maison: { besoins: { visibles: [] } } });
  await ajouter(page, 'Mon doudou');
  cfg = await stocke(page, 'contexte_maison');
  expect(cfg.besoins.visibles).toEqual([]);
  await expect(page.locator('.nora-choix-item')).toHaveCount(34 + 1 + 1);
});

test('États et Capacités : bouton et titre de la V1, ajout choisi comme les autres', async ({ page }) => {
  await ouvrir(page, '/etats.html');
  await expect(page.locator('#btn-ajout')).toHaveText('➕ Ajouter un état personnalisé');
  await page.locator('#btn-ajout').click();
  await expect(page.locator('#ajout-titre')).toHaveText('Ajouter un état');
  await expect(page.locator('#ajout-emoji-libre')).toHaveValue('😶');
  await page.locator('#ajout-nom').fill('Saturée de bruit');
  await page.locator('#ajout-valider').click();
  const ligneEtat = groupeAjoutes(page).locator('.nora-choix-item');
  await expect(ligneEtat).toHaveAttribute('aria-pressed', 'true'); // coché d'office
  const etats = await stocke(page, 'currentEtats');
  expect(etats).toHaveLength(1);
  expect(etats[0]).toMatchObject({ label: 'Saturée de bruit', icon: '😶' });
  expect(etats[0].id).toMatch(/^custom_/);

  await ouvrir(page, '/capacites.html');
  await expect(page.locator('#btn-ajout')).toHaveText('➕ Ajouter une capacité personnalisée');
  await page.locator('#btn-ajout').click();
  await expect(page.locator('#ajout-titre')).toHaveText('Ajouter une capacité');
  await expect(page.locator('#ajout-emoji-libre')).toHaveValue('🎯');
  await page.locator('#ajout-nom').fill('Faire du vélo');
  await page.locator('#ajout-valider').click();
  await expect(fenetre(page)).toBeHidden();
  await expect(groupeAjoutes(page).locator('.cap-nom')).toHaveText('Faire du vélo');
  // Une capacité ajoutée n'a pas de statut d'office (aucun rond choisi à la place de la personne) ; le focus est sur son premier rond.
  await expect(page.locator('[aria-label="Faire du vélo : impossible"]')).toBeFocused();
  await expect(groupeAjoutes(page).locator('.rond[aria-checked="true"]')).toHaveCount(0);
  expect(await stocke(page, 'currentCapacites')).toBeNull();
  await page.locator('[aria-label="Faire du vélo : difficile"]').click();
  expect((await stocke(page, 'currentCapacites')).difficile).toEqual(['Faire du vélo']);
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.capacites.personnalisees[0]).toMatchObject({ emoji: '🎯', nom: 'Faire du vélo', custom: true });
});

test('« Une seule carte » : l\'accueil ouvre Extérieur, l\'ajout va dans Extérieur', async ({ page }) => {
  await ouvrir(page, '/besoins.html', { profilActuel: 'exterieur', uneSeuleCarte: 'true' });
  await ajouter(page, 'Un banc');
  expect((await stocke(page, 'contexte_exterieur')).besoins.personnalisees[0].nom).toBe('Un banc');
  expect(await stocke(page, 'contexte_maison')).toBeNull();
});

/* ---------- Accords : écrit tel quel ---------- */

test('accord masculin : l\'ajout reste écrit tel qu\'il a été tapé, dans l\'écran et sur Ma carte', async ({ page }) => {
  await ouvrir(page, '/etats.html', { profilAccord: 'masculin' });
  await ajouter(page, 'Épuisée');
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/besoins.html');
  await ajouter(page, 'Être seule');
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/ma-carte.html');
  await expect(page.locator('body')).toContainText('Épuisée');
  await expect(page.locator('body')).toContainText('Être seule');
});

/* ---------- Ma carte, QR, journal, statistiques ---------- */

test('Ma carte et QR : un besoin, un état, une capacité ajoutés y figurent', async ({ page }) => {
  await ouvrir(page, '/besoins.html');
  await ajouter(page, 'Mon casque bleu');
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/etats.html');
  await ajouter(page, 'Dans ma bulle');
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/capacites.html');
  await ajouter(page, 'Écrire au stylo');
  await page.locator('[aria-label="Écrire au stylo : impossible"]').click();
  await page.goto('/ma-carte.html');
  const carte = page.locator('body');
  await expect(carte).toContainText('Mon casque bleu');
  await expect(carte).toContainText('Dans ma bulle');
  await expect(carte).toContainText('Écrire au stylo');
  // Le QR est calculé par le même moteur que la carte (nora-carte.js) : mêmes lignes.
  const lignes = await page.evaluate(() => {
    const e = {
      situation: NoraCarte.situationDe('maison', JSON.parse(localStorage.getItem('contexte_maison') || '{}')),
      crise: { besoins: JSON.parse(localStorage.getItem('currentBesoins')), etats: JSON.parse(localStorage.getItem('currentEtats')),
               capacites: JSON.parse(localStorage.getItem('currentCapacites')), securite: [] },
      profil: {}
    };
    return JSON.stringify(NoraCarte.composer(e));
  });
  expect(lignes).toContain('Mon casque bleu');
  expect(lignes).toContain('Dans ma bulle');
  expect(lignes).toContain('Écrire au stylo');
});

test('journal : la fin de crise enregistre l\'ajout, avec son identifiant', async ({ page }) => {
  await ouvrir(page, '/besoins.html');
  await ajouter(page, 'Mon casque bleu');
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await page.locator('#btnSave').click();
  await page.waitForURL((u) => !u.pathname.includes('enregistrement-crise'));
  const journal = await stocke(page, 'journalCrises');
  expect(journal).toHaveLength(1);
  expect(journal[0].besoins).toEqual([expect.objectContaining({ label: 'Mon casque bleu' })]);
  expect(journal[0].besoins[0].id).toMatch(/^custom_/);
  await page.goto('/journal.html');
  await page.getByRole('row', { name: /Maison/ }).click(); // le détail de la crise se déplie
  await expect(page.locator('body')).toContainText('Mon casque bleu');
});

test('statistiques : un besoin ajouté est compté comme les autres', async ({ page }) => {
  const jour = (n) => new Date(Date.now() - n * 86400000).toISOString();
  const crise = (n, besoins) => ({ horodatage: jour(n), profil: 'maison', profilNom: 'Maison', besoins, etats: [], capacites: {}, typeManifestation: 'Meltdown', intensite: '5' });
  const perso = { id: ANCIEN_BESOIN.id, label: ANCIEN_BESOIN.nom, icon: '🎧' };
  await preparer(page, { journalCrises: [crise(1, [perso]), crise(2, [perso, { id: 'boire', label: 'Boire' }]), crise(3, [perso])] });
  await page.goto('/stats.html');
  await expect(page.locator('body')).toContainText(ANCIEN_BESOIN.nom);
});

/* ---------- Modifier, supprimer ---------- */

test('modifier : crayon de 48 px, nom et emoji changés, choix en cours réécrit, journal intact', async ({ page }) => {
  const ancienneCrise = { horodatage: '2026-12-01T10:00:00.000Z', profil: 'maison', besoins: [{ id: ANCIEN_BESOIN.id, label: ANCIEN_BESOIN.nom, icon: '🎧' }], etats: [], capacites: {} };
  await ouvrir(page, '/besoins.html', {
    contexte_maison: { besoins: { personnalisees: [ANCIEN_BESOIN] } },
    currentBesoins: [{ id: ANCIEN_BESOIN.id, label: ANCIEN_BESOIN.nom, icon: '🎧' }],
    journalCrises: [ancienneCrise]
  });
  const crayon = page.getByRole('button', { name: 'Modifier Mon casque rouge' });
  const boite = await crayon.boundingBox();
  expect(boite.width).toBeGreaterThanOrEqual(48);
  expect(boite.height).toBeGreaterThanOrEqual(48);
  await crayon.click();
  await expect(page.locator('#ajout-titre')).toHaveText('Modifier « Mon casque rouge »');
  await expect(page.locator('#ajout-nom')).toHaveValue('Mon casque rouge');
  await expect(page.locator('#ajout-emoji-libre')).toHaveValue('🎧');
  await expect(page.locator('#ajout-valider')).toHaveText('Enregistrer');
  await expect(page.locator('#ajout-supprimer')).toBeVisible();
  await page.locator('#ajout-nom').fill('Mon casque vert');
  await page.locator('#ajout-emoji-libre').fill('🎶');
  await page.locator('#ajout-valider').click();
  await expect(fenetre(page)).toBeHidden();
  const ligne = groupeAjoutes(page).locator('.nora-choix-item');
  await expect(ligne).toHaveText(/Mon casque vert/);
  await expect(ligne).toHaveAttribute('aria-pressed', 'true');
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.besoins.personnalisees).toEqual([{ ...ANCIEN_BESOIN, nom: 'Mon casque vert', emoji: '🎶' }]);
  expect(await stocke(page, 'currentBesoins')).toEqual([{ id: ANCIEN_BESOIN.id, label: 'Mon casque vert', icon: '🎶' }]);
  expect(await stocke(page, 'journalCrises')).toEqual([ancienneCrise]);
});

test('modifier une capacité choisie : le texte enregistré suit le nouveau nom', async ({ page }) => {
  await ouvrir(page, '/capacites.html', {
    contexte_maison: { capacites: { personnalisees: [ANCIENNE_CAP] } },
    currentCapacites: { impossible: [], difficile: [ANCIENNE_CAP.nom], possible: [], incertain: [] }
  });
  await page.getByRole('button', { name: 'Modifier ' + ANCIENNE_CAP.nom }).click();
  await page.locator('#ajout-nom').fill('Taper un SMS');
  await page.locator('#ajout-valider').click();
  await expect(page.locator('[aria-label="Taper un SMS : difficile"]')).toHaveAttribute('aria-checked', 'true');
  expect((await stocke(page, 'currentCapacites')).difficile).toEqual(['Taper un SMS']);
});

test('supprimer : confirmation de la V1, l\'ajout disparaît de la liste et du choix en cours, le journal le garde', async ({ page }) => {
  const ancienneCrise = { horodatage: '2026-12-01T10:00:00.000Z', profil: 'maison', besoins: [], etats: [{ id: ANCIEN_ETAT.id, label: ANCIEN_ETAT.nom }], capacites: {} };
  const autre = { id: 'custom_1700000000009', emoji: '🧠', nom: 'Trop de pensées', custom: true };
  await ouvrir(page, '/etats.html', {
    contexte_maison: { etats: { visibles: ['fatigue', ANCIEN_ETAT.id, autre.id], personnalisees: [ANCIEN_ETAT, autre] } },
    currentEtats: [{ id: ANCIEN_ETAT.id, label: ANCIEN_ETAT.nom }],
    journalCrises: [ancienneCrise]
  });
  await page.getByRole('button', { name: 'Modifier ' + ANCIEN_ETAT.nom }).click();
  await page.locator('#ajout-supprimer').click();
  await expect(page.locator('#noraDialogMsg')).toHaveText('Supprimer cet ajout ?');
  await page.locator('#noraDialog').getByRole('button', { name: 'Annuler' }).click();
  await expect(fenetre(page)).toBeVisible();
  await page.locator('#ajout-supprimer').click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Supprimer' }).click();
  await expect(fenetre(page)).toBeHidden();
  await expect(page.locator('#btn-ajout')).toBeFocused();
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveCount(1);
  await expect(groupeAjoutes(page)).toContainText('Trop de pensées');
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.etats.personnalisees).toEqual([autre]);
  expect(cfg.etats.visibles).toEqual(['fatigue', autre.id]);
  expect(await stocke(page, 'currentEtats')).toEqual([]);
  expect(await stocke(page, 'journalCrises')).toEqual([ancienneCrise]);
});

/* ---------- Anciens ajouts ---------- */

test('anciens ajouts de la V1 : affichés, choisis, intacts quand on en ajoute de nouveaux', async ({ page }) => {
  const ancien = { inclure: true, visibles: ['boire', ANCIEN_BESOIN.id], personnalisees: [ANCIEN_BESOIN], ordre: [] };
  await ouvrir(page, '/besoins.html', {
    contexte_maison: { _userConfigured: true, besoins: ancien, etats: { personnalisees: [ANCIEN_ETAT] } },
    currentBesoins: [{ label: ANCIEN_BESOIN.nom }] // enregistré sans identifiant : retrouvé par son texte
  });
  const vieux = groupeAjoutes(page).locator('.nora-choix-item', { hasText: ANCIEN_BESOIN.nom });
  await expect(vieux).toHaveAttribute('aria-pressed', 'true');
  await ajouter(page, 'Nouveau besoin');
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.besoins.personnalisees[0]).toEqual(ANCIEN_BESOIN);
  expect(cfg.besoins.personnalisees[1].nom).toBe('Nouveau besoin');
  expect(cfg.besoins.personnalisees[1].id).not.toBe(ANCIEN_BESOIN.id);
  expect(cfg.besoins.visibles).toEqual(['boire', ANCIEN_BESOIN.id, cfg.besoins.personnalisees[1].id]);
  expect(cfg.etats).toEqual({ personnalisees: [ANCIEN_ETAT] });
  expect(cfg._userConfigured).toBe(true);
  await expect(vieux).toHaveAttribute('aria-pressed', 'true');
  await expect(groupeAjoutes(page).locator('.nora-choix-item')).toHaveCount(2);
});

/* ---------- Sécurité ---------- */

test('texte piégé : affiché en texte dans l\'écran, la fenêtre, Ma carte et le journal, jamais exécuté', async ({ page }) => {
  await ouvrir(page, '/besoins.html');
  await ajouter(page, PIEGE);
  const ligne = groupeAjoutes(page).locator('.nora-choix-item');
  await expect(ligne.locator('.nora-choix-nom')).toHaveText(PIEGE.slice(0, 50));
  await expect(page.locator('img')).toHaveCount(0);
  await expect(ligne).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Modifier / }).click();
  await expect(page.locator('#ajout-titre')).toHaveText('Modifier « ' + PIEGE.slice(0, 50) + ' »');
  await page.locator('#ajout-emoji-libre').fill('<b>x</b>');
  await page.locator('#ajout-valider').click();
  await expect(ligne.locator('.nora-choix-emoji')).toHaveText('<b>x</b>');
  await page.goto('/ma-carte.html');
  await expect(page.locator('body')).toContainText(PIEGE.slice(0, 50));
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await page.locator('#btnSave').click();
  await page.waitForURL((u) => !u.pathname.includes('enregistrement-crise'));
  await page.goto('/journal.html');
  await page.getByRole('row', { name: /Maison/ }).click(); // le détail de la crise se déplie
  await expect(page.locator('body')).toContainText(PIEGE.slice(0, 50));
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__piege)).toBeUndefined();
});

/* ---------- Sauvegarde et import ---------- */

test('sauvegarde puis import : les ajouts reviennent à l\'identique', async ({ page }) => {
  await ouvrir(page, '/capacites.html', { contexte_maison: { capacites: { personnalisees: [ANCIENNE_CAP] } } });
  await ajouter(page, 'Nouvelle capacité');
  const avant = await page.evaluate(() => localStorage.getItem('contexte_maison'));
  await page.goto('/parametres.html');
  const [download] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => exportData())]);
  const fichier = path.join(os.tmpdir(), 'nora-ajouts-aller-retour.json');
  await download.saveAs(fichier);
  const buffer = fs.readFileSync(fichier);
  fs.unlinkSync(fichier);
  await page.evaluate(() => { localStorage.clear(); });
  await page.goto('/parametres.html');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#cardImport')]);
  await chooser.setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer });
  await page.click('#btnDoImport');
  await expect(page.locator('.nora-toast')).toContainText('importées avec succès', { timeout: 5000 });
  expect(await page.evaluate(() => localStorage.getItem('contexte_maison'))).toBe(avant);
  await page.evaluate(() => localStorage.setItem('profilActuel', 'maison'));
  await page.goto('/capacites.html');
  await expect(groupeAjoutes(page).locator('.cap-nom')).toHaveText([ANCIENNE_CAP.nom, 'Nouvelle capacité']);
});

/* ---------- Mise en page ---------- */

const TAILLES = [{ w: 375, h: 667 }, { w: 360, h: 640 }];
for (const t of TAILLES) {
  for (const zoom of [100, 130]) {
    for (const url of ['/besoins.html', '/etats.html', '/capacites.html']) {
      test(`${url} ${t.w}×${t.h}, texte ${zoom} % : rien ne déborde, cibles de 48 px`, async ({ page }) => {
        await page.setViewportSize({ width: t.w, height: t.h });
        const long = 'Un ajout au nom très long pour voir si ça passe bien';
        await ouvrir(page, url, {
          contexte_maison: { besoins: { personnalisees: [{ ...ANCIEN_BESOIN, nom: long.slice(0, 50) }] },
                             etats: { personnalisees: [{ ...ANCIEN_ETAT, nom: long.slice(0, 50) }] },
                             capacites: { personnalisees: [{ ...ANCIENNE_CAP, nom: long.slice(0, 50) }] } }
        });
        await page.evaluate((z) => { document.documentElement.style.fontSize = z + '%'; window.dispatchEvent(new Event('resize')); }, zoom);
        const deborde = async () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(await deborde()).toBe(false);
        for (const sel of ['#btn-ajout', '.ajout-crayon']) {
          const b = await page.locator(sel).first().boundingBox();
          expect(b.height, sel).toBeGreaterThanOrEqual(48);
          expect(b.width, sel).toBeGreaterThanOrEqual(48);
          expect(b.x + b.width, sel).toBeLessThanOrEqual(t.w);
        }
        await page.locator('.ajout-crayon').first().click();
        await expect(fenetre(page)).toBeVisible();
        expect(await deborde()).toBe(false);
        const boite = await page.locator('.ajout-boite').boundingBox();
        expect(boite.x).toBeGreaterThanOrEqual(0);
        expect(boite.x + boite.width).toBeLessThanOrEqual(t.w);
        for (const sel of ['.ajout-emoji', '#ajout-nom', '#ajout-emoji-libre', '#ajout-valider', '#ajout-supprimer', '.ajout-boite .nora-btn--secondary']) {
          const b = await page.locator(sel).first().boundingBox();
          expect(b.height, sel).toBeGreaterThanOrEqual(48);
          expect(b.x + b.width, sel).toBeLessThanOrEqual(t.w);
        }
        // Aucun mot de bouton coupé en deux (comme « Comprendre » à 360 px) : chaque mot tient sur une seule ligne.
        const coupes = await page.evaluate(() => {
          const res = [];
          document.querySelectorAll('.ajout-boite .nora-btn, #btn-ajout').forEach((b) => {
            const n = b.firstChild; if (!n || n.nodeType !== 3) return;
            const t = n.textContent; let i = 0;
            t.split(' ').forEach((mot) => {
              if (mot) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + mot.length); if (r.getClientRects().length > 1) res.push(mot); }
              i += mot.length + 1;
            });
          });
          return res;
        });
        expect(coupes).toEqual([]);
        // Le dernier bouton de la fenêtre est atteignable (la fenêtre défile si elle est trop haute).
        await page.locator('#ajout-supprimer').scrollIntoViewIfNeeded();
        await expect(page.locator('#ajout-supprimer')).toBeInViewport();
      });
    }
  }
}
