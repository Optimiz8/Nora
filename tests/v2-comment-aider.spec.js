import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot 15 de la V2 : la page « Comment m'aider » (comment-m-aider.html), son lien depuis Ma carte et Mon profil,
// et les Phrases prêtes dans Répondre.
// Lancement : npx playwright test tests/v2-comment-aider.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/comment-m-aider.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const SILENCE = [
  "Pendant un shutdown, je peux ne plus parler ni bouger. Je t'entends peut-être encore : ne parle pas de moi comme si je n'étais pas là.",
  "Laisse-moi du temps. Reste près de moi ou à distance, selon ce que je t'ai montré.",
  'Regarde si je respire normalement.',
  "Appelle le 15 ou le 18 si je respire mal, si j'ai fait une chute, ou si je ne réagis plus du tout, même quand tu dis mon prénom. Dans ce cas, tu peux me toucher.",
];
const MAL_DERNIERE = "Appelle le 15 ou le 18 si j'ai une blessure grave, si je perds connaissance, ou si je te le demande.";

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule) sessionStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
async function ouvrir(page, donnees = {}, adresse = URL) {
  await preparer(page, donnees);
  await page.goto(adresse);
  await expect(page.locator('#page h2').first()).toBeVisible();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const lignes = (page) => page.locator('#page li').allTextContents();
const champ = (page, cle) => page.locator(`textarea[data-cle="${cle}"]`);

/* ---------- Le modèle ---------- */

test('rien d\'écrit : le modèle s\'affiche avec ses rubriques, dans l\'ordre', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('h1')).toHaveText("Comment m'aider");
  expect(await page.locator('#page h2').allTextContents()).toEqual(['Avant la crise', 'Pendant la crise', 'Après la crise']);
  expect(await page.locator('#page h3').allTextContents()).toEqual([
    'À faire', 'À ne pas faire', 'Comment réagir si je me fais du mal', 'Comment réagir si je ne réponds plus', 'Comment réagir si je veux partir']);
  const l = await lignes(page);
  expect(l).toHaveLength(23);
  expect(l).toContain('Baisse le bruit et la lumière.');
  expect(await page.locator('.merci').textContent()).toBe("Merci d'être là.");
  expect(await stocke(page, 'commentAider')).toBeNull();
});

test('rubrique « Si je ne réponds plus » de 3c mot pour mot ; « Et toi » et « Si je parle de mourir » absents', async ({ page }) => {
  await ouvrir(page);
  const l = await lignes(page);
  SILENCE.forEach((s) => expect(l).toContain(s));
  const i = l.indexOf(SILENCE[0]);
  expect(l.slice(i, i + 4)).toEqual(SILENCE);
  const tout = await page.locator('main').innerText();
  expect(tout).not.toMatch(/Et toi|mourir/i);
});

test('rubrique « Si je me fais du mal » : 15 ou 18, « blessure grave », sans « (e) » ; « partir » telle que dans 3.9', async ({ page }) => {
  await ouvrir(page);
  const l = await lignes(page);
  expect(l).toContain(MAL_DERNIERE);
  expect(l.join('\n')).not.toMatch(/blessé|le 112|\(e\)/);
  expect(l).toContain('Ne me bloque pas le passage.');
  expect(l).toContain("Suis-moi à distance si l'endroit est dangereux : une route, une gare.");
});

test('accord : féminin, masculin, sans accord (ou accord absent)', async ({ page }) => {
  const cas = [['feminin', "épuisée, parfois"], ['masculin', "épuisé, parfois"], ['neutre', "à bout de forces, parfois"], [undefined, "à bout de forces, parfois"]];
  for (const [accord, attendu] of cas) {
    await ouvrir(page, accord ? { profilAccord: accord } : {});
    const l = (await lignes(page)).find((x) => x.startsWith("C'est fini"));
    expect(l).toContain(attendu);
    expect(l).not.toMatch(/\(e\)/);
  }
});

/* ---------- Modifier ---------- */

test('une phrase modifiée est gardée seule, et rien d\'autre n\'est écrit', async ({ page }) => {
  await ouvrir(page, { profilAccord: 'feminin' });
  await page.getByRole('button', { name: 'Modifier' }).click();
  await expect(page.locator('#edition')).toBeVisible();
  await expect(page.locator('#lecture')).toBeHidden();
  await champ(page, 'comment-aider.faire-bruit').fill('Coupe la musique.');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('#lecture')).toBeVisible();
  expect(await stocke(page, 'commentAider')).toEqual({ 'comment-aider.faire-bruit': 'Coupe la musique.' });
  const l = await lignes(page);
  expect(l).toContain('Coupe la musique.');
  expect(l).not.toContain('Baisse le bruit et la lumière.');
  await page.reload();
  expect(await lignes(page)).toContain('Coupe la musique.');
});

test('enregistrer sans rien changer n\'écrit rien ; vider une phrase remet celle du modèle', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Modifier' }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  expect(await stocke(page, 'commentAider')).toBeNull();
  await ouvrir(page, { commentAider: { 'comment-aider.faire-bruit': 'Coupe la musique.' } });
  await page.getByRole('button', { name: 'Modifier' }).click();
  await champ(page, 'comment-aider.faire-bruit').fill('   ');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  expect(await stocke(page, 'commentAider')).toBeNull();
  expect(await lignes(page)).toContain('Baisse le bruit et la lumière.');
});

test('une phrase modifiée n\'est jamais écrasée, même quand l\'accord change ; les autres suivent le modèle', async ({ page }) => {
  const perso = "Je suis épuisée pour de bon, laisse-moi dormir.";
  await ouvrir(page, { profilAccord: 'feminin', commentAider: { 'comment-aider.apres-fini': perso } });
  let l = await lignes(page);
  expect(l).toContain(perso);
  await page.evaluate(() => localStorage.setItem('profilAccord', 'masculin'));
  await page.reload();
  l = await lignes(page);
  expect(l).toContain(perso);
  expect(l.some((x) => x.startsWith("C'est fini"))).toBe(false);
  await page.evaluate(() => localStorage.setItem('profilAccord', 'neutre'));
  await page.reload();
  expect(await lignes(page)).toContain(perso);
  expect(await stocke(page, 'commentAider')).toEqual({ 'comment-aider.apres-fini': perso });
});

test('une phrase recopiée comme le modèle n\'est pas gardée (elle suivra l\'accord)', async ({ page }) => {
  await ouvrir(page, { profilAccord: 'feminin' });
  await page.getByRole('button', { name: 'Modifier' }).click();
  await champ(page, 'comment-aider.apres-fini').fill("C'est fini, mais je suis épuisée, parfois pendant plusieurs jours.");
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  expect(await stocke(page, 'commentAider')).toBeNull();
});

test('« Annuler » avec des changements demande confirmation ; sans changement, ferme tout de suite', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Modifier' }).click();
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.locator('#lecture')).toBeVisible();
  await page.getByRole('button', { name: 'Modifier' }).click();
  await champ(page, 'comment-aider.faire-bruit').fill('Autre.');
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.locator('#noraDialog')).toBeVisible();
  await page.locator('#noraDialog').getByRole('button', { name: 'Rester' }).click();
  await expect(page.locator('#edition')).toBeVisible();
  await page.getByRole('button', { name: 'Annuler' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Quitter' }).click();
  await expect(page.locator('#lecture')).toBeVisible();
  expect(await stocke(page, 'commentAider')).toBeNull();
  expect(await lignes(page)).toContain('Baisse le bruit et la lumière.');
});

test('« Remettre le modèle » : confirmation, puis le modèle revient', async ({ page }) => {
  await ouvrir(page, { commentAider: { 'comment-aider.faire-bruit': 'Coupe la musique.', 'comment-aider.merci': 'Merci.' } });
  await page.getByRole('button', { name: 'Modifier' }).click();
  await page.locator('#btn-modele').click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Annuler' }).click();
  expect(await stocke(page, 'commentAider')).not.toBeNull();
  await page.locator('#btn-modele').click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre le modèle' }).click();
  expect(await stocke(page, 'commentAider')).toBeNull();
  await expect(champ(page, 'comment-aider.faire-bruit')).toHaveValue('Baisse le bruit et la lumière.');
});

/* ---------- Sécurité ---------- */

test('un texte <img onerror> s\'affiche comme du texte, en lecture, en modification et dans le partage', async ({ page }) => {
  await page.addInitScript(() => { window.__partage = []; navigator.share = (d) => { window.__partage.push(d); return Promise.resolve(); }; });
  await ouvrir(page, { commentAider: { 'comment-aider.faire-bruit': IMG, 'comment-aider.merci': IMG } });
  expect(await lignes(page)).toContain(IMG);
  expect(await page.locator('.merci').textContent()).toBe(IMG);
  expect(await page.locator('#page img').count()).toBe(0);
  await page.getByRole('button', { name: 'Modifier' }).click();
  await expect(champ(page, 'comment-aider.faire-bruit')).toHaveValue(IMG);
  await page.getByRole('button', { name: 'Annuler' }).click();
  await page.getByRole('button', { name: 'Envoyer à un proche' }).click();
  expect((await page.evaluate(() => window.__partage))[0].text).toContain(IMG);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
  expect(await page.locator('img').count()).toBe(0);
});

test('une valeur fabriquée dans le stockage (liste, nombre) ne casse pas la page : le modèle s\'affiche', async ({ page }) => {
  await ouvrir(page, { commentAider: ['x'] });
  expect(await lignes(page)).toHaveLength(23);
  await ouvrir(page, { commentAider: { 'comment-aider.faire-bruit': 3 } });
  expect(await lignes(page)).toContain('Baisse le bruit et la lumière.');
});

/* ---------- Envoyer à un proche ---------- */

test('rien n\'est partagé sans appui ; un appui partage le texte de la page, sans réseau', async ({ page }) => {
  await page.addInitScript(() => { window.__partage = []; navigator.share = (d) => { window.__partage.push(d); return Promise.resolve(); }; });
  const dehors = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost') && !r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) dehors.push(r.url()); });
  await ouvrir(page, { profilAccord: 'masculin', commentAider: { 'comment-aider.faire-bruit': 'Coupe la musique.' } });
  await page.getByRole('button', { name: 'Modifier' }).click();
  await page.getByRole('button', { name: 'Annuler' }).click();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__partage)).toEqual([]);
  await page.getByRole('button', { name: 'Envoyer à un proche' }).click();
  const envoi = await page.evaluate(() => window.__partage);
  expect(envoi).toHaveLength(1);
  expect(envoi[0].title).toBe("Comment m'aider");
  expect(envoi[0].text).toContain('- Coupe la musique.');
  expect(envoi[0].text).toContain('- ' + SILENCE[3]);
  expect(envoi[0].text).toContain('épuisé, parfois');
  expect(envoi[0].text).toContain("Merci d'être là.");
  expect(envoi[0].url).toBeUndefined();
  expect(dehors).toEqual([]);
});

test('téléphone sans partage : un message simple, rien ne part', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  await ouvrir(page);
  await page.getByRole('button', { name: 'Envoyer à un proche' }).click();
  await expect(page.locator('#message')).toContainText('ne sait pas envoyer');
});

test('partage refusé par la personne (annulation) : aucun message d\'erreur', async ({ page }) => {
  await page.addInitScript(() => { navigator.share = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); });
  await ouvrir(page);
  await page.getByRole('button', { name: 'Envoyer à un proche' }).click();
  await page.waitForTimeout(200);
  await expect(page.locator('#message')).toHaveText('');
});

/* ---------- Liens : Ma carte (version « proche »), Mon profil, retour ---------- */

test('Ma carte : le lien « Comment m\'aider » n\'apparaît que pour une situation « proche »', async ({ page }) => {
  const base = { criseEnCours: true, carteQuestionAutisteFaite: true, contextes: [
    { id: 'exterieur', emoji: 'x', nom: 'Extérieur' }, { id: 'maison', emoji: 'x', nom: 'Maison' },
    { id: 'custom_1', emoji: 'x', nom: 'Chez ma sœur', default: false }, { id: 'custom_2', emoji: 'x', nom: 'Au cinéma', default: false }] };
  const cas = [
    ['maison', {}, true],
    ['exterieur', {}, false],
    ['secours', {}, false],
    ['custom_1', { contexte_custom_1: { carte: { modele: 'maison', connaissent: true } } }, true],
    ['custom_2', { contexte_custom_2: { carte: { modele: 'exterieur', connaissent: false } } }, false],
    ['maison', { contexte_maison: { carte: { connaissent: false } } }, false],
  ];
  for (const [id, plus, visible] of cas) {
    await preparer(page, { ...base, profilActuel: id, ...plus });
    await page.goto('/ma-carte.html');
    await expect(page.locator('#carte h1')).toBeVisible();
    const lien = page.getByRole('button', { name: "Comment m'aider" });
    if (visible) await expect(lien).toBeVisible(); else await expect(lien).toBeHidden();
  }
});

test('Ma carte → Comment m\'aider → retour à Ma carte ; depuis Mon profil → retour à Mon profil', async ({ page }) => {
  await preparer(page, { profilActuel: 'maison', criseEnCours: true });
  await page.goto('/ma-carte.html');
  await page.getByRole('button', { name: "Comment m'aider" }).click();
  await expect(page).toHaveURL(/comment-m-aider/);
  await expect(page.getByRole('button', { name: '‹ Ma carte' })).toBeVisible();
  await page.getByRole('button', { name: '‹ Ma carte' }).click();
  await expect(page).toHaveURL(/ma-carte/);

  await preparer(page, {});
  await page.goto('/mon-profil.html');
  const lienProfil = page.getByRole('link', { name: /Lire ou changer la page pour mes proches/ });
  await expect(lienProfil).toHaveAttribute('href', 'comment-m-aider.html?de=profil');
  await page.goto('/comment-m-aider?de=profil');
  await expect(page.getByRole('button', { name: '‹ Mon profil' })).toBeVisible();
  await page.getByRole('button', { name: '‹ Mon profil' }).click();
  await expect(page).toHaveURL(/mon-profil/);
});

/* ---------- Répondre : les Phrases prêtes sont dans la page (retours des essais, groupe 6) ---------- */

test('Répondre : les Phrases prêtes sont sous STOP, sans bouton à toucher ; « Modifier mes phrases › » ouvre leur page', async ({ page }) => {
  await preparer(page, {});
  await page.goto('/repondre.html');
  await expect(page.getByRole('button', { name: 'Autres phrases prêtes ›' })).toHaveCount(0);
  const titre = page.getByRole('heading', { name: 'Phrases prêtes' });
  await expect(titre).toBeVisible();
  expect((await titre.boundingBox()).y).toBeGreaterThan((await page.locator('[data-rep="STOP"]').boundingBox()).y);
  expect(await page.locator('[data-rep]').count()).toBe(7);
  await page.getByRole('button', { name: 'Modifier mes phrases ›' }).click();
  await expect(page).toHaveURL(/cartes-communication/);
});

test('Répondre : les Phrases prêtes restent là quand une réponse est montrée (enchaîner sans revenir)', async ({ page }) => {
  await preparer(page, {});
  await page.goto('/repondre.html');
  await page.locator('[data-rep="OUI"]').click();
  await expect(page.getByRole('heading', { name: 'Phrases prêtes' })).toBeVisible();
  await expect(page.locator('#phrases-liste .ph').first()).toBeVisible();
});

/* ---------- Accessibilité, taille, défilement ---------- */

test('axe-core : aucune violation en lecture et en modification', async ({ page }) => {
  await ouvrir(page, { commentAider: { 'comment-aider.faire-bruit': 'Coupe la musique.' } });
  await page.addScriptTag({ path: AXE });
  const regles = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } };
  const viol = async () => (await page.evaluate((r) => axe.run(document, r), regles)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(await viol()).toEqual([]);
  await page.getByRole('button', { name: 'Modifier' }).click();
  expect(await viol()).toEqual([]);
});

test('aucun débordement sur le côté, à 375 et 360 de large, texte à 100 et 130 %', async ({ page }) => {
  for (const [w, h] of [[375, 667], [360, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const pct of [100, 130]) {
      await ouvrir(page, { commentAider: { 'comment-aider.merci': 'Mot' + 'x'.repeat(80) } });
      await page.evaluate((p) => { document.documentElement.style.fontSize = p + '%'; }, pct);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.getByRole('button', { name: 'Modifier' }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  }
});

test('aucune image ni emoji sur la page', async ({ page }) => {
  await ouvrir(page);
  expect(await page.locator('img, svg').count()).toBe(0);
  expect(await page.locator('main').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
});

test('un seul titre h1, les boutons font au moins 44 px de haut', async ({ page }) => {
  await ouvrir(page);
  expect(await page.locator('h1').count()).toBe(1);
  for (const b of await page.locator('button:visible').all()) {
    expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(43.5);
  }
});
