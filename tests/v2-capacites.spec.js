import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 6 de la V2 : « Ce que je peux faire maintenant » (capacites.html).
// Lancement : npx playwright test tests/v2-capacites.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/capacites.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule)
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
async function ouvrir(page, donnees = {}) {
  await preparer(page, donnees);
  await page.goto(URL);
  await expect(page.locator('.rond').first()).toBeAttached();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const VIDE = { impossible: [], difficile: [], possible: [], incertain: [] };
const rond = (page, capacite, mot) => page.getByRole('radio', { name: `${capacite} : ${mot}`, exact: true });

test('19 capacités en 5 groupes, dans l\'ordre ; un radiogroup par capacité, 4 ronds ; un seul h1', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Ce que je peux faire maintenant');
  expect(await page.locator('h2').allTextContents()).toEqual(['Communiquer', 'Bouger', 'Avec les autres', 'Penser et décider', "Ce qui m'entoure"]);
  expect(await page.locator('.cap-li').count()).toBe(19);
  expect(await page.locator('[role="radiogroup"]').count()).toBe(19);
  expect(await page.locator('[role="radio"]').count()).toBe(19 * 4);
  expect(await page.locator('.nora-groupe').evaluateAll((g) => g.map((s) => s.querySelectorAll('.cap-li').length))).toEqual([5, 6, 2, 4, 2]);
  expect(await page.locator('main').count()).toBe(1);
  // Chaque groupe est nommé par le nom de sa capacité, chaque rond a un nom complet
  const g = page.getByRole('radiogroup', { name: 'Parler', exact: true });
  await expect(g).toHaveCount(1);
  expect(await g.getByRole('radio').evaluateAll((r) => r.map((x) => x.getAttribute('aria-label')))).toEqual(
    ['Parler : impossible', 'Parler : difficile', 'Parler : possible', 'Parler : peut-être']);
  await expect(page.getByRole('radiogroup', { name: 'Supporter le bruit' })).toHaveCount(1);
  await expect(page.getByRole('radiogroup', { name: 'Supporter la lumière' })).toHaveCount(1);
  await expect(page.getByRole('radiogroup', { name: 'M\'asseoir' })).toHaveCount(0);
});

test('emojis : 🔊 et 💡 pour bruit et lumière, tous masqués au lecteur d\'écran', async ({ page }) => {
  await ouvrir(page);
  const emojis = await page.locator('.cap-li').evaluateAll((l) => l.map((li) => [li.querySelector('.cap-nom').textContent, li.querySelector('.nora-choix-emoji')?.textContent || '']));
  expect(emojis.find((e) => e[0] === 'Supporter le bruit')[1]).toBe('🔊');
  expect(emojis.find((e) => e[0] === 'Supporter la lumière')[1]).toBe('💡');
  expect(emojis.every((e) => e[1].length > 0)).toBe(true);
  expect(await page.locator('.nora-choix-emoji:not([aria-hidden="true"])').count()).toBe(0);
  expect(await page.locator('.sym:not([aria-hidden="true"]), .mot:not([aria-hidden="true"])').count()).toBe(0);
});

test('choisir, changer, décocher en retouchant, retrouver : chaque choix est écrit tout de suite', async ({ page }) => {
  await ouvrir(page);
  const parler = rond(page, 'Parler', 'possible');
  await expect(parler).toHaveAttribute('aria-checked', 'false');
  await parler.click();
  await expect(parler).toHaveAttribute('aria-checked', 'true');
  expect(await stocke(page, 'currentCapacites')).toEqual({ ...VIDE, possible: ['Parler'] });
  // Un autre rond de la même capacité remplace le premier
  await rond(page, 'Parler', 'difficile').click();
  await expect(parler).toHaveAttribute('aria-checked', 'false');
  expect(await stocke(page, 'currentCapacites')).toEqual({ ...VIDE, difficile: ['Parler'] });
  await rond(page, 'Marcher', 'impossible').click();
  await rond(page, 'Lire', 'peut-être').click();
  expect(await stocke(page, 'currentCapacites')).toEqual({ impossible: ['Marcher'], difficile: ['Parler'], possible: [], incertain: ['Lire'] });
  await page.reload();
  await expect(rond(page, 'Marcher', 'impossible')).toHaveAttribute('aria-checked', 'true');
  await expect(rond(page, 'Lire', 'peut-être')).toHaveAttribute('aria-checked', 'true');
  // Un nouvel appui sur l'état déjà choisi le décoche
  await rond(page, 'Marcher', 'impossible').click();
  await expect(rond(page, 'Marcher', 'impossible')).toHaveAttribute('aria-checked', 'false');
  expect(await stocke(page, 'currentCapacites')).toEqual({ impossible: [], difficile: ['Parler'], possible: [], incertain: ['Lire'] });
  // Tout décoché : le format reste celui de la V1 (4 listes vides)
  await rond(page, 'Parler', 'difficile').click();
  await rond(page, 'Lire', 'peut-être').click();
  expect(await stocke(page, 'currentCapacites')).toEqual(VIDE);
});

test('format de currentCapacites : objet à 4 listes de textes, lisible par l\'ancienne page Capacités', async ({ page }) => {
  await ouvrir(page);
  await rond(page, 'Rester debout', 'possible').click();
  await rond(page, 'Supporter le bruit', 'difficile').click();
  const v = await stocke(page, 'currentCapacites');
  expect(Object.keys(v).sort()).toEqual(['difficile', 'impossible', 'incertain', 'possible']);
  for (const k of Object.keys(v)) { expect(Array.isArray(v[k])).toBe(true); v[k].forEach((t) => expect(typeof t).toBe('string')); }
  expect(v.possible).toEqual(['Rester debout']);
  expect(v.difficile).toEqual(['Supporter le bruit']);
});

test('statuts déjà enregistrés (ancienne liste, autre accord) : retrouvés', async ({ page }) => {
  await ouvrir(page, { profilAccord: 'feminin', currentCapacites: { impossible: ['Être touché(e)', 'Parler'], difficile: [], possible: ['M\'asseoir', 'Lire'], incertain: [] } });
  await expect(page.getByRole('radiogroup', { name: 'Être touchée' })).toHaveCount(1);
  await expect(rond(page, 'Être touchée', 'impossible')).toHaveAttribute('aria-checked', 'true');
  await expect(rond(page, 'Parler', 'impossible')).toHaveAttribute('aria-checked', 'true');
  await expect(rond(page, 'Lire', 'possible')).toHaveAttribute('aria-checked', 'true');
  // « M'asseoir » n'est plus dans les listes, mais Ma carte le montre : l'écran aussi, pour pouvoir l'enlever (v2.33)
  await expect(rond(page, 'M\'asseoir', 'possible')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#compteur')).toHaveText('4 choisies');
  // Un texte enregistré qui n'est pas une liste de textes est ignoré sans erreur
  await ouvrir(page, { currentCapacites: { impossible: 'oui', possible: [1, null, { a: 1 }] } });
  await expect(page.locator('#compteur')).toHaveText('Aucune choisie');
});

test('accord : « Être touché(e) » suit le profil, le texte enregistré est celui qu\'on lit', async ({ page }) => {
  for (const [accord, nom] of [['feminin', 'Être touchée'], ['masculin', 'Être touché'], ['neutre', 'Être touché(e)']]) {
    await ouvrir(page, { profilAccord: accord });
    await rond(page, nom, 'possible').click();
    expect((await stocke(page, 'currentCapacites')).possible, accord).toEqual([nom]);
  }
});

test('lecteur d\'écran : radiogroup nommé, aria-checked, compteur « 3 choisies » dans une zone polie', async ({ page }) => {
  await ouvrir(page);
  const compteur = page.locator('#compteur');
  await expect(compteur).toHaveAttribute('role', 'status');
  await expect(compteur).toHaveAttribute('aria-live', 'polite');
  await expect(compteur).toHaveText('Aucune choisie');
  await rond(page, 'Parler', 'possible').click();
  await expect(compteur).toHaveText('1 choisie');
  await rond(page, 'Lire', 'possible').click();
  await rond(page, 'Marcher', 'difficile').click();
  await expect(compteur).toHaveText('3 choisies');
  expect(await page.locator('[role="radio"][aria-checked]').count()).toBe(76);
  expect(await page.locator('[role="radiogroup"]:not([aria-labelledby])').count()).toBe(0);
  expect(await page.locator('.cap-tete[aria-hidden="true"]').count()).toBe(1);
});

test('flèches ← → : le choix passe au rond voisin, en boucle ; un seul arrêt de Tab par capacité', async ({ page }) => {
  await ouvrir(page);
  const groupe = page.getByRole('radiogroup', { name: 'Parler', exact: true });
  const tabs = () => groupe.getByRole('radio').evaluateAll((r) => r.map((x) => x.tabIndex));
  expect(await tabs()).toEqual([0, -1, -1, -1]);
  await rond(page, 'Parler', 'impossible').focus();
  await page.keyboard.press('ArrowRight');
  await expect(rond(page, 'Parler', 'difficile')).toHaveAttribute('aria-checked', 'true');
  await expect(rond(page, 'Parler', 'difficile')).toBeFocused();
  expect(await tabs()).toEqual([-1, 0, -1, -1]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(rond(page, 'Parler', 'peut-être')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight'); // boucle
  await expect(rond(page, 'Parler', 'impossible')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowLeft'); // boucle dans l'autre sens
  await expect(rond(page, 'Parler', 'peut-être')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(rond(page, 'Parler', 'possible')).toHaveAttribute('aria-checked', 'true');
  expect(await stocke(page, 'currentCapacites')).toEqual({ ...VIDE, possible: ['Parler'] });
  // Espace sur le rond choisi le décoche, et le focus reste dessus
  await page.keyboard.press('Space');
  await expect(rond(page, 'Parler', 'possible')).toHaveAttribute('aria-checked', 'false');
  await expect(rond(page, 'Parler', 'possible')).toBeFocused();
  expect(await tabs()).toEqual([-1, -1, 0, -1]);
  expect(await stocke(page, 'currentCapacites')).toEqual(VIDE);
});

test('au clavier : Tab = Accueil, 19 capacités (un arrêt chacune), Ajouter une capacité, Enregistrer', async ({ page }) => {
  await ouvrir(page);
  const attendus = await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter((e) => e.tabIndex >= 0 && e.offsetParent !== null).length);
  expect(attendus).toBe(1 + 19 + 1 + 1); // Accueil, 19 capacités, Ajouter une capacité, Enregistrer
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))).toBe('Accueil');
  await page.keyboard.press('Tab');
  const premier = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { nom: e.getAttribute('aria-label'), vu: e.matches(':focus-visible'), w: s.outlineWidth, st: s.outlineStyle }; });
  expect(premier.nom).toBe('Parler : impossible');
  expect(premier.vu && premier.w === '3px' && premier.st === 'solid').toBe(true);
  await page.keyboard.press('Enter');
  await expect(rond(page, 'Parler', 'impossible')).toHaveAttribute('aria-checked', 'true');
});

test('« Tout enlever » puis « Les remettre » : sans fenêtre, sur la ligne du compteur, focus suivi', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('#btn-enlever')).toBeHidden();
  await rond(page, 'Parler', 'possible').click();
  await rond(page, 'Marcher', 'impossible').click();
  await rond(page, 'Supporter la lumière', 'difficile').click();
  await expect(page.locator('#compteur')).toHaveText('3 choisies');
  const avant = await stocke(page, 'currentCapacites');

  await page.locator('#btn-enlever').click();
  expect(await page.locator('.nora-modal.visible, .nora-modal-overlay.visible, [role="dialog"]:visible').count()).toBe(0);
  await expect(page.locator('#compteur')).toHaveText('Aucune choisie');
  expect(await stocke(page, 'currentCapacites')).toEqual(VIDE);
  await expect(page.locator('#btn-enlever')).toBeHidden();
  await expect(page.locator('#btn-remettre')).toBeVisible();
  await expect(page.locator('#btn-remettre')).toBeFocused();
  const y = (s) => page.locator(s).evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(Math.abs((await y('#btn-remettre')) - (await y('#compteur')))).toBeLessThan(20);

  await page.locator('#btn-remettre').click();
  await expect(page.locator('#compteur')).toHaveText('3 choisies');
  expect(await stocke(page, 'currentCapacites')).toEqual(avant);
  await expect(page.locator('#btn-remettre')).toBeHidden();
  await expect(page.locator('#btn-enlever')).toBeFocused();
  await expect(rond(page, 'Marcher', 'impossible')).toHaveAttribute('aria-checked', 'true');

  // Toucher un rond après « Tout enlever » : on ne peut plus revenir en arrière
  await page.locator('#btn-enlever').click();
  await rond(page, 'Lire', 'possible').click();
  await expect(page.locator('#btn-remettre')).toBeHidden();
});

test('un seul bouton « Enregistrer » ; pas de « Tout effacer » ; il revient à la page d\'où l\'on vient', async ({ page }) => {
  await preparer(page);
  await page.goto('/ma-carte.html');
  await page.evaluate(() => { location.href = '/capacites.html'; });
  await expect(page.locator('#btn-enregistrer')).toBeVisible();
  expect(await page.getByRole('button', { name: 'Enregistrer' }).count()).toBe(1);
  expect(await page.getByText('Tout effacer').count()).toBe(0);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
});

test('mots au-dessus des colonnes, avec la forme : ✕ Impossible, ~ Difficile, ✓ Possible, ? Peut-être ; règle sous le titre', async ({ page }) => {
  await ouvrir(page);
  const tete = await page.locator('.cap-col').allTextContents();
  // Le mot, puis le symbole dessous (essais V2, 20/12).
  expect(tete).toEqual(['Impossible✕', 'Difficile~', 'Possible✓', 'Peut-être?']);
  await expect(page.locator('main .consigne')).toHaveText("Touche un rond pour choisir. Touche-le encore pour l'enlever.");
  // Les quatre mots ne se chevauchent pas
  const boites = await page.locator('.cap-col').evaluateAll((c) => c.map((e) => { const r = e.getBoundingClientRect(); return { x1: r.left, x2: r.right, y1: r.top, y2: r.bottom }; }));
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = boites[i], b = boites[j];
    const dedans = a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
    expect(dedans, `mots ${i} et ${j} qui se chevauchent`).toBe(false);
  }
  for (const b of boites) { expect(b.x1).toBeGreaterThanOrEqual(0); expect(b.x2).toBeLessThanOrEqual(375); }
  await expectColonnesCentrees(page);
  // La tête de colonnes reste visible quand on défile, sous le titre
  await page.evaluate(() => window.scrollTo(0, 900));
  const m = await page.evaluate(() => ({ tete: document.querySelector('.cap-tete').getBoundingClientRect().top, entete: document.getElementById('entete').getBoundingClientRect().bottom }));
  expect(Math.round(m.tete)).toBe(Math.round(m.entete));
});

test('couleurs des 4 états : exactement celles décidées, avec la forme dans le rond choisi, jamais sur crème', async ({ page }) => {
  await ouvrir(page);
  const attendu = { impossible: 'rgb(245, 160, 154)', difficile: 'rgb(242, 181, 102)', possible: 'rgb(159, 211, 160)', 'peut-être': 'rgb(185, 192, 204)' };
  const forme = { impossible: '✕', difficile: '~', possible: '✓', 'peut-être': '?' };
  for (const mot of Object.keys(attendu)) {
    const r = rond(page, 'Parler', mot);
    await r.click();
    const s = await r.evaluate((e) => ({ fond: getComputedStyle(e).backgroundColor, sym: getComputedStyle(e.querySelector('.sym')).visibility, texte: e.querySelector('.sym').textContent, parent: getComputedStyle(document.body).backgroundColor }));
    expect(s.fond, mot).toBe(attendu[mot]);
    expect(s.sym).toBe('visible');
    expect(s.texte).toBe(forme[mot]);
  }
  // Le rond non choisi est vide (transparent) et sans symbole visible
  const vide = await rond(page, 'Lire', 'possible').evaluate((e) => ({ fond: getComputedStyle(e).backgroundColor, sym: getComputedStyle(e.querySelector('.sym')).visibility }));
  expect(vide).toEqual({ fond: 'rgba(0, 0, 0, 0)', sym: 'hidden' });
  // Ces couleurs n'existent que sur la page des capacités ; aucune autre teinte hors des variables
  const source = fs.readFileSync('capacites.html', 'utf8');
  const hex = new Set(source.slice(source.indexOf('<style>'), source.indexOf('</style>')).match(/#[0-9a-fA-F]{3,8}\b/g));
  expect([...hex].map((h) => h.toLowerCase()).sort()).toEqual(['#9fd3a0', '#b9c0cc', '#f2b566', '#f5a09a']);
});

test('images dans les listes : « Sans image » masque les emojis, les noms restent', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.nora-choix-emoji').first()).toBeVisible();
  await ouvrir(page, { profilPictos: 'sans' });
  await expect(page.locator('.nora-choix-emoji').first()).toBeHidden();
  await expect(page.locator('.cap-nom').first()).toBeVisible();
  expect(await page.locator('.nora-groupe-titre img, .nora-groupe-titre svg').count()).toBe(0);
});

test('réglages de la situation : visibles, ordre, capacités ajoutées dans « Ajoutés par moi »', async ({ page }) => {
  await ouvrir(page, {
    profilActuel: 'travail',
    contexte_travail: {
      capacites: {
        inclure: true,
        visibles: ['parler', 'lire', 'marcher', 'custom_1'],
        ordre: ['lire', 'parler'],
        personnalisees: [{ id: 'custom_1', emoji: '🧸', nom: 'Câliner mon doudou', custom: true }, { id: 'custom_2', emoji: '🪑', nom: 'Cachée', custom: true }],
      },
    },
  });
  expect(await page.locator('.cap-nom').allTextContents()).toEqual(['Lire', 'Parler', 'Marcher', 'Câliner mon doudou']);
  expect(await page.locator('h2').allTextContents()).toEqual(['Communiquer', 'Bouger', 'Ajoutés par moi']);
  await rond(page, 'Câliner mon doudou', 'possible').click();
  expect(await stocke(page, 'currentCapacites')).toEqual({ ...VIDE, possible: ['Câliner mon doudou'] });
  await page.reload();
  await expect(rond(page, 'Câliner mon doudou', 'possible')).toHaveAttribute('aria-checked', 'true');
});

test('liste « visibles » vide et jamais réglée : tout est visible ; réglée vide : rien', async ({ page }) => {
  await ouvrir(page, { profilActuel: 'maison', contexte_maison: { capacites: { inclure: true, visibles: [], personnalisees: [] } } });
  expect(await page.locator('.cap-li').count()).toBe(19);
  await preparer(page, { profilActuel: 'maison', contexte_maison: { _userConfigured: true, capacites: { inclure: true, visibles: [], personnalisees: [] } } });
  await page.goto(URL);
  await expect(page.locator('#compteur')).toHaveText('Aucune choisie');
  expect(await page.locator('.cap-li').count()).toBe(0);
});

test('sécurité : une capacité ajoutée avec <img onerror> (nom et emoji) s\'affiche comme du texte', async ({ page }) => {
  await ouvrir(page, { contexte_exterieur: { capacites: { inclure: true, visibles: ['custom_x'], personnalisees: [{ id: 'custom_x', emoji: IMG, nom: IMG }] } } });
  await expect(page.locator('.cap-nom')).toHaveText(IMG);
  await expect(page.locator('.nora-choix-emoji')).toHaveText(IMG);
  await expect(page.getByRole('radiogroup', { name: IMG })).toHaveCount(1);
  await rond(page, IMG, 'impossible').click();
  expect(await stocke(page, 'currentCapacites')).toEqual({ ...VIDE, impossible: [IMG] });
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
  expect(await page.locator('main img').count()).toBe(0);
  await page.reload();
  await expect(rond(page, IMG, 'impossible')).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
});

test('la maison est celle dessinée dans nora-common.css, pas l\'emoji', async ({ page }) => {
  await ouvrir(page);
  const maison = page.getByRole('button', { name: 'Accueil' });
  await expect(maison).toHaveClass(/header-icon/);
  expect(await maison.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('svg');
  expect((await maison.innerText()).trim()).toBe('');
  expect(await page.locator('header').innerText()).not.toContain('🏠');
});

test('toutes les tailles en rem : à texte 150 %, les textes grandissent ; aucune taille en px dans la page', async ({ page }) => {
  const source = fs.readFileSync('capacites.html', 'utf8');
  const style = source.slice(source.indexOf('<style>'), source.indexOf('</style>'));
  expect(style).not.toMatch(/font-size:\s*[\d.]+px/);
  expect(style).not.toMatch(/(?<![\w-])(width|height|min-height|min-width|gap)\s*:\s*[\d.]+px/);
  await ouvrir(page);
  const taille = (s) => page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const avant = { nom: await taille('.cap-nom'), h1: await taille('h1'), groupe: await taille('.nora-groupe-titre'), compteur: await taille('#compteur') };
  await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
  expect(await taille('.cap-nom')).toBeCloseTo(avant.nom * 1.5, 0);
  expect(await taille('h1')).toBeCloseTo(avant.h1 * 1.5, 0);
  expect(await taille('.nora-groupe-titre')).toBeCloseTo(avant.groupe * 1.5, 0);
  expect(await taille('#compteur')).toBeCloseTo(avant.compteur * 1.5, 0);
});

// Chaque colonne : mot au-dessus, symbole plus gros dessous, tous deux centrés sur le rond de leur colonne.
async function expectColonnesCentrees(page) {
  const c = await page.evaluate(() => {
    const ronds = Array.from(document.querySelector('.cap-li').querySelectorAll('.rond')).map((e) => e.getBoundingClientRect());
    return Array.from(document.querySelectorAll('.cap-col')).map((col, i) => {
      const mot = col.querySelector('.cap-mot').getBoundingClientRect(), sym = col.querySelector('b').getBoundingClientRect();
      const centre = (r) => (r.left + r.right) / 2;
      return { mot: centre(mot) - centre(ronds[i]), sym: centre(sym) - centre(ronds[i]), dessous: sym.top >= mot.bottom - 0.5,
               plusGros: parseFloat(getComputedStyle(col.querySelector('b')).fontSize) > parseFloat(getComputedStyle(col.querySelector('.cap-mot')).fontSize) };
    });
  });
  for (const col of c) {
    expect(Math.abs(col.mot)).toBeLessThanOrEqual(1);
    expect(Math.abs(col.sym)).toBeLessThanOrEqual(1);
    expect(col.dessous && col.plusGros).toBe(true);
  }
}
test('360×640 : les quatre colonnes restent centrées sur leurs ronds, sans se chevaucher ni déborder', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await ouvrir(page);
  await expectColonnesCentrees(page);
  const boites = await page.locator('.cap-col').evaluateAll((c) => c.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }));
  for (let i = 1; i < 4; i++) expect(boites[i][0] - boites[i - 1][1]).toBeGreaterThanOrEqual(2);   // un vrai espace entre deux mots
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('375×667 : ronds de 44 px, 8 px entre deux ronds (côte à côte et d\'une ligne à l\'autre), nom à côté des ronds', async ({ page }) => {
  await ouvrir(page);
  const m = await page.evaluate(() => {
    const boite = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right }; };
    const lis = Array.from(document.querySelectorAll('.nora-groupe')[0].querySelectorAll('.cap-li'));
    const lignes = lis.map((li) => Array.from(li.querySelectorAll('.rond')).map(boite));
    const nom = boite(lis[0].querySelector('.cap-nom'));
    return { lignes, nom };
  });
  for (const l of m.lignes) {
    for (const r of l) { expect(r.w).toBeCloseTo(44, 0); expect(r.h).toBeCloseTo(44, 0); }
    for (let i = 1; i < l.length; i++) expect(l[i].x - l[i - 1].r).toBeCloseTo(8, 0);
    expect(l[3].r).toBeLessThanOrEqual(375 - 16 + 0.5);
  }
  for (let i = 1; i < m.lignes.length; i++) expect(m.lignes[i][0].y - m.lignes[i - 1][0].b).toBeGreaterThanOrEqual(8 - 0.5);
  // Le nom est à gauche des ronds (même ligne), pas au-dessus
  expect(m.nom.r).toBeLessThanOrEqual(m.lignes[0][0].x + 0.5);
  // Aucun rond vide ne contient du texte lu : les ronds n'ont pas de mot visible à cette largeur
  expect(await page.locator('.rond .mot').first().isVisible()).toBe(false);
});

test('188×333 (zoom 200 %) : nom au-dessus, ronds dessous, avec le mot ; 44 px de haut, 8 px d\'écart, rien ne dépasse', async ({ page }) => {
  await page.setViewportSize({ width: 188, height: 333 });
  await ouvrir(page, { currentCapacites: { ...VIDE, impossible: ['Parler'] } });
  const m = await page.evaluate(() => {
    const boite = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right }; };
    const lis = Array.from(document.querySelectorAll('.cap-li'));
    return {
      lignes: lis.map((li) => ({ nom: boite(li.querySelector('.cap-nom')), ronds: Array.from(li.querySelectorAll('.rond')).map(boite) })),
      tete: getComputedStyle(document.querySelector('.cap-tete')).display,
      doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  expect(m.tete).toBe('none');
  expect(m.doc).toBeLessThanOrEqual(0);
  for (const l of m.lignes) {
    for (const r of l.ronds) { expect(r.h).toBeGreaterThanOrEqual(44 - 0.5); expect(r.w).toBeGreaterThanOrEqual(44); expect(r.r).toBeLessThanOrEqual(188 + 0.5); expect(r.x).toBeGreaterThanOrEqual(0); }
    expect(l.nom.b).toBeLessThanOrEqual(l.ronds[0].y + 0.5); // nom au-dessus
    expect(l.ronds[1].x - l.ronds[0].r).toBeGreaterThanOrEqual(8 - 0.5);
    expect(l.ronds[2].y - l.ronds[0].b).toBeGreaterThanOrEqual(8 - 0.5);
  }
  for (let i = 1; i < m.lignes.length; i++) expect(m.lignes[i].nom.y - m.lignes[i - 1].ronds[3].b).toBeGreaterThanOrEqual(8 - 0.5);
  // Le mot est écrit dans chaque rond, le symbole aussi
  await expect(page.getByRole('radio', { name: 'Parler : impossible', exact: true }).locator('.mot')).toBeVisible();
  expect(await page.locator('.rond .sym').first().evaluate((e) => getComputedStyle(e).visibility)).toBe('visible');
});

const TAILLES = [
  { nom: '375×667', width: 375, height: 667 },
  { nom: '188×333 (zoom 200 %)', width: 188, height: 333 },
];
for (const t of TAILLES) {
  for (const texte150 of [false, true]) {
    test(`pas de défilement latéral, rien de coupé, cibles de 44 px, en-tête et bas qui défilent s'ils sont trop grands — ${t.nom}${texte150 ? ', texte 150 %' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: t.width, height: t.height });
      await ouvrir(page, { currentCapacites: { ...VIDE, impossible: ['Parler'], incertain: ['Lire'] } });
      if (texte150) {
        await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      }
      const m = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // Les mots de l'en-tête sont centrés sur leurs ronds et peuvent en dépasser (rien n'est coupé : vérifié par le test des colonnes).
        coupes: Array.from(document.querySelectorAll('main *, .bas *, .entete *')).filter((e) => !e.matches('.cap-colonnes') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName),
        dehors: Array.from(document.querySelectorAll('button')).filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length,
        petits: Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent !== null).map((b) => { const r = b.getBoundingClientRect(); return [b.getAttribute('aria-label') || b.textContent.trim(), r.width, r.height]; }).filter((x) => x[1] < 43.5 || x[2] < 43.5),
        collants: ['entete', 'bas'].map((id) => {
          const e = document.getElementById(id);
          return { id, pos: getComputedStyle(e).position, h: e.getBoundingClientRect().height, quart: innerHeight / 4 };
        }),
      }));
      expect(m.doc).toBeLessThanOrEqual(0);
      expect(m.coupes).toEqual([]);
      expect(m.dehors).toBe(0);
      expect(m.petits).toEqual([]);
      for (const c of m.collants) {
        if (c.h > c.quart) expect(c.pos, `${c.id} trop grand pour rester collé`).toBe('static');
      }
    });
  }
}

test('à 375×667 l\'en-tête et le bas restent collés pendant le défilement ; le compteur reste en vue', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.scrollTo(0, 800));
  const m = await page.evaluate(() => ({
    entete: document.getElementById('entete').getBoundingClientRect().top,
    bas: document.getElementById('bas').getBoundingClientRect().bottom,
    haut: innerHeight,
  }));
  expect(m.entete).toBe(0);
  expect(Math.round(m.bas)).toBe(m.haut);
  await expect(page.locator('#btn-enregistrer')).toBeInViewport();
});

test('la flèche ▼ de nora-scroll.js laisse passer le toucher : aucun rond n\'est caché, large comme étroit', async ({ page }) => {
  await ouvrir(page);
  await page.waitForTimeout(500);
  for (const [w, h] of [[375, 667], [188, 333]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const y of [0, 300, 600, 900]) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      const cache = await page.evaluate(() => {
        const f = document.querySelector('.scroll-indicator');
        if (f && getComputedStyle(f).pointerEvents !== 'none') return ['pointer-events'];
        return Array.from(document.querySelectorAll('main button')).filter((b) => {
          const r = b.getBoundingClientRect();
          const x = r.left + r.width / 2, yy = r.top + r.height / 2;
          if (x < 0 || yy < 0 || x > innerWidth || yy > innerHeight) return false;
          const t = document.elementFromPoint(x, yy);
          return !t || (t !== b && !b.contains(t) && !!t.closest('.scroll-indicator'));
        }).length ? ['caché'] : [];
      });
      expect(cache, `${w} px, défilement ${y}`).toEqual([]);
    }
  }
});

test('axe-core : aucune violation (contrastes compris), avec des choix faits dans les 4 états', async ({ page }) => {
  await ouvrir(page, { currentCapacites: { impossible: ['Parler'], difficile: ['Lire'], possible: ['Marcher'], incertain: ['Me lever'] } });
  await page.addScriptTag({ path: AXE });
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

test('axe-core à 188 px (ronds avec mots) : aucune violation', async ({ page }) => {
  await page.setViewportSize({ width: 188, height: 333 });
  await ouvrir(page, { currentCapacites: { impossible: ['Parler'], difficile: ['Lire'], possible: ['Marcher'], incertain: ['Me lever'] } });
  await page.addScriptTag({ path: AXE });
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

