import { test, expect } from '@playwright/test';
import path from 'path';

// Lot A (v2.30) : choisir la voix (Paramètres), même voix dans Ma carte, Écrire et Répondre. Module nora-voix.js.
// Lancement : npx playwright test tests/v2-voix.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 740 } });

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const FR = { name: 'français France', lang: 'fr_FR', localService: true };   // écrit comme Chrome sur Android
const CA = { name: 'français Canada', lang: 'fr_CA', localService: true };
const THOMAS = { name: 'Thomas', lang: 'fr-FR', localService: true };
const LIGNE = { name: 'Voix en ligne', lang: 'fr-FR', localService: false };
const ANGLAISE = { name: 'English', lang: 'en-US', localService: true };
const CLE_CA = 'français Canada|fr-CA';

async function ouvrir(page, url, voix, donnees = {}) {
  await page.addInitScript((v) => {
    window.__lu = []; window.__arrets = 0;
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = ''; this.voice = null; } };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      paused: false, getVoices: () => v, pause() {}, resume() {}, cancel: () => { window.__arrets++; },
      speak: (u) => { window.__dernier = u; window.__lu.push([u.text, u.lang, u.voice && u.voice.name]); },
      addEventListener() {}, removeEventListener() {},
    } });
  }, voix);
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v);
  }, { onboardingDone: 'true', profilActuel: 'maison', carteQuestionAutisteFaite: 'true', userPrenom: 'Camille', ...donnees });
  await page.goto(url);
}
const cle = (page) => page.evaluate(() => localStorage.getItem('voixLecture'));
const radio = (page, nom) => page.locator('#voixListe').getByRole('radio', { name: nom });
const ESSAI = "Bonjour. J'ai besoin d'un peu de calme.";

test('la liste : automatique cochée, seulement les voix françaises sans internet ; choisir enregistre tout de suite', async ({ page }) => {
  await ouvrir(page, '/parametres.html', [ANGLAISE, LIGNE, CA, FR]);
  await expect(page.locator('#voixResume')).toHaveText('Automatique');
  await page.locator('#cardVoix').click();
  await expect(page.locator('#voixListe .nora-choix-nom')).toHaveText(['AutomatiqueNora choisit une voix du téléphone', 'FrançaisCanada', 'FrançaisFrance']);
  await expect(radio(page, 'Automatique')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#voixNote')).toContainText('ne dit pas à Nora si une voix est féminine ou masculine');
  await radio(page, 'Canada').click();
  expect(await cle(page)).toBe(CLE_CA);
  await expect(radio(page, 'Canada')).toHaveAttribute('aria-checked', 'true');
  await page.locator('#btnFermerVoix').click();
  await expect(page.locator('#voixResume')).toHaveText('Français (Canada)');
  await page.reload();
  await expect(page.locator('#voixResume')).toHaveText('Français (Canada)');
  await page.locator('#cardVoix').click();
  await radio(page, 'Automatique').click();
  expect(await cle(page)).toBeNull();
});

test('« Écouter » : la bonne voix et la bonne langue, sans changer le choix ; « Arrêter » ; une seule à la fois ; coupé en fermant', async ({ page }) => {
  await ouvrir(page, '/parametres.html', [FR, CA]);
  await page.locator('#cardVoix').click();
  const e = page.locator('.voix-ecouter');
  await e.nth(2).click();
  expect(await page.evaluate(() => window.__lu)).toEqual([[ESSAI, 'fr-CA', 'français Canada']]);
  await expect(e.nth(2)).toHaveText('Arrêter');
  expect(await cle(page)).toBeNull();
  await e.nth(0).click();
  await expect(e.nth(2)).toHaveText('Écouter');
  expect((await page.evaluate(() => window.__lu))[1]).toEqual([ESSAI, 'fr-FR', 'français France']);
  await e.nth(0).click();
  await expect(e.nth(0)).toHaveText('Écouter');
  expect(await page.evaluate(() => window.__lu.length)).toBe(2);
  await e.nth(1).click();
  await page.evaluate(() => window.__dernier.onend());
  await expect(e.nth(1)).toHaveText('Écouter');
  await e.nth(1).click();
  const avant = await page.evaluate(() => window.__arrets);
  await page.evaluate(() => { history.back(); });
  await expect(page.locator('#voixModal')).not.toHaveClass(/visible/);
  expect(await page.evaluate(() => window.__arrets)).toBeGreaterThan(avant);
  expect(page.url()).toContain('parametres');
});

test('une seule voix, puis aucune : la ligne reste et explique', async ({ page }) => {
  await ouvrir(page, '/parametres.html', [FR, LIGNE]);
  await expect(page.locator('#voixResume')).toHaveText('Une seule voix sur ce téléphone');
  await page.locator('#cardVoix').click();
  await expect(page.locator('#voixAide')).toContainText('une seule voix française');
  await expect(page.locator('#voixListe [role="radio"]')).toHaveCount(1);
  await radio(page, 'France').click();
  expect(await cle(page)).toBeNull();

  const p2 = await page.context().newPage();
  await ouvrir(p2, '/parametres.html', [ANGLAISE, LIGNE]);
  await expect(p2.locator('#voixResume')).toHaveText('Aucune voix française sur ce téléphone');
  await p2.locator('#cardVoix').click();
  await expect(p2.locator('#voixAide')).toContainText('tout le reste marche');
  await expect(p2.locator('.voix-ecouter')).toHaveCount(0);
});

const PAGES = [
  ['ma-carte?s=maison', async (p) => { await p.locator('#btn-lire').click(); }],
  ['ecrire.html', async (p) => { await p.locator('#champ').fill('Bonjour'); await p.locator('#btn-lire').click(); }],
  ['repondre.html', async (p) => { await p.locator('#consigne').click(); }],
];
for (const [url, lire] of PAGES) {
  test(`${url} : lit avec la voix choisie ; si elle a disparu, avec la voix automatique`, async ({ page }) => {
    await ouvrir(page, '/' + url, [FR, CA], { voixLecture: CLE_CA });
    await lire(page);
    await expect.poll(() => page.evaluate(() => window.__lu.length)).toBeGreaterThan(0);
    expect((await page.evaluate(() => window.__lu))[0].slice(1)).toEqual(['fr-CA', 'français Canada']);
    const p2 = await page.context().newPage();
    await ouvrir(p2, '/' + url, [THOMAS, FR], { voixLecture: CLE_CA });
    await lire(p2);
    await expect.poll(() => p2.evaluate(() => window.__lu.length)).toBeGreaterThan(0);
    expect((await p2.evaluate(() => window.__lu))[0].slice(1)).toEqual(['fr-FR', 'Thomas']);
    expect(await cle(p2), 'le choix est gardé au cas où la voix revient').toBe(CLE_CA);
  });
}

test('voix choisie disparue : Paramètres le dit et montre Automatique', async ({ page }) => {
  await ouvrir(page, '/parametres.html', [THOMAS, FR], { voixLecture: CLE_CA });
  await expect(page.locator('#voixResume')).toHaveText('Automatique');
  await page.locator('#cardVoix').click();
  await expect(page.locator('#voixAide')).toContainText("n'est plus sur ce téléphone");
  await expect(radio(page, 'Automatique')).toHaveAttribute('aria-checked', 'true');
});

test('féminine ou masculine : seulement si le nom le dit en toutes lettres ; deux noms pareils sont numérotés', async ({ page }) => {
  const v = (name, lang = 'fr-FR') => ({ name, lang, localService: true });
  await ouvrir(page, '/parametres.html', [v('Voix femme'), v('French Male 1'), v('Amélie', 'fr-CA'), v('Malek'), v('français A'), v('français B')]);
  expect(await page.evaluate(() => NoraVoix.presentees().map((x) => x.nom + ' / ' + x.detail))).toEqual([
    'Voix femme / France, voix féminine', 'Français / France, voix masculine', 'Amélie / Canada', 'Malek / France', 'Français 1 / France', 'Français 2 / France']);
});

test('sauvegarde : le choix part et revient ; une valeur piégée est refusée ; un nom piégé s\'affiche comme du texte', async ({ page }) => {
  await ouvrir(page, '/parametres.html', [{ name: '<img src=x onerror="window.__pirate=1">', lang: 'fr-FR', localService: true }, CA], { voixLecture: CLE_CA });
  const s = await page.evaluate(() => JSON.parse(JSON.stringify(NoraStore.exportBackup())));
  await page.evaluate(() => localStorage.removeItem('voixLecture'));
  expect(await page.evaluate((x) => NoraStore.importBackup(x).ok, s)).toBe(true);
  expect(await cle(page)).toBe(CLE_CA);
  const pirate = JSON.parse(JSON.stringify(s).split(CLE_CA).join('<b>x</b>|fr-FR'));
  await page.evaluate((x) => NoraStore.importBackup(x), pirate);
  expect(await cle(page)).not.toBe('<b>x</b>|fr-FR');
  await page.locator('#cardVoix').click();
  await expect(page.locator('#voixListe img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

for (const w of [360, 411]) {
  test(`${w} px : la fenêtre tient, boutons de 44 px, clavier, axe ; « Comprendre » entier dans Capacités (texte 100 à 130 %)`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 740 });
    await ouvrir(page, '/parametres.html', [FR, CA]);
    await page.locator('#cardVoix').focus();
    await page.keyboard.press('Enter');
    for (const b of await page.locator('#voixModal button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await radio(page, 'Automatique').focus();
    await page.keyboard.press('ArrowDown');
    expect(await cle(page)).toBe('français France|fr-FR');
    await page.addScriptTag({ path: AXE });
    const r = await page.evaluate(() => axe.run('#voixModal', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
    expect(r.violations.map((x) => x.id + ' ' + x.nodes[0].target)).toEqual([]);

    for (const zoom of [100, 115, 130]) {
      await page.goto('/capacites.html');
      await page.addStyleTag({ content: `html{font-size:${zoom}%}` });
      await page.waitForTimeout(200);
      const coupes = await page.evaluate(() => [...document.querySelectorAll('.cap-nom')].flatMap((e) => {
        const t = e.firstChild;
        return [...t.data.matchAll(/\p{L}{3,}/gu)].filter((m) => {
          const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length);
          return new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size > 1;
        }).map((m) => m[0]);
      }));
      expect(coupes, zoom + ' %').toEqual([]);
    }
  });
}
