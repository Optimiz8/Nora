import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot 13 de la V2 : l'écran « Répondre » (repondre.html), fusionné avec les Phrases prêtes (retours des essais, groupe 6).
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
const son = (page) => page.locator('#cadre .son');
const plein = (page) => page.locator('#plein');
// Le texte agrandi du téléphone est déjà là à l'ouverture : la page recalcule ses tailles (événement resize).
const taille = async (page, pourcent) => { await page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` }); await page.evaluate(() => window.dispatchEvent(new Event('resize'))); };
const largeur = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const LONGUE = "Je suis temporairement mutique. Je vous entends mais je ne peux pas répondre verbalement. C'est involontaire et ça peut être transitoire.";

// Retours des essais V2, groupe 6 (23/12) : un seul écran pour Répondre et les Phrases prêtes,
// en-tête des pages V2, un seul bouton de son, « Agrandir », une phrase prête s'ouvre en plein écran.

/* ---------- L'écran ---------- */

test('en-tête V2 (titre « Répondre » et Accueil), les 7 mots, la consigne, les phrases prêtes dessous ; plus d\'interrupteur', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('header h1')).toHaveText('Répondre');
  await expect(page.locator('header').getByRole('button', { name: 'Accueil' })).toHaveAttribute('data-nora-go', 'index.html');
  expect(await page.locator('[data-rep]').allTextContents()).toEqual(REPONSES.map((r) => r[0]));
  expect(await page.locator('.consigne').evaluate((p) => p.innerHTML)).toBe("Une question simple à la fois.<br>Je réponds en touchant l'écran.");
  await expect(page.locator('#grand')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Agrandir en plein écran' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Phrases prêtes' })).toBeVisible();
  for (const ancien of ['Affichage', 'Voix', 'Autres phrases prêtes ›', '‹ Ma carte', '‹ Accueil', 'Lire à voix haute', 'Montrer en grand']) {
    await expect(page.getByRole('button', { name: ancien, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole('radio')).toHaveCount(0);
});

for (const [mot, phrase] of REPONSES) {
  test(`« ${mot} » s'écrit dans le cadre du haut, les 7 réponses restent dessous, « Agrandir » apparaît`, async ({ page }) => {
    await ouvrir(page);
    await reponse(page, mot).click();
    await expect(page.locator('#grand-texte')).toHaveText(phrase);
    await expect(page.locator('#consigne')).toBeHidden();
    expect(await page.locator('[data-rep]:visible').count()).toBe(7);
    await expect(reponse(page, mot)).toHaveAttribute('aria-current', 'true');
    expect(await page.locator('[data-rep][aria-current="true"]').count()).toBe(1);
    expect(await page.locator('#grand-texte').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(24);
    const m = await page.locator('#grand-texte').boundingBox();
    expect(m.y + m.height).toBeLessThanOrEqual((await reponse(page, 'OUI').boundingBox()).y);
    await expect(page.getByRole('button', { name: 'Agrandir en plein écran' })).toBeVisible();
  });
}

test('enchaîner trois réponses sans revenir en arrière, son allumé : OUI, JE N\'AI PAS COMPRIS, NON', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  await reponse(page, "JE N'AI PAS COMPRIS").click();
  await reponse(page, 'NON').click();
  await expect(page.locator('#grand-texte')).toHaveText('Non.');
  await expect(reponse(page, 'NON')).toBeFocused();
  await expect(reponse(page, 'OUI')).toHaveAttribute('aria-current', 'false');
  expect((await lus(page)).map((x) => x.text)).toEqual(['Oui.', "Je n'ai pas compris.", 'Non.']);
  await expect(page).toHaveURL(/repondre(\.html)?$/);
});

test('toucher le mot ou le fond ne fait rien (pas de geste caché)', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  await page.locator('#grand-texte').click();
  await page.locator('#cadre').click({ position: { x: 20, y: 20 } });
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  await expect(plein(page)).toBeHidden();
  expect((await lus(page)).length).toBe(1);
});

for (const allume of [false, true]) {
  test(`toucher la consigne la lit à voix haute, son ${allume ? 'allumé' : 'coupé'} ; le réglage du son et la consigne ne changent pas`, async ({ page }) => {
    await ouvrir(page, [VOIX_LOCALE], { repondreVoix: allume });
    const consigne = page.locator('#consigne');
    const avant = await consigne.boundingBox();
    await consigne.click();
    await expect.poll(async () => (await lus(page)).map((x) => x.text)).toEqual(["Une question simple à la fois. Je réponds en touchant l'écran."]);
    await expect(son(page)).toHaveAttribute('aria-pressed', String(allume));
    await expect(consigne).toBeVisible();
    expect(await consigne.boundingBox()).toEqual(avant);
  });
}

test('toucher la consigne sans voix française : la page le dit, rien ne sort du cadre, une réponse efface le message', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await ouvrir(page, [VOIX_SERVEUR]);
  await page.locator('#consigne').click();
  await expect(page.locator('#consigne-parle')).toContainText('rien n\'est lu');
  expect(await page.locator('#cadre').evaluate((c) => c.scrollHeight - c.clientHeight)).toBeLessThanOrEqual(1);
  await reponse(page, 'OUI').click();
  await expect(page.locator('#consigne-parle')).toBeHidden();
  expect(await lus(page)).toEqual([]);
});

test('tailles : réponses, phrases, son et Agrandir d\'au moins 48 px ; OUI et NON côte à côte ; aucun mot sous les icônes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await ouvrir(page);
  await reponse(page, 'OUI').click();
  const petits = await page.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent)
    .map((b) => ({ n: b.getAttribute('aria-label') || b.textContent.trim(), r: b.getBoundingClientRect() }))
    .filter((x) => x.r.height < 47.5 || x.r.width < 47.5).map((x) => x.n));
  expect(petits).toEqual([]);
  const oui = await reponse(page, 'OUI').boundingBox();
  const non = await reponse(page, 'NON').boundingBox();
  expect(Math.abs(oui.y - non.y)).toBeLessThan(2);
  for (const b of [son(page), page.locator('#btn-agrandir')]) expect((await b.innerText()).trim()).toBe('');
});

/* ---------- Le bouton de son ---------- */

test('le son est coupé la toute première fois : haut-parleur barré, sans ondes ; allumé : ondes et pêche', async ({ page }) => {
  await ouvrir(page);
  await expect(son(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(son(page)).toHaveAccessibleName('Dire à voix haute');
  await expect(son(page).locator('.coupe')).toBeVisible();
  await expect(son(page).locator('.ondes')).toBeHidden();
  await son(page).click();
  await expect(son(page)).toHaveAttribute('aria-pressed', 'true');
  // L'état se lit sans la couleur : la forme du dessin change.
  await expect(son(page).locator('.ondes')).toBeVisible();
  await expect(son(page).locator('.coupe')).toBeHidden();
  expect(await son(page).evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgb(247, 184, 156)');
});

test('le réglage du son est gardé d\'une fois sur l\'autre (clé repondreVoix)', async ({ page }) => {
  await ouvrir(page);
  await son(page).click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('true');
  await page.reload();
  await expect(son(page)).toHaveAttribute('aria-pressed', 'true');
  await son(page).click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('false');
  await page.reload();
  await expect(son(page)).toHaveAttribute('aria-pressed', 'false');
});

test('rien n\'est dit sans appui : ni à l\'ouverture, ni en touchant le bouton de son', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await page.waitForTimeout(500);
  await son(page).click();
  await son(page).click();
  expect(await lus(page)).toEqual([]);
});

test('son coupé : une réponse touchée n\'est pas dite ; son allumé : dite une fois, avec « Dit à voix haute. »', async ({ page }) => {
  await ouvrir(page);
  await reponse(page, 'NON').click();
  await page.waitForTimeout(300);
  expect(await lus(page)).toEqual([]);
  await son(page).click();
  await reponse(page, 'UN INSTANT').click();
  await expect(page.locator('#parle')).toHaveText('Dit à voix haute.');
  expect(await lus(page)).toEqual([{ text: "J'ai besoin d'un instant.", lang: 'fr-FR', voix: 'Voix du téléphone' }]);
});

test('voix en ligne seulement ou voix anglaise seulement : rien n\'est lu, la page le dit', async ({ page }) => {
  await ouvrir(page, [VOIX_SERVEUR, VOIX_ANGLAISE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  expect(await lus(page)).toEqual([]);
  await expect(page.locator('#parle')).toContainText('pas de voix française');
});

test('téléphone sans synthèse vocale : la page le dit, rien ne casse', async ({ page }) => {
  await page.addInitScript(() => { delete window.SpeechSynthesisUtterance; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }); });
  await preparer(page, { repondreVoix: true });
  await page.goto(URL);
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  await expect(page.locator('#parle')).toContainText('ne sait pas lire à voix haute');
});

/* ---------- Plein écran : une phrase prête, ou « Agrandir » ---------- */

test('phrases prêtes visibles sous STOP, sans emoji ; une phrase touchée s\'ouvre en plein écran, « Fermer » revient', async ({ page }) => {
  await ouvrir(page);
  const phrases = page.locator('#phrases-liste .ph');
  await expect(phrases).toHaveCount(9);
  await expect(phrases.first()).toHaveText('Ne me touchez pas svp');
  expect((await phrases.first().boundingBox()).y).toBeGreaterThan((await reponse(page, 'STOP').boundingBox()).y);
  expect(await page.locator('main').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
  await page.getByRole('button', { name: 'Je ne peux pas parler' }).click();
  const fenetre = page.getByRole('dialog');
  await expect(fenetre).toBeVisible();
  await expect(page.locator('#plein-texte')).toHaveText(LONGUE);
  await expect(page.locator('#plein .son')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Fermer' })).toBeFocused();
  expect(await lus(page)).toEqual([]);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(plein(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Je ne peux pas parler' })).toBeFocused();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
});

test('plein écran, son allumé : la phrase est dite une fois ; le bouton de son y est le même réglage', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await page.getByRole('button', { name: 'Besoin de silence' }).click();
  await expect(page.locator('#plein-parle')).toHaveText('Dit à voix haute.');
  expect((await lus(page)).map((x) => x.text)).toEqual(["J'ai besoin de calme et de silence complet. Merci de ne pas me parler svp."]);
  await page.locator('#plein .son').click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('false');
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(son(page)).toHaveAttribute('aria-pressed', 'false');
});

test('le geste retour du téléphone et Échap ferment le plein écran, sans quitter Répondre', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Laissez-moi' }).click();
  await expect(plein(page)).toBeVisible();
  await page.goBack();
  await expect(plein(page)).toBeHidden();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
  await page.getByRole('button', { name: 'Laissez-moi' }).click();
  await page.keyboard.press('Escape');
  await expect(plein(page)).toBeHidden();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
});

test('« Agrandir » montre le mot du cadre en plein écran', async ({ page }) => {
  await ouvrir(page);
  await reponse(page, 'STOP').click();
  await page.getByRole('button', { name: 'Agrandir en plein écran' }).click();
  await expect(page.locator('#plein-texte')).toHaveText('Stop.');
  expect(await page.locator('#plein-texte').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(60);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(page.locator('#grand-texte')).toHaveText('Stop.');
});

/* ---------- Données ---------- */

test('les phrases de la personne sont lues du stockage, écrites comme du texte, jamais comme du code', async ({ page }) => {
  const piege = '<img src=x onerror="window.__pirate=1">';
  await ouvrir(page, [VOIX_LOCALE], { cartesCommunication: [
    { id: 'a', emoji: '🙂', text: 'Ma phrase', sousTexte: piege },
    { id: 'b', emoji: '', text: 'Sans détail' },
    { id: 'c', text: 42 },
  ] });
  await expect(page.locator('#phrases-liste .ph')).toHaveCount(2);
  await page.getByRole('button', { name: 'Ma phrase' }).click();
  await expect(page.locator('#plein-texte')).toHaveText(piege);
  expect(await page.locator('img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Sans détail' }).click();
  await expect(page.locator('#plein-texte')).toHaveText('Sans détail');
});

test('liste vide : la page le dit ; « Modifier mes phrases › » ouvre la page Phrases prêtes', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { cartesCommunication: [] });
  await expect(page.getByText("Tu n'as aucune phrase prête.")).toBeVisible();
  await page.getByRole('button', { name: 'Modifier mes phrases ›' }).click();
  await expect(page).toHaveURL(/cartes-communication(\.html)?$/);
});

test('Répondre n\'écrit rien dans la crise ni dans les phrases prêtes ; seule la clé du son peut être écrite', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { profilActuel: 'secours', criseEnCours: true, currentBesoins: [{ label: 'Boire' }] });
  const avant = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await reponse(page, 'STOP').click();
  await page.getByRole('button', { name: 'Agrandir en plein écran' }).click();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Ne me touchez pas' }).click();
  await page.getByRole('button', { name: 'Fermer' }).click();
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(avant);
  expect(await page.evaluate(() => localStorage.getItem('cartesCommunication'))).toBeNull();
});

/* ---------- Allers-retours ---------- */

test('Ma carte → « Répondre » → geste retour : la même carte revient', async ({ page }) => {
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, userPrenom: 'Camille', carteQuestionAutisteFaite: true });
  await page.goto('/ma-carte.html');
  await expect(page.locator('#carte h1')).toBeVisible();
  const avant = await page.locator('#carte').innerText();
  await page.getByRole('button', { name: 'Répondre', exact: true }).click();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
  await reponse(page, 'OUI').click();
  await page.getByRole('button', { name: 'Ne me touchez pas' }).click();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.goBack();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
  await expect(page.locator('#carte h1')).toBeVisible();
  expect(await page.locator('#carte').innerText()).toBe(avant);
});

test('« ‹ Ma carte » (l\'ancien bouton) apparaît seulement en venant de Ma carte, et y ramène', async ({ page }) => {
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, userPrenom: 'Camille', carteQuestionAutisteFaite: true });
  await page.goto('/ma-carte.html');
  const avant = await page.locator('#carte').innerText();
  await page.getByRole('button', { name: 'Répondre', exact: true }).click();
  const b = page.getByRole('button', { name: '‹ Ma carte' });
  await expect(b).toBeVisible();
  await expect(b).toHaveAttribute('data-nora-back', 'ma-carte.html');
  await expect(page.locator('header').getByRole('button', { name: 'Accueil' })).toBeVisible();
  await reponse(page, 'OUI').click();
  await b.click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
  expect(await page.locator('#carte').innerText()).toBe(avant);
  // Depuis l'accueil, pas de bouton « ‹ Ma carte ».
  await preparer(page, { onboardingDone: 'true' });
  await page.goto('/index.html');
  await page.locator('.com a[href^="repondre"]').click();
  await expect(page).toHaveURL(/repondre/);
  await expect(page.getByRole('button', { name: '‹ Ma carte' })).toHaveCount(0);
});

for (const t of [{ width: 375, height: 667 }, { width: 360, height: 640 }]) {
  for (const pourcent of [100, 115, 130]) {
    test(`venu de Ma carte, ${t.width}×${t.height}, texte ${pourcent} % : l'en-tête avec « ‹ Ma carte » ne déborde pas`, async ({ page }) => {
      await page.setViewportSize(t);
      await fausseVoix(page, [VOIX_LOCALE]);
      await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, carteQuestionAutisteFaite: true });
      await page.goto('/ma-carte.html');
      await page.getByRole('button', { name: 'Répondre', exact: true }).click();
      await expect(page.getByRole('button', { name: '‹ Ma carte' })).toBeVisible();
      await taille(page, pourcent);
      const r = await page.evaluate(() => {
        const h = document.getElementById('entete');
        const els = [...h.querySelectorAll('button, h1')].filter((e) => e.offsetParent);
        return {
          largeur: document.documentElement.scrollWidth - innerWidth,
          dehors: els.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5).map((e) => e.textContent.trim()),
          fuites: els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim()),
          petits: els.filter((e) => e.tagName === 'BUTTON' && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim()),
          stop: document.querySelector('[data-rep="STOP"]').getBoundingClientRect().bottom <= innerHeight,
        };
      });
      expect(r).toEqual({ largeur: 0, dehors: [], fuites: [], petits: [], stop: true });
    });
  }
}

test('répéter : retoucher la même réponse, son allumé, la redit et la remet dans le cadre', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  await expect(reponse(page, 'OUI')).toHaveAttribute('aria-current', 'true');
  expect((await lus(page)).map((x) => x.text)).toEqual(['Oui.', 'Oui.']);
});

test('la maison de l\'en-tête ramène à l\'accueil', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { onboardingDone: 'true' }, '/repondre?de=accueil');
  await page.locator('header').getByRole('button', { name: 'Accueil' }).click();
  await expect(page).toHaveURL(/index(\.html)?$|\/$/);
});

test('le bouton « Répondre » de la carte reste affiché même avec « Ne pas me parler » coché', async ({ page }) => {
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, profilAdaptations: { actif: true, parole: 'non' }, carteQuestionAutisteFaite: true });
  await page.goto('/ma-carte.html');
  await expect(page.getByRole('button', { name: 'Répondre', exact: true })).toBeVisible();
});

/* ---------- Mise en page ---------- */

for (const t of [{ width: 375, height: 667 }, { width: 360, height: 640 }]) {
  for (const pourcent of [100, 115, 130]) {
    test(`${t.width}×${t.height}, texte ${pourcent} % : rien ne dépasse, les 7 réponses se voient sans défiler`, async ({ page }) => {
      await page.setViewportSize(t);
      await ouvrir(page);
      await taille(page, pourcent);
      const verifier = async (quand) => {
        expect(await largeur(page), `${quand} : défilement latéral`).toBeLessThanOrEqual(0);
        const r = await page.evaluate(() => {
          const cadre = document.getElementById('cadre').getBoundingClientRect();
          const dedans = [...document.querySelectorAll('#cadre :is(.consigne, .grand-texte, button)')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
          const g = document.getElementById('grand-texte');
          const fuites = [...document.querySelectorAll('button, h1, h2')].filter((e) => e.offsetParent && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)).map((e) => e.textContent.trim());
          return {
            dansCadre: dedans.every((x) => x.top >= cadre.top - 1 && x.bottom <= cadre.bottom + 1 && x.left >= cadre.left - 1 && x.right <= cadre.right + 1),
            coupe: g.scrollHeight - g.clientHeight, fuites,
            stop: document.querySelector('[data-rep="STOP"]').getBoundingClientRect().bottom <= innerHeight,
          };
        });
        expect(r.dansCadre, `${quand} : le contenu sort du cadre`).toBe(true);
        expect(r.coupe, `${quand} : le mot est coupé`).toBeLessThanOrEqual(1);
        expect(r.fuites, `${quand} : texte qui dépasse de son bouton`).toEqual([]);
        expect(r.stop, `${quand} : STOP doit se voir sans défiler`).toBe(true);
      };
      await verifier('au départ');
      await reponse(page, "JE N'AI PAS COMPRIS").click();
      await verifier('après « Je n\'ai pas compris »');
      await page.getByRole('button', { name: 'Je suis en surcharge' }).click();
      const p = await page.locator('#plein-texte').evaluate((e) => ({ h: e.scrollHeight - e.clientHeight, w: e.scrollWidth - e.clientWidth }));
      expect(p.h, 'phrase longue coupée en plein écran').toBeLessThanOrEqual(1);
      expect(p.w).toBeLessThanOrEqual(1);
      expect(await largeur(page)).toBeLessThanOrEqual(0);
    });
  }
}

test('texte agrandi à 200 % (écran 188 px) : aucun débordement, toutes les réponses atteignables', async ({ page }) => {
  await page.setViewportSize({ width: 188, height: 334 });
  await ouvrir(page);
  expect(await largeur(page)).toBeLessThanOrEqual(0);
  await reponse(page, 'STOP').scrollIntoViewIfNeeded();
  await reponse(page, 'STOP').click();
  await expect(page.locator('#grand-texte')).toHaveText('Stop.');
  await reponse(page, 'OUI').scrollIntoViewIfNeeded();
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  expect(await largeur(page)).toBeLessThanOrEqual(0);
});

test('la flèche ▼ laisse passer le toucher', async ({ page }) => {
  await ouvrir(page);
  expect(await page.locator('.scroll-indicator').evaluate((f) => getComputedStyle(f).pointerEvents)).toBe('none');
});

test('axe-core : aucune violation au départ, sur une réponse avec le son allumé, en plein écran', async ({ page }) => {
  await ouvrir(page);
  await page.addScriptTag({ path: AXE });
  const regles = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } };
  const verifier = async () => {
    const res = await page.evaluate((r) => axe.run(document, r), regles);
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  };
  await verifier();
  await son(page).click();
  await reponse(page, 'JE NE SAIS PAS').click();
  await verifier();
  await page.getByRole('button', { name: 'Besoin de silence' }).click();
  await verifier();
});

test('aucune image ni emoji ; les dessins sont cachés aux lecteurs d\'écran', async ({ page }) => {
  await ouvrir(page);
  expect(await page.locator('img').count()).toBe(0);
  expect(await page.locator('svg:not([aria-hidden="true"])').count()).toBe(0);
  expect(await page.locator('body').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
});
