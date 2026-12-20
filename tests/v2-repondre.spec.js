import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot 13 de la V2 : l'écran « Répondre » (repondre.html).
// Lancement : npx playwright test tests/v2-repondre.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/repondre.html';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const VOIX_LOCALE = { name: 'Voix du téléphone', lang: 'fr-FR', localService: true };
const VOIX_SERVEUR = { name: 'Voix en ligne', lang: 'fr-FR', localService: false };
const VOIX_ANGLAISE = { name: 'English', lang: 'en-US', localService: true };

const REPONSES = [
  ['OUI', 'Oui.'], ['NON', 'Non.'], ['JE NE SAIS PAS', 'Je ne sais pas.'], ["JE N'AI PAS COMPRIS", "Je n'ai pas compris."],
  ['UN INSTANT', "J'ai besoin d'un instant."], ['ENCORE', 'Encore.'], ['STOP', 'Stop.'],
];

// Fausse synthèse vocale : note tout ce qu'on lui demande, ne parle jamais.
async function fausseVoix(page, voix) {
  await page.addInitScript((v) => {
    window.__lu = [];
    class Enonce { constructor(t) { this.text = t; this.lang = ''; this.voice = null; } }
    window.SpeechSynthesisUtterance = Enonce;
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => v,
      speak: (u) => window.__lu.push({ text: u.text, lang: u.lang, voix: u.voice && u.voice.name }),
      cancel: () => {}, pause: () => {}, resume: () => {},
      addEventListener: () => {},
    } });
  }, voix);
}
async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule) sessionStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
async function ouvrir(page, voix = [VOIX_LOCALE, VOIX_ANGLAISE], donnees = {}, adresse = URL) {
  await fausseVoix(page, voix);
  await preparer(page, donnees);
  await page.goto(adresse);
  await expect(page.locator('#ouinon')).toBeVisible();
}
const lus = (page) => page.evaluate(() => window.__lu);
const reponse = (page, mot) => page.locator(`[data-rep="${mot}"]`);

/* ---------- Les 7 réponses ---------- */

test('l\'écran montre les 7 mots, la consigne avec son retour à la ligne, et aucune autre phrase', async ({ page }) => {
  await ouvrir(page);
  const mots = await page.locator('[data-rep]').allTextContents();
  expect(mots).toEqual(REPONSES.map((r) => r[0]));
  const consigne = await page.locator('.consigne').evaluate((p) => p.innerHTML);
  expect(consigne).toBe("Une question simple à la fois.<br>Je réponds en touchant l'écran.");
  await expect(page.locator('#grand')).toBeHidden();
});

for (const [mot, phrase] of REPONSES) {
  test(`« ${mot} » s'affiche seule, en grand`, async ({ page }) => {
    await ouvrir(page);
    await reponse(page, mot).click();
    await expect(page.locator('#grand-texte')).toHaveText(phrase);
    await expect(page.locator('#liste')).toBeHidden();
    // Aucun autre mot de réponse n'est visible : la phrase est seule.
    const visibles = await page.locator('[data-rep]:visible').count();
    expect(visibles).toBe(0);
    const taille = await page.locator('#grand-texte').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(taille).toBeGreaterThanOrEqual(36);
    await expect(page.getByRole('button', { name: 'Retour aux réponses' })).toBeVisible();
  });
}

test('un appui sur « Retour aux réponses » revient aux boutons, le focus est sur la réponse touchée', async ({ page }) => {
  await ouvrir(page);
  await reponse(page, 'ENCORE').click();
  await page.getByRole('button', { name: 'Retour aux réponses' }).click();
  await expect(page.locator('#grand')).toBeHidden();
  await expect(page.locator('#liste')).toBeVisible();
  await expect(reponse(page, 'ENCORE')).toBeFocused();
  await reponse(page, 'STOP').click();
  await expect(page.locator('#grand-texte')).toHaveText('Stop.');
});

test('toucher la phrase en grand ou ailleurs ne fait rien (pas de geste caché)', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  await page.locator('#grand-texte').click();
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  expect((await lus(page)).length).toBe(1);
});

test('les boutons de réponse font au moins 44 px de haut, OUI et NON côte à côte', async ({ page }) => {
  await ouvrir(page);
  for (const [mot] of REPONSES) {
    const h = await reponse(page, mot).evaluate((e) => e.getBoundingClientRect().height);
    expect(h).toBeGreaterThanOrEqual(44);
  }
  const oui = await reponse(page, 'OUI').boundingBox();
  const non = await reponse(page, 'NON').boundingBox();
  expect(Math.abs(oui.y - non.y)).toBeLessThan(2);
  expect(non.x).toBeGreaterThan(oui.x + oui.width - 1);
});

/* ---------- Voix ---------- */

test('rien n\'est dit sans appui : ni à l\'ouverture, ni en allumant l\'interrupteur', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await page.waitForTimeout(500);
  expect(await lus(page)).toEqual([]);
  await page.getByRole('switch', { name: /Voix/ }).click();
  await page.getByRole('switch', { name: /Voix/ }).click();
  expect(await lus(page)).toEqual([]);
});

test('voix éteinte : une réponse touchée n\'est pas dite ; « Lire à voix haute » la dit à chaque appui', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole('switch', { name: /Voix/ })).toHaveAttribute('aria-checked', 'false');
  await reponse(page, 'NON').click();
  expect(await lus(page)).toEqual([]);
  await page.getByRole('button', { name: 'Lire à voix haute' }).click();
  await page.getByRole('button', { name: 'Lire à voix haute' }).click();
  const l = await lus(page);
  expect(l.length).toBe(2);
  expect(l[0]).toEqual({ text: 'Non.', lang: 'fr-FR', voix: 'Voix du téléphone' });
});

test('voix allumée : la phrase est dite une seule fois après l\'appui, avec « Dit à voix haute. »', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('switch', { name: /Voix/ }).click();
  await expect(page.locator('#voix-valeur')).toHaveText('Oui');
  expect(await lus(page)).toEqual([]);
  await reponse(page, 'UN INSTANT').click();
  await expect(page.locator('#parle')).toHaveText('Dit à voix haute.');
  const l = await lus(page);
  expect(l).toEqual([{ text: "J'ai besoin d'un instant.", lang: 'fr-FR', voix: 'Voix du téléphone' }]);
  await page.getByRole('button', { name: 'Retour aux réponses' }).click();
  await reponse(page, 'ENCORE').click();
  expect((await lus(page)).map((x) => x.text)).toEqual(["J'ai besoin d'un instant.", 'Encore.']);
});

test('l\'interrupteur est gardé d\'une fois sur l\'autre (clé repondreVoix, sauvegardée)', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('switch', { name: /Voix/ }).click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('true');
  await page.reload();
  await expect(page.getByRole('switch', { name: /Voix/ })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#voix-valeur')).toHaveText('Oui');
  await page.getByRole('switch', { name: /Voix/ }).click();
  await page.reload();
  await expect(page.getByRole('switch', { name: /Voix/ })).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#voix-valeur')).toHaveText('Non');
});

test('voix en ligne seulement ou voix anglaise seulement : rien n\'est lu, la page le dit', async ({ page }) => {
  await ouvrir(page, [VOIX_SERVEUR, VOIX_ANGLAISE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  expect(await lus(page)).toEqual([]);
  await expect(page.locator('#parle')).toContainText("pas de voix française");
});

test('téléphone sans synthèse vocale : la page le dit, rien ne casse', async ({ page }) => {
  await page.addInitScript(() => { delete window.SpeechSynthesisUtterance; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }); });
  await preparer(page, { repondreVoix: true });
  await page.goto(URL);
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  await expect(page.locator('#parle')).toContainText('ne sait pas lire à voix haute');
});

/* ---------- Allers-retours avec Ma carte ---------- */

test('Ma carte → « Répondre par oui ou par non » → « Ma carte » : la même carte revient', async ({ page }) => {
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, userPrenom: 'Camille', carteQuestionAutisteFaite: true });
  await page.goto('/ma-carte.html');
  await expect(page.locator('#carte h1')).toBeVisible();
  const avant = await page.locator('#carte').innerText();
  await page.getByRole('button', { name: 'Répondre par oui ou par non' }).click();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
  await expect(page.getByRole('button', { name: '‹ Ma carte' })).toBeVisible();
  await reponse(page, 'OUI').click();
  await page.getByRole('button', { name: 'Retour aux réponses' }).click();
  await page.getByRole('button', { name: '‹ Ma carte' }).click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
  await expect(page.locator('#carte h1')).toBeVisible();
  expect(await page.locator('#carte').innerText()).toBe(avant);
});

test('Répondre n\'écrit rien dans la crise (situation, besoins) ; seule la clé « Voix » peut être écrite', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { profilActuel: 'secours', criseEnCours: true, currentBesoins: [{ label: 'Boire' }] });
  const avant = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await reponse(page, 'STOP').click();
  await page.getByRole('button', { name: 'Retour aux réponses' }).click();
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(avant);
});

test('venu de l\'accueil (?de=accueil) : le bouton du haut dit « Accueil » et y retourne', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], {}, '/repondre?de=accueil');
  const b = page.getByRole('button', { name: '‹ Accueil' });
  await expect(b).toBeVisible();
  await b.click();
  await expect(page).toHaveURL(/index(\.html)?$|\/$|\/tutoriel/);
});

/* ---------- Mise en page ---------- */

test('tout tient à l\'écran à 375×667 et à 360×640, sans défilement horizontal', async ({ page }) => {
  for (const t of [{ width: 375, height: 667 }, { width: 360, height: 640 }]) {
    await page.setViewportSize(t);
    await ouvrir(page);
    const m = await page.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight }));
    expect(m.x).toBeLessThanOrEqual(0);
    expect(m.y).toBeLessThanOrEqual(0);
  }
});

test('texte agrandi à 200 % (écran 188 px) : aucun débordement, toutes les réponses atteignables', async ({ page }) => {
  await page.setViewportSize({ width: 188, height: 334 });
  await ouvrir(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await reponse(page, 'STOP').scrollIntoViewIfNeeded();
  await reponse(page, 'STOP').click();
  await expect(page.locator('#grand-texte')).toHaveText('Stop.');
  await expect(page.getByRole('button', { name: 'Retour aux réponses' })).toBeVisible();
});

test('la flèche ▼ laisse passer le toucher et ne cache aucune réponse', async ({ page }) => {
  for (const t of [{ width: 375, height: 667 }, { width: 188, height: 334 }]) {
    await page.setViewportSize(t);
    await ouvrir(page);
    for (const y of [0, 100000]) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      const res = await page.evaluate(() => {
        const f = document.querySelector('.scroll-indicator');
        const r = f.getBoundingClientRect();
        const visible = getComputedStyle(f).display !== 'none';
        const recouverts = Array.from(document.querySelectorAll('[data-rep]')).filter((b) => {
          const q = b.getBoundingClientRect();
          if (!visible || q.bottom < 0 || q.top > innerHeight) return false;
          if (q.right < r.left || q.left > r.right || q.bottom < r.top || q.top > r.bottom) return false;
          const x = Math.min(Math.max((r.left + r.right) / 2, q.left + 1), q.right - 1), yy = Math.min(Math.max((r.top + r.bottom) / 2, q.top + 1), q.bottom - 1);
          const dessus = document.elementFromPoint(x, yy);
          return dessus && !b.contains(dessus);
        }).map((b) => b.textContent);
        return { pointer: getComputedStyle(f).pointerEvents, recouverts };
      });
      expect(res.pointer).toBe('none');
      expect(res.recouverts).toEqual([]);
    }
  }
});

test('le bouton « Répondre » de la carte reste affiché même avec « Ne pas me parler » coché', async ({ page }) => {
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, profilAdaptations: { actif: true, parole: 'non' }, carteQuestionAutisteFaite: true });
  await page.goto('/ma-carte.html');
  await expect(page.getByRole('button', { name: 'Répondre par oui ou par non' })).toBeVisible();
});

test('axe-core : aucune violation sur la liste, sur une réponse en grand, voix allumée', async ({ page }) => {
  await ouvrir(page);
  await page.addScriptTag({ path: AXE });
  const regles = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } };
  let res = await page.evaluate((r) => axe.run(document, r), regles);
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  await page.getByRole('switch', { name: /Voix/ }).click();
  await reponse(page, 'JE NE SAIS PAS').click();
  res = await page.evaluate((r) => axe.run(document, r), regles);
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

test('aucune image ni emoji sur l\'écran', async ({ page }) => {
  await ouvrir(page);
  expect(await page.locator('img, svg').count()).toBe(0);
  expect(await page.locator('main').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
});
