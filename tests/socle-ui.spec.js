import { test, expect } from '@playwright/test';

// Socle partagé (chantier 5b, lot 0) : vérifie nora-ui.js sur une page de test minimale.
// Lancement : npx playwright test tests/socle-ui.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const PAGE = '/tests/socle/page-test-ui.html';

let erreurs;
test.beforeEach(async ({ page }) => {
  erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(PAGE);
});
test.afterEach(() => {
  expect(erreurs, 'aucune erreur JavaScript').toEqual([]);
});

test('NoraUI et NoraStore présents, escapeHtml', async ({ page }) => {
  expect(await page.evaluate(() => typeof NoraUI)).toBe('object');
  expect(await page.evaluate(() => NoraStore.status)).toBe('ok');
  expect(await page.evaluate(() => NoraUI.escapeHtml('<a href="x">&\'</a>')))
    .toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  expect(await page.evaluate(() => escapeHtml === NoraUI.escapeHtml)).toBe(true);
});

test('toast : créé invisible, visible, masqué après la durée, le second remplace le premier', async ({ page }) => {
  const t = page.locator('.nora-toast');
  await expect(t).toHaveCount(1);
  await expect(t).not.toHaveClass(/visible/);
  await page.evaluate(() => NoraUI.toast('Bonjour', 400));
  await expect(t).toHaveClass(/visible/);
  await expect(t).toHaveText('Bonjour');
  await expect(t).not.toHaveClass(/visible/, { timeout: 2000 });
  await page.evaluate(() => { NoraUI.toast('Un', 3000); NoraUI.toast('Deux', 3000); });
  await expect(t).toHaveText('Deux');
  await expect(t).toHaveClass(/visible/);
});

test('toast long : reste dans l\'écran', async ({ page }) => {
  await page.evaluate(() => NoraUI.toast('Un message très long. '.repeat(12), { duration: 0 }));
  const b = await page.locator('.nora-toast').boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(375);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.y + b.height).toBeLessThanOrEqual(667);
});

test('modale : focus, Tab / Maj+Tab bouclent, champ ajouté pris en compte, Échap rend le focus', async ({ page }) => {
  await page.focus('#ouvrir');
  await page.evaluate(() => {
    window.raisons = [];
    NoraUI.openModal('modaleA', { onClose: (r) => window.raisons.push(r) });
  });
  await expect(page.locator('#modaleA')).toHaveClass(/visible/);
  await expect(page.locator('#a1')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#a3')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#a1')).toBeFocused();
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.id = 'a4'; b.textContent = 'Ajouté';
    document.querySelector('#modaleA .nora-modal-box').appendChild(b);
  });
  await page.focus('#a3');
  await page.keyboard.press('Tab');
  await expect(page.locator('#a4')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#modaleA')).not.toHaveClass(/visible/);
  expect(await page.evaluate(() => window.raisons)).toEqual(['echap']);
  await expect(page.locator('#ouvrir')).toBeFocused();
});

test('modale : le fond ferme seulement si closeOnBackdrop ; escape:false bloque Échap', async ({ page }) => {
  await page.evaluate(() => NoraUI.openModal('modaleA'));
  await page.mouse.click(5, 5);
  await expect(page.locator('#modaleA')).toHaveClass(/visible/);
  await page.keyboard.press('Escape');
  await page.evaluate(() => NoraUI.openModal('modaleA', { closeOnBackdrop: true }));
  await page.mouse.click(5, 5);
  await expect(page.locator('#modaleA')).not.toHaveClass(/visible/);
  await page.evaluate(() => NoraUI.openModal('modaleA', { escape: false }));
  await page.keyboard.press('Escape');
  await expect(page.locator('#modaleA')).toHaveClass(/visible/);
  await page.evaluate(() => NoraUI.closeModal('modaleA'));
  await expect(page.locator('#modaleA')).not.toHaveClass(/visible/);
});

test('confirmation : focus sur Annuler, acceptation, Échap ne ferme que la confirmation', async ({ page }) => {
  await page.evaluate(() => {
    window.res = [];
    NoraUI.openModal('modaleB');
    NoraUI.confirm('Sûre ?', { onOk: () => res.push('ok'), onCancel: () => res.push('non') });
  });
  const d = page.locator('#noraDialog');
  await expect(d).toHaveClass(/visible/);
  await expect(d).toContainText('Sûre ?');
  await expect(d.locator('button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(d).not.toHaveClass(/visible/);
  await expect(page.locator('#modaleB')).toHaveClass(/visible/);
  expect(await page.evaluate(() => res)).toEqual(['non']);
  await page.evaluate(() => { NoraUI.confirm('Encore ?', { onOk: () => res.push('ok') }); });
  await d.getByRole('button', { name: 'Confirmer' }).click();
  expect(await page.evaluate(() => res)).toEqual(['non', 'ok']);
});

test('confirmation : une deuxième demande annule la première', async ({ page }) => {
  await page.evaluate(() => {
    window.res = [];
    NoraUI.confirm('Une', { onCancel: () => res.push('annulee') });
    NoraUI.confirm('Deux', { onOk: () => res.push('deux') });
  });
  expect(await page.evaluate(() => res)).toEqual(['annulee']);
  await expect(page.locator('#noraDialogMsg')).toHaveText('Deux');
});

test('message simple : un seul bouton, Entrée ferme', async ({ page }) => {
  await page.evaluate(() => { window.fini = false; NoraUI.alert('Info', () => { window.fini = true; }); });
  const d = page.locator('#noraDialog');
  await expect(d.locator('button:visible')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(d).not.toHaveClass(/visible/);
  expect(await page.evaluate(() => window.fini)).toBe(true);
});

test('stockage plein : set renvoie false et un toast d\'alerte s\'affiche', async ({ page }) => {
  // L'écriture est faussée avant le chargement de nora-store.js, qui garde la fonction native.
  await page.addInitScript(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (window.__plein) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
      return orig.call(this, k, v);
    };
  });
  await page.goto(PAGE);
  await page.evaluate(() => { window.__plein = true; });
  const ok = await page.evaluate(() => NoraStore.set('userPrenom', 'Test'));
  expect(ok).toBe(false);
  await expect(page.locator('.nora-toast')).toHaveClass(/visible/);
  await expect(page.locator('.nora-toast')).toHaveClass(/nora-toast--alerte/);
});

test('retour : confirmation si modifications, navigation après accord', async ({ page }) => {
  await page.evaluate(() => {
    window.avant = 0;
    NoraUI.goBack('a-propos.html', { confirmIf: () => true, before: () => { window.avant++; } });
  });
  await expect(page.locator('#noraDialog')).toHaveClass(/visible/);
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => window.avant)).toBe(0);
  await expect(page).toHaveURL(/page-test-ui/);
  await page.evaluate(() => NoraUI.goBack('a-propos.html', { confirmIf: () => true }));
  await page.locator('#noraDialog').getByRole('button', { name: 'Confirmer' }).click();
  await expect(page).toHaveURL(/a-propos/);
});

test('retour : bouton data-nora-back', async ({ page }) => {
  await page.click('#retour');
  await expect(page).toHaveURL(/a-propos/);
});
