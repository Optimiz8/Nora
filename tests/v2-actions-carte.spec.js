import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Actions de Ma carte : Partager (QR code, Envoyer), Appeler / Message, M'apaiser, Fermer / « C'est passé »,
// lecture qu'on arrête. Fonctions de recap.html (V1) retrouvées, maquette validée par Marine le 24/12.
// Lancement : npx playwright test tests/v2-actions-carte.spec.js

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const LEA = { id: 1, nom: 'Léa', lien: 'Sœur', telephone: '06 12.34-56 78', remarque: 'Travaille la nuit' };
const BASE = {
  noraFormatVersion: '3', onboardingDone: 'true', profilActuel: 'exterieur', criseEnCours: true, crisisStartTime: String(Date.now() - 1800000),
  userPrenom: 'Camille', userNom: 'Martin', carteQuestionAutisteFaite: true, profilAccord: 'feminin',
  currentBesoins: [{ id: 'dormir', label: 'Dormir' }, { id: 'etre-seule', label: 'Être seul(e)' }],
  currentEtats: [{ id: 'difficulte-respirer', label: "J'ai du mal à respirer" }, { id: 'epuise', label: 'Épuisé(e)' }],
  currentCapacites: { impossible: ['Parler', 'Lire'], difficile: ['Marcher'], possible: ['Me lever'], incertain: ['Bouger'] },
  currentSecurite: [{ id: 'risque-me-faire-mal', label: 'Risque' }],
  contactsUrgence: [LEA], infosMedicales: { groupeSanguin: 'A+', allergiesMedic: 'Pénicilline' },
};
async function preparer(page, d) {
  await page.goto('/robots.txt');
  await page.evaluate((x) => {
    localStorage.clear(); sessionStorage.clear();
    for (const [k, v] of Object.entries(x)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, d);
}
async function ouvrir(page, d = BASE) {
  await preparer(page, d);
  await page.goto('/ma-carte');
  await expect(page.locator('#carte h1')).toBeVisible();
}
// Faux menu de partage et fausse position. partage : 'ok', 'annule', 'refuse-1' (refusé une fois), 'erreur', 'absent'.
async function faux(page, { partage = 'ok', position = 'ok' } = {}) {
  await page.addInitScript(({ partage, position }) => {
    window.__partages = []; window.__copies = []; window.__demandes = 0; let refus = 0;
    Object.defineProperty(navigator, 'share', { configurable: true, value: partage === 'absent' ? undefined : (d) => {
      if (partage === 'refuse-1' && refus++ === 0) return Promise.reject(new DOMException('x', 'NotAllowedError'));
      if (partage === 'erreur') return Promise.reject(new DOMException('x', 'DataError'));
      window.__partages.push(d);
      return partage === 'annule' ? Promise.reject(new DOMException('x', 'AbortError')) : Promise.resolve();
    } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copies.push(t); return Promise.resolve(); } } });
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition(ok, non) {
      window.__demandes++;
      window.__trouver = () => ok({ coords: { latitude: 48.85, longitude: 2.35 } });
      if (position === 'ok') setTimeout(window.__trouver, 20); else if (position === 'refus') setTimeout(() => non({ code: 1 }), 20);
    } } });
  }, { partage, position });
}
const partages = (page) => page.evaluate(() => window.__partages);
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
async function toucherEnvoyer(page) {
  await page.getByRole('button', { name: 'Partager' }).click();
  await page.locator('#btn-envoyer').click();
}

/* ---------- Envoyer ma carte ---------- */

test('envoyer : le message de la V1, avec la position ; ni contacts ni infos médicales ; rien avant l\'appui', async ({ page }) => {
  await faux(page);
  await ouvrir(page);
  await page.getByRole('button', { name: 'Partager' }).click();
  await expect(page.locator('#envoyer-etat')).toHaveText('Par message, avec ma position et « Risque de me faire mal »');
  expect(await page.evaluate(() => [window.__demandes, window.__partages.length])).toEqual([0, 0]);
  await page.locator('#btn-envoyer').click();
  await expect(page.locator('#modale-partager')).toBeHidden();
  expect(await partages(page)).toEqual([{
    title: '🚨 Crise autistique en cours',
    text: '🚨 Camille est en train de faire une crise autistique.\n\n' +
      '⚠️ POUR MA SÉCURITÉ :\nRisque de me faire mal / de me frapper. Si je me blesse, appelez le 15 ou le 18.\n\n' +
      "MES CAPACITÉS ACTUELLES :\n⛔ Ce qui m'est impossible : Parler, Lire\n⚠️ Ce qui m'est difficile : Marcher\n✅ Ce qui m'est possible : Me lever\n\n" +
      "CE QUI VA M'AIDER :\nDormir, Être seule\n\nCOMMENT JE ME SENS :\nJ'ai du mal à respirer, Épuisée\n\n" +
      '📍 MA POSITION :\nhttps://www.google.com/maps?q=48.85,2.35',
  }]);
});

test('envoyer : réglage de position coupé dans Paramètres = position jamais demandée, et c\'est écrit sur le bouton', async ({ page }) => {
  await faux(page);
  await preparer(page, BASE);
  await page.goto('/parametres.html');
  await expect(page.locator('#cardPosition')).toHaveAttribute('aria-checked', 'true');
  await page.locator('#cardPosition').click();
  await expect(page.locator('#cardPosition')).toHaveAttribute('aria-checked', 'false');
  expect(await stocke(page, 'partageAvecPosition')).toBe(false);
  await page.goto('/ma-carte');
  await page.getByRole('button', { name: 'Partager' }).click();
  await expect(page.locator('#envoyer-etat')).toHaveText('Par message, sans ma position, avec « Risque de me faire mal »');
  await page.locator('#btn-envoyer').click();
  await expect.poll(async () => (await partages(page)).length).toBe(1);
  expect((await partages(page))[0].text).not.toContain('POSITION');
  expect(await page.evaluate(() => window.__demandes)).toBe(0);
});

test('envoyer : « Risque de me faire mal » pas coché = ni dans le message, ni sur le bouton, ni dans le SMS', async ({ page }) => {
  await faux(page);
  await ouvrir(page, { ...BASE, currentSecurite: [] });
  expect(decodeURIComponent(await page.locator('.contact a[href^="sms:"]').getAttribute('href'))).not.toMatch(/Risque|SÉCURITÉ/);
  await page.getByRole('button', { name: 'Partager' }).click();
  await expect(page.locator('#envoyer-etat')).toHaveText('Par message, avec ma position');
  await page.locator('#btn-envoyer').click();
  await expect.poll(async () => (await partages(page)).length).toBe(1);
  expect((await partages(page))[0].text).not.toMatch(/Risque|SÉCURITÉ/);
});

test('envoyer : position refusée = le message part sans', async ({ page }) => {
  await faux(page, { position: 'refus', partage: 'annule' });
  await ouvrir(page);
  await toucherEnvoyer(page);
  await expect(page.locator('#envoyer-etat')).toContainText('sans ma position');
  expect((await partages(page))[0].text).not.toContain('POSITION');
  await expect(page.locator('#modale-partager')).toBeVisible();   // partage annulé : on peut recommencer
});

test('envoyer : fenêtre fermée pendant la recherche de position = rien ne part', async ({ page }) => {
  await faux(page, { position: 'attente' });
  await ouvrir(page);
  await toucherEnvoyer(page);
  await expect(page.locator('#envoyer-etat')).toHaveText('Je cherche ma position…');
  await page.locator('#btn-envoyer').click();   // deuxième appui pendant la recherche : ignoré
  expect(await page.evaluate(() => window.__demandes)).toBe(1);
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.locator('#modale-partager')).toBeHidden();
  await page.evaluate(() => window.__trouver());
  await page.waitForTimeout(100);
  expect(await partages(page)).toEqual([]);
});

test('envoyer : le téléphone refuse après l\'attente = un nouvel appui suffit, sans rechercher la position', async ({ page }) => {
  await faux(page, { partage: 'refuse-1' });
  await ouvrir(page);
  await toucherEnvoyer(page);
  await expect(page.locator('#envoyer-etat')).toContainText('Touche encore');
  expect(await partages(page)).toEqual([]);
  await page.locator('#btn-envoyer').click();
  await expect.poll(async () => (await partages(page)).length).toBe(1);
  expect((await partages(page))[0].text).toContain('q=48.85,2.35');
  expect(await page.evaluate(() => window.__demandes)).toBe(1);
});

for (const partage of ['absent', 'erreur']) {
  test(`envoyer : menu de partage ${partage} = texte copié, et on le dit`, async ({ page }) => {
    await faux(page, { partage });
    await ouvrir(page);
    await toucherEnvoyer(page);
    await expect.poll(() => page.evaluate(() => window.__copies.length)).toBe(1);
    expect(await page.evaluate(() => window.__copies[0])).toContain('Camille est en train');
    await expect(page.getByText('Message copié')).toBeVisible();
  });
}

test('message : « autiste » seulement avec accord (réglage oui et question posée) ; Maison garde la phrase de la V1', async ({ page }) => {
  await ouvrir(page);
  const msg = (d) => page.evaluate((x) => {
    for (const [k, v] of Object.entries(x)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    return fetch('/robots.txt').then(() => null);
  }, d).then(async () => { await page.reload(); return page.evaluate(() => NoraCarte.message(entreeCarte())); });
  const non = await msg({ contexte_exterieur: { carte: { direAutiste: false } }, currentBesoins: [{ id: 'custom_1', label: 'Mon casque autiste' }, { id: 'dormir' }] });
  expect(non.texte).toContain("🚨 Camille est en difficulté et a besoin d'aide.");
  expect(non.texte).toContain("CE QUI VA M'AIDER :\nDormir");
  expect(non.titre + non.texte).not.toMatch(/autis/i);
  const sansPrenom = await msg({ userPrenom: '' });
  expect(sansPrenom.texte).toContain("🚨 Je suis en difficulté et j'ai besoin d'aide.");
  const pasPosee = await msg({ contexte_exterieur: { carte: { direAutiste: true } }, carteQuestionAutisteFaite: false });
  expect(pasPosee.titre + pasPosee.texte).not.toMatch(/autis/i);
  const maison = await msg({ profilActuel: 'maison', userPrenom: 'Camille' });
  expect(maison.texte).toContain('Camille est en train de faire une crise autistique.');
});

test('message : ce que la situation masque n\'y est pas', async ({ page }) => {
  await ouvrir(page, { ...BASE, contexte_exterieur: { _userConfigured: true, besoins: { inclure: true, visibles: ['boire', 'etre-seule'] }, etats: { inclure: false }, carte: { direAutiste: true } } });
  const { texte } = await page.evaluate(() => NoraCarte.message(entreeCarte()));
  expect(texte).toContain('Être seule');
  expect(texte).not.toContain('Dormir');
  expect(texte).not.toContain('COMMENT JE ME SENS');
});

/* ---------- Appeler, Message ---------- */

test('contacts : Appeler et Message seulement pour un numéro reconnu ; jamais de code', async ({ page }) => {
  const IMG = '<img src=x onerror="window.__pirate=1">';
  await ouvrir(page, { ...BASE, contactsUrgence: [LEA, { id: 2, nom: IMG, telephone: '06 12;body=x' }, { id: 3, nom: 'Sam', telephone: '+33 6 12 34 56 78' }, { id: 4, nom: 'Ali', telephone: '' }] });
  const liens = await page.locator('.contact-boutons a').evaluateAll((l) => l.map((a) => [a.textContent, a.getAttribute('aria-label'), a.getAttribute('href').split('?')[0], a.getBoundingClientRect().height >= 48]));
  expect(liens).toEqual([
    ['Appeler', 'Appeler Léa', 'tel:0612345678', true], ['Message', 'Message à Léa', 'sms:0612345678', true],
    ['Appeler', 'Appeler Sam', 'tel:+33612345678', true], ['Message', 'Message à Sam', 'sms:+33612345678', true]]);
  await expect(page.locator('[data-bloc="contacts"]')).toContainText('06 12;body=x');
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test('numéros : même réponse que la vérification de urgence.html', async ({ page }) => {
  await ouvrir(page);
  const source = /function numeroSur\(tel\) \{[\s\S]*?\n {2}\}/.exec(fs.readFileSync('urgence.html', 'utf8'))[0];
  const ecarts = await page.evaluate((src) => {
    const u = new Function(src + '; return numeroSur;')();
    return ['0612345678', '+33 6 12', '06.12-34', '12', '1'.repeat(21), '06(12)', 'abc', '', '+', '06\n12', '06;1', '3114', ' 06'].filter((n) => u(n) !== NoraCarte.numeroSur(n));
  }, source);
  expect(ecarts).toEqual([]);
});

test('Message : SMS déjà écrit avec le texte de « Envoyer ma carte », sans position ni infos médicales ; suit le réglage autiste', async ({ page }) => {
  await faux(page);
  await ouvrir(page, { ...BASE, currentBesoins: [{ id: 'custom_1', label: 'Eau & sucre ? #1 + 100 %' }] });
  const lire = () => page.locator('a[aria-label="Message à Léa"]').evaluate((a) => ({ href: a.getAttribute('href'), attendu: NoraCarte.message(entreeCarte()).texte }));
  const { href, attendu } = await lire();
  expect(href.startsWith('sms:0612345678?&body=')).toBe(true);
  expect(decodeURIComponent(href.split('body=')[1])).toBe(attendu);
  expect(href.split('body=')[1]).not.toMatch(/[&#?+ ]/);
  expect(attendu).toContain('Eau & sucre ? #1 + 100 %');
  expect(attendu).not.toMatch(/POSITION|Pénicilline/);
  expect(await page.evaluate(() => window.__demandes)).toBe(0);
  await page.evaluate(() => localStorage.setItem('contexte_exterieur', JSON.stringify({ carte: { direAutiste: false } })));
  await page.reload();
  expect(decodeURIComponent((await lire()).href)).not.toMatch(/autis/i);
});

/* ---------- M'apaiser et Répondre : on revient à la carte ---------- */

for (const outil of ['conseils', 'coherence', 'sons', 'playlist', 'fidgets', 'harmonie-visuelle']) {
  test(`M'apaiser → ${outil} → Retour = Ma carte, avec tout ce qui est coché`, async ({ page }) => {
    await ouvrir(page);
    await page.locator('#btn-apaiser').click();
    await page.locator(`#outils-apaiser a[href="${outil}.html"]`).click();
    await expect(page).toHaveURL(new RegExp(outil));
    await page.locator('#btnRetour, #headerBackBtn').first().click();
    await expect(page).toHaveURL(/ma-carte/);
    await expect(page.locator('[data-bloc="besoins"]')).toContainText('Dormir');
    await expect(page.locator('#modale-apaiser')).toBeHidden();
    expect(await page.evaluate(() => [localStorage.getItem('calmSource'), sessionStorage.getItem('calmSource')])).toEqual([null, null]);
  });
}

test('un outil ouvert depuis l\'accueil revient toujours à l\'accueil, même après être passé par Ma carte', async ({ page }) => {
  await ouvrir(page);
  await page.locator('#btn-apaiser').click();
  await page.locator('#outils-apaiser a[href="conseils.html"]').click();
  await page.locator('#btnAccueil').click();
  await expect(page.locator('#btn-reprendre')).toBeVisible();
  await page.locator('#btn-apaiser').click();
  await page.locator('#outils-apaiser a[href="conseils.html"]').click();
  await page.locator('#btnRetour').click();
  await expect(page.locator('#modale-apaiser')).toBeVisible();
  await expect(page).not.toHaveURL(/ma-carte/);
});

test('Répondre → « ‹ Ma carte » = Ma carte', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Répondre', exact: true }).click();
  await page.getByRole('button', { name: '‹ Ma carte' }).click();
  await expect(page.locator('[data-bloc="besoins"]')).toContainText('Dormir');
});

test('le geste retour et Échap ferment la fenêtre sans quitter la carte', async ({ page }) => {
  await ouvrir(page);
  for (const [bouton, modale] of [['#btn-partager', '#modale-partager'], ['#btn-apaiser', '#modale-apaiser'], ['#btn-fermer', '#modale-fermer']]) {
    await page.locator(bouton).click();
    await expect(page.locator(modale)).toBeVisible();
    await page.goBack();
    await expect(page.locator(modale)).toBeHidden();
    await page.locator(bouton).click();
    await page.keyboard.press('Escape');
    await expect(page.locator(modale)).toBeHidden();
    await expect.poll(() => page.evaluate(() => history.state)).toBeNull();
    await expect(page).toHaveURL(/ma-carte/);
  }
  // D'une fenêtre à l'autre : un seul retour suffit.
  await page.locator('#btn-partager').click();
  await page.locator('#btn-qr').click();
  await expect(page.locator('#qr-modal')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#qr-modal')).toBeHidden();
  await expect(page).toHaveURL(/ma-carte/);
});

/* ---------- Fermer et « C'est passé » ---------- */

async function cestPasse(page) {
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await page.locator('#btn-passe').click();
  await expect(page.locator('#modale-enregistrer')).toBeVisible();
}

test('« C\'est passé », enregistrer : la crise entre au journal AVEC ses besoins, capacités et états (défaut de la V1)', async ({ page }) => {
  await ouvrir(page);
  await cestPasse(page);
  expect(await stocke(page, 'criseEnCours')).toBe(true);
  await page.locator('#btn-enregistrer-maintenant').click();
  await expect(page).toHaveURL(/enregistrement-crise/);
  // Le serveur de test perd la fin de l'adresse quand elle finit par .html : on la redonne sans .html.
  await page.goto('/enregistrement-crise?mode=nouveau&retour=index');
  await page.locator('#btnSave').click();
  await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
  const [c] = await stocke(page, 'journalCrises');
  expect(c.besoins).toHaveLength(2);
  expect(c.etats).toHaveLength(2);
  expect(c.capacites.impossible).toEqual(['Parler', 'Lire']);
  for (const cle of ['criseEnCours', 'currentBesoins', 'currentSecurite']) expect(await stocke(page, cle)).toBeNull();
});

test('« C\'est passé », le lien du formulaire demande bien de reprendre les choix', async () => {
  expect(fs.readFileSync('ma-carte.html', 'utf8')).toContain("partir('enregistrement-crise.html?mode=nouveau&retour=index')");
});

test('« C\'est passé », plus tard : tout est gardé, l\'accueil propose d\'enregistrer', async ({ page }) => {
  await ouvrir(page);
  await cestPasse(page);
  await page.locator('#btn-enregistrer-plus-tard').click();
  await expect(page.locator('#bandeau-texte')).toHaveText('Crise à enregistrer');
  expect(await stocke(page, 'currentBesoins')).toHaveLength(2);
});

for (const depuis of ['Ma carte', 'accueil']) {
  test(`durée au journal : « Plus tard » depuis ${depuis} garde l'heure de fin, enregistrer 5 h après donne la vraie durée`, async ({ page }) => {
    const debut = Date.now() - 40 * 60000;
    await preparer(page, { ...BASE, crisisStartTime: String(debut) });
    await page.goto(depuis === 'accueil' ? '/index.html' : '/ma-carte');
    if (depuis === 'accueil') await page.getByRole('button', { name: "C'est passé" }).click(); else await cestPasse(page);
    await page.locator('#btn-enregistrer-plus-tard').click();
    await expect(page.locator('#bandeau-texte')).toHaveText('Crise à enregistrer');
    // 5 heures passent : début et fin reculent ensemble
    await page.evaluate(() => { for (const c of ['crisisStartTime', 'crisisEndTime']) localStorage.setItem(c, String(Number(localStorage.getItem(c)) - 5 * 3600000)); });
    const fin = await page.evaluate(() => localStorage.getItem('crisisEndTime'));
    // Redemandé puis encore « Plus tard » : la première fin reste
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await page.locator('#btn-enregistrer-plus-tard').click();
    expect(await page.evaluate(() => localStorage.getItem('crisisEndTime'))).toBe(fin);
    await page.goto('/enregistrement-crise?mode=nouveau&retour=index');
    await page.locator('#btnSave').click();
    await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
    expect((await stocke(page, 'journalCrises'))[0].duree).toBe('40 min');
    expect(await stocke(page, 'crisisEndTime')).toBeNull();
  });
}

test('durée au journal : « Mettre en pause » puis reprendre, tout le temps compte (toujours en crise)', async ({ page }) => {
  await ouvrir(page, { ...BASE, crisisStartTime: String(Date.now() - 3 * 3600000) });
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await page.locator('#btn-pause-carte').click();
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect(page.locator('#carte h1')).toBeVisible();
  expect(await stocke(page, 'crisisEndTime')).toBeNull();
  await page.goto('/enregistrement-crise?mode=nouveau&retour=index');
  await page.locator('#btnSave').click();
  await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
  expect((await stocke(page, 'journalCrises'))[0].duree).toBe('3h');
});

test('« Qu\'est-ce qu\'une crise autistique ? » : repliée, avec les deux textes de la V1 remis (24/12)', async ({ page }) => {
  await ouvrir(page, { ...BASE, contexte_exterieur: { carte: { direAutiste: true } } });
  const partie = page.locator('[data-bloc="crise-autistique"]');
  await expect(partie.getByText("Ce n'est pas un choix.")).toBeHidden();
  await partie.locator('summary').click();
  await expect(partie.getByText("Ce n'est pas un choix.")).toBeVisible();
  await expect(partie.getByText('Comment ça se manifeste')).toBeVisible();
  await expect(partie).not.toContainText('hospitaliser');
});

test('« Plus tard » puis « Reprendre » : la carte revient avec ses choix, l\'heure de fin est oubliée', async ({ page }) => {
  await ouvrir(page, { ...BASE, crisisStartTime: String(Date.now() - 2 * 3600000) });
  await cestPasse(page);
  await page.locator('#btn-enregistrer-plus-tard').click();
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect(page.locator('#carte')).toContainText('Dormir');
  for (const cle of ['criseATraiter', 'crisisEndTime']) expect(await stocke(page, cle)).toBeNull();
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await page.locator('#btn-pause-carte').click();
  await expect(page.locator('#bandeau-texte')).toContainText('Carte ouverte depuis');
  await page.goto('/enregistrement-crise?mode=nouveau&retour=index');
  await page.locator('#btnSave').click();
  await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
  expect((await stocke(page, 'journalCrises'))[0].duree).toBe('2h');
});

for (const [largeur, zoom] of [[375, 100], [360, 130], [188, 100]]) {
  test(`« Crise à enregistrer » : Enregistrer et Reprendre lisibles (${largeur} px, texte ${zoom} %)`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 667 });
    await agrandir(page, zoom);
    await preparer(page, { ...BASE, criseATraiter: true });
    await page.goto('/index.html');
    for (const nom of ['Reprendre', 'Enregistrer']) {
      const m = await page.getByRole('button', { name: nom, exact: true }).evaluate((e) => { const r = e.getBoundingClientRect(); return { dedans: r.left >= 0 && r.right <= innerWidth, haut: r.height >= 44, coupe: e.scrollWidth > e.clientWidth + 1 }; });
      expect(m, nom).toEqual({ dedans: true, haut: true, coupe: false });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.locator('#bandeau').screenshot({ path: process.env.CAPTURE ? `${process.env.CAPTURE}/bandeau-${largeur}-${zoom}.png` : undefined });
  });
}

test('durée : jamais sur Ma carte (décision de Marine, 24/12), l\'accueil dit depuis quand elle est ouverte', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('body')).not.toContainText(/Durée|ouverte depuis/);
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await page.locator('#btn-pause-carte').click();
  await expect(page.locator('#bandeau-texte')).toContainText('Carte ouverte depuis');
});

test('« C\'est passé », ne pas enregistrer : crise terminée, rien au journal', async ({ page }) => {
  await ouvrir(page);
  await cestPasse(page);
  await page.locator('#btn-enregistrer-non').click();
  await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
  await expect(page.locator('#bandeau')).toBeHidden();
  for (const cle of ['criseEnCours', 'currentBesoins', 'currentEtats', 'currentCapacites', 'currentSecurite', 'journalCrises']) expect(await stocke(page, cle)).toBeNull();
});

test('« C\'est passé », retour à ma carte : rien ne change', async ({ page }) => {
  await ouvrir(page);
  await cestPasse(page);
  await page.locator('#modale-enregistrer').getByRole('button', { name: 'Retour à ma carte' }).click();
  await expect(page.locator('#modale-enregistrer')).toBeHidden();
  await expect(page).toHaveURL(/ma-carte/);
  expect(await stocke(page, 'criseEnCours')).toBe(true);
});

test('sans crise en cours (carte ouverte depuis Urgence) : ni « C\'est passé » ni « Mettre en pause »', async ({ page }) => {
  await ouvrir(page, { ...BASE, criseEnCours: false });
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await expect(page.locator('#btn-passe')).toBeHidden();
  await expect(page.locator('#modale-fermer')).not.toContainText('Mettre en pause');
  await page.getByRole('button', { name: /Oui, fermer/ }).click();
  await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
});

/* ---------- Arrêter la lecture ---------- */

test('voix : retoucher le bouton arrête ; en toucher un autre remplace ; la fin remet le haut-parleur', async ({ page }) => {
  await page.addInitScript(() => {
    window.__v = { dites: [], cancel: 0 }; let pause = false;
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [{ lang: 'fr-FR', localService: true }], addEventListener() {}, removeEventListener() {}, get paused() { return pause; },
      speak(u) { window.__v.dites.push(u); }, cancel() { window.__v.cancel++; }, pause() { pause = true; }, resume() { pause = false; } } });
  });
  await ouvrir(page);
  const besoins = page.locator('[data-lire="besoins"]'), etats = page.locator('[data-lire="etats"]'), tout = page.locator('#btn-lire');
  await besoins.click();
  await expect(besoins).toHaveClass(/lit/);
  await expect(besoins).toHaveAttribute('aria-label', 'Arrêter la lecture');
  const avant = await page.evaluate(() => [window.__v.cancel, window.__v.dites.length]);
  await besoins.click();
  await expect(besoins).not.toHaveClass(/lit/);
  await expect(besoins).toHaveAttribute('aria-label', "Lire à voix haute : J'ai besoin de");
  expect(await page.evaluate(() => [window.__v.cancel, window.__v.dites.length])).toEqual([avant[0] + 1, avant[1]]);
  await besoins.click();
  await page.locator('#btn-pause').click();
  await etats.click();   // après une pause, la lecture suivante n'est pas bloquée
  expect(await page.evaluate(() => speechSynthesis.paused)).toBe(false);
  await expect(besoins).not.toHaveClass(/lit/);
  await expect(etats).toHaveClass(/lit/);
  await page.evaluate(() => window.__v.dites[window.__v.dites.length - 1].onend());
  await expect(etats).not.toHaveClass(/lit/);
  await tout.click();
  await expect(tout).toHaveText('Arrêter la lecture');
  await tout.click();
  await expect(tout).toHaveText('Tout lire');
  await expect(page.locator('#btn-pause')).toBeHidden();
});

/* ---------- Écrans, accessibilité, illustrations ---------- */

for (const [largeur, hauteur, zoom] of [[375, 667, 100], [360, 640, 100], [375, 667, 130], [360, 640, 130], [188, 334, 100]]) {
  test(`fenêtres lisibles et accessibles, haut fixe (${largeur}×${hauteur}, texte ${zoom} %)`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await ouvrir(page);
    await page.addStyleTag({ content: `html { font-size: ${zoom}% !important; }` });
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.addScriptTag({ path: AXE });
    if (largeur > 200) {
      await page.evaluate(() => scrollTo(0, 500));
      expect(await page.locator('#haut').evaluate((e) => e.getBoundingClientRect().top)).toBe(0);
    }
    for (const id of ['partager', 'fermer', 'enregistrer', 'apaiser']) {
      await page.evaluate((i) => ({ partager: ouvrirPartager, fermer: ouvrirFermer }[i] || (() => ouvrirFenetre('modale-' + i)))(), id);
      const m = await page.locator(`#modale-${id} .nora-modal-box`).evaluate((b) => {
        const r = b.getBoundingClientRect();
        const cibles = Array.from(b.querySelectorAll('button:not([hidden]), a'));
        return { dedans: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, large: b.scrollWidth > b.clientWidth,
          petites: cibles.filter((c) => c.offsetHeight < 44).length, coupes: cibles.filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent) };
      });
      expect(m, id).toEqual({ dedans: true, large: false, petites: 0, coupes: [] });
      const res = await page.evaluate((i) => axe.run('#modale-' + i, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }), id);
      expect(res.violations.map((v) => v.id + ' ' + v.nodes.map((n) => n.target).join(' '))).toEqual([]);
    }
  });
}

/* ---------- Texte agrandi : « Ajouter à ma carte » repliée d'elle-même (décision de Marine, 24/12) ---------- */

async function agrandir(page, zoom) {   // avant que la page s'ouvre, comme un réglage du téléphone
  await page.addInitScript((z) => {
    const poser = () => { document.documentElement.style.fontSize = z + '%'; };
    if (document.documentElement) poser(); else new MutationObserver((_, o) => { o.disconnect(); poser(); }).observe(document, { childList: true });
  }, zoom);
}
const etatBas = (page) => page.evaluate(() => ({
  deplie: document.getElementById('btn-plier').getAttribute('aria-expanded') === 'true' && !document.getElementById('trois').hidden,
  fixe: !document.getElementById('bas').classList.contains('libre'), h: document.getElementById('bas').offsetHeight }));

for (const [largeur, hauteur, zoom, deplie] of [[375, 667, 100, true], [360, 640, 100, true], [375, 667, 130, false], [360, 640, 130, false]]) {
  test(`« Ajouter à ma carte » ${deplie ? 'dépliée' : 'repliée'} à l'ouverture, Répondre et M'apaiser fixes (${largeur}×${hauteur}, texte ${zoom} %)`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await agrandir(page, zoom);
    await ouvrir(page);
    const e = await etatBas(page);
    expect(e).toMatchObject({ deplie, fixe: true });
    expect(e.h).toBeLessThanOrEqual(hauteur / 4);
    await page.evaluate(() => scrollTo(0, 400));
    for (const nom of ['Répondre', "M'apaiser"]) await expect(page.locator('#bas').getByRole('button', { name: nom }).or(page.locator('#bas').getByRole('link', { name: nom }))).toBeInViewport({ ratio: 1 });
  });
}

test('texte agrandi : dépliée à la main, elle reste dépliée ; la carte suivante s\'ouvre repliée', async ({ page }) => {
  await agrandir(page, 130);
  await ouvrir(page);
  await page.locator('#btn-plier').click();
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.setViewportSize({ width: 360, height: 640 });
  expect(await etatBas(page)).toMatchObject({ deplie: true, fixe: false });
  await page.reload();
  await expect(page.locator('#carte h1')).toBeVisible();
  expect(await etatBas(page)).toMatchObject({ deplie: false, fixe: true });
});

test('taille normale : repliée à la main, elle reste repliée ; la barre d\'adresse ne change rien', async ({ page }) => {
  await ouvrir(page);
  await page.setViewportSize({ width: 375, height: 560 });
  expect((await etatBas(page)).deplie).toBe(true);
  await page.locator('#btn-plier').click();
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await etatBas(page)).deplie).toBe(false);
});

test('téléphone couché puis redressé : repliée puis dépliée', async ({ page }) => {
  await ouvrir(page);
  await page.setViewportSize({ width: 667, height: 375 });
  await expect.poll(async () => await etatBas(page)).toMatchObject({ deplie: false, fixe: true });
  await page.setViewportSize({ width: 375, height: 667 });
  await expect.poll(async () => (await etatBas(page)).deplie).toBe(true);
});

test('« sans illustrations » : pas de fleur ni de pictogramme dans les boutons', async ({ page }) => {
  await ouvrir(page, { ...BASE, profilPictos: 'sans' });
  await expect(page.locator('.fleur')).toBeHidden();
  await page.locator('#btn-apaiser').click();
  await expect(page.locator('#modale-apaiser .picto').first()).toBeHidden();
  await expect(page.locator('#outils-apaiser a').first()).toHaveText(/Conseils/);
});
