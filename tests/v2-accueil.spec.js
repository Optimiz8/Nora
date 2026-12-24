import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 14 de la V2 : l'accueil (index.html), construit à côté de index.html.
// Lancement : npx playwright test tests/v2-accueil.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/index.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const CRISE = { criseEnCours: true, profilActuel: 'exterieur', crisisStartTime: String(Date.now() - 600000) };

async function preparer(page, donnees = {}, { debut = true } = {}) {
  await page.goto('/robots.txt');
  await page.evaluate(([d, depart]) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule) sessionStorage.clear();
    if (depart) localStorage.setItem('onboardingDone', 'true');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, [donnees, debut]);
}
async function ouvrir(page, donnees = {}, options) {
  await preparer(page, donnees, options);
  await page.goto(URL);
  await expect(page.locator('#cadre-carte')).toBeVisible();
}
const lire = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle);
const taille = (page, pourcent) => page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` });

// Mesure faite dans la page : débordement, bas du contenu, pied de page, cadre Ma carte.
function mesure() {
  const doc = document.documentElement;
  const pied = document.querySelector('.pied').getBoundingClientRect();
  const dernier = document.querySelector('main').lastElementChild.getBoundingClientRect();
  const carte = document.querySelector('#cadre-carte').getBoundingClientRect();
  const urgence = document.querySelector('#lien-pied-urgence').getBoundingClientRect();
  return {
    largeur: doc.scrollWidth - doc.clientWidth,
    hauteur: doc.scrollHeight - window.innerHeight,
    basContenu: Math.round(dernier.bottom), hautPied: Math.round(pied.top), basPied: Math.round(pied.bottom),
    carteHaut: Math.round(carte.top), urgenceVisible: urgence.top >= 0 && urgence.bottom <= window.innerHeight && urgence.width > 0,
    hauteurFenetre: window.innerHeight,
  };
}

/* ---------- Aucun débordement ---------- */

const ECRANS = [{ w: 375, h: 667 }, { w: 360, h: 640 }];
for (const ecran of ECRANS) {
  for (const pourcent of [100, 120, 130]) {
    for (const bandeau of [false, true]) {
      test(`aucun débordement à ${ecran.w}×${ecran.h}, texte ${pourcent} %, ${bandeau ? 'avec' : 'sans'} bandeau`, async ({ page }) => {
        await page.setViewportSize({ width: ecran.w, height: ecran.h });
        await ouvrir(page, bandeau ? CRISE : {});
        await taille(page, pourcent);
        await expect(page.locator('#bandeau')).toBeVisible({ visible: bandeau });
        const m = await page.evaluate(mesure);
        expect(m.largeur, 'défilement latéral').toBeLessThanOrEqual(0);
        expect(m.hauteur, `déborde de ${m.hauteur} px`).toBeLessThanOrEqual(0);
        expect(m.basContenu).toBeLessThanOrEqual(m.hautPied);
        expect(m.basPied).toBeLessThanOrEqual(m.hauteurFenetre);
      });
    }
  }
}

test('le rappel de sauvegarde tient aussi, à 375×667 et texte 130 %', async ({ page }) => {
  await ouvrir(page, { lastExportDate: new Date(Date.now() - 16 * 86400000).toISOString() });
  await taille(page, 130);
  await expect(page.locator('#rappelSauvegarde')).toBeVisible();
  const m = await page.evaluate(mesure);
  expect(m.hauteur, `déborde de ${m.hauteur} px`).toBeLessThanOrEqual(0);
  expect(m.largeur).toBeLessThanOrEqual(0);
});

for (const [pourcent, w, h, bandeau] of [[150, 375, 667, true], [200, 375, 667, true], [200, 188, 333, false]]) {
  test(`texte ${pourcent} % sur ${w}×${h}${bandeau ? ' avec bandeau' : ''} : Ma carte reste en haut, Urgence reste visible, rien ne déborde sur le côté`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page, bandeau ? CRISE : {});
    await taille(page, pourcent);
    const m = await page.evaluate(mesure);
    expect(m.largeur, 'défilement latéral').toBeLessThanOrEqual(0);
    expect(m.carteHaut, 'Ma carte doit rester haute').toBeLessThan(m.hauteurFenetre / 2);
    expect(m.urgenceVisible, 'Urgence doit rester visible').toBe(true);
    // Même au bas de la page, le pied de page reste collé en bas de l'écran.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const bas = await page.evaluate(mesure);
    expect(bas.urgenceVisible).toBe(true);
    expect(bas.basPied).toBe(bas.hauteurFenetre);
    expect(bas.largeur).toBeLessThanOrEqual(0);
  });
}

test('toutes les tailles de texte sont en rem', async () => {
  const px = fs.readFileSync(path.resolve('index.html'), 'utf8').match(/font-size:\s*[\d.]+px/g);
  expect(px).toBeNull();
});

test('boutons et liens : au moins 48 px de haut et de large', async ({ page }) => {
  await ouvrir(page, CRISE);
  const petits = await page.evaluate(() => [...document.querySelectorAll('button, a')]
    .filter((e) => e.id !== 'lien-urgence' && e.getClientRects().length)
    .map((e) => ({ nom: (e.getAttribute('aria-label') || e.textContent).trim(), r: e.getBoundingClientRect() }))
    .filter((x) => x.r.height < 47.5 || x.r.width < 47.5)
    .map((x) => `${x.nom} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`));
  expect(petits).toEqual([]);
});

/* ---------- Plan de l'écran, ordre de Tab ---------- */

const NOM_FOCUS = () => {
  const e = document.activeElement;
  const nom = e.querySelector('.nom, b');
  return (e.getAttribute('aria-label') || (nom || e).textContent).trim().replace(/\s+/g, ' ');
};

test('ordre de Tab : « Aller à Urgence » d\'abord, visible, puis l\'ordre de l\'écran', async ({ page }) => {
  await ouvrir(page, CRISE);
  const vus = [];
  for (let i = 0; i < 13; i++) {
    await page.keyboard.press('Tab');
    vus.push(await page.evaluate(NOM_FOCUS));
    if (i === 0) {
      const r = await page.evaluate(() => { const b = document.activeElement.getBoundingClientRect(); return { haut: b.top, bas: b.bottom, h: b.height }; });
      expect(r.haut).toBeGreaterThanOrEqual(0);
      expect(r.h).toBeGreaterThanOrEqual(44);
    }
  }
  expect(vus).toEqual(['Aller à Urgence', 'Menu', 'Reprendre', 'C\'est passé',
    'Extérieur', 'Travail', 'Secours', 'Maison', 'Répondre', 'Écrire', 'M\'apaiser', 'Minuteur', 'Urgence']);
});

test('l\'ordre de l\'écran de haut en bas : bandeau, Ma carte, Communiquer, M\'apaiser, pied de page', async ({ page }) => {
  await ouvrir(page, CRISE);
  const haut = (sel) => page.locator(sel).evaluate((e) => e.getBoundingClientRect().top);
  const [bandeau, carte, com, apaiser, pied] = [await haut('#bandeau'), await haut('#cadre-carte'), await haut('.com'), await haut('#btn-apaiser'), await haut('.pied')];
  expect(bandeau).toBeLessThan(carte);
  expect(carte).toBeLessThan(com);
  expect(com).toBeLessThan(apaiser);
  expect(apaiser).toBeLessThan(pied);
  // Les 4 situations dans l'ordre décidé, chacune avec son icône au trait (plus d'emoji).
  expect(await page.locator('#situations button').allTextContents()).toEqual(['Extérieur', 'Travail', 'Secours', 'Maison']);
  expect(await page.locator('#situations button svg.dessin[aria-hidden="true"]').count()).toBe(4);
  // M'apaiser est posé en bas, juste au-dessus du pied de page.
  expect(pied - (await page.locator('#btn-apaiser').evaluate((e) => e.getBoundingClientRect().bottom))).toBeLessThanOrEqual(24);
});

test('aucun titre « De quoi as-tu besoin ? » affiché, ni les anciennes fenêtres ; les titres des blocs Ma carte et Communiquer', async ({ page }) => {
  await ouvrir(page);
  const h1 = page.locator('h1');
  await expect(h1).toHaveText('De quoi as-tu besoin ?');
  const b = await h1.boundingBox();
  expect(b.width).toBeLessThanOrEqual(1);
  const texte = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('.nora-sr-only, script, style') && e.children.length === 0).map((e) => e.textContent).join('\n'));
  expect(texte).not.toMatch(/Comment veux-tu communiquer|Où es-tu|De quoi as-tu besoin|Phrases prêtes$/m);
  await expect(page.getByRole('heading', { name: 'Ma carte' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Communiquer' })).toBeVisible();
  expect(await page.locator('#helpModal, #contextModal').count()).toBe(0);
});

test('seuls les boutons réagissent : toucher le cadre en dehors d\'un bouton ne fait rien', async ({ page }) => {
  await ouvrir(page);
  const r = await page.locator('#cadre-carte').boundingBox();
  await page.mouse.click(r.x + 3, r.y + 3);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => location.pathname)).toMatch(/^\/(index\.html)?$/);   // le serveur de test raccourcit /index.html en /
  expect(await lire(page, 'criseEnCours')).toBeNull();
});

test('les liens : pages V2 quand elles existent, pages actuelles sinon', async ({ page }) => {
  await ouvrir(page);
  const lien = (nom) => page.getByRole('link', { name: nom, exact: true }).first().getAttribute('href');
  const com = page.locator('.com a');
  expect(await com.evaluateAll((l) => l.map((a) => a.getAttribute('href')))).toEqual(['repondre.html?de=accueil', 'ecrire.html']);
  expect(await page.locator('a[href="cartes-communication.html"]').count(), 'Phrases prêtes passe dans Répondre').toBe(0);
  expect(await lien('Minuteur')).toBe('timer.html');
  expect(await page.locator('#lien-pied-urgence').getAttribute('href')).toBe('urgence.html');
  expect(await lien('Aller à Urgence')).toBe('urgence.html');
  expect(await page.locator('#menu a').evaluateAll((l) => l.map((a) => a.getAttribute('href')))).toEqual(
    ['journal.html', 'stats.html', 'contextes-liste.html', 'parametres.html', 'a-propos.html']);
});

/* ---------- Ouvrir une situation ---------- */

for (const [id, nom] of [['exterieur', 'Extérieur'], ['travail', 'Travail'], ['secours', 'Secours'], ['maison', 'Maison']]) {
  test(`« ${nom} » écrit les 3 clés et ouvre ma-carte.html?s=${id}`, async ({ page }) => {
    await ouvrir(page);
    const avant = Date.now();
    const demande = page.waitForRequest((r) => r.url().includes('ma-carte') && r.url().includes('s=' + id));
    await page.locator(`[data-situation="${id}"]`).click();
    await demande;
    expect(await lire(page, 'profilActuel')).toBe(id);
    expect(await lire(page, 'criseEnCours')).toBe('true');
    expect(Number(await lire(page, 'crisisStartTime'))).toBeGreaterThanOrEqual(avant);
    await expect(page).toHaveURL(/ma-carte/);
  });
}

test('une situation créée s\'ouvre aussi, après les 4 de départ', async ({ page }) => {
  const contextes = [
    { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true }, { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
    { id: 'secours', emoji: '🚑', nom: 'Secours', default: true }, { id: 'maison', emoji: '🏠', nom: 'Maison', default: true },
    { id: 'custom_5', emoji: '🎯', nom: 'Chez Lou', default: false },
  ];
  await ouvrir(page, { contextes });
  expect(await page.locator('#situations button .nom').allTextContents()).toEqual(['Extérieur', 'Travail', 'Secours', 'Maison', 'Chez Lou']);
  // Les 4 de départ ont leur icône au trait ; la situation créée garde son emoji.
  await expect(page.locator('[data-situation="custom_5"] .picto')).toHaveText('🎯');
  expect(await page.locator('[data-situation="custom_5"] svg').count()).toBe(0);
  expect(await page.locator('[data-situation="maison"] svg.dessin').count()).toBe(1);
  await page.locator('[data-situation="custom_5"]').click();
  await expect(page).toHaveURL(/ma-carte/);
  expect(await lire(page, 'profilActuel')).toBe('custom_5');
});

test('« Sans image » : le mot seul, sans icône ni emoji', async ({ page }) => {
  await ouvrir(page, { profilPictos: 'sans' });
  expect(await page.locator('#situations button').allTextContents()).toEqual(['Extérieur', 'Travail', 'Secours', 'Maison']);
  expect(await page.locator('#situations svg, #situations .picto').count()).toBe(0);
});

test('un nom de situation <img onerror> s\'affiche comme du texte', async ({ page }) => {
  const contextes = [
    { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
    { id: 'custom_9', emoji: IMG, nom: IMG, default: false },
  ];
  await page.addInitScript(() => { window.__pirate = 0; });
  await ouvrir(page, { contextes });
  await expect(page.locator('#situations button .nom').nth(1)).toHaveText(IMG);
  expect(await page.locator('#situations img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBe(0);
});

/* ---------- Une seule carte ---------- */

test('« Une seule carte » : un seul grand bouton, il ouvre Extérieur, les autres situations restent enregistrées', async ({ page }) => {
  await ouvrir(page, { uneSeuleCarte: true });
  await expect(page.locator('#situations')).toBeHidden();
  const bouton = page.getByRole('button', { name: 'Montrer ma carte' });
  await expect(bouton).toBeVisible();
  expect((await bouton.boundingBox()).height).toBeGreaterThanOrEqual(48);
  expect(await page.locator('#cadre-carte button:visible').count()).toBe(1);
  const demande = page.waitForRequest((r) => r.url().includes('ma-carte') && r.url().includes('s=exterieur'));
  await bouton.click();
  await demande;
  expect(await lire(page, 'profilActuel')).toBe('exterieur');
  expect(await lire(page, 'criseEnCours')).toBe('true');
});

test('« Une seule carte » : à 130 %, avec bandeau, rien ne déborde', async ({ page }) => {
  await ouvrir(page, { uneSeuleCarte: true, ...CRISE });
  await taille(page, 130);
  const m = await page.evaluate(mesure);
  expect(m.hauteur).toBeLessThanOrEqual(0);
});

/* ---------- Première ouverture ---------- */

test('première ouverture (ni onboardingDone ni onboardingSkipped) : vers la prise en main', async ({ page }) => {
  await preparer(page, {}, { debut: false });
  await page.goto(URL);
  await expect(page).toHaveURL(/tutoriel/);
});

test('onboardingSkipped suffit : l\'accueil s\'ouvre', async ({ page }) => {
  await preparer(page, { onboardingSkipped: 'true' }, { debut: false });
  await page.goto(URL);
  await expect(page.locator('#cadre-carte')).toBeVisible();
});

/* ---------- Bandeau de crise ---------- */

test('le bandeau n\'apparaît qu\'après l\'ouverture de Ma carte, pas après Répondre ou Écrire', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('#bandeau')).toBeHidden();
  for (const href of ['repondre.html?de=accueil', 'ecrire.html']) {
    await page.locator(`.com a[href="${href}"]`).click();
    await page.waitForLoadState('domcontentloaded');
    await page.goto(URL);
    await expect(page.locator('#bandeau')).toBeHidden();
    expect(await lire(page, 'criseEnCours')).toBeNull();
  }
  await page.locator('[data-situation="travail"]').click();
  await expect(page).toHaveURL(/ma-carte/);
  await page.goto(URL);
  await expect(page.locator('#bandeau')).toBeVisible();
  await expect(page.locator('#bandeau-texte')).toHaveText(/^Carte ouverte depuis \d{1,2} h \d{2}$/);
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'C\'est passé' })).toBeVisible();
});

test('« Reprendre » rouvre Ma carte avec la situation en cours', async ({ page }) => {
  await ouvrir(page, { ...CRISE, profilActuel: 'secours' });
  const demande = page.waitForRequest((r) => r.url().includes('ma-carte') && r.url().includes('s=secours'));
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await demande;
});

test('« C\'est passé » : la même question qu\'aujourd\'hui, trois réponses', async ({ page }) => {
  await ouvrir(page, { ...CRISE, currentBesoins: [] });
  await page.getByRole('button', { name: 'C\'est passé' }).click();
  await expect(page.getByRole('dialog', { name: 'Enregistrer la crise' })).toBeVisible();
  // Plus tard : la crise reste, à enregistrer
  await page.getByRole('button', { name: /^Plus tard/ }).click();
  expect(await lire(page, 'criseATraiter')).toBe('true');
  await expect(page.locator('#bandeau-texte')).toHaveText('Crise à enregistrer');
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'C\'est passé' })).toBeHidden();
  // Non : tout est effacé, le bandeau disparaît
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.getByRole('button', { name: 'Non, je ne souhaite pas' }).click();
  await expect(page.locator('#bandeau')).toBeHidden();
  for (const cle of ['criseEnCours', 'crisisStartTime', 'crisisEndTime', 'criseATraiter']) expect(await lire(page, cle)).toBeNull();
});

test('« C\'est passé » puis « Enregistrer maintenant » ouvre l\'enregistrement de la crise', async ({ page }) => {
  await ouvrir(page, CRISE);
  await page.getByRole('button', { name: 'C\'est passé' }).click();
  const demande = page.waitForRequest((r) => r.url().includes('enregistrement-crise'));
  await page.getByRole('button', { name: /^Enregistrer maintenant/ }).click();
  await demande;
});

test('une situation touchée pendant une crise : la question « enregistrer la précédente ? »', async ({ page }) => {
  await ouvrir(page, { ...CRISE, currentBesoins: [{ label: 'Boire', icon: '💧' }] });
  await page.locator('[data-situation="maison"]').click();
  await expect(page.getByRole('dialog', { name: 'Une crise est déjà en cours' })).toBeVisible();
  expect(await lire(page, 'profilActuel')).toBe('exterieur');
  // Annuler : rien ne change
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.getByRole('dialog', { name: 'Une crise est déjà en cours' })).toBeHidden();
  expect(await lire(page, 'profilActuel')).toBe('exterieur');
  // Oui : la précédente est dans le journal, la nouvelle commence
  await page.locator('[data-situation="maison"]').click();
  await page.getByRole('button', { name: 'Oui, l\'enregistrer' }).click();
  await expect(page).toHaveURL(/ma-carte/);
  const journal = JSON.parse(await lire(page, 'journalCrises'));
  expect(journal).toHaveLength(1);
  expect(journal[0].profil).toBe('exterieur');
  expect(journal[0].besoins).toMatchObject([{ label: 'Boire', icon: '💧' }]);
  expect(await lire(page, 'profilActuel')).toBe('maison');
});

test('une situation touchée pendant une crise, « Non, l\'effacer » : rien dans le journal', async ({ page }) => {
  await ouvrir(page, CRISE);
  await page.locator('[data-situation="travail"]').click();
  await page.getByRole('button', { name: 'Non, l\'effacer' }).click();
  await expect(page).toHaveURL(/ma-carte/);
  expect(await lire(page, 'journalCrises')).toBeNull();
  expect(await lire(page, 'profilActuel')).toBe('travail');
});

/* ---------- Rappel de sauvegarde ---------- */

test('rappel de sauvegarde : texte, « Plus tard » le masque, jamais pendant une crise', async ({ page }) => {
  const ilYa = new Date(Date.now() - 16 * 86400000).toISOString();
  await ouvrir(page, { lastExportDate: ilYa });
  await expect(page.locator('#rappelSauvegardeTexte')).toContainText('Ta dernière sauvegarde date de 16 jours. Tu veux en faire une ?');
  await page.locator('#btnRappelPlusTard').click();
  await expect(page.locator('#rappelSauvegarde')).toBeHidden();
  expect(await lire(page, 'rappelSauvegardePlusTard')).not.toBeNull();
  await ouvrir(page, { lastExportDate: ilYa, ...CRISE });
  await expect(page.locator('#rappelSauvegarde')).toBeHidden();
});

/* ---------- M'apaiser ---------- */

test('M\'apaiser ouvre la fenêtre des 6 outils, Fermer la ferme et rend le focus', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'M\'apaiser' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Comment veux-tu t\'apaiser ?' });
  await expect(fenetre).toBeVisible();
  expect(await fenetre.getByRole('link').evaluateAll((l) => l.map((a) => a.getAttribute('href')))).toEqual(
    ['conseils.html', 'coherence.html', 'sons.html', 'playlist.html', 'fidgets.html', 'harmonie-visuelle.html']);
  await page.getByRole('button', { name: 'Fermer' }).click();
  await expect(fenetre).toBeHidden();
  await expect(page.getByRole('button', { name: 'M\'apaiser' })).toBeFocused();
});

test('le retour d\'un outil (#calm) rouvre la fenêtre M\'apaiser', async ({ page }) => {
  await preparer(page);
  await page.goto(URL + '#calm');
  await expect(page.getByRole('dialog', { name: 'Comment veux-tu t\'apaiser ?' })).toBeVisible();
});

/* ---------- Accessibilité ---------- */

test('axe-core : aucune violation, avec et sans bandeau, fenêtre M\'apaiser ouverte', async ({ page }) => {
  const regles = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } };
  const violations = async () => (await page.evaluate((r) => axe.run(document, r), regles)).violations
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  await ouvrir(page, { lastExportDate: new Date(Date.now() - 16 * 86400000).toISOString() });
  await page.addScriptTag({ path: AXE });
  expect(await violations()).toEqual([]);
  await page.getByRole('button', { name: 'M\'apaiser' }).click();
  expect(await violations()).toEqual([]);
  await ouvrir(page, CRISE);
  await page.addScriptTag({ path: AXE });
  expect(await violations()).toEqual([]);
});

/* ---------- index.html n'est pas touché ---------- */


/* ---------- Retours des essais V2, groupe 6 (proposition J, 23/12) ---------- */

const menu = (page) => page.locator('#menu');
const btnMenu = (page) => page.getByRole('button', { name: 'Menu' });

test('en-tête : le logo (image « Nora », pas un bouton) à gauche, « Menu » à droite', async ({ page }) => {
  await ouvrir(page);
  const logo = page.getByRole('img', { name: 'Nora' });
  await expect(logo).toHaveAttribute('src', 'assets/images/logo.png');
  const zone = await page.locator('.logo').boundingBox();
  expect(Math.round(zone.height)).toBe(22);
  expect((await btnMenu(page).boundingBox()).x).toBeGreaterThan(zone.x + zone.width);
  await expect(btnMenu(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(menu(page)).toBeHidden();
});

test('Menu : Journal, Statistiques, un trait, Mes situations, Paramètres, À propos ; se déplie sous le bouton', async ({ page }) => {
  await ouvrir(page);
  await btnMenu(page).click();
  await expect(btnMenu(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(menu(page)).toBeVisible();
  expect((await menu(page).getByRole('link').allInnerTexts()).map((t) => t.trim())).toEqual(['Journal', 'Statistiques', 'Mes situations', 'Paramètres', 'À propos']);
  await expect(page.locator('#menu li.apres-trait')).toHaveText('Mes situations');
  const b = await btnMenu(page).boundingBox();
  const m = await menu(page).boundingBox();
  expect(m.y).toBeGreaterThanOrEqual(b.y + b.height - 6);
  expect(m.x + m.width).toBeLessThanOrEqual(375);
});

test('Menu : se ferme par le bouton, en touchant à côté, par Échap et par le geste retour, sans quitter l\'accueil', async ({ page }) => {
  await ouvrir(page);
  await btnMenu(page).click();
  await btnMenu(page).click();
  await expect(menu(page)).toBeHidden();
  await btnMenu(page).click();
  await page.mouse.click(40, 500);
  await expect(menu(page)).toBeHidden();
  expect(await lire(page, 'criseEnCours')).toBeNull();
  await btnMenu(page).click();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(btnMenu(page)).toBeFocused();
  await btnMenu(page).click();
  await page.goBack();
  await expect(menu(page)).toBeHidden();
  await expect(page).toHaveURL(/\/(index(\.html)?)?$/);
  await expect(btnMenu(page)).toHaveAttribute('aria-expanded', 'false');
});

test('Menu : un lien ouvre sa page, et le retour revient à l\'accueil Menu fermé', async ({ page }) => {
  await ouvrir(page);
  await btnMenu(page).click();
  await menu(page).getByRole('link', { name: 'À propos' }).click();
  await expect(page).toHaveURL(/a-propos/);
  await page.goBack();
  await expect(page).toHaveURL(/\/(index(\.html)?)?$/);
  await expect(page.locator('#cadre-carte')).toBeVisible();
  await expect(menu(page)).toBeHidden();
});

for (const [w, h] of [[375, 667], [360, 640]]) {
  test(`Menu à ${w}×${h}, texte 130 % : tout se voit, rien ne déborde, chaque ligne fait 48 px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page, CRISE);
    await taille(page, 130);
    await btnMenu(page).click();
    const r = await page.evaluate(() => {
      const m = document.getElementById('menu');
      const liens = [...m.querySelectorAll('a')];
      return {
        dedans: m.getBoundingClientRect().bottom <= innerHeight && m.getBoundingClientRect().right <= innerWidth,
        defile: m.scrollHeight - m.clientHeight,
        fuites: liens.filter((a) => a.scrollWidth > a.clientWidth + 1).map((a) => a.textContent),
        petits: liens.filter((a) => a.getBoundingClientRect().height < 47.5).map((a) => a.textContent),
      };
    });
    expect(r).toEqual({ dedans: true, defile: 0, fuites: [], petits: [] });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('Communiquer : Répondre « oui, non, phrases prêtes » et Écrire « au clavier », textes de NORA_V2.TEXTES', async ({ page }) => {
  await ouvrir(page);
  const lignes = await page.locator('.com a').evaluateAll((l) => l.map((a) => [a.querySelector('b').textContent, a.querySelector('small').textContent]));
  expect(lignes).toEqual([['Répondre', 'oui, non, phrases prêtes'], ['Écrire', 'au clavier']]);
  expect(await page.evaluate(() => [NORA_V2.TEXTES['accueil.repondre-ligne'], NORA_V2.TEXTES['accueil.ecrire-ligne']])).toEqual(['oui, non, phrases prêtes', 'au clavier']);
  await expect(page.locator('.com a').first()).toHaveAccessibleDescription('oui, non, phrases prêtes');
});

test('2 tailles de texte : titres des blocs 18 px gras 800, le reste 15 px, petites lignes plus petites', async ({ page }) => {
  await ouvrir(page, CRISE);
  const px = (sel) => page.locator(sel).first().evaluate((e) => [parseFloat(getComputedStyle(e).fontSize), getComputedStyle(e).fontWeight]);
  for (const sel of ['#titre-carte', '#titre-com', '#btn-apaiser']) expect(await px(sel)).toEqual([18, '800']);
  for (const sel of ['#situations button', '.com b', '#bandeau-texte', '#btn-reprendre', '.btn-menu-cadre', '.pied a']) expect((await px(sel))[0]).toBe(15);
  expect((await px('.com small'))[0]).toBeLessThan(15);
});

test('Ma carte garde la même taille avec ou sans bandeau (situations de 60 px)', async ({ page }) => {
  await ouvrir(page);
  const sans = await page.locator('#cadre-carte').evaluate((e) => e.getBoundingClientRect().height);
  expect(Math.round(await page.locator('#situations button').first().evaluate((e) => e.getBoundingClientRect().height))).toBe(60);
  await ouvrir(page, CRISE);
  expect(await page.locator('#cadre-carte').evaluate((e) => e.getBoundingClientRect().height)).toBe(sans);
});

for (const [w, h] of [[375, 667], [360, 640]]) {
  test(`fenêtre M'apaiser à ${w}×${h}, texte 130 % : une colonne, la liste défile, le titre et la croix restent visibles`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page);
    await taille(page, 130);
    await page.getByRole('button', { name: 'M\'apaiser' }).click();
    const fenetre = page.getByRole('dialog', { name: 'Comment veux-tu t\'apaiser ?' });
    await expect(fenetre).toBeVisible();
    const x = await page.locator('#outils-apaiser a').evaluateAll((l) => l.map((a) => Math.round(a.getBoundingClientRect().left)));
    expect(new Set(x).size).toBe(1);
    await page.locator('#outils-apaiser').evaluate((l) => { l.scrollTop = l.scrollHeight; });
    const vus = await page.evaluate(() => ['titre-apaiser', 'apaiser-fermer'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
    expect(vus).toEqual([true, true]);
    const dernier = await page.locator('#outils-apaiser a').last().boundingBox();
    expect(dernier.y + dernier.height).toBeLessThanOrEqual(h);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

/* ---------- M'apaiser toujours visible, même si le téléphone annonce une hauteur trop grande (retours v2.28) ---------- */

const SIX = ['École', 'Courses'].map((nom, i) => ({ id: 'custom_' + i, emoji: '🎯', nom, default: false }));
const BASE4 = [['exterieur', '🌍', 'Extérieur'], ['travail', '💼', 'Travail'], ['secours', '🚑', 'Secours'], ['maison', '🏠', 'Maison']].map(([id, emoji, nom]) => ({ id, emoji, nom, default: true }));
// Le téléphone de Marine annonce 56 px de plus que la partie visible : toutes les hauteurs dvh et svh sont gonflées d'autant.
async function hauteurTropGrande(page) {
  await page.route(/\.(html|css)(\?|$)|\/index$/, async (r) => {
    const rep = await r.fetch();
    const corps = (await rep.text()).replace(/(\d+(?:\.\d+)?)(dvh|svh)(?=[;)\s])/g, (m, n) => `calc(${n}vh + ${n * 0.56}px)`);
    await r.fulfill({ response: rep, body: corps });
  });
}
function mesureBas() {
  const r = (s) => document.querySelector(s).getBoundingClientRect();
  const a = r('#btn-apaiser'), p = r('.pied'), c = r('.com');
  const e = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
  return { sousPied: Math.round(a.bottom - p.top), chevauche: Math.round(c.bottom - a.top), touchable: !!e && !!e.closest('#btn-apaiser'), trop: document.documentElement.scrollHeight - innerHeight };
}
for (const [w, h] of [[360, 640], [375, 667], [411, 807], [412, 915]]) {
  test(`hauteur annoncée 56 px trop grande, ${w}×${h} : M'apaiser visible, rien de caché, avec et sans crise, texte 100 et 130 %`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await hauteurTropGrande(page);
    for (const d of [{}, CRISE]) for (const pourcent of [100, 130]) {
      await ouvrir(page, d);
      await taille(page, pourcent);
      const m = await page.evaluate(mesureBas);
      expect(m.trop, 'la simulation étire bien la page').toBe(56);
      expect(m.sousPied, 'M\'apaiser sous le pied').toBeLessThanOrEqual(0);
      expect(m.chevauche, 'M\'apaiser sur Communiquer').toBeLessThanOrEqual(0);
      expect(m.touchable).toBe(true);
    }
  });
}

test('beaucoup de situations ou écran très court : M\'apaiser reste visible au-dessus du pied, tout s\'atteint en défilant, les lignes apparaissent', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await ouvrir(page, { ...CRISE, contextes: [...BASE4, ...SIX] });
  let m = await page.evaluate(mesureBas);
  expect(m.sousPied).toBeLessThanOrEqual(0);
  expect(m.touchable).toBe(true);
  await expect(page.locator('body')).toHaveClass(/passe-bas/);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('body')).toHaveClass(/passe-haut/);
  await expect(page.locator('body')).not.toHaveClass(/passe-bas/);
  m = await page.evaluate(mesureBas);
  expect(m.chevauche).toBeLessThanOrEqual(0);
  expect(m.sousPied).toBeLessThanOrEqual(0);
});

test('au clavier sur un écran très court : le bouton choisi n\'est jamais caché derrière M\'apaiser ou le pied', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await ouvrir(page, { ...CRISE, contextes: [...BASE4, ...SIX] });
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => { const e = document.activeElement, b = e.getBoundingClientRect(), v = document.elementFromPoint(b.left + b.width / 2, b.bottom - 6); return { nom: e.textContent.trim(), vu: !!v && (e === v || e.contains(v)) }; });
    expect(r.vu, r.nom).toBe(true);
  }
});

test('3 situations par ligne à partir de 5, 2 par ligne jusqu\'à 4', async ({ page }) => {
  const parLigne = () => page.locator('#situations li').evaluateAll((l) => l.filter((e) => Math.abs(e.getBoundingClientRect().top - l[0].getBoundingClientRect().top) < 2).length);
  await ouvrir(page, { contextes: BASE4 });
  expect(await parLigne()).toBe(2);
  await ouvrir(page, { contextes: [...BASE4, SIX[0]] });
  expect(await parLigne()).toBe(3);
  await page.setViewportSize({ width: 360, height: 640 });
  expect(await parLigne()).toBe(3);
});

test('mêmes espaces et mêmes bords : Menu, Ma carte, Communiquer, M\'apaiser, Minuteur ; coins 22 px pour les cadres, 12 px pour les boutons ; pas de ligne', async ({ page }) => {
  await page.setViewportSize({ width: 411, height: 807 });
  await ouvrir(page);
  const m = await page.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect(), st = (s) => getComputedStyle(document.querySelector(s));
    const [menu, carte, com, ap, min, urg] = ['.btn-menu-cadre', '#cadre-carte', '.com', '#btn-apaiser', '.pied a', '#lien-pied-urgence'].map(r);
    return { espaces: [carte.top - menu.bottom, com.top - carte.bottom, min.top - ap.bottom].map(Math.round), gauche: [r('.logo'), carte, com, ap, min].map((x) => Math.round(x.left)), droite: [menu, carte, com, ap, urg].map((x) => Math.round(x.right)),
      cadres: ['#cadre-carte', '.com', '#bandeau'].map((s) => st(s).borderTopLeftRadius), boutons: ['#situations button', '.com a', '#btn-apaiser', '.pied a'].map((s) => st(s).borderTopLeftRadius),
      lignes: [st('.entete').borderBottomColor, st('.pied').borderTopColor], hauteur: Math.round(ap.height), cadreMenu: st('.btn-menu-cadre').borderTopWidth };
  });
  expect(m).toEqual({ espaces: [16, 16, 16], gauche: [12, 12, 12, 12, 12], droite: [399, 399, 399, 399, 399], cadres: ['22px', '22px', '22px'], boutons: ['12px', '12px', '12px', '12px'],
    lignes: ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'], hauteur: 64, cadreMenu: '0px' });
});

test.describe('à la densité d\'un vrai téléphone (les lettres y sont placées sans arrondi au pixel)', () => {
  test.use({ deviceScaleFactor: 2.625 });
  test('point rose centré sur la hauteur des lettres : Menu, Paramètres, Mon profil', async ({ page }) => {
    const ecart = (sel) => page.locator(sel).evaluate((c) => {
      const pt = c.querySelector('.nora-point-nouveau').getBoundingClientRect();
      const texte = document.createTreeWalker(c, NodeFilter.SHOW_TEXT).nextNode();
      const s = document.createElement('span'); texte.replaceWith(s); s.append(texte);
      const base = document.createElement('span'); base.style.cssText = 'display:inline-block;width:0;height:0'; s.append(base);
      const st = getComputedStyle(c), x = document.createElement('canvas').getContext('2d');
      x.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      return Math.abs(pt.top + pt.height / 2 - (base.getBoundingClientRect().bottom - x.measureText('P').actualBoundingBoxAscent / 2));
    });
    await ouvrir(page);
    await btnMenu(page).click();
    expect(await ecart('#menu-parametres')).toBeLessThan(1);
    await page.goto('/parametres.html');
    expect(await ecart('#label-mon-profil')).toBeLessThan(1);
    await page.goto('/mon-profil.html');
    expect(await ecart('#t-adapt')).toBeLessThan(1);
  });
});

test('point rose de nouveauté : sur Menu (lu en description) et sur Paramètres dans le Menu', async ({ page }) => {
  await ouvrir(page, { profilAccordDemande: 'true' });
  await expect(btnMenu(page).locator('.nora-point-nouveau')).toBeVisible();
  await expect(btnMenu(page)).toHaveAccessibleDescription('Nouveau : des questions à compléter dans Mon profil.');
  await btnMenu(page).click();
  await expect(page.locator('#menu-parametres .nora-point-nouveau')).toBeVisible();
});
