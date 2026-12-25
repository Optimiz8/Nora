import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot « mes phrases » (v2.34) : une seule page pour afficher, faire dire, modifier, déplacer, supprimer et ajouter.
// L'ancienne adresse hors ligne est vérifiée dans tests/offline.spec.js (REDIRECTIONS).
// Lancement : npx playwright test tests/v2-mes-phrases.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL_PAGE = '/cartes-communication.html';
const A = { id: 'a', emoji: '🌊', text: 'Première', sousTexte: 'Texte long de la première.', reste: 'gardé' };
const B = { id: 'b', emoji: '🔥', text: 'Deuxième', sousTexte: '' };
const C = { id: 'c', emoji: '🌳', text: 'Troisième', sousTexte: 'Texte de la troisième.' };
const L = [A, B, C];

let erreurs;
test.beforeEach(async ({ page }) => {
  erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.addInitScript(() => {
    window.__lu = []; window.__tu = 0;
    // Faussée avant nora-store.js, qui garde la fonction native.
    const ecrire = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (window.__plein) throw new DOMException('plein', 'QuotaExceededError');
      return ecrire.call(this, k, v);
    };
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    const voix = [{ name: 'Une', lang: 'fr-FR', localService: true }, { name: 'Deux', lang: 'fr-CA', localService: true }];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => voix, speak: (u) => window.__lu.push([u.text, u.voice.name]), cancel: () => { window.__tu++; }, addEventListener() {}, removeEventListener() {},
    } });
  });
});
test.afterEach(() => { expect(erreurs, 'aucune erreur JavaScript').toEqual([]); });

async function poser(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { profilAccordDemande: 'true', onboardingDone: 'true', userPrenom: 'Camille', ...donnees });
}
async function ouvrir(page, donnees = { cartesCommunication: L }, { modifier = false } = {}) {
  await poser(page, donnees);
  await page.goto(URL_PAGE);
  if (modifier) await page.getByRole('button', { name: 'Modifier', exact: true }).click();
}
const brut = (page) => page.evaluate(() => localStorage.getItem('cartesCommunication'));
const lire = async (page) => JSON.parse(await brut(page));
const b = (page, nom) => page.getByRole('button', { name: nom, exact: true });
const plein = (page) => page.locator('#plein');
const toast = (page) => page.locator('.nora-toast');
const nom = (page) => new URL(page.url()).pathname.split('/').pop().replace('.html', '') || 'index';
const bloquer = (page) => page.evaluate(() => { window.__plein = true; });

/* ---------- Afficher et faire dire ---------- */

test('au départ : la liste simple, toucher une phrase l\'affiche ; aucun bouton de modification', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.com-card')).toHaveCount(3);
  await expect(page.locator('.btn-icon')).toHaveCount(0);
  await expect(page.locator('#reglages')).toBeHidden();
  await page.locator('.com-card').first().click();
  await expect(page.locator('#plein-texte')).toHaveText('Texte long de la première.');
  await b(page, 'Fermer').click();
  await expect(plein(page)).toBeHidden();
  await page.locator('.com-card').nth(1).click();
  await expect(page.locator('#plein-texte')).toHaveText('Deuxième');
  expect(await page.evaluate(() => window.__lu)).toEqual([]);
});

test('même plein écran que Répondre : même contenu, mêmes boutons, mêmes tailles', async ({ page }) => {
  await poser(page, { cartesCommunication: L });
  const vu = [];
  for (const [p, sel] of [['repondre', '.ph'], ['cartes-communication', '.com-card']]) {
    await page.goto(`/${p}.html`);
    await page.locator(sel).first().click();
    vu.push(await plein(page).evaluate((e) => ({ html: e.innerHTML, styles: [e, ...e.querySelectorAll('div, button, p')].map((x) => {
      const s = getComputedStyle(x), r = x.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height, s.fontSize, s.fontWeight, s.color, s.backgroundColor, s.borderColor, s.borderRadius, s.lineHeight];
    }) })));
  }
  expect(vu[1]).toEqual(vu[0]);
});

test('voix : réglage partagé avec Répondre, voix choisie dans Paramètres, se tait en fermant', async ({ page }) => {
  await ouvrir(page, { cartesCommunication: L, voixLecture: 'Deux|fr-CA' });
  await page.locator('.com-card').first().click();
  await plein(page).locator('.son').click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('true');
  await b(page, 'Fermer').click();
  await page.locator('.com-card').first().click();
  await expect.poll(() => page.evaluate(() => window.__lu)).toEqual([['Texte long de la première.', 'Deux']]);
  await expect(page.locator('#plein-parle')).toHaveText('Dit à voix haute.');
  const avant = await page.evaluate(() => window.__tu);
  await b(page, 'Fermer').click();
  expect(await page.evaluate(() => window.__tu)).toBeGreaterThan(avant);
  await page.goto('/repondre.html');
  await expect(page.locator('#cadre .son')).toHaveAttribute('aria-pressed', 'true');
});

/* ---------- Modifier, supprimer, déplacer, ajouter ---------- */

test('modifier : tout est repris, l\'aperçu suit, le reste de la phrase est gardé, « Phrase modifiée »', async ({ page }) => {
  await ouvrir(page, undefined, { modifier: true });
  await b(page, 'Modifier Première').click();
  await expect(page.locator('#emojiInput')).toHaveValue('🌊');
  await expect(page.locator('#sousTexteInput')).toHaveValue(A.sousTexte);
  await page.locator('#textInput').fill('Changée');
  await expect(page.locator('#cardPreviewText')).toHaveText('Changée');
  await b(page, 'Enregistrer').click();
  await expect(toast(page)).toHaveText('Phrase modifiée');
  expect(await lire(page)).toEqual([{ ...A, text: 'Changée' }, B, C]);
  await b(page, 'Terminé').click();
  await expect(page.locator('.com-card').first()).toContainText('Changée');
});

test('supprimer : demande d\'abord ; « Annuler » ne change rien', async ({ page }) => {
  await ouvrir(page, undefined, { modifier: true });
  await b(page, 'Supprimer Deuxième').click();
  await expect(page.locator('#noraDialog')).toContainText('Supprimer cette phrase ?');
  await b(page, 'Annuler').click();
  expect(await lire(page)).toEqual(L);
  await b(page, 'Supprimer Deuxième').click();
  await b(page, 'Supprimer').click();
  await expect(toast(page)).toHaveText('Phrase supprimée');
  expect(await lire(page)).toEqual([A, C]);
});

test('déplacer : l\'ordre est gardé, aussi dans Répondre ; première et dernière flèches inactives', async ({ page }) => {
  await ouvrir(page, undefined, { modifier: true });
  await expect(b(page, 'Monter Première')).toBeDisabled();
  await expect(b(page, 'Descendre Troisième')).toBeDisabled();
  await b(page, 'Descendre Première').click();
  expect(await lire(page)).toEqual([B, A, C]);
  await expect(b(page, 'Descendre Première')).toBeFocused();
  await expect(page.locator('#statut')).toHaveText('« Première » est maintenant en position 2.');
  await b(page, 'Descendre Première').click();
  await expect(b(page, 'Monter Première')).toBeFocused();
  await page.goto('/repondre.html');
  await expect(page.locator('.ph')).toHaveText(['Deuxième', 'Troisième', 'Première']);
});

test('déplacer deux fois au même endroit du doigt : c\'est la même phrase qui avance', async ({ page }) => {
  await ouvrir(page, {}, { modifier: true });
  const fleche = b(page, 'Descendre Besoin de m\'isoler');
  await fleche.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 400));
  const r = await fleche.boundingBox();
  for (let i = 0; i < 2; i++) await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  expect((await lire(page)).map((p) => p.id)).toEqual(['1', '2', '3', '5', '6', '4', '7', '8', '9']);
});

test('ajouter : à la fin, « Phrase ajoutée » ; sans texte principal, rien n\'est ajouté', async ({ page }) => {
  await ouvrir(page);
  await b(page, '+ Ajouter une phrase').click();
  await b(page, 'Enregistrer').click();
  await expect(page.locator('#modalBackdrop')).toHaveClass(/visible/);
  await page.locator('#textInput').fill('Nouvelle');
  await b(page, 'Enregistrer').click();
  await expect(toast(page)).toHaveText('Phrase ajoutée');
  const l = await lire(page);
  expect(l.slice(0, 3)).toEqual(L);
  expect(l[3]).toMatchObject({ emoji: '💬', text: 'Nouvelle', sousTexte: '' });
});

test('icônes et phrases de départ : cachées, remises après confirmation', async ({ page }) => {
  await ouvrir(page, undefined, { modifier: true });
  await page.getByRole('switch', { name: 'Afficher les icônes' }).click();
  await expect(page.locator('.card-row-emoji')).toHaveCount(0);
  expect(await lire(page)).toEqual(L);
  await b(page, 'Remettre les phrases de départ').click();
  await b(page, 'Annuler').click();
  expect(await lire(page)).toEqual(L);
  await b(page, 'Remettre les phrases de départ').click();
  await b(page, 'Remettre').click();
  expect(await lire(page)).toHaveLength(9);
});

test('ouvrir, passer en « Modifier », ouvrir une phrase et revenir : rien n\'est écrit', async ({ page }) => {
  await poser(page, {});
  await page.goto(URL_PAGE);
  await b(page, 'Modifier').click();
  await b(page, 'Modifier Besoin de silence').click();
  await b(page, 'Annuler').click();
  await b(page, 'Terminé').click();
  await page.locator('.com-card').first().click();
  expect(await brut(page)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBeNull();
});

/* ---------- Stockage plein ---------- */

test('stockage plein : jamais « modifiée », « supprimée » ou « déplacée » ; le texte écrit reste à l\'écran', async ({ page }) => {
  await ouvrir(page, undefined, { modifier: true });
  await bloquer(page);
  await b(page, 'Descendre Première').click();
  await expect(toast(page)).toContainText('Stockage plein');
  await expect(page.locator('#statut')).toBeEmpty();
  await expect(page.locator('.card-row-title')).toHaveText(['Première', 'Deuxième', 'Troisième']);
  await b(page, 'Supprimer Première').click();
  await b(page, 'Supprimer').click();
  await expect(toast(page)).toContainText('Stockage plein');
  await expect(page.locator('.card-row')).toHaveCount(3);
  await b(page, 'Remettre les phrases de départ').click();
  await b(page, 'Remettre').click();
  await expect(toast(page)).toContainText('Stockage plein');
  await page.getByRole('switch').click();
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  for (const ouvreur of ['Modifier Première', '+ Ajouter une phrase']) {
    await b(page, ouvreur).click();
    await page.locator('#textInput').fill('À ne pas perdre');
    await b(page, 'Enregistrer').click();
    await expect(toast(page)).toContainText('Stockage plein');
    await expect(page.locator('#modalBackdrop')).toHaveClass(/visible/);
    await expect(page.locator('#textInput')).toHaveValue('À ne pas perdre');
    await b(page, 'Annuler').click();
  }
  expect(await lire(page)).toEqual(L);
});

/* ---------- Retour ---------- */

for (const [depart, lien] of [['repondre', '.ph-modifier'], ['parametres', '.settings-card[data-page="cartes-communication.html"]']]) {
  for (const geste of [false, true]) {
    test(`venue de ${depart}, ${geste ? 'geste retour' : 'bouton retour'} : on y revient, même après une fenêtre et un plein écran`, async ({ page }) => {
      await poser(page, { cartesCommunication: L });
      await page.goto(`/${depart}.html`);
      await page.locator(lien).click();
      await expect.poll(() => nom(page)).toBe('cartes-communication');
      await expect(page.locator('.btn-icon')).toHaveCount(0);
      await b(page, '+ Ajouter une phrase').click();
      await b(page, 'Annuler').click();
      await page.locator('.com-card').first().click();
      await b(page, 'Fermer').click();
      await page.waitForTimeout(250);
      if (geste) await page.evaluate(() => { history.back(); }); else await b(page, 'Retour').click();
      await expect.poll(() => nom(page)).toBe(depart);
    });
  }
}

for (const adresse of ['cartes-communication', 'cartes-com-config']) {
  test(`ouverte directement par ${adresse} (raccourci, ancienne adresse) : Retour mène à l'accueil, même après un plein écran`, async ({ page, context }) => {
    await poser(page, { cartesCommunication: L });
    const neuve = await context.newPage();
    await neuve.goto(`/${adresse}.html`);
    await expect.poll(() => nom(neuve)).toBe('cartes-communication');
    await neuve.locator('.com-card').first().click();
    await b(neuve, 'Fermer').click();
    await neuve.waitForTimeout(250);
    await b(neuve, 'Retour').click();
    await expect.poll(() => nom(neuve)).toBe('index');
  });
}

test('geste retour : ferme le plein écran, puis la confirmation, sans quitter la page', async ({ page }) => {
  await ouvrir(page);
  await page.locator('.com-card').first().click();
  await page.evaluate(() => { history.back(); });
  await expect(plein(page)).toBeHidden();
  await b(page, 'Modifier').click();
  await b(page, 'Supprimer Première').click();
  await page.evaluate(() => { history.back(); });
  await expect(page.locator('#noraDialog')).not.toHaveClass(/visible/);
  expect(nom(page)).toBe('cartes-communication');
  expect(await lire(page)).toEqual(L);
});

test('Répondre reprise telle quelle par le navigateur : phrases et son à jour', async ({ page }) => {
  await poser(page, { cartesCommunication: L });
  await page.goto('/repondre.html');
  await page.evaluate((l) => {
    localStorage.setItem('cartesCommunication', JSON.stringify(l)); localStorage.setItem('repondreVoix', 'true');
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  }, [C]);
  await expect(page.locator('.ph')).toHaveText(['Troisième']);
  await expect(page.locator('#cadre .son')).toHaveAttribute('aria-pressed', 'true');
});

/* ---------- Taille du texte, accessibilité ---------- */

for (const [w, h, pourcent] of [[375, 667, 100], [360, 640, 130], [320, 568, 130]]) {
  test(`à ${w}×${h}, texte ${pourcent} % : rien ne déborde, boutons d'au moins 48 px, fenêtre utilisable`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page, {});
    await page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` });
    const mesure = () => page.evaluate(() => ({
      trop: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      coupes: [...document.querySelectorAll('.page-title, .btn-mode, .card-row-title, .card-row-sub, .icons-toggle-row, #btnAddCard')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className),
      petits: [...document.querySelectorAll('main button, .btn-mode, .footer button')].filter((e) => e.offsetParent && Math.min(e.offsetWidth, e.offsetHeight) < 48).map((e) => e.className),
    }));
    expect(await mesure()).toEqual({ trop: 0, coupes: [], petits: [] });
    await b(page, 'Modifier').click();
    expect(await mesure()).toEqual({ trop: 0, coupes: [], petits: [] });
    const dernier = b(page, 'Remettre les phrases de départ');
    await page.evaluate(() => window.scrollTo(0, 99999));
    const r = await dernier.boundingBox(), pied = await page.locator('.footer').boundingBox();
    expect(r.y + r.height, 'pas caché par le bas de page').toBeLessThanOrEqual(pied.y);
    await b(page, 'Modifier Je suis en surcharge').click();
    await b(page, 'Enregistrer').scrollIntoViewIfNeeded();
    await expect(b(page, 'Enregistrer')).toBeInViewport({ ratio: 0.98 });
  });
}

test('axe-core : liste, modification, fenêtre et plein écran', async ({ page }) => {
  await ouvrir(page);
  await page.addScriptTag({ path: AXE });
  const viol = () => page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((v) => v.id + ' : ' + v.nodes.map((n) => n.target.join(' ')).join(' | ')));
  expect(await viol()).toEqual([]);
  await page.locator('.com-card').first().click();
  expect(await viol()).toEqual([]);
  await b(page, 'Fermer').click();
  await b(page, 'Modifier').click();
  expect(await viol()).toEqual([]);
  await b(page, 'Modifier Première').click();
  expect(await viol()).toEqual([]);
});
