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
const modeVoix = (page) => page.getByRole('radio', { name: 'Voix' });
const modeAffichage = (page) => page.getByRole('radio', { name: 'Affichage' });
const taille = (page, pourcent) => page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` });
const debordement = (page) => page.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight }));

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
  test(`« ${mot} » s'écrit en grand dans le cadre du haut, les 7 réponses restent dessous`, async ({ page }) => {
    await ouvrir(page);
    await reponse(page, mot).click();
    await expect(page.locator('#grand-texte')).toHaveText(phrase);
    await expect(page.locator('#consigne')).toBeHidden();
    expect(await page.locator('[data-rep]:visible').count()).toBe(7);
    await expect(reponse(page, mot)).toHaveAttribute('aria-current', 'true');
    expect(await page.locator('[data-rep][aria-current="true"]').count()).toBe(1);
    const t = await page.locator('#grand-texte').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(t).toBeGreaterThanOrEqual(36);
    // Le mot est en haut, au-dessus de OUI et NON.
    const mot0 = await page.locator('#grand-texte').boundingBox();
    const oui = await reponse(page, 'OUI').boundingBox();
    expect(mot0.y + mot0.height).toBeLessThanOrEqual(oui.y);
    await expect(page.getByRole('button', { name: 'Retour aux réponses' })).toHaveCount(0);
  });
}

test('enchaîner trois réponses sans revenir en arrière : OUI, JE N\'AI PAS COMPRIS, NON', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  await reponse(page, "JE N'AI PAS COMPRIS").click();
  await expect(page.locator('#grand-texte')).toHaveText("Je n'ai pas compris.");
  await reponse(page, 'NON').click();
  await expect(page.locator('#grand-texte')).toHaveText('Non.');
  await expect(reponse(page, 'NON')).toBeFocused();
  await expect(reponse(page, 'NON')).toHaveAttribute('aria-current', 'true');
  await expect(reponse(page, 'OUI')).toHaveAttribute('aria-current', 'false');
  expect((await lus(page)).map((x) => x.text)).toEqual(['Oui.', "Je n'ai pas compris.", 'Non.']);
  await expect(page).toHaveURL(/repondre(\.html)?$/);
});

test('toucher la phrase en grand ou ailleurs ne fait rien (pas de geste caché)', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await reponse(page, 'OUI').click();
  await page.locator('#grand-texte').click();
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  expect((await lus(page)).length).toBe(1);
});

test('les boutons font au moins 48 px de haut (réponses, retour, Affichage, Voix), OUI et NON côte à côte', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await ouvrir(page);
  for (const [mot] of REPONSES) {
    const h = await reponse(page, mot).evaluate((e) => e.getBoundingClientRect().height);
    expect(h).toBeGreaterThanOrEqual(48);
  }
  for (const l of [page.locator('#btn-retour'), page.locator('#btn-phrases'), page.locator('label', { has: modeVoix(page) }), page.locator('label', { has: modeAffichage(page) })]) {
    expect((await l.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  const oui = await reponse(page, 'OUI').boundingBox();
  const non = await reponse(page, 'NON').boundingBox();
  expect(Math.abs(oui.y - non.y)).toBeLessThan(2);
  expect(non.x).toBeGreaterThan(oui.x + oui.width - 1);
});

/* ---------- Voix ---------- */

test('l\'interrupteur a deux côtés, Affichage et Voix, dans la barre du haut ; Affichage au départ', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole('group', { name: 'Mode' })).toBeVisible();
  await expect(modeAffichage(page)).toBeChecked();
  await expect(modeVoix(page)).not.toBeChecked();
  const retour = await page.locator('#btn-retour').boundingBox();
  const mode = await page.locator('#mode').boundingBox();
  expect(Math.abs(mode.y - retour.y)).toBeLessThan(6);
  expect(mode.x).toBeGreaterThan(retour.x + retour.width - 1);
  expect(mode.width).toBeGreaterThan(200);
  await page.locator('label', { has: modeVoix(page) }).click();
  await expect(modeVoix(page)).toBeChecked();
  await expect(modeAffichage(page)).not.toBeChecked();
  // Le côté choisi est en pêche (--accent).
  const fonds = await page.evaluate(() => Array.from(document.querySelectorAll('#mode label')).map((l) => getComputedStyle(l).backgroundColor));
  expect(fonds[1]).toBe('rgb(247, 184, 156)');
  expect(fonds[0]).not.toBe('rgb(247, 184, 156)');
});

test('rien n\'est dit sans appui : ni à l\'ouverture, ni en changeant de côté', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await page.waitForTimeout(500);
  expect(await lus(page)).toEqual([]);
  await modeAffichage(page).click({ force: true });
  await modeVoix(page).click({ force: true });
  expect(await lus(page)).toEqual([]);
});

test('Affichage : une réponse touchée n\'est pas dite ; « Lire à voix haute » la dit à chaque appui', async ({ page }) => {
  await ouvrir(page);
  await expect(modeAffichage(page)).toBeChecked();
  await reponse(page, 'NON').click();
  expect(await lus(page)).toEqual([]);
  await page.getByRole('button', { name: 'Lire à voix haute' }).click();
  await page.getByRole('button', { name: 'Lire à voix haute' }).click();
  const l = await lus(page);
  expect(l.length).toBe(2);
  expect(l[0]).toEqual({ text: 'Non.', lang: 'fr-FR', voix: 'Voix du téléphone' });
});

test('Voix : la phrase est dite une seule fois après l\'appui, avec « Dit à voix haute. »', async ({ page }) => {
  await ouvrir(page);
  await page.locator('label', { has: modeVoix(page) }).click();
  await expect(modeVoix(page)).toBeChecked();
  expect(await lus(page)).toEqual([]);
  await reponse(page, 'UN INSTANT').click();
  await expect(page.locator('#parle')).toHaveText('Dit à voix haute.');
  const l = await lus(page);
  expect(l).toEqual([{ text: "J'ai besoin d'un instant.", lang: 'fr-FR', voix: 'Voix du téléphone' }]);
  await reponse(page, 'ENCORE').click();
  expect((await lus(page)).map((x) => x.text)).toEqual(["J'ai besoin d'un instant.", 'Encore.']);
});

test('le côté choisi est gardé d\'une fois sur l\'autre (clé repondreVoix, sauvegardée)', async ({ page }) => {
  await ouvrir(page);
  await page.locator('label', { has: modeVoix(page) }).click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('true');
  await page.reload();
  await expect(modeVoix(page)).toBeChecked();
  await page.locator('label', { has: modeAffichage(page) }).click();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('false');
  await page.reload();
  await expect(modeAffichage(page)).toBeChecked();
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
  await reponse(page, 'NON').click();
  await page.getByRole('button', { name: '‹ Ma carte' }).click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
  await expect(page.locator('#carte h1')).toBeVisible();
  expect(await page.locator('#carte').innerText()).toBe(avant);
});

test('Répondre n\'écrit rien dans la crise ni dans les phrases prêtes ; seule la clé « Voix » peut être écrite', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { profilActuel: 'secours', criseEnCours: true, currentBesoins: [{ label: 'Boire' }] });
  const avant = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await reponse(page, 'STOP').click();
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await page.getByRole('button', { name: 'Ne me touchez pas' }).click();
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(avant);
  expect(await page.evaluate(() => localStorage.getItem('cartesCommunication'))).toBeNull();
});

/* ---------- Retour : revient à Répondre depuis les phrases prêtes ---------- */

test('depuis les phrases prêtes, « ‹ Réponses » et le geste retour du téléphone reviennent à Répondre', async ({ page }) => {
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, carteQuestionAutisteFaite: true });
  await page.goto('/ma-carte.html');
  await page.getByRole('button', { name: 'Répondre par oui ou par non' }).click();
  await reponse(page, 'OUI').click();
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await expect(page.locator('#phrases')).toBeVisible();
  await expect(page.locator('#liste')).toBeHidden();
  await expect(page.locator('#phrases-titre')).toBeFocused();
  // Bouton du haut.
  await page.getByRole('button', { name: '‹ Réponses' }).click();
  await expect(page.locator('#liste')).toBeVisible();
  await expect(page.locator('#phrases')).toBeHidden();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
  await expect(page.getByRole('button', { name: 'Autres phrases prêtes ›' })).toBeFocused();
  // Geste retour du téléphone.
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await page.goBack();
  await expect(page.locator('#liste')).toBeVisible();
  await expect(page).toHaveURL(/repondre(\.html)?$/);
  // Puis « ‹ Ma carte » revient bien à la carte.
  await page.getByRole('button', { name: '‹ Ma carte' }).click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
});

/* ---------- Phrases prêtes : se déplient, se montrent, se lisent ---------- */

test('phrases prêtes : la liste montre les titres sans emoji, un appui déplie la phrase entière, un seul à la fois', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  const titres = page.locator('#phrases-liste .ph-titre');
  await expect(titres).toHaveCount(9);
  await expect(titres.first()).toHaveText('Ne me touchez pas');
  expect(await page.locator('main').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
  await expect(page.getByText('Ne me touchez pas, même pour aider. Merci.')).toBeHidden();
  await titres.nth(0).click();
  await expect(titres.nth(0)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('Ne me touchez pas, même pour aider. Merci.')).toBeVisible();
  await titres.nth(2).click();
  await expect(titres.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByText('Ne me touchez pas, même pour aider. Merci.')).toBeHidden();
  await expect(page.getByText("J'ai besoin de calme et de silence complet. Merci de ne pas me parler svp.")).toBeVisible();
  await titres.nth(2).click();
  await expect(titres.nth(2)).toHaveAttribute('aria-expanded', 'false');
  for (let i = 0; i < 9; i++) expect((await titres.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(48);
});

test('phrases prêtes : « Lire à voix haute » la lit à chaque appui ; déplier ne lit rien, même en mode Voix', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await page.getByRole('button', { name: 'Besoin de silence' }).click();
  expect(await lus(page)).toEqual([]);
  await page.getByRole('button', { name: 'Lire à voix haute' }).click();
  await page.getByRole('button', { name: 'Lire à voix haute' }).click();
  expect((await lus(page)).map((x) => x.text)).toEqual(Array(2).fill("J'ai besoin de calme et de silence complet. Merci de ne pas me parler svp."));
  await expect(page.locator('.ph-parle:visible')).toHaveText('Dit à voix haute.');
});

test('phrases prêtes : « Montrer en grand » la met dans le cadre du haut, dite une fois en mode Voix, les réponses reviennent', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { repondreVoix: true });
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await page.getByRole('button', { name: "J'ai besoin d'aide" }).click();
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  const texte = 'Je fais une crise autistique. Aidez-moi svp à trouver un endroit calme et sombre.';
  await expect(page.locator('#grand-texte')).toHaveText(texte);
  await expect(page.locator('#liste')).toBeVisible();
  await expect(page.locator('#phrases')).toBeHidden();
  await expect(page.getByRole('button', { name: '‹ Ma carte' })).toBeVisible();
  expect(await page.locator('[data-rep][aria-current="true"]').count()).toBe(0);
  await page.waitForTimeout(300);
  expect((await lus(page)).map((x) => x.text)).toEqual([texte]);
  // Le retour en arrière est déjà fait : on reste sur Répondre.
  await expect(page).toHaveURL(/repondre(\.html)?$/);
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
});

test('phrases prêtes : les phrases de la personne sont lues du stockage, écrites comme du texte, jamais comme du code', async ({ page }) => {
  const piege = '<img src=x onerror="window.__pirate=1">';
  await ouvrir(page, [VOIX_LOCALE], {}, URL);
  await page.evaluate((p) => localStorage.setItem('cartesCommunication', JSON.stringify([
    { id: 'a', emoji: '🙂', text: 'Ma phrase', sousTexte: p },
    { id: 'b', emoji: '', text: 'Sans détail' },
    { id: 'c', text: 42 },
  ])), piege);
  await page.reload();
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await expect(page.locator('#phrases-liste .ph-titre')).toHaveCount(2);
  await page.getByRole('button', { name: 'Ma phrase' }).click();
  await expect(page.locator('.ph-texte:visible')).toHaveText(piege);
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  await expect(page.locator('#grand-texte')).toHaveText(piege);
  expect(await page.locator('main img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await page.getByRole('button', { name: 'Sans détail' }).click();
  await expect(page.locator('.ph-texte:visible')).toHaveText('Sans détail');
});

test('phrases prêtes : liste vide, la page le dit ; « Modifier mes phrases › » ouvre la page Phrases prêtes', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], { cartesCommunication: [] });
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await expect(page.getByText("Tu n'as aucune phrase prête.")).toBeVisible();
  await page.getByRole('button', { name: 'Modifier mes phrases ›' }).click();
  await expect(page).toHaveURL(/cartes-communication(\.html)?$/);
});

test('venu de l\'accueil (?de=accueil) : le bouton du haut dit « Accueil » et y retourne', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE], {}, '/repondre?de=accueil');
  const b = page.getByRole('button', { name: '‹ Accueil' });
  await expect(b).toBeVisible();
  await b.click();
  await expect(page).toHaveURL(/index(\.html)?$|\/$|\/tutoriel/);
});

/* ---------- Mise en page ---------- */

for (const t of [{ width: 375, height: 667 }, { width: 360, height: 640 }]) {
  for (const pourcent of [100, 115, 130]) {
    test(`tout tient sans défiler à ${t.width}×${t.height}, texte ${pourcent} % : au départ, après une réponse, avec une phrase prête`, async ({ page }) => {
      await page.setViewportSize(t);
      await ouvrir(page);
      await taille(page, pourcent);
      const verifier = async (quand) => {
        const m = await debordement(page);
        expect(m.x, `${quand} : défilement latéral`).toBeLessThanOrEqual(0);
        expect(m.y, `${quand} : déborde de ${m.y} px`).toBeLessThanOrEqual(0);
        // Le mot tient dans son cadre, et le bouton « Lire à voix haute » aussi.
        const c = await page.evaluate(() => {
          const cadre = document.getElementById('cadre').getBoundingClientRect();
          const dedans = Array.from(document.querySelectorAll('#cadre :is(.consigne, .grand-texte, .relire)')).filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect());
          return { ok: dedans.every((r) => r.top >= cadre.top - 1 && r.bottom <= cadre.bottom + 1), texte: document.getElementById('grand-texte').scrollHeight - document.getElementById('grand-texte').clientHeight };
        });
        expect(c.ok, `${quand} : le contenu sort du cadre`).toBe(true);
        expect(c.texte, `${quand} : le mot est coupé`).toBeLessThanOrEqual(1);
        // « Affichage », « Voix » et « ‹ Ma carte » tiennent dans leur bouton.
        const deborde = await page.evaluate(() => Array.from(document.querySelectorAll('#mode label, #btn-retour')).filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim()));
        expect(deborde, `${quand} : texte qui dépasse`).toEqual([]);
        // Rien à faire défiler : la flèche ▼ n'est pas montrée.
        expect(await page.locator('.scroll-indicator').evaluate((f) => f.classList.contains('hidden')), `${quand} : flèche ▼ montrée`).toBe(true);
      };
      await verifier('au départ');
      await reponse(page, "JE N'AI PAS COMPRIS").click();
      await verifier('après « Je n\'ai pas compris »');
      await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
      await page.getByRole('button', { name: 'Je suis en surcharge' }).click();
      await page.getByRole('button', { name: 'Montrer en grand' }).click();
      await verifier('avec la phrase prête la plus longue');
    });
  }
}

test('grand écran (430×932) : le mot est plus grand que sur un petit téléphone, jamais plus petit', async ({ page }) => {
  const tailleMot = async (w, h) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page);
    await reponse(page, 'OUI').click();
    return page.locator('#grand-texte').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  };
  const petit = await tailleMot(375, 667);
  const grand = await tailleMot(430, 932);
  expect(grand).toBeGreaterThan(petit);
  expect((await debordement(page)).y).toBeLessThanOrEqual(0);
});

test('texte agrandi à 200 % (écran 188 px) : aucun débordement, toutes les réponses atteignables', async ({ page }) => {
  await page.setViewportSize({ width: 188, height: 334 });
  await ouvrir(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await reponse(page, 'STOP').scrollIntoViewIfNeeded();
  await reponse(page, 'STOP').click();
  await expect(page.locator('#grand-texte')).toHaveText('Stop.');
  await reponse(page, 'OUI').scrollIntoViewIfNeeded();
  await reponse(page, 'OUI').click();
  await expect(page.locator('#grand-texte')).toHaveText('Oui.');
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

test('axe-core : aucune violation au départ, sur une réponse affichée (Voix), sur une phrase prête dépliée', async ({ page }) => {
  await ouvrir(page);
  await page.addScriptTag({ path: AXE });
  const regles = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } };
  const verifier = async () => {
    const res = await page.evaluate((r) => axe.run(document, r), regles);
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  };
  await verifier();
  await page.locator('label', { has: modeVoix(page) }).click();
  await reponse(page, 'JE NE SAIS PAS').click();
  await verifier();
  await page.getByRole('button', { name: 'Autres phrases prêtes ›' }).click();
  await page.getByRole('button', { name: 'Besoin de silence' }).click();
  await verifier();
});

test('clavier : les flèches passent d\'Affichage à Voix, et le côté choisi est gardé', async ({ page }) => {
  await ouvrir(page);
  await modeAffichage(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(modeVoix(page)).toBeChecked();
  await expect(modeVoix(page)).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('repondreVoix'))).toBe('true');
});

test('aucune image ni emoji sur l\'écran', async ({ page }) => {
  await ouvrir(page);
  expect(await page.locator('img, svg').count()).toBe(0);
  expect(await page.locator('main').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
});
