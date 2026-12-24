import { test, expect } from '@playwright/test';

// Manques V1 (réglages d'une situation, contexte-detail.html) : cacher une situation de l'accueil
// (contextes[].visible), choisir 3 contacts au plus (contacts.selection), cacher « À propos de moi »
// sans l'effacer (presentation.inclure).
// Lancement : npx playwright test tests/v2-manques-v1.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const DETAIL = '/contexte-detail?id=maison';
const BASE = { profilActuel: 'maison', carteQuestionAutisteFaite: 'true', userPrenom: 'Camille', onboardingDone: 'true' };
const LISTE = [
  { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true }, { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
  { id: 'secours', emoji: '🚑', nom: 'Secours', default: true }, { id: 'maison', emoji: '🏠', nom: 'Maison', default: true }];
const cachees = (...ids) => LISTE.map((c) => (ids.includes(c.id) ? { ...c, visible: false } : c));
const CONTACTS = ['Ana', 'Bob', 'Cleo', 'Dina'].map((nom, i) => ({ id: 'c' + (i + 1), nom, lien: i ? '' : 'sœur', telephone: '060000000' + i, remarque: '' }));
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
const choix = (page, groupe, nom) => page.locator(groupe).getByRole('radio', { name: nom, exact: true });
const contact = (page, nom) => page.locator('#liste-contacts').getByRole('checkbox', { name: new RegExp(nom) });
const boutons = (page) => page.locator('#situations button');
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

/* ---------- Accueil ---------- */

test('cacher une situation : plus sur l\'accueil, toujours dans Mes situations, sa carte s\'ouvre ; réaffichée, elle revient', async ({ page }) => {
  await reglages(page);
  await expect(page.locator('#h-accueil')).toHaveText("Afficher cette situation à l'accueil");
  await expect(choix(page, '#r-accueil', 'Oui')).toHaveAttribute('aria-checked', 'true');
  expect(await stocke(page, 'contextes')).toBeNull();   // rien n'est écrit tant que rien n'est touché
  await choix(page, '#r-accueil', 'Non').click();
  await expect(page.locator('.nora-toast')).toHaveText("C'est enregistré.");
  await expect(page.locator('#p-accueil')).toContainText('Mes situations');
  expect((await stocke(page, 'contextes')).find((c) => c.id === 'maison').visible).toBe(false);
  await page.goto('/index.html');
  await expect(boutons(page)).toHaveCount(3);
  await expect(page.locator('#situations')).not.toContainText('Maison');
  await page.goto('/ma-carte?s=maison');
  await expect(page.locator('#carte')).not.toBeEmpty();
  await page.goto('/contextes-liste.html');
  await expect(page.locator('.sit')).toHaveCount(4);
  await expect(page.locator('.sit', { hasText: 'Maison' })).toContainText("Cachée de l'accueil");
  await expect(page.locator('#cachee-travail')).toHaveCount(0);
  await page.goto(DETAIL);   // le serveur de test perd « ?id=… » sur les adresses en .html
  await choix(page, '#r-accueil', 'Oui').click();
  await page.goto('/index.html');
  await expect(boutons(page)).toHaveCount(4);
});

test('situation cachée en V1 : respectée ; renommer, déplacer, dupliquer ou supprimer ne perd pas le choix', async ({ page }) => {
  await preparer(page, { contextes: [...cachees('maison'), { id: 'custom_1', emoji: '🎯', nom: 'Sport' }] });
  await page.goto('/index.html');
  await expect(boutons(page)).toHaveCount(4);
  await page.goto('/contextes-liste.html');
  const visible = () => page.evaluate(() => JSON.parse(localStorage.contextes).find((c) => c.id === 'maison').visible);
  await page.getByRole('button', { name: 'Monter Maison' }).click();
  expect(await visible()).toBe(false);
  await page.getByRole('button', { name: 'Renommer Travail' }).click();
  await page.locator('#fen-nom').fill('Bureau');
  await page.locator('#fen-valider').click();
  expect(await visible()).toBe(false);
  await page.getByRole('button', { name: 'Dupliquer Maison' }).click();
  await page.locator('#fen-nom').fill('Chez moi');
  await page.locator('#fen-valider').click();
  expect(await visible()).toBe(false);
  await expect(page.locator('.sit', { hasText: 'Chez moi' })).not.toContainText('Cachée');
  await page.getByRole('button', { name: 'Supprimer Sport' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Supprimer' }).click();
  await expect(page.locator('.sit', { hasText: 'Sport' })).toHaveCount(0);
  expect(await visible()).toBe(false);
});

test('toutes cachées : l\'accueil garde un bouton Ma carte qui ouvre Extérieur, et le réglage le dit', async ({ page }) => {
  await reglages(page, { contextes: cachees('exterieur', 'travail', 'secours') });
  await choix(page, '#r-accueil', 'Non').click();
  await expect(page.locator('#p-accueil')).toContainText('Toutes tes situations sont cachées');
  await page.goto('/index.html');
  await expect(page.locator('#situations')).toBeHidden();
  await page.locator('#btn-seule').click();
  await expect(page).toHaveURL(/ma-carte/);
  expect(await page.evaluate(() => NoraStore.get('profilActuel'))).toBe('exterieur');
});

test('« Une seule carte » activée : accueil inchangé, le réglage l\'explique ; désactivée, les cachées restent cachées', async ({ page }) => {
  await reglages(page, { uneSeuleCarte: 'true' });
  await expect(page.locator('#p-accueil')).toContainText('« Une seule carte » est activée');
  await choix(page, '#r-accueil', 'Non').click();
  await page.goto('/index.html');
  await expect(page.locator('#btn-seule')).toBeVisible();
  for (const [url, bouton] of [['/contextes-liste.html', '#interrupteur-une-seule'], ['/parametres.html', '#cardUneSeule']]) {
    await page.evaluate(() => localStorage.setItem('uneSeuleCarte', 'true'));
    await page.goto(url);
    await page.locator(bouton).click();
    await expect(page.locator('.nora-toast')).toContainText('sauf celles que tu as cachées');
  }
  await page.goto('/index.html');
  await expect(boutons(page)).toHaveCount(3);
});

test('crise en cours dans une situation cachée : « Reprendre » rouvre sa carte', async ({ page }) => {
  await preparer(page, { contextes: cachees('maison'), criseEnCours: 'true', crisisStartTime: String(Date.now()) });
  await page.goto('/index.html');
  await page.locator('#btn-reprendre').click();
  await expect(page).toHaveURL(/ma-carte/);
  await expect(page.locator('#carte')).not.toBeEmpty();
  expect(await page.evaluate(() => situationMontree())).toBe('maison');
});

/* ---------- Contacts ---------- */

test('contacts : aucun choix = tous sur la carte ; choisir, 3 au plus, tout décocher ; carte et QR identiques', async ({ page }) => {
  await reglages(page, { contactsUrgence: CONTACTS, contexte_maison: { carte: { contacts: true } } });
  await expect(page.locator('#l-contacts')).toHaveText("Sélectionne jusqu'à 3 contacts à afficher dans cette situation.");
  await expect(page.locator('#p-contacts-etat')).toHaveText("Aucun contact n'est coché : ils sont tous sur la carte.");
  await expect(page.locator('#liste-contacts [aria-checked="true"]')).toHaveCount(0);
  await carteEtQR(page, 'maison', async (c) => { for (const x of CONTACTS) await expect(c).toContainText(x.nom); });
  await page.goto(DETAIL);
  for (const n of ['Bob', 'Dina', 'Cleo']) await contact(page, n).click();
  await expect(page.locator('#p-contacts-etat')).toBeEmpty();
  await contact(page, 'Ana').click();
  await expect(page.locator('.nora-toast', { hasText: '3 contacts maximum' })).toBeVisible();
  await expect(contact(page, 'Ana')).toHaveAttribute('aria-checked', 'false');
  expect((await stocke(page, 'contexte_maison')).contacts.selection).toEqual(['c2', 'c4', 'c3']);
  await carteEtQR(page, 'maison', async (c) => { await expect(c).toContainText('Bob'); await expect(c).toContainText('Dina'); await expect(c).not.toContainText('Ana'); });
  await page.goto(DETAIL);
  for (const n of ['Bob', 'Dina', 'Cleo']) await contact(page, n).click();
  await expect(page.locator('#p-contacts-etat')).toContainText('ils sont tous sur la carte');
  await choix(page, '#r-contacts', 'Non').click();
  await expect(page.locator('#choix-contacts')).toBeHidden();
});

test('contact choisi puis supprimé : ne compte plus dans les 3 ; tous supprimés : aucun sur la carte, et c\'est dit', async ({ page }) => {
  await reglages(page, { contactsUrgence: CONTACTS, contexte_maison: { contacts: { inclure: true, selection: ['parti', 'c1', 'c2'] } } });
  await contact(page, 'Cleo').click();
  expect((await stocke(page, 'contexte_maison')).contacts.selection).toEqual(['c1', 'c2', 'c3']);
  await page.evaluate(() => { const c = JSON.parse(localStorage.contexte_maison); c.contacts.selection = ['parti']; localStorage.contexte_maison = JSON.stringify(c); });
  await page.goto(DETAIL);
  await expect(page.locator('#p-contacts')).toContainText('ont été supprimés');
  await carteEtQR(page, 'maison', async (c) => { for (const x of CONTACTS) await expect(c).not.toContainText(x.nom); });
  await page.goto(DETAIL);
  await contact(page, 'Ana').click();
  await expect(page.locator('#p-contacts')).toHaveText("Tes contacts d'urgence sont sur la carte.");
  expect((await stocke(page, 'contexte_maison')).contacts).toEqual({ inclure: true, selection: ['c1'] });
});

test('contacts : aucun contact enregistré ; anciens formats V1 (contactsVisibles, contact sans identifiant) ; texte piégé', async ({ page }) => {
  await reglages(page, { contexte_maison: { carte: { contacts: true } } });
  await expect(page.locator('#p-contacts')).toContainText("Tu n'as pas encore de contact");
  await expect(page.locator('#choix-contacts')).toBeHidden();
  await reglages(page, { contactsUrgence: [{ nom: 'Ana', telephone: '1' }, { nom: PIEGE, lien: PIEGE, remarque: PIEGE }],
                         contexte_maison: { carte: { contacts: true }, contactsVisibles: ['Ana'] } });
  await expect(contact(page, 'Ana')).toHaveAttribute('aria-checked', 'true');
  await carteEtQR(page, 'maison', async (c) => { await expect(c).toContainText('Ana'); await expect(c).not.toContainText('Piège'); });
  await page.goto(DETAIL);
  await contact(page, 'Piège').click();
  expect(await page.evaluate(() => window.__piege)).toBeUndefined();
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  const ids = (await stocke(page, 'contactsUrgence')).map((c) => c.id);
  expect(ids.every((i) => /^contact_/.test(i))).toBe(true);
  expect((await stocke(page, 'contexte_maison')).contacts.selection).toEqual(ids);
});

/* ---------- « À propos de moi » ---------- */

test('« À propos de moi » : caché sans être effacé (carte et QR), modifiable en restant caché, puis réaffiché', async ({ page }) => {
  await reglages(page, { contexte_maison: { carte: { aPropos: ['Je porte un casque.'] } } });
  await expect(choix(page, '#r-apropos', 'Oui')).toHaveAttribute('aria-checked', 'true');
  await choix(page, '#r-apropos', 'Non').click();
  await expect(page.locator('#p-apropos')).toContainText('gardés ici');
  await expect(page.locator('#apropos')).toContainText('Je porte un casque.');
  let cfg = await stocke(page, 'contexte_maison');
  expect(cfg.carte.aPropos).toEqual(['Je porte un casque.']);
  expect(cfg.presentation.inclure).toBe(false);
  await carteEtQR(page, 'maison', (c) => expect(c).not.toContainText('casque'));
  await page.goto(DETAIL);
  await page.getByRole('button', { name: 'Modifier le texte 1' }).click();
  await page.locator('#ap-fen-champ').fill('Mon casque est rouge.');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(choix(page, '#r-apropos', 'Non')).toHaveAttribute('aria-checked', 'true');
  await carteEtQR(page, 'maison', (c) => expect(c).not.toContainText('casque'));
  await page.goto(DETAIL);
  await choix(page, '#r-apropos', 'Oui').click();
  await carteEtQR(page, 'maison', (c) => expect(c).toContainText('Mon casque est rouge.'));
});

test('présentation cachée en V1 : de nouveau cachée, gardée même modifiée ou dupliquée ; déjà modifiée en V2 : inchangée', async ({ page }) => {
  const v1 = { presentation: { inclure: false, texte: 'Mon texte.\r\n' }, carte: { aPropos: ['Mon texte.'] } };
  await reglages(page, { contexte_maison: v1 });
  await expect(choix(page, '#r-apropos', 'Non')).toHaveAttribute('aria-checked', 'true');
  expect(await stocke(page, 'contexte_maison')).toEqual(v1);
  const copie = await page.evaluate(() => { const S = NoraSituationsV2; const id = S.dupliquer('maison', 'Copie'); S.ecrireAPropos('maison', ['Autre texte.']); return [S.aProposAffiche(id), S.aProposAffiche('maison')]; });
  expect(copie).toEqual([false, false]);
  await reglages(page, { contexte_maison: { presentation: false, textePresentation: 'Ancien.', carte: { aPropos: ['Ancien.'] } } });
  await expect(choix(page, '#r-apropos', 'Non')).toHaveAttribute('aria-checked', 'true');
  await choix(page, '#r-apropos', 'Oui').click();
  expect((await stocke(page, 'contexte_maison')).presentation).toEqual({ inclure: true, texte: 'Ancien.' });
  await reglages(page, { contexte_maison: { ...v1, carte: { aPropos: ['Mon texte, changé en V2.'] } } });
  await expect(choix(page, '#r-apropos', 'Oui')).toHaveAttribute('aria-checked', 'true');
});

test('passage direct de la V1 : textes cachés toujours cachés, message vrai seulement', async ({ page }) => {
  const donnees = { noraFormatVersion: '2', contextes: cachees('travail'), contexte_maison: { presentation: { inclure: false, texte: 'Secret maison.' } } };
  await preparer(page, donnees);
  await page.goto('/index.html');
  await expect(boutons(page)).toHaveCount(3);
  await expect(page.locator('#noraDialog')).toBeHidden();
  await carteEtQR(page, 'maison', (c) => expect(c).not.toContainText('Secret'));
  // Extérieur : un texte caché et un texte montré ensemble : rien ne disparaît, et le message prévient.
  await preparer(page, { ...donnees, carteInformations: 'Texte montré.', carteRemarques: 'Texte caché.', carteShowRemarques: 'false' });
  await page.goto('/index.html');
  await expect(page.locator('#noraDialog')).toContainText('maintenant sur ta carte Extérieur');
  await carteEtQR(page, 'exterieur', (c) => expect(c).toContainText('Texte montré.'));
});

/* ---------- Ensemble ---------- */

test('« Remettre les réglages de départ » ne touche ni à l\'accueil, ni aux contacts choisis, ni au texte caché', async ({ page }) => {
  await reglages(page, { contextes: cachees('maison'), contactsUrgence: CONTACTS,
    contexte_maison: { contacts: { inclure: true, selection: ['c2'] }, carte: { aPropos: ['Texte.'], aProposAffiche: false } } });
  await page.locator('#btn-depart').click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  await expect(page.locator('#noraDialog')).toBeHidden();
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.contacts.selection).toEqual(['c2']);
  expect(cfg.carte.aProposAffiche).toBe(false);
  expect((await stocke(page, 'contextes')).find((c) => c.id === 'maison').visible).toBe(false);
});

test('mise en page : rien ne déborde, boutons assez hauts (375 et 320 px, texte à 130 %)', async ({ page }) => {
  await reglages(page, { contactsUrgence: [...CONTACTS, { id: 'c9', nom: 'Unnomtrèslongsansespace'.repeat(4), remarque: 'le soir' }],
    contexte_maison: { carte: { contacts: true, aPropos: ['Texte.'] } } });
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 640 });
    await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const h = await page.locator('#liste-contacts button, #r-accueil button, #r-apropos button').evaluateAll((l) => l.map((b) => b.getBoundingClientRect().height));
    expect(Math.min(...h)).toBeGreaterThanOrEqual(44);
  }
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE, fullPage: true });
});
