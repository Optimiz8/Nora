import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

// Lot 14 de la V2 : l'accueil (index-v2.html), construit à côté de index.html.
// Lancement : npx playwright test tests/v2-accueil.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/index-v2.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const CRISE = { criseEnCours: true, profilActuel: 'exterieur', crisisStartTime: String(Date.now() - 600000) };

async function preparer(page, donnees = {}, { debut = true } = {}) {
  await page.goto('/robots.txt');
  await page.evaluate(([d, depart]) => {
    localStorage.clear(); sessionStorage.clear();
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
  const px = fs.readFileSync(path.resolve('index-v2.html'), 'utf8').match(/font-size:\s*[\d.]+px/g);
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
  const nom = e.querySelector('.nom');
  return (e.getAttribute('aria-label') || (nom || e).textContent).trim().replace(/\s+/g, ' ');
};

test('ordre de Tab : « Aller à Urgence » d\'abord, visible, puis l\'ordre de l\'écran', async ({ page }) => {
  await ouvrir(page, CRISE);
  const vus = [];
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab');
    vus.push(await page.evaluate(NOM_FOCUS));
    if (i === 0) {
      const r = await page.evaluate(() => { const b = document.activeElement.getBoundingClientRect(); return { haut: b.top, bas: b.bottom, h: b.height }; });
      expect(r.haut).toBeGreaterThanOrEqual(0);
      expect(r.h).toBeGreaterThanOrEqual(44);
    }
  }
  expect(vus).toEqual(['Aller à Urgence', 'Journal', 'Paramètres', 'Reprendre', 'C\'est passé',
    'Extérieur', 'Travail', 'Secours', 'Maison', 'Répondre', 'Écrire', 'Phrases prêtes', 'M\'apaiser', 'Minuteur', 'Urgence']);
});

test('l\'ordre de l\'écran de haut en bas : bandeau, Ma carte, se faire comprendre, M\'apaiser, pied de page', async ({ page }) => {
  await ouvrir(page, CRISE);
  const haut = (sel) => page.locator(sel).evaluate((e) => e.getBoundingClientRect().top);
  const [bandeau, carte, com, apaiser, pied] = [await haut('#bandeau'), await haut('#cadre-carte'), await haut('.com'), await haut('#btn-apaiser'), await haut('.pied')];
  expect(bandeau).toBeLessThan(carte);
  expect(carte).toBeLessThan(com);
  expect(com).toBeLessThan(apaiser);
  expect(apaiser).toBeLessThan(pied);
  // Les 4 situations dans l'ordre décidé ; le cadre est pêche, les boutons sont crème.
  expect(await page.locator('#situations button').allTextContents()).toEqual(['🌍Extérieur', '💼Travail', '🚑Secours', '🏠Maison']);
});

test('aucun titre « De quoi as-tu besoin ? » affiché, ni « Communiquer », ni les anciennes fenêtres', async ({ page }) => {
  await ouvrir(page);
  const h1 = page.locator('h1');
  await expect(h1).toHaveText('De quoi as-tu besoin ?');
  const b = await h1.boundingBox();
  expect(b.width).toBeLessThanOrEqual(1);
  const texte = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('.nora-sr-only, script, style') && e.children.length === 0).map((e) => e.textContent).join('\n'));
  expect(texte).not.toMatch(/Communiquer|Comment veux-tu communiquer|Où es-tu|De quoi as-tu besoin/);
  expect(await page.locator('#helpModal, #contextModal').count()).toBe(0);
});

test('seuls les boutons réagissent : toucher le cadre en dehors d\'un bouton ne fait rien', async ({ page }) => {
  await ouvrir(page);
  const r = await page.locator('#cadre-carte').boundingBox();
  await page.mouse.click(r.x + 3, r.y + 3);
  await page.waitForTimeout(300);
  expect(page.url()).toContain('index-v2');
  expect(await lire(page, 'criseEnCours')).toBeNull();
});

test('les liens : pages V2 quand elles existent, pages actuelles sinon', async ({ page }) => {
  await ouvrir(page);
  const lien = (nom) => page.getByRole('link', { name: nom, exact: true }).first().getAttribute('href');
  expect(await lien('Répondre')).toBe('repondre.html?de=accueil');
  expect(await lien('Écrire')).toBe('ecrire.html');
  expect(await lien('Phrases prêtes')).toBe('cartes-communication.html');
  expect(await lien('Minuteur')).toBe('timer.html');
  expect(await page.locator('#lien-pied-urgence').getAttribute('href')).toBe('urgence.html');
  expect(await lien('Aller à Urgence')).toBe('urgence.html');
  expect(await page.getByRole('button', { name: 'Journal' }).getAttribute('data-nora-go')).toBe('journal.html');
  expect(await page.getByRole('button', { name: 'Paramètres' }).getAttribute('data-nora-go')).toBe('parametres.html');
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
  await page.locator('[data-situation="custom_5"]').click();
  await expect(page).toHaveURL(/ma-carte/);
  expect(await lire(page, 'profilActuel')).toBe('custom_5');
});

test('« Sans image » : le mot seul, sans emoji', async ({ page }) => {
  await ouvrir(page, { profilPictos: 'sans' });
  expect(await page.locator('#situations button').allTextContents()).toEqual(['Extérieur', 'Travail', 'Secours', 'Maison']);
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
  await expect(page).toHaveURL(/prise-en-main-v2/);
});

test('onboardingSkipped suffit : l\'accueil s\'ouvre', async ({ page }) => {
  await preparer(page, { onboardingSkipped: 'true' }, { debut: false });
  await page.goto(URL);
  await expect(page.locator('#cadre-carte')).toBeVisible();
});

/* ---------- Bandeau de crise ---------- */

test('le bandeau n\'apparaît qu\'après l\'ouverture de Ma carte, pas après Répondre, Écrire ou Phrases prêtes', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('#bandeau')).toBeHidden();
  for (const nom of ['Répondre', 'Écrire', 'Phrases prêtes']) {
    await page.getByRole('link', { name: nom, exact: true }).click();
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
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeHidden();
  // Non : tout est effacé, le bandeau disparaît
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.getByRole('button', { name: 'Non, je ne souhaite pas' }).click();
  await expect(page.locator('#bandeau')).toBeHidden();
  for (const cle of ['criseEnCours', 'crisisStartTime', 'criseATraiter']) expect(await lire(page, cle)).toBeNull();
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

test('index.html est inchangé (la page en ligne attend la bascule du lot 16)', async () => {
  const etat = execSync('git status --porcelain -- index.html', { encoding: 'utf8' });
  expect(etat.trim()).toBe('');
});
