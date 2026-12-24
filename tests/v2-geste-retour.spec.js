import { test, expect } from '@playwright/test';
import donnees from './socle/donnees-exemple.js';

// Lot A (v2.30) : le geste retour du téléphone ferme la fenêtre ouverte au lieu de quitter la page,
// et demande avant de perdre une saisie. Solution commune dans nora-ui.js (garderRetour, protegerSaisie).
// Lancement : npx playwright test tests/v2-geste-retour.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 740 } });

const BASE = {
  profilActuel: 'maison', carteQuestionAutisteFaite: 'true', userPrenom: 'Camille', onboardingDone: 'true', profilAccordDemande: 'true',
  contactsUrgence: [{ id: 'c1', nom: 'Ana', lien: 'sœur', telephone: '0600000001', remarque: '' }], journalCrises: JSON.parse(donnees.DONNEES.journalCrises).map((c) => ({ ...c, horodatage: new Date(Date.now() - 86400000).toISOString() })),
};
let erreurs;
test.beforeEach(({ page }) => { erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message)); });
test.afterEach(() => { expect(erreurs, 'aucune erreur JavaScript').toEqual([]); });

// On arrive toujours depuis la page « Conseils » : la quitter ou non se voit.
async function ouvrir(page, url, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { ...BASE, ...donnees });
  await page.goto('/conseils.html');
  await page.goto(url);
}
const geste = async (page) => { await page.evaluate(() => { history.back(); }); await page.waitForTimeout(250); };
const nom = (page) => new URL(page.url()).pathname.split('/').pop().replace('.html', '');
const question = (page) => page.locator('#noraDialog');
const QUESTION = "Fermer sans enregistrer ? Ce que tu viens d'écrire sera perdu.";

// [page, comment ouvrir, fenêtre, bouton qui ferme]
const FENETRES = [
  ['cartes-com-config', '#btnAddCard', '#modalBackdrop', '#btnModalCancel'],
  ['cartes-communication', '#btnAddCard', '#modalBackdrop', '#btnModalCancel'],
  ['cartes-communication', '.com-card', '#fullscreenOverlay', '#btnCloseOverlay'],
  ['contacts-urgence', '#btnAddContact', '#contactModal', '#btnModalCancel'],
  ['contacts-urgence', '.btn-edit-contact', '#contactModal', '#btnModalCancel'],
  ['contacts-urgence', '.btn-delete-contact', '#noraDialog', '#noraDialog .nora-btn--secondary'],
  ['contextes-liste', '#btn-ajouter', '#modale-nom', '#fen-annuler'],
  ['contexte-detail?id=maison', '#btn-conseils', '#modale-conseils', '#conseils-fermer'],
  ['playlist', '#btnAdd', '#formSection', '#btnCancel'],
  ['sons', '.card', '#playerModal', '#closePlayer'],
  ['sons', '#openMixer', '#mixerModal', '#closeMixer'],
  ['stats', '#filterBtn', '#filterPanel', '#btnApplyFilters'],
  ['stats', '#btnExport', '#exportModal', '#btnCloseExportModal'],
  ['stats-approfondie', '#filterBtn', '#filterPanel', '#btnApplyFilters'],
  ['stats-approfondie', '#btnShare', '#exportModal', '#btnCloseExportModal'],
  ['timer', '#btnStyle', '#styleSheet', '#btnCloseStyleSheet'],
  ['timer', '#timeDisplay1', '#durationSheet', '#btnCloseDurationSheet'],
  ['coherence', '#btnInfoModal', '#infoModal', '#btnCloseInfoModalBtn'],
  ['besoins', '.ajout-bouton', '.nora-modal.visible', '.nora-modal.visible .nora-btn--secondary'],
  ['parametres', '#cardExport', '#exportModal', '#btnCloseExportModal'],
  ['parametres', '#btnConfirmReset', '#resetModal', '#btnCloseResetModal'],
  ['journal', '#journalTableBody .date-cell', '#detailModal', '#btnCloseDetailModalFooter'],
  ['journal', '#journalTableBody .btn-delete-entry', '#deleteModal', '#btnCancelDelete'],
  ['journal', '#btnShowExportOptions', '#exportModal', '#btnCloseExportModal'],
  ['ma-carte?s=maison', '#btn-fermer', '.nora-modal.visible', null],
  ['index', '#btn-apaiser', '#modale-apaiser', '#apaiser-fermer'],
];
const montree = async (page, sel) => page.evaluate((s) => {
  const e = document.querySelector(s);
  return !!e && (s === '#formSection' ? e.style.display === 'block' : s.includes('.visible') || e.classList.contains('visible') || e.classList.contains('active'));
}, sel);

for (const [url, declencheur, fenetre, fermer] of FENETRES) {
  test(`${url} ${declencheur} : le geste retour ferme la fenêtre, le suivant quitte la page`, async ({ page }) => {
    await ouvrir(page, '/' + url);
    const ici = nom(page);
    const bouton = page.locator(declencheur).first();
    await bouton.click();
    await expect.poll(() => montree(page, fenetre)).toBe(true);
    await geste(page);
    expect(await montree(page, fenetre), 'fenêtre fermée').toBe(false);
    expect(nom(page), 'on reste sur la page').toBe(ici);
    // Fermée par son bouton, puis rouverte : un seul geste suffit toujours pour la fermer, un autre pour partir.
    if (fermer) {
      await bouton.click();
      await expect.poll(() => montree(page, fenetre)).toBe(true);
      await page.waitForTimeout(400);
      await page.locator(fermer).first().click();
      await expect.poll(() => montree(page, fenetre)).toBe(false);
    }
    await geste(page);
    await expect.poll(() => nom(page)).toBe('conseils');
  });
}

const SAISIES = [
  ['cartes-com-config', '#btnAddCard', '#textInput', '#modalBackdrop'],
  ['cartes-communication', '#btnAddCard', '#textInput', '#modalBackdrop'],
  ['contacts-urgence', '#btnAddContact', '#inputNom', '#contactModal'],
  ['contextes-liste', '#btn-ajouter', '#fen-nom', '#modale-nom'],
  ['playlist', '#btnAdd', '#playlistName', '#formSection'],
];
for (const [url, declencheur, champ, fenetre] of SAISIES) {
  test(`${url} : texte tapé, le geste demande d'abord ; « Continuer à écrire » garde tout`, async ({ page }) => {
    await ouvrir(page, `/${url}.html`);
    await page.locator(declencheur).first().click();
    await page.locator(champ).fill('Mon texte');
    await geste(page);
    await expect(question(page)).toHaveClass(/visible/);
    await expect(question(page).locator('p')).toHaveText(QUESTION);
    await expect(page.getByRole('button', { name: 'Continuer à écrire' })).toBeFocused();
    // Un geste sur la question = continuer à écrire.
    await geste(page);
    await expect(question(page)).not.toHaveClass(/visible/);
    await expect(page.locator(champ)).toHaveValue('Mon texte');
    await geste(page);
    await page.getByRole('button', { name: 'Continuer à écrire' }).click();
    await expect(page.locator(champ)).toHaveValue('Mon texte');
    expect(await montree(page, fenetre)).toBe(true);
    await geste(page);
    await page.getByRole('button', { name: 'Fermer sans enregistrer' }).click();
    expect(await montree(page, fenetre)).toBe(false);
    expect(nom(page)).toBe(url);
    await geste(page);
    await expect.poll(() => nom(page)).toBe('conseils');
  });
}

test('question : « Continuer à écrire » en pêche au-dessus ; les autres confirmations gardent leurs couleurs ensuite', async ({ page }) => {
  await ouvrir(page, '/contacts-urgence.html');
  await page.locator('#btnAddContact').click();
  await page.locator('#inputNom').fill('Léo');
  await geste(page);
  const garder = page.getByRole('button', { name: 'Continuer à écrire' }), fermer = page.getByRole('button', { name: 'Fermer sans enregistrer' });
  await expect(garder).toHaveClass(/nora-btn--primary/);
  expect((await garder.boundingBox()).y).toBeLessThan((await fermer.boundingBox()).y);
  expect((await garder.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await fermer.click();
  await page.evaluate(() => { NoraUI.confirm('Test ?', {}); });
  await expect(page.getByRole('button', { name: 'Annuler' }).last()).toHaveClass(/nora-btn--secondary/);
  await expect(page.getByRole('button', { name: 'Confirmer' })).toHaveClass(/nora-btn--primary/);
});

test('infos médicales : le geste et le bouton Retour demandent si quelque chose est écrit ; enregistré, on part', async ({ page }) => {
  await ouvrir(page, '/infos-medicales.html');
  await page.locator('#allergiesMedic').fill('Pénicilline');
  await geste(page);
  await expect(question(page).locator('p')).toHaveText(QUESTION);
  await page.getByRole('button', { name: 'Continuer à écrire' }).click();
  await expect(page.locator('#allergiesMedic')).toHaveValue('Pénicilline');
  await page.locator('#btnBack').click();
  await expect(question(page)).toHaveClass(/visible/);
  await page.getByRole('button', { name: 'Annuler' }).click();
  expect(nom(page)).toBe('infos-medicales');
  await page.locator('#btnSave').click();
  await geste(page);
  await expect.poll(() => nom(page)).toBe('conseils');
});

test('infos médicales : « Fermer sans enregistrer » quitte vraiment la page', async ({ page }) => {
  await ouvrir(page, '/infos-medicales.html');
  await page.locator('#allergiesMedic').fill('Pénicilline');
  await geste(page);
  await page.getByRole('button', { name: 'Fermer sans enregistrer' }).click();
  await expect.poll(() => nom(page)).toBe('conseils');
});

test('Comment m\'aider : pendant la modification, le geste revient à la lecture et demande si un texte a changé', async ({ page }) => {
  await ouvrir(page, '/comment-m-aider.html');
  await page.locator('#btn-modifier').click();
  await geste(page);
  await expect(page.locator('#btn-modifier')).toBeVisible();
  expect(nom(page)).toBe('comment-m-aider');
  await page.locator('#btn-modifier').click();
  await page.locator('textarea').first().fill('Mon conseil');
  await geste(page);
  await page.getByRole('button', { name: 'Rester' }).click();
  await expect(page.locator('textarea').first()).toHaveValue('Mon conseil');
});

test('enregistrer une crise : le geste pose la question de la page, sous-fenêtres comprises', async ({ page }) => {
  await ouvrir(page, '/enregistrement-crise?mode=nouveau&retour=index');
  await page.locator('#btnOpenTriggers').click();
  await geste(page);
  await expect(page.locator('#triggersModal')).not.toHaveClass(/visible/);
  await page.locator('main textarea').first().fill('Une note');
  await geste(page);
  await expect(page.locator('#quitModal')).toHaveClass(/visible/);
  await page.locator('#btnQuitContinue').click();
  await expect(page.locator('main textarea').first()).toHaveValue('Une note');
  await geste(page);
  await page.locator('#btnQuitConfirm').click();
  await expect.poll(() => nom(page)).toBe('conseils');
});

test('minuteur : le geste arrête l\'alarme et reste sur la page', async ({ page }) => {
  await ouvrir(page, '/timer.html');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.evaluate(() => triggerAlarm());
  await expect(page.locator('#alarmOverlay')).toHaveClass(/visible/);
  await page.locator('#btnOpenSnoozeSheet').click();
  await geste(page);
  await expect(page.locator('#snoozeSheet')).not.toHaveClass(/visible/);
  await expect(page.locator('#alarmOverlay')).toHaveClass(/visible/);
  await geste(page);
  await expect(page.locator('#alarmOverlay')).not.toHaveClass(/visible/);
  expect(nom(page)).toBe('timer');
});

test('sons : minuterie par-dessus le lecteur, chaque geste ferme une fenêtre ; le son s\'arrête avec le lecteur', async ({ page }) => {
  await ouvrir(page, '/sons.html');
  await page.locator('.card').first().click();
  await page.locator('#timerDisplay').click();
  await geste(page);
  expect(await montree(page, '#timerModal')).toBe(false);
  expect(await montree(page, '#playerModal')).toBe(true);
  await geste(page);
  expect(await montree(page, '#playerModal')).toBe(false);
  expect(await page.evaluate(() => audio.paused)).toBe(true);
});

test('fenêtre fermée puis départ : l\'autre page s\'ouvre, et revenir en arrière marche', async ({ page }) => {
  await ouvrir(page, '/contacts-urgence.html');
  await page.locator('#btnAddContact').click();
  await page.locator('#btnModalCancel').click();
  await page.locator('#btnRetour').click();
  await expect.poll(() => nom(page)).toBe('parametres');
  await geste(page);
  await expect.poll(() => nom(page)).toBe('contacts-urgence');
  await geste(page);
  await expect.poll(() => nom(page)).toBe('conseils');
});

test('journal : supprimer par-dessus le détail, chaque geste ferme une fenêtre', async ({ page }) => {
  await ouvrir(page, '/journal.html');
  await page.locator('#journalTableBody .date-cell').first().click();
  await page.locator('#btnConfirmDelete').click();
  await expect(page.locator('#deleteModal')).toHaveClass(/visible/);
  await geste(page);
  await expect(page.locator('#deleteModal')).not.toHaveClass(/visible/);
  await expect(page.locator('#detailModal')).toHaveClass(/visible/);
  await geste(page);
  await expect(page.locator('#detailModal')).not.toHaveClass(/visible/);
  expect(nom(page)).toBe('journal');
  await geste(page);
  await expect.poll(() => nom(page)).toBe('conseils');
});

test('FAQ : pas de fenêtre, le geste quitte la page comme avant', async ({ page }) => {
  await ouvrir(page, '/faq.html');
  await geste(page);
  await expect.poll(() => nom(page)).toBe('conseils');
});
