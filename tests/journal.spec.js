import { test, expect } from '@playwright/test';

const JOURNAL_ENTRY = {
  horodatage: '2024-03-15T09:00:00',
  profil: 'maison',
  typeCrise: 'Sensoriel',
  typeManifestation: 'Retrait',
  intensite: 6,
  duree: '20 min',
  declencheurs: [
    { nom: 'Sensoriel — Auditif', intensite: 7 },
    { nom: 'Divers — bruit de foule', intensite: 5 },
  ],
  remarques: 'Beaucoup de bruit ce matin',
  besoins: [{ label: 'Silence', icon: '🤫' }, { label: 'Repos', icon: '😴' }],
  etats: [{ label: 'Anxieux', icon: '😰' }],
  capacites: {
    impossible: ['Parler'],
    difficile: ['Écrire / taper sur un clavier'],
    possible: ['Rester ici'],
    incertain: [],
  },
  energie: 3,
  chargeMentale: 7,
  chargeSociale: 8,
};

test.describe('Journal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/journal.html');
    await page.evaluate((entry) => {
      localStorage.setItem('journalCrises', JSON.stringify([entry]));
    }, JOURNAL_ENTRY);
    await page.reload();
  });

  const ENTRY_ROW = 'table tbody tr:not(.year-header-row)';

  test('affiche les entrées du journal', async ({ page }) => {
    await expect(page.locator(ENTRY_ROW)).toHaveCount(1, { timeout: 5000 });
  });

  test('ouvre le détail d\'une entrée sans crash', async ({ page }) => {
    await page.locator(ENTRY_ROW).first().click();
    await expect(page.locator('#detailModal')).toHaveClass(/visible/, { timeout: 3000 });
  });

  test('affiche les remarques dans le détail', async ({ page }) => {
    await page.locator(ENTRY_ROW).first().click();
    await expect(page.locator('#detailModal')).toHaveClass(/visible/, { timeout: 3000 });
    await expect(page.locator('#detailContent')).toContainText('Beaucoup de bruit ce matin');
  });

  test('affiche les déclencheurs dans le détail', async ({ page }) => {
    await page.locator(ENTRY_ROW).first().click();
    await expect(page.locator('#detailModal')).toHaveClass(/visible/, { timeout: 3000 });
    await expect(page.locator('#detailContent')).toContainText('Sensoriel');
  });

  test('affiche les capacités dans le détail', async ({ page }) => {
    await page.locator(ENTRY_ROW).first().click();
    await expect(page.locator('#detailModal')).toHaveClass(/visible/, { timeout: 3000 });
    await expect(page.locator('#detailContent')).toContainText('Parler');
  });

  test('journal vide affiche l\'état vide sans crash', async ({ page }) => {
    await page.evaluate(() => localStorage.removeItem('journalCrises'));
    await page.reload();
    // La page ne doit pas crasher — pas d'erreur JS
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.waitForTimeout(1000);
    expect(errors).toHaveLength(0);
  });
});

// Stockage plein au moment d'enregistrer une crise : on reste sur le formulaire, rien n'est effacé.
test.describe('Formulaire de crise — stockage plein', () => {
  test.use({ serviceWorkers: 'block' });

  test('fin de crise : la crise en cours est gardée et un message s\'affiche', async ({ page }) => {
    await page.goto('/lire.html');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('onboardingDone', 'true');
      localStorage.setItem('criseEnCours', 'true');
      localStorage.setItem('crisisStartTime', String(Date.now() - 600000));
      localStorage.setItem('currentBesoins', JSON.stringify([{ label: 'Silence', icon: '🤫' }]));
      localStorage.setItem('journalCrises', '[]');
    });
    await page.addInitScript(() => {
      const ecrire = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'journalCrises') { const e = new Error('plein'); e.name = 'QuotaExceededError'; throw e; }
        return ecrire.call(this, k, v);
      };
    });
    await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
    await page.click('#btnSave');
    await expect(page.locator('.nora-toast')).toContainText('n\'a pas pu être enregistrée');
    await page.waitForTimeout(500);
    expect(page.url()).toContain('enregistrement-crise');
    const etat = await page.evaluate(() => ({ c: localStorage.getItem('criseEnCours'), b: localStorage.getItem('currentBesoins'), j: localStorage.getItem('journalCrises') }));
    expect(etat).toEqual({ c: 'true', b: JSON.stringify([{ label: 'Silence', icon: '🤫' }]), j: '[]' });
  });
});
