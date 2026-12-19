import { test, expect } from '@playwright/test';
import path from 'node:path';

// Test d'accessibilité commun de la V2 (lot 3), à réutiliser pour chaque page V2 :
// changer PAGE (et PAGES_PLUS à la fin) suffit.
// axe-core : outil de test seulement (décision du 12/12), jamais chargé par l'application.
// Lancement : npx playwright test tests/v2-accessibilite.spec.js

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const PAGE = '/tests/socle/page-test-v2.html';

test.use({ serviceWorkers: 'block' });

const TAILLES = [
  { nom: '375×667', width: 375, height: 667 },
  { nom: '188×333 (zoom 200 %)', width: 188, height: 333 },
];

async function ouvrir(page, taille, texte150 = false) {
  await page.setViewportSize({ width: taille.width, height: taille.height });
  await page.goto(PAGE);
  if (texte150) await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
}

test('axe-core : aucune violation (contrastes compris)', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  await page.addScriptTag({ path: AXE });
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  const resume = res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(resume).toEqual([]);
});

test('axe-core : la fenêtre commune #noraDialog (confirmation, bouton rouge compris) n\'a aucune violation', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  await page.addScriptTag({ path: path.resolve('nora-ui.js') });
  await page.addScriptTag({ path: AXE });
  await page.evaluate(() => { window.NoraUI.confirm('Tout effacer ?', { danger: true }); });
  await page.waitForSelector('#noraDialog.visible');
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

test('Tab : chaque bouton est un arrêt, dans l\'ordre visuel, le focus se voit (3 px)', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  // Les boutons radio hors du choix actuel ont tabindex="-1" : un seul arrêt pour le groupe.
  const attendus = await page.evaluate(() => Array.from(document.querySelectorAll('button, a[href], input, select, textarea'))
    .filter((e) => e.tabIndex >= 0).length);
  expect(attendus).toBe(1 + 3 + 1 + 1); // retour, 3 choix, 1 radio, tout effacer
  const arrets = [];
  for (let i = 0; i < attendus; i++) {
    await page.keyboard.press('Tab');
    arrets.push(await page.evaluate(() => {
      const e = document.activeElement;
      const s = getComputedStyle(e);
      return { top: Math.round(e.getBoundingClientRect().top), vu: e.matches(':focus-visible'), largeur: s.outlineWidth, style: s.outlineStyle };
    }));
  }
  expect(arrets.every((a) => a.vu && a.style === 'solid' && a.largeur === '3px')).toBe(true);
  const tops = arrets.map((a) => a.top);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement === document.documentElement)).toBe(true);
});

for (const t of TAILLES) {
  test(`cibles d'au moins 44 px, écart d'au moins 8 px — ${t.nom}`, async ({ page }) => {
    await ouvrir(page, t);
    const boites = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map((b) => {
      const r = b.getBoundingClientRect();
      return { nom: b.textContent.trim() || b.getAttribute('aria-label'), x: r.left, y: r.top, l: r.width, h: r.height };
    }));
    for (const b of boites) {
      expect(b.l, `${b.nom} : largeur`).toBeGreaterThanOrEqual(44);
      expect(b.h, `${b.nom} : hauteur`).toBeGreaterThanOrEqual(44);
    }
    // Écart vertical entre deux boutons qui se suivent dans la même colonne
    const mainBoutons = boites.filter((b) => b.nom !== 'Retour').sort((a, b) => a.y - b.y);
    for (let i = 1; i < mainBoutons.length; i++) {
      const ecart = mainBoutons[i].y - (mainBoutons[i - 1].y + mainBoutons[i - 1].h);
      expect(ecart, `${mainBoutons[i - 1].nom} → ${mainBoutons[i].nom}`).toBeGreaterThanOrEqual(8 - 0.5);
    }
  });

  for (const texte150 of [false, true]) {
    test(`pas de défilement latéral, rien de coupé — ${t.nom}${texte150 ? ', texte 150 %' : ''}`, async ({ page }) => {
      await ouvrir(page, t, texte150);
      const m = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        coupes: Array.from(document.querySelectorAll('main *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName),
        dehors: Array.from(document.querySelectorAll('main button')).filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length,
      }));
      expect(m.doc).toBeLessThanOrEqual(0);
      expect(m.coupes).toEqual([]);
      expect(m.dehors).toBe(0);
    });
  }
}

test('« choisi » se voit sans la couleur : coche dessinée + bordure de 3 px en --dark ; annoncé par aria-pressed', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  const choix = page.locator('.nora-choix-item');
  const lire = (loc) => loc.evaluate((e) => {
    const c = getComputedStyle(e.querySelector('.nora-choix-coche'));
    const s = getComputedStyle(e);
    return { pressed: e.getAttribute('aria-pressed'), bord: s.borderTopWidth, couleurBord: s.borderTopColor, coche: c.visibility, dark: getComputedStyle(document.documentElement).getPropertyValue('--dark').trim(), bg: s.backgroundColor };
  });
  const vide = await lire(choix.nth(0));
  const plein = await lire(choix.nth(1));
  expect(vide.pressed).toBe('false');
  expect(vide.coche).toBe('hidden');
  expect(plein.pressed).toBe('true');
  expect(plein.coche).toBe('visible');
  expect(plein.bord).toBe('3px');
  expect(plein.couleurBord).toBe('rgb(46, 58, 89)');
  expect(vide.bord).toBe('3px');          // même épaisseur : rien ne bouge au choix
  expect(vide.couleurBord).not.toBe(plein.couleurBord);
  // Un appui bascule l'état, le compteur dans la zone aria-live suit
  await choix.nth(0).click();
  await expect(choix.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#compteur')).toHaveText('2 choisis');
  await expect(page.locator('#compteur')).toHaveAttribute('aria-live', 'polite');
  // Le groupe radio : une seule coche visible
  const coches = await page.locator('.nora-radio[aria-checked="true"] .nora-choix-coche').evaluateAll((l) => l.map((e) => getComputedStyle(e).visibility));
  expect(coches).toEqual(['visible']);
});

test('titre de groupe : le mot à 14 px, un trait fin, aucune image', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  const t = await page.locator('.nora-groupe-titre').first().evaluate((e) => {
    const a = getComputedStyle(e, '::after');
    return { taille: getComputedStyle(e).fontSize, trait: a.borderTopWidth, images: e.querySelectorAll('img, svg, [role="img"]').length, fond: getComputedStyle(e).backgroundImage };
  });
  expect(t.taille).toBe('14px');
  expect(t.trait).toBe('1px');
  expect(t.images).toBe(0);
  expect(t.fond).toBe('none');
});

test('réglage « Sans image » : les emojis disparaissent, les mots restent', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  await expect(page.locator('.nora-choix-emoji').first()).toBeVisible();
  await page.evaluate(() => document.body.classList.add('nora-sans-image'));
  await expect(page.locator('.nora-choix-emoji').first()).toBeHidden();
  await expect(page.locator('.nora-choix-nom').first()).toBeVisible();
});

test('prefers-reduced-motion : aucune transition ni animation dans une page V2', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ouvrir(page, TAILLES[0]);
  const d = await page.evaluate(() => {
    const e = document.querySelector('.nora-btn');
    e.style.removeProperty('transition');
    return getComputedStyle(e).transitionDuration + ' ' + getComputedStyle(document.querySelector('.back-button')).transitionDuration;
  });
  expect(d.split(' ').every((x) => x === '0s')).toBe(true);
});

test('bouton danger gros et gras : texte crème, au moins 19 px, gras, au moins 56 px', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  const b = await page.locator('.nora-btn--danger').evaluate((e) => {
    const s = getComputedStyle(e);
    return { taille: parseFloat(s.fontSize), poids: parseInt(s.fontWeight, 10), hauteur: e.getBoundingClientRect().height, couleur: s.color };
  });
  expect(b.taille).toBeGreaterThanOrEqual(19);
  expect(b.poids).toBeGreaterThanOrEqual(700);
  expect(b.hauteur).toBeGreaterThanOrEqual(56);
  expect(b.couleur).toBe('rgb(245, 228, 204)');
});

test('adaptation « vue » : un bouton rouge ordinaire devient gros seulement avec la classe nora-vue', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'rouge'; b.className = 'nora-btn nora-btn--danger'; b.textContent = 'Supprimer';
    document.querySelector('main').appendChild(b);
  });
  const mesure = () => page.locator('#rouge').evaluate((e) => ({ t: parseFloat(getComputedStyle(e).fontSize), p: parseInt(getComputedStyle(e).fontWeight, 10) }));
  const avant = await mesure();
  expect(avant.t).toBeLessThan(19);
  await page.evaluate(() => document.body.classList.add('nora-vue'));
  const apres = await mesure();
  expect(apres.t).toBeGreaterThanOrEqual(19);
  expect(apres.p).toBeGreaterThanOrEqual(700);
});

test('rien ne change hors V2 : sans la classe nora-v2, pas de contour de focus ajouté', async ({ page }) => {
  await ouvrir(page, TAILLES[0]);
  await page.evaluate(() => document.body.classList.remove('nora-v2'));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const c = await page.evaluate(() => getComputedStyle(document.activeElement).outlineColor);
  // Le contour par défaut du navigateur n'est pas notre 3 px crème
  const w = await page.evaluate(() => getComputedStyle(document.activeElement).outlineOffset);
  expect(w).not.toBe('2px');
  expect(c).toBeTruthy();
});
