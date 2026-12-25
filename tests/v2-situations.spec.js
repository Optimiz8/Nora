import { test, expect } from '@playwright/test';

// Lot 8 de la V2 : liste des situations (contextes-liste.html) et réglages d'une situation (contexte-detail.html).
// Lancement : npx playwright test tests/v2-situations.spec.js

const LISTE = '/contextes-liste.html';
const DETAIL = (id) => '/contexte-detail?id=' + id;
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';
const FAIT = { carteQuestionAutisteFaite: 'true' };

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule)
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
const stocke = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle);
const objet = async (page, cle) => JSON.parse(await stocke(page, cle));
const noms = (page) => page.locator('#liste .sit-nom').allTextContents();
const groupe = (page, nom) => page.getByRole('radiogroup', { name: nom, exact: true });
const depart = (page, id) => page.evaluate((i) => NORA_V2.REGLAGES_DEPART[i], id);
const ligne = (page, nom) => page.locator('#liste .sit', { has: page.locator('.sit-nom', { hasText: new RegExp('^' + nom + '$') }) });
async function remplirFenetre(page, nom, valider) {
  await expect(page.locator('#modale-nom')).toBeVisible();
  await page.locator('#fen-nom').fill(nom);
  await page.locator('#fen-valider').click();
}

/* ---------- Liste ---------- */
test('liste : ordre de départ Extérieur, Travail, Secours, Maison, chaque nom mène à ses réglages', async ({ page }) => {
  await preparer(page);
  await page.goto(LISTE);
  expect(await noms(page)).toEqual(['Extérieur', 'Travail', 'Secours', 'Maison']);
  await expect(page.locator('#liste .sit-lien').nth(1)).toHaveAttribute('href', 'contexte-detail.html?id=travail');
  await expect(page.getByRole('heading', { level: 1, name: 'Mes situations' })).toBeVisible();
});

test('liste : Extérieur ne se supprime pas, les autres oui', async ({ page }) => {
  await preparer(page);
  await page.goto(LISTE);
  await expect(page.getByRole('button', { name: 'Supprimer Extérieur' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Supprimer Travail' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Supprimer Maison' })).toBeVisible();
  await expect(page.getByText('Extérieur ne peut pas être supprimée')).toBeVisible();
});

test('supprimer : demande confirmation, « Annuler » ne change rien, « Supprimer » efface la situation et ses réglages', async ({ page }) => {
  await preparer(page, { contexte_travail: { carte: { titre: 'difficulte' } } });
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Supprimer Travail' }).click();
  await expect(page.getByText('Tu veux vraiment supprimer « Travail » ?')).toBeVisible();
  await page.getByRole('button', { name: 'Annuler' }).click();
  expect(await noms(page)).toContain('Travail');
  await page.getByRole('button', { name: 'Supprimer Travail' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Supprimer' }).click();
  expect(await noms(page)).toEqual(['Extérieur', 'Secours', 'Maison']);
  expect(await stocke(page, 'contexte_travail')).toBeNull();
  expect((await objet(page, 'contextes')).map((c) => c.id)).toEqual(['exterieur', 'secours', 'maison']);
});

test('dupliquer : garde tout sauf le nom, juste après l\'originale', async ({ page }) => {
  const travail = {
    besoins: { visibles: ['boire', 'perso'], personnalisees: [{ id: 'perso', emoji: '✋', nom: 'Mon besoin' }], ordre: ['perso'] },
    etats: { visibles: ['fatigue'] },
    capacites: { visibles: ['parler'] },
    contacts: { inclure: true, selection: [1, 2] },
    carte: { titre: 'difficulte', nomFamille: true, medical: 'ouvert', contacts: true, consignes: 'Ma consigne\nUne autre', eviterUrgences: true, direAutiste: false, connaissent: false },
  };
  await preparer(page, { contexte_travail: travail });
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Dupliquer Travail' }).click();
  await expect(page.locator('#fen-nom')).toHaveValue('Travail (copie)');
  await remplirFenetre(page, 'Bureau');
  expect(await noms(page)).toEqual(['Extérieur', 'Travail', 'Bureau', 'Secours', 'Maison']);
  const liste = await objet(page, 'contextes');
  const copie = liste[2];
  expect(copie.nom).toBe('Bureau');
  expect(copie.emoji).toBe('💼');
  expect(copie.default).toBe(false);
  const dupe = await objet(page, 'contexte_' + copie.id);
  const modele = dupe.carte.modele;
  delete dupe.carte.modele;
  expect(modele).toBe('travail');
  expect(dupe).toEqual(travail);
  expect(await objet(page, 'contexte_travail')).toEqual(travail);
});

test('dupliquer une situation créée : la remise à zéro repart du même modèle de départ', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Dupliquer Secours' }).click();
  await remplirFenetre(page, 'Secours bis');
  const liste = await objet(page, 'contextes');
  const id = liste.find((c) => c.nom === 'Secours bis').id;
  await page.goto(DETAIL(id));
  await page.getByRole('button', { name: 'Remettre les réglages de départ' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  const carte = (await objet(page, 'contexte_' + id)).carte;
  const d = await depart(page, 'secours');
  for (const k of Object.keys(d)) expect(carte[k]).toEqual(d[k]);
});

test('renommer, monter et descendre : écrits tout de suite', async ({ page }) => {
  await preparer(page);
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Renommer Maison' }).click();
  await remplirFenetre(page, 'Chez moi');
  expect(await noms(page)).toEqual(['Extérieur', 'Travail', 'Secours', 'Chez moi']);
  await page.getByRole('button', { name: 'Monter Chez moi' }).click();
  expect(await noms(page)).toEqual(['Extérieur', 'Travail', 'Chez moi', 'Secours']);
  await page.getByRole('button', { name: 'Descendre Extérieur' }).click();
  expect(await noms(page)).toEqual(['Travail', 'Extérieur', 'Chez moi', 'Secours']);
  expect((await objet(page, 'contextes')).map((c) => c.id)).toEqual(['travail', 'exterieur', 'maison', 'secours']);
  await expect(page.getByRole('button', { name: 'Monter Travail' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Descendre Secours' })).toHaveCount(0);
});

test('ajouter : part des réglages de départ d\'Extérieur, nom long signalé sans bloquer, maximum de 6', async ({ page }) => {
  await preparer(page, { contexte_exterieur: { carte: { nomFamille: true, titre: 'difficulte' } } });
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Ajouter une situation' }).click();
  await page.locator('#fen-nom').fill('Un nom vraiment trop long');
  await expect(page.locator('#fen-avert')).toContainText('Ce nom est long');
  await page.locator('#fen-nom').fill('Sport');
  await expect(page.locator('#fen-avert')).toHaveText('');
  await page.getByRole('radio', { name: '🎯' }).click();
  await page.locator('#fen-valider').click();
  const liste = await objet(page, 'contextes');
  const nouvelle = liste[liste.length - 1];
  expect(nouvelle).toMatchObject({ nom: 'Sport', emoji: '🎯', default: false });
  const carte = (await objet(page, 'contexte_' + nouvelle.id)).carte;
  const d = await depart(page, 'exterieur');
  for (const k of Object.keys(d)) expect(carte[k]).toEqual(d[k]);
  expect(carte.modele).toBe('exterieur');
  await page.getByRole('button', { name: 'Ajouter une situation' }).click();
  await remplirFenetre(page, 'Autre');
  await expect(page.getByRole('button', { name: 'Ajouter une situation' })).toBeHidden();
  await expect(page.locator('#plein')).toContainText('nombre maximum');
});

test('un nom vide est refusé et la fenêtre reste ouverte', async ({ page }) => {
  await preparer(page);
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Ajouter une situation' }).click();
  await page.locator('#fen-valider').click();
  await expect(page.locator('#fen-avert')).toContainText('Écris un nom');
  await expect(page.locator('#modale-nom')).toBeVisible();
  expect(await stocke(page, 'contextes')).toBeNull();
});

test('un nom de situation <img onerror> s\'affiche comme du texte, dans la liste et dans les réglages', async ({ page }) => {
  await preparer(page);
  await page.goto(LISTE);
  await page.getByRole('button', { name: 'Renommer Travail' }).click();
  await page.locator('#fen-nom').fill(IMG.slice(0, 30));
  await page.locator('#fen-valider').click();
  await preparer(page, { contextes: [{ id: 'exterieur', emoji: '🌍', nom: 'Extérieur' }, { id: 'custom_1', emoji: IMG, nom: IMG, default: false }], ...FAIT });
  await page.goto(LISTE);
  await expect(page.locator('#liste .sit-nom').nth(1)).toHaveText(IMG);
  await page.goto(DETAIL('custom_1'));
  await expect(page.locator('#titre')).toContainText(IMG);
  expect(await page.locator('main img, header img, #liste img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
});

/* ---------- Réglages d'une situation ---------- */
test('réglages : textes de départ de Travail (« Je suis en difficulté », 5 consignes), sans « autiste »', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('travail'));
  await expect(groupe(page, 'Titre de la carte').getByRole('radio', { name: /^Je suis en difficulté/ })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#consignes textarea')).toHaveCount(5);
  await expect(page.locator('#consignes textarea').first()).toHaveValue('Ne me touchez pas sans mon accord.');
  await expect(groupe(page, 'Dire que je suis autiste').getByRole('radio', { name: 'Non' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#p-autiste')).toHaveText('Le mot « autiste » n\'est écrit nulle part sur la carte.');
});

test('réglages : Maison au tutoiement, 3 consignes, « me connaissent » et pas de question sur l\'autisme', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('maison'));
  await expect(page.locator('#consignes textarea')).toHaveCount(3);
  await expect(page.locator('#consignes textarea').first()).toHaveValue('Réduis le bruit et les stimulations.');
  await expect(groupe(page, 'Les personnes ici me connaissent').getByRole('radio', { name: 'Oui' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#s-autiste')).toBeHidden();
});

test('« nom de famille » grisé avec une phrase quand « me connaissent » est sur oui, et réactivé sur non', async ({ page }) => {
  await preparer(page, { ...FAIT, contexte_travail: { carte: { nomFamille: true } } });
  await page.goto(DETAIL('travail'));
  const nom = groupe(page, 'Montrer mon nom de famille');
  await expect(nom.getByRole('radio', { name: 'Oui' })).toBeEnabled();
  await groupe(page, 'Les personnes ici me connaissent').getByRole('radio', { name: 'Oui' }).click();
  await expect(nom.getByRole('radio', { name: 'Oui' })).toBeDisabled();
  await expect(nom.getByRole('radio', { name: 'Non' })).toBeDisabled();
  await expect(page.locator('#p-nom')).toHaveText('Pas besoin ici : les personnes te connaissent, ta carte n\'a ni prénom ni nom.');
  expect((await objet(page, 'contexte_travail')).carte.nomFamille).toBe(true);   // rien n'est effacé
  await groupe(page, 'Les personnes ici me connaissent').getByRole('radio', { name: 'Non' }).click();
  await expect(nom.getByRole('radio', { name: 'Oui' })).toBeEnabled();
  await expect(nom.getByRole('radio', { name: 'Oui' })).toHaveAttribute('aria-checked', 'true');
});

test('Extérieur : « me connaissent » est fixe', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('exterieur'));
  await expect(groupe(page, 'Les personnes ici me connaissent')).toHaveCount(0);
  await expect(page.locator('#p-connaissent')).toContainText('Extérieur est toujours pour des personnes qui ne te connaissent pas');
});

test('chaque changement est écrit tout de suite, avec la phrase qui va avec ; « cachées » n\'existe pas', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('travail'));
  const med = groupe(page, 'Infos médicales');
  await expect(med.getByRole('radio')).toHaveCount(2);
  await expect(med.getByRole('radio', { name: 'Repliées' })).toHaveAttribute('aria-checked', 'true');
  await med.getByRole('radio', { name: 'Ouvertes' }).click();
  await expect(page.locator('#p-medical')).toHaveText('Tes infos médicales sont lisibles dès que la carte s\'ouvre.');
  expect((await objet(page, 'contexte_travail')).carte.medical).toBe('ouvert');
  await groupe(page, 'Montrer mes contacts d\'urgence').getByRole('radio', { name: 'Non' }).click();
  const cfg = await objet(page, 'contexte_travail');
  expect(cfg.carte.contacts).toBe(false);
  expect(cfg.contacts.inclure).toBe(false);
  await groupe(page, 'Titre de la carte').getByRole('radio', { name: /J'ai besoin de récupérer/ }).click();
  expect((await objet(page, 'contexte_travail')).carte.titre).toBe('besoin-recuperer');
});

test('« Éviter les urgences » : texte fixe de 3c quand c\'est oui, grisé dans Secours', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('travail'));
  await groupe(page, 'Éviter les urgences').getByRole('radio', { name: 'Oui' }).click();
  await expect(page.locator('#p-urgences')).toHaveText("Si possible, évitez de m'emmener aux urgences : les urgences me surchargent. En cas de doute médical, appelez le 15 : le médecin décidera.");
  expect((await objet(page, 'contexte_travail')).carte.eviterUrgences).toBe(true);
  await page.goto(DETAIL('secours'));
  await expect(groupe(page, 'Éviter les urgences').getByRole('radio', { name: 'Oui' })).toBeDisabled();
  await expect(page.locator('#p-urgences')).toHaveText("Dans Secours, cette phrase n'est jamais affichée.");
  await expect(page.locator('#p-consignes-att')).toContainText('Évite d\'écrire ici de ne pas appeler les secours');
});

test('la remise à zéro ne touche qu\'une situation et demande une vraie confirmation', async ({ page }) => {
  const besoins = { visibles: ['boire'], personnalisees: [] };
  await preparer(page, {
    ...FAIT,
    contexte_travail: { besoins, carte: { nomFamille: true, titre: 'besoin-recuperer', consignes: 'Seulement la mienne', medical: 'ouvert', contacts: false } },
    contexte_secours: { carte: { nomFamille: false, titre: 'difficulte', consignes: 'Autre texte' } },
  });
  const avantSecours = await stocke(page, 'contexte_secours');
  await page.goto(DETAIL('travail'));
  const bouton = page.getByRole('button', { name: 'Remettre les réglages de départ' });
  expect(await bouton.evaluate((b) => b.classList.contains('nora-btn--danger'))).toBe(true);
  await bouton.click();
  await expect(page.locator('#noraDialog')).toContainText('Les réglages de cette situation reviendront comme au départ. Ce que tu as masqué et les contacts que tu as choisis ne changent pas.'); // texte validé par Marine le 23/12 (Q9)
  await page.locator('#noraDialog').getByRole('button', { name: 'Annuler' }).click();
  expect((await objet(page, 'contexte_travail')).carte.nomFamille).toBe(true);
  await bouton.click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  const cfg = await objet(page, 'contexte_travail');
  const d = await depart(page, 'travail');
  for (const k of Object.keys(d)) expect(cfg.carte[k], k).toEqual(d[k]);
  expect(cfg.besoins).toEqual(besoins);
  expect(cfg.contacts.inclure).toBe(true);
  expect(await stocke(page, 'contexte_secours')).toBe(avantSecours);
  await expect(page.locator('#consignes textarea')).toHaveCount(5);
});

test('titre qui contient « autiste » et réglage sur non : Nora prévient sans rien changer', async ({ page }) => {
  await page.route('**/nora-data.js', async (route) => {
    const reponse = await route.fetch();
    const texte = await reponse.text();
    await route.fulfill({ response: reponse, body: texte + "\nNORA_V2.TITRES_CARTE.push({ id: 'test-autiste', nom: \"Je suis autiste, j'ai besoin d'aide\", autiste: true });" });
  });
  await preparer(page, { ...FAIT, contexte_exterieur: { carte: { titre: 'test-autiste', direAutiste: true } } });
  await page.goto(DETAIL('exterieur'));
  await expect(page.locator('#alerte-titre')).toBeHidden();
  await groupe(page, 'Dire que je suis autiste').getByRole('radio', { name: 'Non' }).click();
  await expect(page.locator('#alerte-titre')).toBeVisible();
  await expect(page.locator('#alerte-titre')).toContainText('Ton titre contient le mot autiste. Le modifier ?');
  expect((await objet(page, 'contexte_exterieur')).carte.titre).toBe('test-autiste');   // rien n'est changé d'office
  await page.getByRole('button', { name: 'Choisir un autre titre' }).click();
  await expect(groupe(page, 'Titre de la carte').getByRole('radio', { name: /Je suis autiste/ })).toBeFocused();
  await groupe(page, 'Titre de la carte').getByRole('radio', { name: /^J'ai besoin d'aide$/ }).click();
  await expect(page.locator('#alerte-titre')).toBeHidden();
  await groupe(page, 'Dire que je suis autiste').getByRole('radio', { name: 'Oui' }).click();
  await expect(groupe(page, 'Titre de la carte').getByRole('radio', { name: /Je suis autiste/ })).toHaveCount(1);
});

test('consignes : se changent et s\'enlèvent une par une, une consigne personnalisée survit à la remise des textes de départ', async ({ page }) => {
  await preparer(page, { ...FAIT, contexte_maison: { carte: { consignes: 'Réduis le bruit et les stimulations.\nMa consigne à moi\nNe me touche pas sans mon accord.' } } });
  await page.goto(DETAIL('maison'));
  const champs = page.locator('#consignes textarea');
  await expect(champs).toHaveCount(3);
  await champs.nth(0).fill('Ma première version');
  await page.getByRole('button', { name: 'Enlever la consigne 3' }).click();
  await expect(champs).toHaveCount(2);
  expect((await objet(page, 'contexte_maison')).carte.consignes).toBe('Ma première version\nMa consigne à moi');
  await page.getByRole('button', { name: 'Remettre les consignes de départ' }).click();
  const apres = (await objet(page, 'contexte_maison')).carte.consignes.split('\n');
  expect(apres.slice(0, 2)).toEqual(['Ma première version', 'Ma consigne à moi']);
  const d = (await depart(page, 'maison')).consignes.split('\n');
  for (const l of d) expect(apres).toContain(l);
  expect(apres).toContain('Ma consigne à moi');
  expect(apres).toContain('Ma première version');
  await page.getByRole('button', { name: 'Ajouter une consigne' }).click();
  await expect(page.locator('#consignes textarea').last()).toBeFocused();
  await page.locator('#consignes textarea').last().fill(IMG);
  expect((await objet(page, 'contexte_maison')).carte.consignes.split('\n').pop()).toBe(IMG);
  await page.reload();
  await expect(page.locator('#consignes textarea').last()).toHaveValue(IMG);
  expect(await page.locator('main img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
});

test('toutes les consignes enlevées : rien n\'est affiché à la place, et rien ne revient tout seul', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('maison'));
  for (let i = 3; i >= 1; i--) await page.getByRole('button', { name: 'Enlever la consigne ' + i }).click();
  await expect(page.locator('#consignes-vide')).toBeVisible();
  await page.reload();
  await expect(page.locator('#consignes textarea')).toHaveCount(0);
});

/* ---------- Première question : « dire que je suis autiste » ---------- */
test('première fois : la question avec aperçu, « Non, jamais » met toutes les situations sur non', async ({ page }) => {
  await preparer(page);
  await page.goto(DETAIL('exterieur'));
  await expect(page.getByRole('heading', { name: 'Veux-tu que ta carte dise que tu es autiste ?' })).toBeVisible();
  await expect(page.locator('#reglages')).toBeHidden();
  await expect(page.locator('#q-suite')).toBeDisabled();
  await expect(page.locator('#ap-titre')).toHaveText("J'ai besoin d'aide, svp");
  await page.getByRole('radio', { name: "Oui, quand c'est utile" }).click();
  await expect(page.locator('#ap-ligne')).toHaveText('Je suis en crise autistique ou en surcharge.');
  await page.getByRole('radio', { name: 'Non, jamais' }).click();
  await expect(page.locator('#ap-ligne')).toHaveText('Je ne vais pas bien, je suis peut-être en surcharge.');
  await page.locator('#q-suite').click();
  await expect(page.locator('#reglages')).toBeVisible();
  expect(await stocke(page, 'carteQuestionAutisteFaite')).toBe('true');
  for (const id of ['exterieur', 'travail', 'secours']) expect((await objet(page, 'contexte_' + id)).carte.direAutiste, id).toBe(false);
  await expect(groupe(page, 'Dire que je suis autiste').getByRole('radio', { name: 'Non' })).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.locator('#question')).toBeHidden();
});

test('première fois : « Oui, quand c\'est utile » garde les réglages de départ', async ({ page }) => {
  await preparer(page);
  await page.goto(DETAIL('travail'));
  await page.getByRole('radio', { name: "Oui, quand c'est utile" }).click();
  await page.locator('#q-suite').click();
  expect(await stocke(page, 'carteQuestionAutisteFaite')).toBe('true');
  expect(await stocke(page, 'contexte_exterieur')).toBeNull();
  await expect(groupe(page, 'Dire que je suis autiste').getByRole('radio', { name: 'Non' })).toHaveAttribute('aria-checked', 'true');
});

test('situation inconnue ou adresse sans identifiant : message et lien vers la liste', async ({ page }) => {
  await preparer(page, FAIT);
  for (const url of ['/contexte-detail?id=nexistepas', '/contexte-detail', '/contexte-detail?id=' + encodeURIComponent('<img src=x>')]) {
    await page.goto(url);
    await expect(page.getByText("Cette situation n'existe pas.")).toBeVisible();
    await expect(page.getByRole('link', { name: 'Voir mes situations' })).toBeVisible();
  }
  expect(await stocke(page, 'contextes')).toBeNull();
});

/* ---------- Taille, clavier, défilement ---------- */
for (const [nom, url] of [['liste', LISTE], ['réglages', DETAIL('travail')]]) {
  for (const [w, h] of [[375, 667], [188, 333]]) {
    test(`${nom} : aucun défilement latéral à ${w}×${h} et texte à 150 %`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await preparer(page, FAIT);
      await page.goto(url);
      await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
      const d = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(d).toBeLessThanOrEqual(w);
    });
  }
}

test('cibles de 44 px au moins, sur les deux pages', async ({ page }) => {
  await preparer(page, FAIT);
  for (const url of [LISTE, DETAIL('travail')]) {
    await page.goto(url);
    const petits = await page.evaluate(() => Array.from(document.querySelectorAll('main button, main a, main input'))
      .filter((e) => e.offsetParent !== null)
      .map((e) => ({ t: (e.textContent || e.getAttribute('aria-label') || e.id).trim().slice(0, 30), h: e.getBoundingClientRect().height }))
      .filter((x) => x.h < 43.5));
    expect(petits, url).toEqual([]);
  }
});

test('radiogroup des réglages : un seul arrêt de Tab, flèches pour changer', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto(DETAIL('travail'));
  const g = groupe(page, 'Montrer mes contacts d\'urgence');
  await expect(g.locator('[tabindex="0"]')).toHaveCount(1);
  await g.getByRole('radio', { name: 'Oui' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(g.getByRole('radio', { name: 'Non' })).toBeFocused();
  await expect(g.getByRole('radio', { name: 'Non' })).toHaveAttribute('aria-checked', 'true');
});

test('la phrase « tu choisis quand » est sous le réglage et dans la première question, accordée au profil', async ({ page }) => {
  const phrase = (fin) => `Tu n'es jamais oblig${fin} de le dire. Tu choisis quand, et tu peux changer d'avis.`;
  for (const [accord, fin] of [['feminin', 'ée'], ['masculin', 'é'], ['neutre', 'é(e)'], [null, 'é(e)']]) {
    const base = accord ? { profilAccord: accord } : {};
    await preparer(page, base);
    await page.goto('/contexte-detail?id=maison');
    await expect(page.locator('#question')).toBeVisible();
    await expect(page.locator('#q-libre')).toHaveText(phrase(fin));
    await preparer(page, Object.assign({}, FAIT, base));
    await page.goto('/contexte-detail?id=maison');
    await expect(page.locator('#p-libre')).toHaveText(phrase(fin));
  }
});

/* ---------- À propos de moi (anciens textes repris par la migration 3) ---------- */
test('« À propos de moi » : absent sans texte ; sinon chaque texte se modifie ou se retire seul, avec confirmation', async ({ page }) => {
  await preparer(page, FAIT);
  await page.goto('/contexte-detail?id=travail');
  await expect(page.locator('#s-apropos')).toBeHidden();

  const piege = '<img src=x onerror="window.__x=1"> Je suis lent(e) le matin.';
  await preparer(page, Object.assign({}, FAIT, { contexte_travail: { carte: { aPropos: [piege, 'Deuxième texte.'] } }, contexte_maison: { carte: { aPropos: ['Texte maison.'] } } }));
  await page.goto('/contexte-detail?id=travail');
  await expect(page.locator('#s-apropos')).toBeVisible();
  await expect(page.locator('.apropos-texte')).toHaveText([piege, 'Deuxième texte.']);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  await expect(page.locator('.apropos-texte img')).toHaveCount(0);

  // Modifier : la fenêtre reprend le texte ; vide refusé ; Annuler ne change rien
  await page.getByRole('button', { name: 'Modifier le texte 2' }).click();
  await expect(page.locator('#ap-fen-champ')).toHaveValue('Deuxième texte.');
  await page.locator('#ap-fen-champ').fill('   ');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('#ap-fen-avert')).not.toHaveText('');
  await page.locator('#ap-fen-annuler').click();
  expect((await objet(page, 'contexte_travail')).carte.aPropos[1]).toBe('Deuxième texte.');
  await page.getByRole('button', { name: 'Modifier le texte 2' }).click();
  await page.locator('#ap-fen-champ').fill('Texte changé.');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('.apropos-texte').nth(1)).toHaveText('Texte changé.');
  expect((await objet(page, 'contexte_travail')).carte.aPropos).toEqual([piege, 'Texte changé.']);

  // Retirer : Garder ne change rien, Retirer efface ce texte seulement
  await page.getByRole('button', { name: 'Retirer le texte 1' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Garder' }).click();
  await expect(page.locator('.apropos-texte')).toHaveCount(2);
  await page.getByRole('button', { name: 'Retirer le texte 1' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Retirer' }).click();
  await expect(page.locator('.apropos-texte')).toHaveText(['Texte changé.']);
  await page.getByRole('button', { name: 'Retirer le texte 1' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Retirer' }).click();
  await expect(page.locator('#s-apropos')).toBeHidden();
  expect((await objet(page, 'contexte_travail')).carte.aPropos).toEqual([]);
  // Les autres situations ne bougent pas
  expect((await objet(page, 'contexte_maison')).carte.aPropos).toEqual(['Texte maison.']);
  // « Remettre les réglages de départ » ne touche pas à ces textes
  await page.goto('/contexte-detail?id=maison');
  await page.getByRole('button', { name: 'Remettre les réglages de départ' }).click();
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  await expect(page.locator('.apropos-texte')).toHaveText(['Texte maison.']);
});
