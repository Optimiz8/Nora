import { test, expect } from '@playwright/test';
import path from 'path';

// Derniers petits manques V1 (v2.28, audits/comparaison-v1-v2.md) : emoji libre, infos médicales et contacts
// depuis une situation, textes « À propos de moi » cachés un par un, consignes cachées, exemple de la carte,
// conseils, phrase au-dessus des contacts, bouton d'installation, nom et emoji de départ.
// Lancement : npx playwright test tests/v2-petits-manques.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const DETAIL = '/contexte-detail?id=maison';
const BASE = { profilActuel: 'maison', carteQuestionAutisteFaite: 'true', userPrenom: 'Camille', onboardingDone: 'true' };
const CONTACTS = [{ id: 'c1', nom: 'Ana', lien: 'sœur', telephone: '0600000001', remarque: '' }];
const PHRASE = "S'il y a une urgence ou si je vous le demande, contacter :";
const PIEGE = '<img src=x onerror="window.__piege=1">Piège';

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { ...BASE, ...donnees });
}
async function reglages(page, donnees = {}, url = DETAIL) {
  await preparer(page, donnees);
  await page.goto(url);
  await expect(page.locator('#reglages')).toBeVisible();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const tout = (page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
const choix = (page, groupe, nom) => page.locator(groupe).getByRole('radio', { name: nom, exact: true });
// Ma carte puis la page lue par le QR : elles doivent montrer la même chose.
async function carteEtQR(page, id, verifier) {
  await page.goto('/ma-carte?s=' + id);
  await expect(page.locator('#carte')).not.toBeEmpty();
  await verifier(page.locator('#carte'));
  const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
  await page.goto('/robots.txt');
  await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page.locator('#carte')).not.toBeEmpty();
  await verifier(page.locator('#carte'));
}

/* ---------- 1. Emoji libre ---------- */

test('emoji libre : enregistré à la création, relu au renommage, un seul emoji, vide = 📍', async ({ page }) => {
  await preparer(page);
  await page.goto('/contextes-liste.html');
  await page.locator('#btn-ajouter').click();
  await expect(page.getByLabel('Ou tape directement :')).toHaveValue('📍');
  await page.locator('#fen-nom').fill('Piscine');
  await page.locator('#fen-emoji-libre').fill('👩‍👩‍👧🐟');
  await expect(page.locator('#fen-emojis [aria-checked="true"]')).toHaveCount(0);
  await expect(page.locator('#fen-emojis [tabindex="0"]')).toHaveCount(1);
  await page.locator('#fen-valider').click();
  const derniere = async () => (await stocke(page, 'contextes')).at(-1);
  expect((await derniere()).emoji).toBe('👩‍👩‍👧');
  await page.getByRole('button', { name: 'Renommer Piscine' }).click();
  await expect(page.locator('#fen-emoji-libre')).toHaveValue('👩‍👩‍👧');
  await page.locator('#fen-emojis [data-emoji="🌙"]').click();
  await expect(page.locator('#fen-emoji-libre')).toHaveValue('🌙');
  await page.locator('#fen-valider').click();
  expect((await derniere()).emoji).toBe('🌙');
  await page.getByRole('button', { name: 'Renommer Piscine' }).click();
  await page.locator('#fen-emoji-libre').fill('  ');
  await page.locator('#fen-valider').click();
  expect((await derniere()).emoji).toBe('📍');
});

/* ---------- 2 et 8. Infos médicales et contacts depuis une situation ---------- */

for (const [nom, bouton, url, retour, section] of [
  ['infos médicales', '#btn-medical', /infos-medicales/, '#btnBack', '#r-medical'],
  ['contacts', '#btn-contacts', /contacts-urgence/, '#btnRetour', '#r-contacts'],
]) {
  test(nom + ' : la page s\'ouvre, son retour ramène à la situation, au même réglage', async ({ page }) => {
    await reglages(page, { contexte_maison: { carte: { contacts: true } } });
    await page.locator(bouton).click();
    await expect(page).toHaveURL(url);
    // Le serveur de test perd « ?id=… » sur les adresses en .html : on vérifie l'adresse demandée, puis on l'ouvre.
    const demandee = page.waitForRequest((r) => /contexte-detail\.html\?id=maison&a=/.test(r.url()));
    await page.locator(retour).click();
    await demandee;
    expect(await page.evaluate(() => localStorage.getItem('returnTo') || sessionStorage.getItem('returnTo'))).toBeNull();
    await page.goto('/robots.txt');
    await page.goto(DETAIL + '&a=' + section.slice(1));
    await expect(page.locator(section + ' [aria-checked="true"]')).toBeFocused();
  });
}

test('contacts : bouton seulement sans contact et avec Oui ; adresse de retour étrangère refusée', async ({ page }) => {
  await reglages(page, { contexte_maison: { carte: { contacts: false } } });
  await expect(page.locator('#btn-contacts')).toBeHidden();
  await choix(page, '#r-contacts', 'Oui').click();
  await expect(page.locator('#btn-contacts')).toBeVisible();
  await reglages(page, { contactsUrgence: CONTACTS, contexte_maison: { carte: { contacts: true } } });
  await expect(page.locator('#btn-contacts')).toBeHidden();
  await page.goto('/contacts-urgence.html');
  await page.evaluate(() => NoraStore.set('returnTo', '//exemple.invalid/?x'));
  await page.locator('#btnRetour').click();
  await expect(page).toHaveURL(/parametres/);
});

test('retour par le téléphone : l\'adresse de retour est oubliée, un contact ajouté apparaît', async ({ page }) => {
  await reglages(page, { contexte_maison: { carte: { contacts: true } } });
  await page.locator('#btn-contacts').click();
  await expect(page).toHaveURL(/contacts-urgence/);
  await page.evaluate((c) => NoraStore.set('contactsUrgence', c), CONTACTS);
  await page.goBack();
  await expect(page.locator('#liste-contacts')).toContainText('Ana');
  expect(await page.evaluate(() => NoraStore.has('returnTo'))).toBe(false);
});

/* ---------- 3. Un texte caché à la fois ---------- */

test('textes cachés un par un : ni sur la carte ni dans le QR, gardés ; retirer un texte ne décale rien', async ({ page }) => {
  await reglages(page, { contexte_maison: { carte: { aPropos: ['Texte un.', 'Texte deux.', 'Texte trois.'] } } });
  const cases = page.locator('.apropos-case');
  await expect(cases).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(cases.nth(i)).toHaveAttribute('aria-checked', 'true');
  await cases.nth(1).click();
  await expect(cases.nth(1)).toHaveAttribute('aria-checked', 'false');
  expect((await stocke(page, 'contexte_maison')).carte.aPropos).toEqual(['Texte un.', 'Texte deux.', 'Texte trois.']);
  await page.getByRole('button', { name: 'Retirer le texte 1' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Retirer' }).click();
  await expect(cases).toHaveCount(2);
  await expect(cases.nth(0)).toHaveAttribute('aria-checked', 'false');
  await carteEtQR(page, 'maison', async (c) => {
    await expect(c).toContainText('Texte trois.');
    await expect(c).not.toContainText('Texte deux.');
  });
  await page.goto(DETAIL);
  await cases.nth(0).click();
  await carteEtQR(page, 'maison', (c) => expect(c).toContainText('Texte deux.'));
});

test('un seul texte : pas de case ; Non général : cases cachées, choix gardés', async ({ page }) => {
  await reglages(page, { contexte_maison: { carte: { aPropos: ['Seul.'] } } });
  await expect(page.locator('#apropos')).toContainText('Seul.');
  await expect(page.locator('.apropos-case:visible')).toHaveCount(0);
  await reglages(page, { contexte_maison: { carte: { aPropos: ['Un.', 'Deux.'], aProposMasques: [true, false] } } });
  await choix(page, '#r-apropos', 'Non').click();
  await expect(page.locator('.apropos-case:visible')).toHaveCount(0);
  await choix(page, '#r-apropos', 'Oui').click();
  await expect(page.locator('.apropos-case').nth(0)).toHaveAttribute('aria-checked', 'false');
  await carteEtQR(page, 'maison', async (c) => { await expect(c).toContainText('Deux.'); await expect(c).not.toContainText('Un.'); });
});

/* ---------- 4. Consignes cachées ---------- */

test('consignes : Oui au départ, même si cachées en V1 ; Non les retire de la carte et du QR sans les effacer', async ({ page }) => {
  await reglages(page, { carteShowConsignes: 'false', contexte_maison: { carte: { consignes: 'Reste près de moi.' } } });
  await expect(choix(page, '#r-consignes', 'Oui')).toHaveAttribute('aria-checked', 'true');
  await choix(page, '#r-consignes', 'Non').click();
  await expect(page.locator('#p-consignes-affiche')).toContainText('saura moins bien');
  await expect(page.locator('#consigne-0')).toHaveValue('Reste près de moi.');
  expect((await stocke(page, 'contexte_maison')).carte.consignes).toBe('Reste près de moi.');
  await carteEtQR(page, 'maison', (c) => expect(c).not.toContainText('Reste près de moi.'));
  await page.goto(DETAIL);
  await choix(page, '#r-consignes', 'Oui').click();
  await carteEtQR(page, 'maison', (c) => expect(c).toContainText('Reste près de moi.'));
});

/* ---------- 5. Exemple ---------- */

test('exemple : vrais réglages, choix inventés, rien d\'enregistré, le retour du téléphone le ferme', async ({ page }) => {
  await reglages(page, { contactsUrgence: CONTACTS, infosMedicales: { groupeSanguin: 'O+' },
    contexte_maison: { besoins: { inclure: false }, carte: { contacts: true, consignes: PIEGE, aPropos: ['Vu.', 'Caché.'], aProposMasques: [false, true] } } });
  const avant = await tout(page);
  await page.locator('#btn-exemple').click();
  const ex = page.locator('#exemple');
  await expect(page.getByRole('dialog', { name: 'Exemple de ta carte' })).toBeVisible();
  await expect(ex).toContainText('Piège');
  await expect(ex).toContainText('Vu.');
  await expect(ex).not.toContainText('Caché.');
  await expect(ex).toContainText(PHRASE);
  await expect(ex).toContainText('Ana');
  await expect(ex.locator('[data-bloc="besoins"]')).toHaveCount(0);
  await expect(ex.locator('[data-bloc="capacites"]')).toContainText('Impossible : Parler');
  await expect(ex.locator('[data-bloc="etats"] li')).toHaveCount(3);
  await expect(ex.locator('[data-bloc="respiration"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__piege)).toBeUndefined();
  await page.goBack();
  await expect(page.locator('#modale-exemple')).toBeHidden();
  await expect(page.locator('#reglages')).toBeVisible();
  await page.locator('#btn-exemple').click();
  await page.locator('#exemple-fermer').click();
  await expect(page.locator('#modale-exemple')).toBeHidden();
  await expect(page.locator('#btn-exemple')).toBeFocused();
  expect(await tout(page)).toBe(avant);
});

/* ---------- 6. Conseils ---------- */

test('conseils : 5 conseils, sans « le plus général possible »', async ({ page }) => {
  await reglages(page);
  await page.locator('#btn-conseils').click();
  await expect(page.locator('#modale-conseils li')).toHaveCount(5);
  await expect(page.locator('#modale-conseils')).toContainText("Garde l'essentiel");
  await expect(page.locator('#modale-conseils')).not.toContainText('général');
  await page.locator('#conseils-fermer').click();
  await expect(page.locator('#modale-conseils')).toBeHidden();
});

/* ---------- 7. Phrase au-dessus des contacts ---------- */

test('phrase des contacts : sur la carte et le QR avec des contacts seulement ; modifiable pour toutes les situations', async ({ page }) => {
  const cfg = { carte: { contacts: true } };
  await reglages(page, { contactsUrgence: CONTACTS, contexte_maison: cfg, contexte_travail: cfg });
  await expect(page.locator('#note-contacts')).toHaveValue(PHRASE);
  await carteEtQR(page, 'maison', (c) => expect(c).toContainText(PHRASE));
  await page.goto(DETAIL);
  await page.locator('#note-contacts').fill(PIEGE);
  await page.locator('#note-contacts').blur();
  await carteEtQR(page, 'travail', async (c) => { await expect(c).toContainText(PIEGE); await expect(c).not.toContainText(PHRASE); });
  expect(await page.evaluate(() => window.__piege)).toBeUndefined();
  await page.goto(DETAIL);
  await page.locator('#note-contacts').fill('');
  await page.locator('#note-contacts').blur();
  await expect(page.locator('#note-contacts')).toHaveValue(PHRASE);
  await preparer(page, { contexte_maison: cfg });
  await carteEtQR(page, 'maison', (c) => expect(c).not.toContainText(PHRASE));
});

test('phrase des contacts : texte de la V1 repris ; retirée si elle dit « autiste » et que le réglage est non', async ({ page }) => {
  const d = { contactsUrgence: CONTACTS, carteContactsNote: 'Appelez ma sœur, elle connaît les personnes autistes.' };
  await preparer(page, { ...d, contexte_travail: { carte: { contacts: true, connaissent: false, direAutiste: true } } });
  await carteEtQR(page, 'travail', (c) => expect(c).toContainText('Appelez ma sœur'));
  await preparer(page, { ...d, contexte_travail: { carte: { contacts: true, connaissent: false, direAutiste: false } } });
  await carteEtQR(page, 'travail', async (c) => { await expect(c).toContainText('Ana'); await expect(c).not.toContainText('Appelez ma sœur'); });
});

/* ---------- 9. Installer ---------- */

test('installer : caché sans proposition du navigateur, visible avec, invite une fois', async ({ page }) => {
  await preparer(page);
  await page.goto('/parametres.html');
  const carte = page.locator('#cardInstaller');
  await expect(carte).toBeHidden();
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    window.__invites = 0; e.prompt = () => { window.__invites++; }; e.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(e);
  });
  await expect(carte).toContainText("Ajouter à mon écran d'accueil");
  await carte.click();
  await expect(carte).toBeHidden();
  expect(await page.evaluate(() => window.__invites)).toBe(1);
});

/* ---------- Nom et emoji de départ, phrase des infos médicales ---------- */

test('réglages de départ : nom et emoji reviennent, annoncés ; une situation créée garde son nom', async ({ page }) => {
  const liste = [{ id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true }, { id: 'maison', emoji: '🐟', nom: 'Chez moi', default: true, visible: false },
    { id: 'custom_1', emoji: '🎯', nom: 'Sport', default: false }];
  await reglages(page, { contextes: liste, contexte_maison: { carte: { consignesAffiche: false } } });
  await page.locator('#btn-depart').click();
  await expect(page.locator('#noraDialog')).toContainText('Son nom et son emoji redeviendront 🏠 Maison.');
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  await expect(page.locator('#titre')).toHaveText('🏠 Maison');
  await expect(choix(page, '#r-consignes', 'Oui')).toHaveAttribute('aria-checked', 'true');
  expect((await stocke(page, 'contextes'))[1]).toEqual({ id: 'maison', emoji: '🏠', nom: 'Maison', default: true, visible: false });
  await reglages(page, { contextes: liste }, '/contexte-detail?id=custom_1');
  await page.locator('#btn-depart').click();
  await expect(page.locator('#noraDialog')).not.toContainText('Son nom');
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  await expect(page.locator('#titre')).toHaveText('🎯 Sport');
});

test('infos médicales : la phrase du haut dit vrai', async ({ page }) => {
  await preparer(page);
  await page.goto('/infos-medicales.html');
  await expect(page.locator('.intro-text')).toContainText('tu peux choisir si elles sont ouvertes ou repliées');
  await expect(page.locator('.intro-text')).not.toContainText('ou non');
});

/* ---------- Mise en page et accessibilité ---------- */

test('mise en page et axe : réglages, conseils, exemple, fenêtre du nom (320 px, texte à 130 %)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await reglages(page, { contactsUrgence: CONTACTS, contexte_maison: { carte: { contacts: true, aPropos: ['Un.', 'Mot'.repeat(40)] } } });
  const verifier = async (selecteur) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (selecteur) expect(await page.locator(selecteur).evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    if (!(await page.evaluate(() => 'axe' in window))) await page.addScriptTag({ path: AXE });
    const { violations } = await page.evaluate((c) => axe.run(c || document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }), selecteur ? selecteur.split(' ')[0] : null);
    expect(violations.map((v) => v.id + ' : ' + v.nodes.map((n) => n.target).join(', '))).toEqual([]);
  };
  await verifier();
  await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
  await verifier();
  const h = await page.locator('.apropos-case, #btn-medical, #btn-conseils, #btn-exemple, #note-contacts').evaluateAll((l) => l.map((b) => b.getBoundingClientRect().height));
  expect(Math.min(...h)).toBeGreaterThanOrEqual(44);
  for (const m of ['conseils', 'exemple']) {
    await page.locator('#btn-' + m).click();
    await verifier('#modale-' + m + ' .nora-modal-box');
    await page.locator('#' + m + '-fermer').click();
    await expect(page.locator('#modale-' + m)).toBeHidden();
  }
  await page.goto('/contextes-liste.html');
  await page.locator('#btn-ajouter').click();
  await verifier('#modale-nom .nora-modal-box');
});
