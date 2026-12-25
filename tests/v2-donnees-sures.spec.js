import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot « données sûres » (v2.33) : un test au moins par point corrigé.
// Le wifi sans internet est dans tests/offline.spec.js (il faut le vrai service worker).
// Lancement : npx playwright test tests/v2-donnees-sures.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 }, timezoneId: 'Europe/Paris', locale: 'fr-FR' });

const PLEIN_CRISE = "⚠️ Stockage plein — Ta crise n'est pas perdue : elle reste en attente sur l'accueil. Libère de l'espace dans ton téléphone, puis réessaie.";
const PLEIN = "⚠️ Stockage plein — Cette donnée n'a pas pu être sauvegardée. Libère de l'espace dans ton téléphone, puis réessaie.";

let erreurs;
test.beforeEach(async ({ page }) => {
  erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message));
  // Le serveur de test retire « .html » et perd les paramètres (?mode=…) : pages servies telles quelles.
  await page.route(/\.html(\?|#|$)/, (r) => r.fulfill({ path: path.resolve('.' + new URL(r.request().url()).pathname), contentType: 'text/html; charset=utf-8' }));
});
test.afterEach(() => { expect(erreurs, 'aucune erreur JavaScript').toEqual([]); });

async function poser(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries({ onboardingDone: 'true', ...d })) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
const lire = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle);
const json = async (page, cle) => JSON.parse(await lire(page, cle));
// Remplit vraiment le stockage du navigateur, jusqu'au dernier caractère.
const remplir = (page) => page.evaluate(() => {
  for (let n = 4000000; n >= 1; n = Math.floor(n / 2)) {
    for (let i = 0; ; i++) { try { localStorage.setItem('zz' + n + '_' + i, 'x'.repeat(n)); } catch (e) { break; } }
  }
});
const vider = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('zz')).forEach((k) => localStorage.removeItem(k)));

const H = 3600000;
const crise = (plus = {}) => ({ horodatage: '2026-12-01T10:00:00.000Z', profil: 'maison', profilNom: 'Maison', profilEmoji: '🏠', intensite: 5, duree: '30 min', remarques: 'Ma remarque',
  declencheurs: [], besoins: [], etats: [], capacites: { impossible: [], difficile: [], possible: [], incertain: [] }, ...plus });
const enCours = (il_y_a, plus = {}) => ({ profilActuel: 'maison', criseEnCours: 'true', crisisStartTime: String(Date.now() - il_y_a),
  currentBesoins: [{ id: 'casque', label: 'Casque / écouteurs', icon: '🎧' }], ...plus });

/* ---------- 1. Un appui sur Enregistrer = une seule crise ---------- */
// Le vrai trajet : le bouton du journal. En ouvrant l'adresse directement, le doublon ne se voyait pas.
async function ajouterDepuisJournal(page) {
  await page.goto('/journal.html');
  await page.getByText('Ajouter une crise manuellement').click();
  await expect(page).toHaveURL(/mode=nouveau&retour=journal/);
  await expect(page.locator('#crisisDate')).not.toHaveValue('');   // page prête
}
async function cocherDeclencheurs(page, n = 2) {
  await page.click('#btnOpenTriggers');
  await page.locator('.trig-cat-header').first().click();
  for (let i = 0; i < n; i++) await page.locator('.trig-item').nth(i).locator('.trig-name').click();
  await expect(page.locator('.trig-item.selected')).toHaveCount(n);
  await page.click('#btnValidateTriggers');
  await expect(page.locator('#triggersModal')).toBeHidden();
}
test('ajouter une crise avec des déclencheurs : un appui, une crise, et le journal', async ({ page }) => {
  await poser(page, { journalCrises: [crise()] });
  await ajouterDepuisJournal(page);
  await cocherDeclencheurs(page);
  await page.click('#btnSave');
  await expect(page).toHaveURL(/journal\.html/);
  const j = await json(page, 'journalCrises');
  expect(j).toHaveLength(2);
  expect(j[0].declencheurs).toHaveLength(2);
});
test('modifier une ancienne crise, déclencheur et date : elle seule change, et on revient au journal', async ({ page }) => {
  await poser(page, { journalCrises: [crise({ horodatage: '2026-12-10T10:00:00.000Z', remarques: 'B' }), crise({ remarques: 'A' })] });
  await page.goto('/journal.html');
  await page.locator('.btn-edit-entry').first().click();
  await expect(page).toHaveURL(/mode=edition/);
  await expect(page.locator('#crisisDate')).not.toHaveValue('');   // page prête
  await cocherDeclencheurs(page);
  await page.fill('#crisisDate', '2026-11-20');
  await page.click('#btnSave');
  await expect(page).toHaveURL(/journal\.html/);
  const j = await json(page, 'journalCrises');
  expect(j.map((c) => [c.remarques, c.declencheurs.length, c.horodatage.slice(0, 10)])).toEqual([['A', 0, '2026-12-01'], ['B', 2, '2026-11-20']]);
});
test('geste retour après avoir coché des déclencheurs : la fenêtre se ferme, puis la page demande', async ({ page }) => {
  await poser(page);
  await ajouterDepuisJournal(page);
  await page.click('#btnOpenTriggers');
  await page.locator('.trig-cat-header').first().click();
  await page.locator('.trig-item .trig-name').first().click();
  await page.locator('.trig-item .trig-name').nth(1).click();
  await page.evaluate(() => history.back());
  await expect(page.locator('#triggersModal')).toBeHidden();
  await expect(page.locator('#quitModal')).toBeHidden();
  await page.evaluate(() => history.back());
  await expect(page.locator('#quitModal')).toBeVisible();
  await page.click('#btnQuitConfirm');
  await expect(page).toHaveURL(/journal\.html/);
});

test('ajouter une crise depuis le journal pendant une crise : la crise en cours reste, avec ses choix', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00+01:00'));
  await poser(page, enCours(0, { crisisStartTime: String(new Date('2026-12-22T08:00:00+01:00').getTime()) }));
  const garde = () => page.evaluate(() => ['criseEnCours', 'crisisStartTime', 'currentBesoins', 'profilActuel'].map((k) => localStorage.getItem(k)));
  const avant = await garde();
  await ajouterDepuisJournal(page);
  await expect(page.locator('#crisisDate')).toHaveValue('2026-12-24');
  await expect(page.locator('#crisisTime')).toHaveValue('');
  await expect(page.locator('#durZeroLabel')).toBeVisible();
  await page.click('#btnSave');
  await expect(page).toHaveURL(/journal\.html/);
  expect(await json(page, 'journalCrises')).toHaveLength(1);
  expect(await garde()).toEqual(avant);
  await page.goto('/index.html');
  await expect(page.locator('#bandeau')).toBeVisible();
  // La crise en cours, elle, reprend son heure et quitte l'accueil une fois enregistrée.
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await expect(page.locator('#crisisDate')).toHaveValue('2026-12-22');
  await page.click('#btnSave');
  await expect(page.locator('#situations')).toBeVisible();
  await expect(page.locator('#bandeau')).toBeHidden();
  expect((await json(page, 'journalCrises'))[0].besoins[0].id).toBe('casque');
});

/* ---------- 2. Changer de situation garde les choix que la nouvelle n'affiche pas ---------- */
const SECOURS = { contexte_secours: { _userConfigured: true, besoins: { visibles: ['boire', 'manger'] }, etats: { visibles: ['fatigue', 'confus'] }, capacites: { visibles: ['marcher', 'ecrire'] } } };
for (const [nom, cle, avant, bouton, visible] of [
  ['besoins', 'currentBesoins', [{ id: 'casque', label: 'Casque / écouteurs', icon: '🎧' }], 'Boire', 'boire'],
  ['etats', 'currentEtats', [{ id: 'surcharge', label: 'En surcharge', icon: '🌊' }], 'Confus', 'confus'],
]) {
  test(`${nom} : les choix cachés par la situation sont gardés, pas comptés, et « Tout enlever » n'y touche pas`, async ({ page }) => {
    await poser(page, { ...enCours(H), profilActuel: 'secours', ...SECOURS, [cle]: avant });
    await page.goto(`/${nom}.html`);
    await expect(page.locator('#compteur')).toHaveText('Aucun choisi');
    await page.getByRole('button', { name: new RegExp('^' + bouton) }).click();
    await expect(page.locator('#compteur')).toHaveText('1 choisi');
    const ids = async () => (await json(page, cle)).map((e) => e.id || e.label);
    const caches = avant.map((e) => e.id || e.label);
    expect((await ids()).sort()).toEqual([...caches, visible].sort());
    await page.click('#btn-enlever');
    expect((await ids()).sort()).toEqual([...caches].sort());
    await page.click('#btn-remettre');
    expect((await ids()).sort()).toEqual([...caches, visible].sort());
    await expect(page.locator('#compteur')).toHaveText('1 choisi');
    // Rien d'écrit deux fois, même après plusieurs appuis.
    await page.getByRole('button', { name: new RegExp('^' + bouton) }).click();
    expect(await json(page, cle)).toEqual(avant);
    // La carte Secours ne montre pas le choix caché ; de retour dans Maison, il est là.
    await page.goto('/ma-carte.html?s=secours');
    await expect(page.locator('#carte')).not.toContainText(avant[0].label);
    await page.goto('/ma-carte.html?s=maison');
    await expect(page.locator('#carte')).toContainText(avant[0].label);
    await page.goto(`/${nom}.html`);
    await expect(page.locator('#compteur')).toHaveText('1 choisi');
  });
}
test('capacités : les choix cachés par la situation sont gardés, pas comptés, et « Tout enlever » n\'y touche pas', async ({ page }) => {
  await poser(page, { ...enCours(H), profilActuel: 'maison' });
  await page.goto('/capacites.html');
  const noms = await page.evaluate(() => NORA_V2.CAPACITES.map((c) => ({ id: c.id, nom: accorder(c.nom) })));
  const [a, b] = noms;
  const depart = { impossible: [a.nom], difficile: [], possible: [], incertain: [] };
  await poser(page, { ...enCours(H), profilActuel: 'secours', currentCapacites: depart, contexte_secours: { _userConfigured: true, capacites: { visibles: [b.id] } } });
  await page.goto('/capacites.html');
  await expect(page.locator('#compteur')).toHaveText('Aucune choisie');
  await page.locator('.rond--difficile').first().click();
  const attendu = { ...depart, difficile: [b.nom] };
  expect(await json(page, 'currentCapacites')).toEqual(attendu);
  await expect(page.locator('#compteur')).toHaveText('1 choisie');
  await page.click('#btn-enlever');
  expect(await json(page, 'currentCapacites')).toEqual(depart);
  await page.click('#btn-remettre');
  expect(await json(page, 'currentCapacites')).toEqual(attendu);
  await page.goto('/ma-carte.html?s=secours');
  await expect(page.locator('#carte')).not.toContainText(a.nom);
  await page.goto('/ma-carte.html?s=maison');
  await expect(page.locator('#carte')).toContainText(a.nom);
});
for (const [nom, cle, type] of [['besoins', 'currentBesoins', 'besoins'], ['etats', 'currentEtats', 'etats']]) {
  test(`${nom} : un ajout d'une autre situation, sur la carte, est aussi dans l'écran et peut être enlevé`, async ({ page }) => {
    const plaid = { id: 'custom_1', label: 'Mon <b>plaid</b>', icon: '🧣' }, sansId = { label: 'Mon vieux texte' };
    const travail = { [type]: { personnalisees: [{ id: 'custom_2', nom: 'Mon ajout du travail', emoji: '💪' }] } };
    await poser(page, { ...enCours(H), profilActuel: 'travail', [cle]: [plaid, sansId], contexte_travail: travail });
    await page.goto('/ma-carte.html?s=travail');
    await expect(page.locator('#carte')).toContainText('Mon <b>plaid</b>');
    await page.goto(`/${nom}.html`);
    await expect(page.locator('#compteur')).toHaveText('2 choisis');
    const groupe = page.locator('section[aria-labelledby="groupe-ajoutes"]');
    await expect(groupe.locator('.nora-choix-nom')).toHaveText(['Mon ajout du travail', 'Mon <b>plaid</b>', 'Mon vieux texte']);
    await expect(groupe.locator('.ajout-crayon')).toHaveCount(1);   // seul l'ajout d'ici se modifie ici
    await groupe.getByText('Mon vieux texte').click();
    expect(await json(page, cle)).toEqual([plaid]);
    await page.click('#btn-enlever');
    expect(await json(page, cle)).toEqual([]);
    await page.click('#btn-remettre');
    expect(await json(page, cle)).toEqual([plaid]);
    expect(await json(page, 'contexte_travail')).toEqual(travail);   // les réglages de Travail ne bougent pas
    await groupe.getByText('plaid').click();
    await page.goto('/ma-carte.html?s=travail');
    await expect(page.locator('#carte')).not.toContainText('plaid');
  });
}
test('capacités : un ajout d\'une autre situation est aussi dans l\'écran et peut être enlevé', async ({ page }) => {
  await poser(page, { ...enCours(H), profilActuel: 'travail', currentCapacites: { impossible: [], difficile: ['Tenir mon sac'], possible: [], incertain: [] } });
  await page.goto('/capacites.html');
  await expect(page.locator('#compteur')).toHaveText('1 choisie');
  const rond = page.getByRole('radio', { name: 'Tenir mon sac : difficile' });
  await expect(rond).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'Tenir mon sac : possible', exact: true }).click();
  expect(await json(page, 'currentCapacites')).toEqual({ impossible: [], difficile: [], possible: ['Tenir mon sac'], incertain: [] });
  await page.click('#btn-enlever');
  expect((await json(page, 'currentCapacites')).possible).toEqual([]);
});
test('un ajout supprimé dans l\'écran Besoins ne revient pas parmi les choix gardés', async ({ page }) => {
  await poser(page, { ...enCours(H), currentBesoins: [{ id: 'perso_1', label: 'Mon plaid', icon: '' }, { id: 'boire', label: 'Boire', icon: '💧' }],
    contexte_maison: { besoins: { personnalisees: [{ id: 'perso_1', nom: 'Mon plaid', emoji: '' }] } } });
  await page.goto('/besoins.html');
  await expect(page.locator('#compteur')).toHaveText('2 choisis');
  await page.getByRole('button', { name: /^Modifier.*Mon plaid/ }).click();
  await page.click('#ajout-supprimer');
  await page.locator('#noraDialog').getByRole('button', { name: 'Supprimer' }).click();
  await expect(page.locator('#compteur')).toHaveText('1 choisi');
  expect((await json(page, 'currentBesoins')).map((e) => e.id)).toEqual(['boire']);
});

/* ---------- 3. Crise restée ouverte ---------- */
const heure = (iso) => new Date(iso).getTime();
async function ouvrirMaison(page, debut, maintenant, plus = {}) {
  await page.clock.setFixedTime(new Date(maintenant));
  await poser(page, { ...enCours(0), crisisStartTime: String(heure(debut)), ...plus });
  await page.goto('/index.html');
  await page.click('[data-situation="maison"]');
}
test('crise commencée un autre jour, il y a plus de 6 heures : la fenêtre s\'ouvre avec la date', async ({ page }) => {
  await ouvrirMaison(page, '2026-12-21T15:00:00+01:00', '2026-12-24T10:00:00+01:00');
  await expect(page.locator('#titre-nouvelle')).toHaveText('Une crise est restée ouverte depuis le 21 décembre');
  await expect(page.locator('#nouvelle-continuer-nom')).toHaveText('Continuer avec la carte Maison');
  await page.click('#btn-nouvelle-annuler');
  // Une autre situation : la fenêtre de toujours, avec son titre.
  await page.click('[data-situation="travail"]');
  await expect(page.locator('#titre-nouvelle')).toHaveText('Une crise est déjà en cours');
  await page.click('#btn-nouvelle-annuler');
  await page.click('[data-situation="maison"]');
  await page.click('#btn-nouvelle-continuer');
  await expect(page).toHaveURL(/ma-carte\.html\?s=maison/);
  expect(await lire(page, 'crisisStartTime')).toBe(String(heure('2026-12-21T15:00:00+01:00')));
});
test('le premier du mois s\'écrit « 1er »', async ({ page }) => {
  await ouvrirMaison(page, '2026-12-01T15:00:00+01:00', '2026-12-02T10:00:00+01:00');
  await expect(page.locator('#titre-nouvelle')).toHaveText('Une crise est restée ouverte depuis le 1er décembre');
});
for (const [quoi, debut, maintenant] of [
  ['hier soir, il y a 3 heures', '2026-12-23T23:00:00+01:00', '2026-12-24T02:00:00+01:00'],
  ['ce matin, il y a 10 heures', '2026-12-24T08:00:00+01:00', '2026-12-24T18:00:00+01:00'],
]) {
  test(`même situation, ${quoi} : la carte se rouvre directement`, async ({ page }) => {
    await ouvrirMaison(page, debut, maintenant);
    await expect(page).toHaveURL(/ma-carte\.html\?s=maison/);
  });
}

/* ---------- 4. Stockage plein : la crise en attente n'est jamais effacée ---------- */
test('stockage plein, « L\'enregistrer » : la crise et ses choix restent, le message le dit, réessayer marche', async ({ page }) => {
  await poser(page, { ...enCours(H), journalCrises: [crise()] });
  await page.goto('/index.html');
  await remplir(page);
  await page.click('[data-situation="secours"]');
  await page.click('#btn-nouvelle-oui');
  await expect(page.locator('.nora-toast')).toHaveText(PLEIN_CRISE);
  await expect(page).toHaveURL(/index\.html/);
  await expect(page.locator('#bandeau')).toBeVisible();
  expect(await json(page, 'journalCrises')).toHaveLength(1);
  expect((await json(page, 'currentBesoins'))[0].id).toBe('casque');
  expect(await lire(page, 'profilActuel')).toBe('maison');
  await vider(page);
  await page.click('[data-situation="secours"]');
  await page.click('#btn-nouvelle-oui');
  await expect(page).toHaveURL(/ma-carte\.html\?s=secours/);
  const j = await json(page, 'journalCrises');
  expect(j).toHaveLength(2);
  expect(j[0].besoins[0].id).toBe('casque');
});
test('stockage plein, « Enregistrer maintenant » : même message, le formulaire et la crise restent', async ({ page }) => {
  await poser(page, enCours(H));
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=index');
  await remplir(page);
  await page.fill('#crisisRemarks', 'x'.repeat(50));
  await page.click('#btnSave');
  await expect(page.locator('.nora-toast')).toHaveText(PLEIN_CRISE);
  await expect(page.locator('#crisisRemarks')).toHaveValue('x'.repeat(50));
  expect(await lire(page, 'criseEnCours')).toBe('true');
  await page.goto('/index.html');
  await expect(page.locator('#bandeau')).toBeVisible();
});
test('stockage plein, crise ajoutée depuis le journal ou modifiée : rien n\'attend sur l\'accueil, Nora ne le dit pas', async ({ page }) => {
  await poser(page, { journalCrises: [crise()] });
  await page.goto('/enregistrement-crise.html?mode=nouveau&retour=journal');
  await remplir(page);
  await page.click('#btnSave');
  await expect(page.locator('.nora-toast')).toHaveText(PLEIN);
  await page.goto('/enregistrement-crise.html?mode=edition&id=0&retour=journal');
  await page.fill('#crisisRemarks', 'x'.repeat(500));
  await page.click('#btnSave');
  await expect(page.locator('.nora-toast')).toHaveText(PLEIN);
  await expect(page.locator('#crisisRemarks')).toHaveValue('x'.repeat(500));
  expect((await json(page, 'journalCrises'))[0].remarques).toBe('Ma remarque');
});

/* ---------- 5 et 6. « Enregistré » seulement si c'est vrai ---------- */
test('infos médicales : stockage plein, pas de « enregistrées », la saisie reste et reste protégée', async ({ page }) => {
  await poser(page, { infosMedicales: { allergiesMedic: 'Aspirine' } });
  await page.goto('/infos-medicales.html');
  await remplir(page);
  await page.fill('#autresAllergies', 'Arachides '.repeat(20));
  await page.click('#btnSave');
  await expect(page.locator('.nora-toast')).toHaveText(PLEIN);
  await expect(page.locator('#successToast')).not.toHaveClass(/visible/);
  await expect(page.locator('#autresAllergies')).toHaveValue('Arachides '.repeat(20));
  expect((await json(page, 'infosMedicales')).autresAllergies).toBeUndefined();
  await page.click('#btnBack');
  await expect(page.locator('#noraDialog')).toBeVisible();
  await page.locator('#noraDialog button').first().click();
  await vider(page);
  await page.click('#btnSave');
  await expect(page.locator('#successToast')).toHaveClass(/visible/);
  expect((await json(page, 'infosMedicales')).autresAllergies).toContain('Arachides');
});
test('contacts : stockage plein, la fenêtre reste ouverte et la liste ne ment pas', async ({ page }) => {
  await poser(page, { contactsUrgence: [{ id: 'c1', nom: 'Léo', telephone: '0600000000' }] });
  await page.goto('/contacts-urgence.html');
  await remplir(page);
  await page.click('#btnAddContact');
  await page.fill('#inputNom', 'Camille');
  await page.fill('#inputTelephone', '0600000001');
  await page.click('#btnModalSave');
  await expect(page.locator('.nora-toast')).toHaveText(PLEIN);
  await expect(page.locator('#contactModal')).toBeVisible();
  await expect(page.locator('#inputNom')).toHaveValue('Camille');
  await expect(page.locator('.contact-card')).toHaveCount(1);
  await vider(page);
  await page.click('#btnModalSave');
  await expect(page.locator('#contactModal')).toBeHidden();
  await expect(page.locator('.contact-card')).toHaveCount(2);
  expect((await json(page, 'contactsUrgence')).map((c) => c.nom)).toEqual(['Léo', 'Camille']);
});
test('contacts : modification refusée par le stockage plein, l\'ancien contact reste affiché', async ({ page }) => {
  await poser(page, { contactsUrgence: [{ id: 'c1', nom: 'Léo', telephone: '0600000000' }] });
  await page.goto('/contacts-urgence.html');
  await remplir(page);
  await page.click('.btn-edit-contact');
  await page.fill('#inputNom', 'Léopold '.repeat(10));
  await page.click('#btnModalSave');
  await expect(page.locator('#contactModal')).toBeVisible();
  await page.click('#btnModalCancel');
  await expect(page.locator('.contact-main')).toHaveText('Léo');
});

/* ---------- 8. « Plus tard » ne promet plus de redemander ---------- */
for (const [nom, bouton] of [['index', '#btn-passe'], ['ma-carte', '#btn-fermer']]) {
  test(`${nom} : « Plus tard » dit la vérité, et la crise attend bien sur l'accueil`, async ({ page }) => {
    await poser(page, enCours(H));
    await page.goto(`/${nom}.html`);
    await page.click(bouton);
    if (nom === 'ma-carte') await page.click('#btn-passe');
    await expect(page.locator('#btn-enregistrer-plus-tard small')).toHaveText("Elle reste en attente sur l'accueil");
    await page.click('#btn-enregistrer-plus-tard');
    await expect(page.locator('#bandeau-texte')).toHaveText('Crise à enregistrer');
  });
}

/* ---------- 9. Journal illisible : copié avant d'être remplacé ---------- */
for (const abime of ['[{"horodatage":"2026-12-01T10:00', '{"pas":"une liste"}']) {
  test(`journal illisible (${abime.slice(0, 8)}…) : copié, puis la nouvelle crise est enregistrée ; « Tout supprimer » efface la copie`, async ({ page }) => {
    await poser(page, { ...enCours(H), journalCrises: abime });
    await page.goto('/index.html');
    await page.click('[data-situation="secours"]');
    await page.click('#btn-nouvelle-oui');
    await expect(page).toHaveURL(/ma-carte\.html/);
    expect(await json(page, 'journalCrises')).toHaveLength(1);
    expect(await json(page, 'journalCrisesIllisible')).toEqual([abime]);
    expect(await page.evaluate(() => 'journalCrisesIllisible' in NoraStore.exportBackup().stockage)).toBe(false);
    await page.evaluate(() => NoraStore.clearAll());
    expect(await lire(page, 'journalCrisesIllisible')).toBeNull();
  });
}

/* ---------- 10. Sauvegarde notée seulement si le fichier est là ---------- */
for (const [quoi, repondre, notee] of [
  ['« Oui, je l\'ai »', (page) => page.click('#btnFichierOui'), true],
  ['« Non, pas encore »', (page) => page.click('#btnFichierNon'), false],
  ['geste retour', (page) => page.evaluate(() => history.back()), false],
]) {
  test(`sauvegarde, ${quoi} : ${notee ? 'notée' : 'pas notée, l\'ancienne date reste'}`, async ({ page }) => {
    const ancienne = '2026-11-01T10:00:00.000Z';
    await poser(page, { userPrenom: 'Alice', lastExportDate: ancienne, rappelSauvegardePlusTard: '2026-12-01T10:00:00.000Z' });
    await page.goto('/parametres.html');
    await page.click('#cardExport');
    const [fichier] = await Promise.all([page.waitForEvent('download'), page.click('#btnDoExport')]);
    const fenetre = page.locator('#fichierModal');
    await expect(fenetre).toContainText('As-tu bien ton fichier de sauvegarde ?');
    await page.waitForTimeout(300);
    await expect(fenetre).toBeVisible();   // pas refermée par l'historique de la fenêtre d'avant
    await expect(page.locator('#fichierNom')).toHaveText(fichier.suggestedFilename().replace('.json', ''));
    expect(await lire(page, 'lastExportDate')).toBe(ancienne);
    await repondre(page);
    await expect(fenetre).toBeHidden();
    await expect(page).toHaveURL(/parametres\.html/);
    await expect(page.locator('.nora-toast')).toHaveText(notee ? '✅ Sauvegarde notée' : "La sauvegarde n'est pas notée. Tu peux réessayer.");
    expect(await lire(page, 'lastExportDate') === ancienne).toBe(!notee);
  });
}

/* ---------- 11. « L'enregistrer » inscrit la durée quand la fin est connue ---------- */
for (const [quoi, minutes, duree] of [['50 minutes', 50, '50 min'], ['1 h 32, au plus près de 5 minutes', 92, '1h30'], ['sans fin connue', null, '']]) {
  test(`durée au journal : ${quoi}`, async ({ page }) => {
    const debut = Date.now() - 5 * H;
    await poser(page, { ...enCours(0), crisisStartTime: String(debut), ...(minutes === null ? {} : { criseATraiter: 'true', crisisEndTime: String(debut + minutes * 60000) }) });
    await page.goto('/index.html');
    await page.click('[data-situation="secours"]');
    await page.click('#btn-nouvelle-oui');
    await expect(page).toHaveURL(/ma-carte\.html/);
    expect((await json(page, 'journalCrises'))[0].duree).toBe(duree);
  });
}
