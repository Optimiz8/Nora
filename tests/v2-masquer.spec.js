import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

// Masquer un besoin, un état ou une capacité dans les réglages d'une situation (contexte-detail.html).
// Clés de la V1 : contexte_<situation>.<type>.inclure / visibles, et _userConfigured.
// Lancement : npx playwright test tests/v2-masquer.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const DETAIL = '/contexte-detail?id=maison';
const BASE = { profilActuel: 'maison', criseEnCours: 'true', crisisStartTime: String(Date.now() - 600000),
               carteQuestionAutisteFaite: 'true', userPrenom: 'Camille' };
const AJOUT = { id: 'custom_1700000000000', emoji: '🎧', nom: 'Mon casque rouge', custom: true };
const PIEGE = '<img src=x onerror="window.__piege=1">Piège';

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { ...BASE, ...donnees });
}
async function reglages(page, donnees = {}) {
  await preparer(page, donnees);
  await page.goto(DETAIL);
  await expect(page.locator('#gerer-besoins')).toBeVisible();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const total = (page, liste) => page.evaluate((l) => NORA_V2[l].length, liste);
const element = (page, type, id) => page.locator(`#liste-${type} [data-element="${id}"]`);
const choixEcran = (page) => page.locator('#liste .nora-choix-item, #sections .nora-choix-item, #tete .nora-choix-item');

/* ---------- La page des réglages ---------- */

test('trois parties avec les textes de la V1, listes repliées, tout affiché au départ', async ({ page }) => {
  await reglages(page);
  const nb = await total(page, 'BESOINS');
  await expect(page.locator('#h-besoins')).toHaveText('Besoins');
  await expect(page.locator('#h-capacites')).toHaveText('Capacités');
  await expect(page.locator('#h-etats')).toHaveText('Je me sens');
  await expect(page.locator('#p-besoins')).toContainText('Coche les besoins qui apparaîtront');
  await expect(page.getByRole('radiogroup', { name: 'Inclure les besoins' }).getByRole('radio', { name: 'Oui' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#gerer-besoins')).toHaveText(new RegExp(`Gérer les besoins \\(${nb}/${nb}\\)`));
  await expect(page.locator('#gerer-besoins')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#liste-besoins')).toBeHidden();
  await page.locator('#gerer-besoins').click();
  await expect(page.locator('#gerer-besoins')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#tout-afficher-besoins')).toHaveText('✅ Tout afficher');
  await expect(page.locator('#tout-masquer-besoins')).toHaveText('⚪ Tout masquer');
  await expect(page.locator('#liste-besoins [role="checkbox"]')).toHaveCount(nb);
  await expect(page.locator('#liste-besoins [role="checkbox"][aria-checked="false"]')).toHaveCount(0);
  // Rien n'est écrit tant que rien n'est touché.
  expect(await stocke(page, 'contexte_maison')).toBeNull();
});

test('masquer un besoin : il disparaît de l\'écran de crise de cette situation seulement ; réafficher le remet', async ({ page }) => {
  await reglages(page);
  const nb = await total(page, 'BESOINS');
  await page.locator('#gerer-besoins').click();
  await element(page, 'besoins', 'dormir').click();
  await expect(element(page, 'besoins', 'dormir')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('.nora-toast')).toHaveText("C'est enregistré.");
  await expect(page.locator('#gerer-besoins')).toHaveText(new RegExp(`\\(${nb - 1}/${nb}\\)`));
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg._userConfigured).toBe(true);
  expect(cfg.besoins.visibles).toHaveLength(nb - 1);
  expect(cfg.besoins.visibles).not.toContain('dormir');
  await page.goto('/besoins.html');
  await expect(page.locator('#liste')).not.toContainText('Dormir');
  await expect(page.locator('#liste .nora-choix-item')).toHaveCount(nb - 1);
  // Une autre situation n'est pas touchée.
  await page.evaluate(() => localStorage.setItem('profilActuel', 'travail'));
  await page.goto('/besoins.html');
  await expect(page.locator('#liste .nora-choix-item')).toHaveCount(nb);
  // Réafficher
  await page.goto(DETAIL);
  await page.locator('#gerer-besoins').click();
  await expect(element(page, 'besoins', 'dormir')).toHaveAttribute('aria-checked', 'false');
  await element(page, 'besoins', 'dormir').click();
  await expect(element(page, 'besoins', 'dormir')).toHaveAttribute('aria-checked', 'true');
  await page.evaluate(() => localStorage.setItem('profilActuel', 'maison'));
  await page.goto('/besoins.html');
  await expect(page.locator('#liste .nora-choix-item')).toHaveCount(nb);
});

test('« Tout masquer » puis « Tout afficher » (états), et une autre partie vide jamais réglée reste tout affichée', async ({ page }) => {
  await reglages(page, { contexte_maison: { besoins: { inclure: true, visibles: [], personnalisees: [] } } });
  const nbE = await total(page, 'ETATS'), nbB = await total(page, 'BESOINS');
  await page.locator('#gerer-etats').click();
  await page.locator('#tout-masquer-etats').click();
  await expect(page.locator('#gerer-etats')).toHaveText(new RegExp(`\\(0/${nbE}\\)`));
  await expect(page.locator('#liste-etats [role="checkbox"][aria-checked="true"]')).toHaveCount(0);
  await expect(page.locator('#tout-masquer-etats')).toBeFocused();
  let cfg = await stocke(page, 'contexte_maison');
  expect(cfg.etats.visibles).toEqual([]);
  expect(cfg._userConfigured).toBe(true);
  // La liste vide jamais réglée des besoins voulait dire « tout » : elle devient la liste complète.
  expect(cfg.besoins.visibles).toHaveLength(nbB);
  await page.goto('/etats.html');
  await expect(choixEcran(page)).toHaveCount(0);
  await page.goto('/besoins.html');
  await expect(page.locator('#liste .nora-choix-item')).toHaveCount(nbB);
  await page.goto(DETAIL);
  await page.locator('#gerer-etats').click();
  await page.locator('#tout-afficher-etats').click();
  await expect(page.locator('#gerer-etats')).toHaveText(new RegExp(`\\(${nbE}/${nbE}\\)`));
  await page.goto('/etats.html');
  await expect(choixEcran(page)).toHaveCount(nbE);
});

test('tout masqué dans une partie : l\'écran de crise le dit au-dessus du bouton « Ajouter » ; la phrase part dès qu\'un élément revient (Q7)', async ({ page }) => {
  const PHRASE = 'Tu as tout masqué dans les réglages de cette situation.';
  for (const [type, url] of [['besoins', '/besoins.html'], ['etats', '/etats.html'], ['capacites', '/capacites.html']]) {
    await preparer(page);
    await page.goto(url);
    await expect(page.locator('#btn-ajout')).toBeVisible();
    await expect(page.locator('#tout-masque')).toBeHidden();
    await page.goto(DETAIL);
    await page.locator('#gerer-' + type).click();
    await page.locator('#tout-masquer-' + type).click();
    await page.goto(url);
    const phrase = page.locator('#tout-masque');
    await expect(phrase).toBeVisible();
    await expect(phrase).toHaveText(PHRASE);
    // Juste au-dessus du bouton « Ajouter »
    expect(await phrase.evaluate((p) => p.nextElementSibling && p.nextElementSibling.id)).toBe('btn-ajout');
    // Un ajout fait pendant la crise s'affiche : la phrase s'en va.
    await page.locator('#btn-ajout').click();
    await page.locator('#ajout-nom').fill('Mon ajout');
    await page.locator('#ajout-valider').click();
    await expect(page.locator('#modale-ajout')).toBeHidden();
    await expect(phrase).toBeHidden();
  }
});

test('« Remettre les réglages de départ » : nouvelle confirmation validée (Q9), les masquages ne bougent pas', async ({ page }) => {
  await reglages(page);
  await page.locator('#gerer-besoins').click();
  await element(page, 'besoins', 'dormir').click();
  await page.getByRole('radiogroup', { name: 'Inclure les états' }).getByRole('radio', { name: 'Non' }).click();
  const avant = await stocke(page, 'contexte_maison');
  await page.locator('#btn-depart').click();
  await expect(page.locator('#noraDialog')).toContainText('Les réglages de cette situation reviendront comme au départ. Ce que tu as masqué et les contacts que tu as choisis ne changent pas.');
  await page.locator('#noraDialog').getByRole('button', { name: 'Remettre' }).click();
  await expect(page.locator('#noraDialog')).toBeHidden();
  const apres = await stocke(page, 'contexte_maison');
  expect(apres.besoins).toEqual(avant.besoins);
  expect(apres.etats).toEqual(avant.etats);
  expect(apres._userConfigured).toBe(true);
  await expect(element(page, 'besoins', 'dormir')).toHaveAttribute('aria-checked', 'false');
});

/* ---------- Carte et QR ---------- */

test('Ma carte et QR : un élément choisi puis masqué n\'y est plus (besoin, état, capacité par son texte) ; le choix en cours reste', async ({ page }) => {
  await preparer(page, {
    currentBesoins: [{ id: 'dormir', label: 'Dormir', icon: '😴' }, { id: 'eau', label: 'Boire de l\'eau' }],
    currentEtats: [{ id: 'chaud', label: "J'ai chaud" }],
    currentCapacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] }
  });
  await page.goto('/ma-carte.html');
  await expect(page.locator('#carte')).toContainText('Dormir');
  await expect(page.locator('#carte')).toContainText('Parler');
  await page.goto(DETAIL);
  await page.locator('#gerer-besoins').click();
  await element(page, 'besoins', 'dormir').click();
  await page.locator('#gerer-capacites').click();
  await element(page, 'capacites', 'parler').click();
  await page.locator('#gerer-etats').click();
  await element(page, 'etats', 'chaud').click();
  await page.goto('/ma-carte.html');
  const carte = page.locator('#carte');
  await expect(carte).toBeVisible();
  await expect(carte).not.toContainText('Dormir');
  await expect(carte).not.toContainText('Parler');
  await expect(carte).not.toContainText("J'ai chaud");
  const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
  await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page.locator('#carte')).toBeVisible();
  await expect(page.locator('#carte')).not.toContainText('Dormir');
  await expect(page.locator('#carte')).not.toContainText('Parler');
  // Le choix en cours n'est pas effacé : réaffiché, l'élément revient.
  expect((await stocke(page, 'currentBesoins')).map((b) => b.id)).toContain('dormir');
});

test('« Inclure les besoins » sur non : bouton caché sur Ma carte, partie absente de la carte et du QR ; les trois sur non : plus de « Ajouter à ma carte »', async ({ page }) => {
  await preparer(page, { currentBesoins: [{ id: 'dormir', label: 'Dormir' }], currentEtats: [{ id: 'chaud', label: "J'ai chaud" }] });
  await page.goto(DETAIL);
  await page.locator('#gerer-besoins').click();
  await page.getByRole('radiogroup', { name: 'Inclure les besoins' }).getByRole('radio', { name: 'Non' }).click();
  await expect(page.locator('#gerer-besoins')).toBeHidden();
  await expect(page.locator('#liste-besoins')).toBeHidden();
  expect((await stocke(page, 'contexte_maison')).besoins.inclure).toBe(false);
  await page.goto('/ma-carte.html');
  await expect(page.locator('#carte')).not.toContainText('Dormir');
  await expect(page.locator('#carte')).toContainText("J'ai chaud");
  await expect(page.locator('#trois').getByRole('button', { name: 'Besoins', exact: true })).toBeHidden();
  await expect(page.locator('#trois').getByRole('button', { name: 'Je me sens' })).toBeVisible();
  const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
  await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page.locator('#carte')).not.toContainText('Dormir');
  await page.goto(DETAIL);
  for (const nom of ['Inclure les capacités', 'Inclure les états']) {
    await page.getByRole('radiogroup', { name: nom }).getByRole('radio', { name: 'Non' }).click();
  }
  await page.goto('/ma-carte.html');
  await expect(page.locator('#btn-plier')).toBeHidden();
  await expect(page.locator('#trois')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Répondre par oui ou par non' })).toBeVisible();
  // Remis sur oui : tout revient.
  await page.goto(DETAIL);
  await page.getByRole('radiogroup', { name: 'Inclure les besoins' }).getByRole('radio', { name: 'Oui' }).click();
  await expect(page.locator('#gerer-besoins')).toBeVisible();
  await page.goto('/ma-carte.html');
  await expect(page.locator('#btn-plier')).toBeVisible();
  await expect(page.locator('#trois').getByRole('button', { name: 'Besoins', exact: true })).toBeVisible();
  await expect(page.locator('#carte')).toContainText('Dormir');
});

/* ---------- Ajouts personnels ---------- */

test('un ajout personnel se masque comme les autres : « Ajoutés par moi » dans les réglages, absent de l\'écran et de la carte', async ({ page }) => {
  await reglages(page, {
    contexte_maison: { besoins: { personnalisees: [AJOUT] } },
    currentBesoins: [{ id: AJOUT.id, label: AJOUT.nom, icon: AJOUT.emoji }]
  });
  const nb = await total(page, 'BESOINS');
  await expect(page.locator('#gerer-besoins')).toHaveText(new RegExp(`\\(${nb + 1}/${nb + 1}\\)`));
  await page.locator('#gerer-besoins').click();
  await expect(page.locator('#g-besoins-ajoutes')).toHaveText('Ajoutés par moi');
  await expect(element(page, 'besoins', AJOUT.id)).toHaveText(/Mon casque rouge/);
  await element(page, 'besoins', AJOUT.id).click();
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.besoins.visibles).not.toContain(AJOUT.id);
  expect(cfg.besoins.personnalisees).toEqual([AJOUT]); // jamais effacé
  await page.goto('/besoins.html');
  await expect(page.locator('#liste')).not.toContainText('Mon casque rouge');
  await page.goto('/ma-carte.html');
  await expect(page.locator('#carte')).toBeVisible();
  await expect(page.locator('#carte')).not.toContainText('Mon casque rouge');
  // Un nouvel ajout fait pendant la crise reste visible (la liste filtre : son identifiant y est ajouté).
  await page.goto('/besoins.html');
  await page.locator('#btn-ajout').click();
  await page.locator('#ajout-nom').fill('Nouveau');
  await page.locator('#ajout-valider').click();
  await expect(page.locator('#liste')).toContainText('Nouveau');
});

test('texte piégé dans un ajout : affiché en texte dans les réglages, jamais exécuté', async ({ page }) => {
  await reglages(page, { contexte_maison: { etats: { personnalisees: [{ ...AJOUT, nom: PIEGE }] } } });
  await page.locator('#gerer-etats').click();
  await expect(element(page, 'etats', AJOUT.id).locator('.nora-choix-nom')).toHaveText(PIEGE);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__piege)).toBeUndefined();
});

/* ---------- Données de la V1 ---------- */

test('masquages faits en V1 respectés, réaffichables ; anciens identifiants V1 gardés', async ({ page }) => {
  const ids = await (async () => { await preparer(page); await page.goto(DETAIL); return page.evaluate(() => NORA_V2.BESOINS.map((b) => b.id)); })();
  const visiblesV1 = ids.filter((i) => i !== 'dormir' && i !== 'casque').concat(['comprendre-situation']);
  await reglages(page, { contexte_maison: { _userConfigured: true, besoins: { inclure: true, visibles: visiblesV1, personnalisees: [] },
                                            capacites: false } });
  await expect(page.locator('#gerer-besoins')).toHaveText(new RegExp(`\\(${ids.length - 2}/${ids.length}\\)`));
  // Ancien format (capacites: false) : partie non incluse.
  await expect(page.getByRole('radiogroup', { name: 'Inclure les capacités' }).getByRole('radio', { name: 'Non' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#gerer-capacites')).toBeHidden();
  await page.locator('#gerer-besoins').click();
  await expect(element(page, 'besoins', 'dormir')).toHaveAttribute('aria-checked', 'false');
  await expect(element(page, 'besoins', 'casque')).toHaveAttribute('aria-checked', 'false');
  await page.goto('/besoins.html');
  await expect(page.locator('#liste')).not.toContainText('Dormir');
  await page.goto(DETAIL);
  await page.locator('#gerer-besoins').click();
  await element(page, 'besoins', 'dormir').click();
  const cfg = await stocke(page, 'contexte_maison');
  expect(cfg.besoins.visibles).toContain('dormir');
  expect(cfg.besoins.visibles).toContain('comprendre-situation');
  expect(cfg.besoins.visibles).not.toContain('casque');
  await page.goto('/besoins.html');
  await expect(page.locator('#liste')).toContainText('Dormir');
  // Capacités non incluses (V1) : pas de bouton sur Ma carte.
  await page.goto('/ma-carte.html');
  await expect(page.locator('#trois').getByRole('button', { name: 'Capacités', exact: true })).toBeHidden();
});

/* ---------- Sauvegarde et import ---------- */

test('sauvegarde puis import : masquages et parties non incluses reviennent à l\'identique', async ({ page }) => {
  await reglages(page);
  await page.locator('#gerer-besoins').click();
  await element(page, 'besoins', 'dormir').click();
  await page.getByRole('radiogroup', { name: 'Inclure les états' }).getByRole('radio', { name: 'Non' }).click();
  const avant = await page.evaluate(() => localStorage.getItem('contexte_maison'));
  await page.goto('/parametres.html');
  const [download] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => exportData())]);
  const fichier = path.join(os.tmpdir(), 'nora-masquer-aller-retour.json');
  await download.saveAs(fichier);
  const buffer = fs.readFileSync(fichier);
  fs.unlinkSync(fichier);
  await page.evaluate(() => { localStorage.clear(); });
  await page.goto('/parametres.html');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#cardImport')]);
  await chooser.setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer });
  await page.click('#btnDoImport');
  await expect(page.locator('.nora-toast')).toContainText('importées avec succès', { timeout: 5000 });
  expect(await page.evaluate(() => localStorage.getItem('contexte_maison'))).toBe(avant);
  await page.evaluate(() => localStorage.setItem('profilActuel', 'maison'));
  await page.goto('/besoins.html');
  await expect(page.locator('#liste')).not.toContainText('Dormir');
});

/* ---------- Mise en page ---------- */

for (const t of [{ w: 375, h: 667 }, { w: 360, h: 640 }]) {
  for (const zoom of [100, 130]) {
    test(`réglages ${t.w}×${t.h}, texte ${zoom} % : rien ne déborde, cibles de 48 px`, async ({ page }) => {
      await page.setViewportSize({ width: t.w, height: t.h });
      await reglages(page, { contexte_maison: { capacites: { personnalisees: [{ ...AJOUT, nom: 'Un ajout au nom très long pour voir si ça passe' }] } } });
      await page.evaluate((z) => { document.documentElement.style.fontSize = z + '%'; }, zoom);
      for (const type of ['besoins', 'capacites', 'etats']) await page.locator('#gerer-' + type).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
      const sels = ['.masquage-gerer', '#tout-afficher-besoins', '#tout-masquer-besoins', '.masquage [role="checkbox"]', '.masquage .nora-radio'];
      for (const sel of sels) {
        const boites = await page.locator(sel).evaluateAll((ns) => ns.map((n) => n.getBoundingClientRect()).map((r) => ({ h: r.height, d: r.right })));
        for (const b of boites) {
          expect(b.h, sel).toBeGreaterThanOrEqual(48);
          expect(b.d, sel).toBeLessThanOrEqual(t.w);
        }
      }
    });
  }
}
