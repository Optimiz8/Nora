import { test, expect } from '@playwright/test';

// Rappel doux de sauvegarde (accueil) et envoi de la sauvegarde hors du téléphone (Paramètres).
const JOUR = 86400000;
const ilYa = jours => new Date(Date.now() - jours * JOUR).toISOString();
const crise = jours => ({ horodatage: ilYa(jours), profil: 'maison', intensite: 5 });

async function preparer(page, donnees) {
  await page.goto('/lire.html');
  await page.evaluate(d => {
    localStorage.clear();
    localStorage.setItem('onboardingDone', 'true');
    localStorage.setItem('carteConfigured', 'true');
    Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
  }, donnees);
}

const bandeau = page => page.locator('#rappelSauvegarde');

test.describe('Rappel de sauvegarde', () => {
  test('caché si la dernière sauvegarde est récente', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(3) });
    await page.goto('/index.html');
    await expect(bandeau(page)).toBeHidden();
  });

  test('affiché après 14 jours, avec le nombre de jours', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(16) });
    await page.goto('/index.html');
    await expect(bandeau(page)).toBeVisible();
    await expect(page.locator('#rappelSauvegardeTexte')).toHaveText('💾 Ta dernière sauvegarde date de 16 jours. Tu veux en faire une ?');
  });

  test('affiché après 3 crises depuis la dernière sauvegarde', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(1), journalCrises: [crise(0.5), crise(0.4), crise(0.3), crise(5)] });
    await page.goto('/index.html');
    await expect(page.locator('#rappelSauvegardeTexte')).toHaveText('💾 Ta dernière sauvegarde date d\'hier. Tu veux en faire une ?');
  });

  test('2 crises seulement : pas de rappel', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(2), journalCrises: [crise(1), crise(0.5), crise(10)] });
    await page.goto('/index.html');
    await expect(bandeau(page)).toBeHidden();
  });

  test('jamais de sauvegarde : le délai part de la première ouverture', async ({ page }) => {
    await preparer(page, {});
    await page.goto('/index.html');
    await expect(bandeau(page)).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('rappelSauvegardeDepart'))).toBeTruthy();
    await page.evaluate(d => localStorage.setItem('rappelSauvegardeDepart', d), ilYa(15));
    await page.reload();
    await expect(page.locator('#rappelSauvegardeTexte')).toHaveText('💾 Tu n\'as pas encore fait de sauvegarde. Tu veux en faire une ?');
  });

  test('jamais pendant une crise, ni pendant la configuration, ni s\'il est coupé', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(30), criseEnCours: 'true' });
    await page.goto('/index.html');
    await expect(bandeau(page)).toBeHidden();
    await preparer(page, { lastExportDate: ilYa(30), carteConfigured: 'false' });
    await page.evaluate(() => localStorage.removeItem('carteConfigured'));
    await page.goto('/index.html');
    await expect(page.locator('#setupBanner')).toBeVisible();
    await expect(bandeau(page)).toBeHidden();
    await preparer(page, { lastExportDate: ilYa(30), rappelSauvegarde: 'false' });
    await page.goto('/index.html');
    await expect(bandeau(page)).toBeHidden();
  });

  test('« Plus tard » le masque 3 jours', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(20) });
    await page.goto('/index.html');
    await page.click('#btnRappelPlusTard');
    await expect(bandeau(page)).toBeHidden();
    const date = await page.evaluate(() => localStorage.getItem('rappelSauvegardePlusTard'));
    expect(Math.round((Date.parse(date) - Date.now()) / JOUR)).toBe(3);
    await page.reload();
    await expect(bandeau(page)).toBeHidden();
  });

  test('« Sauvegarder » ouvre la fenêtre de sauvegarde, et sauvegarder efface « Plus tard »', async ({ page }) => {
    await preparer(page, { lastExportDate: ilYa(20), rappelSauvegardePlusTard: ilYa(1) });
    await page.goto('/index.html');
    await page.click('#btnRappelSauvegarder');
    await page.waitForURL(/parametres/);
    await expect(page.locator('#exportModal')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('');
    await Promise.all([page.waitForEvent('download'), page.click('#btnDoExport')]);
    const etat = await page.evaluate(() => ({ d: localStorage.getItem('lastExportDate'), p: localStorage.getItem('rappelSauvegardePlusTard') }));
    expect(Date.now() - Date.parse(etat.d)).toBeLessThan(60000);
    expect(etat.p).toBeNull();
  });

  test('l\'interrupteur des Paramètres coupe et rallume le rappel', async ({ page }) => {
    await preparer(page, {});
    await page.goto('/parametres.html');
    await expect(page.locator('#rappelToggle')).toHaveClass(/active/);
    await page.click('#cardRappel');
    expect(await page.evaluate(() => localStorage.getItem('rappelSauvegarde'))).toBe('false');
    await expect(page.locator('#rappelToggle')).not.toHaveClass(/active/);
    await page.click('#cardRappel');
    expect(await page.evaluate(() => localStorage.getItem('rappelSauvegarde'))).toBe('true');
  });
});

test.describe('Envoi hors du téléphone', () => {
  test('sans menu de partage : seulement « Télécharger »', async ({ page }) => {
    await page.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
    await preparer(page, {});
    await page.goto('/parametres.html');
    await page.click('#cardExport');
    await expect(page.locator('#btnShareExport')).toBeHidden();
    await expect(page.locator('#btnDoExport')).toBeVisible();
  });

  test('avec menu de partage : « Envoyer » part avec le fichier complet', async ({ page }) => {
    await page.addInitScript(() => {
      window.__partage = null;
      Navigator.prototype.canShare = function (d) { return !!(d && d.files && d.files[0] && d.files[0].name.endsWith('.txt')); };
      Navigator.prototype.share = async function (d) { window.__partage = { nom: d.files[0].name, texte: await d.files[0].text() }; };
    });
    await preparer(page, { userPrenom: 'Léa', 'mixer_nuit d\'été': '25' });
    await page.goto('/parametres.html');
    await page.click('#cardExport');
    await expect(page.locator('#btnShareExport')).toBeVisible();
    await page.click('#btnShareExport');
    await expect(page.locator('.nora-toast')).toContainText('Sauvegarde envoyée');
    const envoi = await page.evaluate(() => window.__partage);
    expect(envoi.nom).toMatch(/^nora-sauvegarde-\d{4}-\d\d-\d\d\.txt$/);
    const fichier = JSON.parse(envoi.texte);
    expect(fichier.app).toBe('nora');
    expect(fichier.stockage.userPrenom).toBe('Léa');
    expect(fichier.stockage['mixer_nuit d\'été']).toBe('25');
    expect(await page.evaluate(() => localStorage.getItem('lastExportDate'))).toBeTruthy();
  });

  test('partage annulé : rien n\'est noté ni téléchargé', async ({ page }) => {
    await page.addInitScript(() => {
      Navigator.prototype.canShare = () => true;
      Navigator.prototype.share = async () => { const e = new Error('annulé'); e.name = 'AbortError'; throw e; };
    });
    await preparer(page, {});
    await page.goto('/parametres.html');
    let telechargement = false;
    page.on('download', () => { telechargement = true; });
    await page.click('#cardExport');
    await page.click('#btnShareExport');
    await page.waitForTimeout(500);
    expect(telechargement).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem('lastExportDate'))).toBeNull();
  });

  test('l\'import accepte un fichier .txt', async ({ page }) => {
    await preparer(page, { userPrenom: 'Avant' });
    await page.goto('/parametres.html');
    const choix = page.waitForEvent('filechooser');
    await page.click('#cardImport');
    const chooser = await choix;
    await chooser.setFiles({ name: 'nora-sauvegarde.txt', mimeType: 'text/plain', buffer: Buffer.from(JSON.stringify({ app: 'nora', formatVersion: 1, stockage: { userPrenom: 'Après', onboardingDone: 'true' } })) });
    await expect(page.locator('#importModal')).toBeVisible();
    await page.click('#btnDoImport');
    await expect(page.locator('.nora-toast')).toContainText('importées');
    expect(await page.evaluate(() => localStorage.getItem('userPrenom'))).toBe('Après');
  });
});

// Le serveur de test renvoie /index.html vers / : sans service worker, la redirection est suivie normalement.
test.describe('Restauration', () => {
  test.use({ serviceWorkers: 'block' });

  test('après une restauration depuis le tutoriel, pas de rappel « pas encore de sauvegarde »', async ({ page }) => {
    await page.goto('/lire.html');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/tutoriel.html');
    const choix = page.waitForEvent('filechooser');
    await page.click('[data-action="restaurerSauvegarde"]');
    const vieilles = [crise(40), crise(35), crise(30), crise(25)];
    await (await choix).setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'nora', formatVersion: 1, dateExport: ilYa(20), stockage: { userPrenom: 'Léa', carteConfigured: 'true', journalCrises: JSON.stringify(vieilles), carteConsignes: 'Pouls < 60 ou > 120 : appeler le 15' } })) });
    await expect(page.locator('#noraDialog')).toBeVisible();
    await page.click('#noraDialog .nora-btn--primary');
    await page.waitForSelector('#rappelSauvegarde', { state: 'attached', timeout: 8000 });
    await page.waitForTimeout(300);
    await expect(bandeau(page)).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('carteConsignes'))).toBe('Pouls < 60 ou > 120 : appeler le 15');
  });

  test('une donnée abîmée et un lien en http:// sont mis de côté, le reste est restauré (Paramètres)', async ({ page }) => {
    await preparer(page, { userPrenom: 'Avant', lienPlaylist: 'https://example.org/avant' });
    await page.goto('/parametres.html');
    const choix = page.waitForEvent('filechooser');
    await page.click('#cardImport');
    await (await choix).setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'nora', formatVersion: 1, stockage: { userPrenom: 'Après', onboardingDone: 'true', playlistName: 'Calme', lienPlaylist: 'http://exemple.fr/liste', journalCrises: '{abîmé', contactsUrgence: JSON.stringify([{ nom: 'Ana', telephone: '06' }]) } })) });
    await page.locator('#importModal.visible').waitFor();
    await page.click('#btnDoImport');
    const msg = page.locator('#noraDialogMsg');
    await expect(msg).toContainText('Ta sauvegarde est restaurée, sauf');
    await expect(msg).toContainText('Le lien de ta playlist n\'a pas pu être repris (il doit commencer par https://).');
    await expect(msg).toContainText('Ton journal des crises n\'a pas pu être repris.');
    await expect(msg).not.toContainText('journalCrises');
    const etat = await page.evaluate(() => ({ p: localStorage.getItem('userPrenom'), n: localStorage.getItem('playlistName'), l: localStorage.getItem('lienPlaylist'), j: localStorage.getItem('journalCrises'), c: localStorage.getItem('contactsUrgence') }));
    expect(etat).toEqual({ p: 'Après', n: 'Calme', l: null, j: null, c: JSON.stringify([{ nom: 'Ana', telephone: '06' }]) });
    await page.click('#noraDialog .nora-btn--primary');
    await page.waitForLoadState('load');
    await expect(page.locator('#noraDialog.visible')).toHaveCount(0);
  });

  test('donnée mise de côté depuis le tutoriel : message, puis accueil', async ({ page }) => {
    await page.goto('/lire.html');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/tutoriel.html');
    const choix = page.waitForEvent('filechooser');
    await page.click('[data-action="restaurerSauvegarde"]');
    await (await choix).setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'nora', formatVersion: 1, stockage: { userPrenom: 'Léa', carteConfigured: 'true', lienPlaylist: 'http://exemple.fr/liste' } })) });
    await page.click('#noraDialog .nora-btn--primary');
    await expect(page.locator('#noraDialogMsg')).toContainText('Le lien de ta playlist n\'a pas pu être repris');
    expect(await page.evaluate(() => localStorage.getItem('userPrenom'))).toBe('Léa');
    await page.click('#noraDialog .nora-btn--primary');
    await page.waitForSelector('#rappelSauvegarde', { state: 'attached', timeout: 8000 });
  });
});
