import { test, expect } from '@playwright/test';

// Retours des essais V2 de Marine, groupes 2 et 3 (20/12/2026) :
// bandeaux sans phrase, titre sans cadre, retours, phrase de la carte, icônes et interrupteur de Mes situations.
// Lancement : npx playwright test tests/v2-retours-essais.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); localStorage.setItem('onboardingDone', 'true');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
const sansNom = (u) => u.replace(/\.html$/, '').replace(/\/$/, '/index');
async function surPage(page, nom) {
  await expect.poll(() => sansNom(new URL(page.url()).pathname)).toBe('/' + nom);
}

/* ---------- Bandeau : seulement le titre, la phrase est dans la page ---------- */
const PHRASES = {
  'besoins.html': 'Touche pour choisir, touche encore pour enlever. Plusieurs choix possibles.',
  'etats.html': 'Touche pour choisir, touche encore pour enlever. Plusieurs choix possibles.',
  'capacites.html': "Touche un rond pour choisir. Touche-le encore pour l'enlever.",
  'ecrire.html': 'Écris ce que tu veux dire. Tu peux le montrer ou le faire lire.',
  'urgence.html': 'Touche une ligne pour appeler ou écrire.'
};
for (const [p, phrase] of Object.entries(PHRASES)) {
  test(`${p} : le bandeau ne porte que le titre, la phrase est juste dessous dans la page`, async ({ page }) => {
    await preparer(page);
    await page.goto('/' + p);
    await expect(page.locator('#entete p')).toHaveCount(0);
    await expect(page.locator('#entete h1')).toBeVisible();
    const consigne = page.locator('main .consigne').first();
    await expect(consigne).toHaveText(phrase);
    await expect(consigne).toBeVisible();
    const h = await page.locator('#entete').evaluate((e) => e.getBoundingClientRect().height);
    expect(h).toBeLessThanOrEqual(80);
  });
}

/* ---------- Titre sans cadre à l'ouverture ---------- */
for (const url of ['/contextes-liste.html', '/contexte-detail?id=travail', '/mon-profil.html']) {
  test(`${url} : le titre reçoit le focus sans cadre autour`, async ({ page }) => {
    await preparer(page, { carteQuestionAutisteFaite: 'true' });
    await page.goto(url);
    const titre = page.locator('#titre');
    if (url === '/mon-profil.html') await titre.focus();
    await expect(titre).toBeFocused();
    expect(await titre.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('none');
  });
}
test('les vrais boutons gardent leur contour de focus au clavier', async ({ page }) => {
  await preparer(page);
  await page.goto('/contextes-liste.html');
  await page.keyboard.press('Tab');
  const style = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(style).toBe('solid');
});

/* ---------- Retours ---------- */
test('Paramètres → Mes situations → Retour → Sauvegarder → retour du téléphone : la fenêtre se ferme, on reste dans Paramètres', async ({ page }) => {
  await preparer(page);
  await page.goto('/index.html');
  await page.goto('/parametres.html');
  await page.locator('.settings-card[data-page="contextes-liste.html"]').click();
  await surPage(page, 'contextes-liste');
  await page.getByRole('button', { name: 'Retour' }).click();
  await surPage(page, 'parametres');
  await page.locator('#cardExport').click();
  await expect(page.locator('#exportModal')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#exportModal')).toBeHidden();
  await surPage(page, 'parametres');
  // Retour suivant : l'accueil, pas Mes situations
  await page.goBack();
  await surPage(page, 'index');
});

test('Paramètres : Annuler dans la fenêtre de sauvegarde, puis Retour → accueil', async ({ page }) => {
  await preparer(page);
  await page.goto('/index.html');
  await page.goto('/parametres.html');
  await page.locator('#cardExport').click();
  await page.locator('#btnCloseExportModal').click();
  await expect(page.locator('#exportModal')).toBeHidden();
  await surPage(page, 'parametres');
  await page.locator('#btnBack').click();
  await surPage(page, 'index');
});

test('situation → Retour → Mes situations → Retour → Paramètres, sans page en double', async ({ page }) => {
  await preparer(page, { carteQuestionAutisteFaite: 'true' });
  await page.goto('/parametres.html');
  await page.locator('.settings-card[data-page="contextes-liste.html"]').click();
  await surPage(page, 'contextes-liste');
  await page.locator('#liste .sit-lien').nth(1).click();
  await surPage(page, 'contexte-detail');
  await page.getByRole('button', { name: 'Retour' }).click();
  await surPage(page, 'contextes-liste');
  await page.getByRole('button', { name: 'Retour' }).click();
  await surPage(page, 'parametres');
  // Les retours sont revenus en arrière : la page d'avant Paramètres est la page de départ du test.
  await page.goBack();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/robots.txt');
});

test('Mes situations ouverte directement : Retour mène à Paramètres', async ({ page }) => {
  await preparer(page);
  await page.goto('/contextes-liste.html');
  await page.getByRole('button', { name: 'Retour' }).click();
  await surPage(page, 'parametres');
});

test('« Une seule carte » changé dans Mes situations : Paramètres est à jour au retour', async ({ page }) => {
  await preparer(page);
  await page.goto('/parametres.html');
  await page.locator('.settings-card[data-page="contextes-liste.html"]').click();
  await surPage(page, 'contextes-liste');
  await page.getByRole('switch', { name: 'Une seule carte pour toutes les situations' }).click();
  await page.getByRole('button', { name: 'Retour' }).click();
  await surPage(page, 'parametres');
  await expect(page.locator('#cardUneSeule')).toHaveAttribute('aria-checked', 'true');
});

/* ---------- Phrase de la carte ---------- */
const PHRASE_CARTE = "Cette carte, c'est ce que tu montres quand tu ne peux plus parler, quand tu as besoin d'aide, quand tu es en surcharge. Elle dit à la personne ce dont tu as besoin.";
test('phrase de la carte : mot pour mot, à la première ouverture et en haut des réglages, pour toutes les situations', async ({ page }) => {
  await preparer(page);
  await page.goto('/contexte-detail?id=exterieur');
  expect(await page.evaluate(() => NORA_V2.TEXTES['situations.phrase-carte'])).toBe(PHRASE_CARTE);
  await expect(page.locator('#question .phrase-carte')).toHaveText(PHRASE_CARTE);
  await expect(page.locator('#question .phrase-carte')).toBeVisible();
  await expect(page.getByText('Ma carte, c\'est ce que tu montres', { exact: false })).toHaveCount(0);
  for (const id of ['exterieur', 'travail', 'secours', 'maison']) {
    await preparer(page, { carteQuestionAutisteFaite: 'true' });
    await page.goto('/contexte-detail?id=' + id);
    const p = page.locator('#reglages .phrase-carte');
    await expect(p).toBeVisible();
    await expect(p).toHaveText(PHRASE_CARTE);
    await expect(page.locator('#reglages .intro').nth(1)).toHaveText('Chaque situation est déjà réglée. Tu peux changer ce que tu veux ici.');
  }
});

/* ---------- Mes situations : icônes ---------- */
test('Mes situations : Renommer, Dupliquer, Monter, Descendre, Supprimer sont des icônes dessinées avec un nom, 48 px au moins', async ({ page }) => {
  await preparer(page);
  await page.goto('/contextes-liste.html');
  const boutons = page.locator('.sit-actions button');
  expect(await boutons.count()).toBeGreaterThan(10);
  const infos = await boutons.evaluateAll((bs) => bs.map((b) => {
    const r = b.getBoundingClientRect(), svg = b.querySelector('svg');
    return { nom: b.getAttribute('aria-label'), texte: b.textContent.trim(), w: r.width, h: r.height,
      svg: !!svg, cache: svg && svg.getAttribute('aria-hidden'), trait: svg && svg.getAttribute('stroke') };
  }));
  for (const i of infos) {
    expect(i.nom).toMatch(/^(Renommer|Dupliquer|Monter|Descendre|Supprimer) /);
    expect(i.texte).toBe('');
    expect(i.svg).toBe(true);
    expect(i.cache).toBe('true');
    expect(i.trait).toBe('currentColor');
    expect(i.w).toBeGreaterThanOrEqual(48);
    expect(i.h).toBeGreaterThanOrEqual(48);
  }
  for (const nom of ['Renommer Travail', 'Dupliquer Travail', 'Monter Travail', 'Descendre Travail', 'Supprimer Travail']) {
    await expect(page.getByRole('button', { name: nom, exact: true })).toBeVisible();
  }
});

test('Mes situations : la corbeille demande toujours « Tu veux vraiment supprimer ? »', async ({ page }) => {
  await preparer(page);
  await page.goto('/contextes-liste.html');
  await page.getByRole('button', { name: 'Supprimer Maison', exact: true }).click();
  await expect(page.getByText('Tu veux vraiment supprimer « Maison » ?', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.locator('#liste .sit-nom', { hasText: 'Maison' })).toHaveCount(1);
});

/* ---------- Mes situations : interrupteur « Une seule carte » et images ---------- */
test('Mes situations : interrupteur « Une seule carte » en bas, la phrase reste tant qu\'il est coupé', async ({ page }) => {
  await preparer(page);
  await page.goto('/contextes-liste.html');
  const inter = page.getByRole('switch', { name: 'Une seule carte pour toutes les situations' });
  await expect(inter).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#une-seule-carte')).toBeVisible();
  await inter.click();
  await expect(inter).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => localStorage.getItem('uneSeuleCarte'))).toBe('true');
  await expect(page.locator('#une-seule-carte')).toBeHidden();
  await inter.click();
  expect(await page.evaluate(() => localStorage.getItem('uneSeuleCarte'))).toBe('false');
});

test('Mes situations : « Sans image » cache les emojis ; lien vers Mon profil pour ce réglage', async ({ page }) => {
  await preparer(page, { profilPictos: 'sans' });
  await page.goto('/contextes-liste.html');
  await expect(page.locator('.sit-emoji').first()).toBeHidden();
  await expect(page.getByRole('link', { name: 'Images dans les listes : régler dans Mon profil ›' })).toHaveAttribute('href', 'mon-profil.html');
  await preparer(page);
  await page.goto('/contextes-liste.html');
  await expect(page.locator('.sit-emoji').first()).toBeVisible();
});

/* ---------- Petits écrans, texte agrandi : rien ne déborde ---------- */
for (const [w, h] of [[375, 667], [360, 640]]) {
  for (const taille of ['100%', '130%']) {
    test(`pages touchées : aucun débordement à ${w}×${h}, texte à ${taille}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      for (const url of ['/contextes-liste.html', '/contexte-detail?id=travail', ...Object.keys(PHRASES).map((p) => '/' + p)]) {
        await preparer(page, { carteQuestionAutisteFaite: 'true' });
        await page.goto(url);
        await page.addStyleTag({ content: `html { font-size: ${taille} !important; }` });
        const m = await page.evaluate(() => ({
          large: document.documentElement.scrollWidth,
          hors: Array.from(document.querySelectorAll('main *, #entete *')).filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1);
          }).map((e) => e.className || e.tagName)
        }));
        expect(m.large, url).toBeLessThanOrEqual(w);
        expect(m.hors, url).toEqual([]);
      }
    });
  }
}

/* ---------- Groupe 4 : enregistrement de la crise, accord de Mon profil ---------- */
const CRISE_JOURNAL = {
  horodatage: '2026-12-19T10:00:00.000Z', profil: 'exterieur',
  besoins: [{ id: 'etre-seule', label: 'Être seule' }],
  etats: [{ id: 'fatigue', label: 'Fatiguée' }, { label: 'Fatigué(e)', value: 'fatigue' }],
  capacites: { impossible: ['Être touchée'], difficile: [], possible: [], incertain: ['Lire'] },
};
async function ouvrirModification(page, accord) {
  await preparer(page, { profilActuel: 'exterieur', profilAccord: accord, journalCrises: [CRISE_JOURNAL] });
  await page.goto('/enregistrement-crise?mode=edition&id=0&retour=journal');   // sans .html : le serveur de test perd la fin de l'adresse
  await expect(page.locator('#sectionEtat')).toBeVisible();
}

for (const [accord, mots] of [['feminin', ['Être seule', 'Fatiguée', 'Être touchée']], ['masculin', ['Être seul', 'Fatigué', 'Être touché']], ['neutre', ['Être seul(e)', 'Fatigué(e)', 'Être touché(e)']]]) {
  test(`Modifier une crise : les fenêtres suivent l'accord de Mon profil (${accord})`, async ({ page }) => {
    await ouvrirModification(page, accord);
    const r = await page.evaluate(() => {
      openBesModal(); const b = Array.from(document.querySelectorAll('#besContent .sel-text')).map((e) => e.textContent); validateBes();
      openEtatsModal(); const e = Array.from(document.querySelectorAll('#etatsContent .sel-text')).map((x) => x.textContent); validateEtats();
      openCapsModal(); const c = Array.from(document.querySelectorAll('#capsContent .cap-text')).map((x) => x.textContent); validateCaps();
      return { b, e, c, formBes, formEtats, formCaps };
    });
    expect(r.b).toContain(mots[0]);
    expect(r.e).toContain(mots[1]);
    expect(r.c).toContain(mots[2]);
    // Lot B (24/12) : la fenêtre s'accorde, mais valider sans rien changer garde les textes enregistrés.
    expect(r.formBes.map((x) => x.label)).toEqual(['Être seule']);
    expect(r.formEtats.map((x) => x.label)).toEqual(['Fatiguée', 'Fatigué(e)']);
    expect(r.formCaps.impossible).toEqual(['Être touchée']);
    expect(r.formCaps.incertain).toEqual(['Lire']);
  });
}

test('Modifier une crise : « Peut-être » dans les capacités, avec la forme ; aucune ligne sans accord en profil féminin', async ({ page }) => {
  await ouvrirModification(page, 'feminin');
  await page.evaluate(() => openCapsModal());
  const ligne = page.locator('#capsContent .cap-item', { hasText: 'Lire' });
  await expect(ligne.locator('.cap-status')).toHaveText('? Peut-être');
  await expect(page.locator('#capsContent .cap-hint')).toContainText('peut-être');
  await page.locator('#capsContent .cap-item', { hasText: 'Parler' }).click();
  await expect(page.locator('#capsContent .cap-item', { hasText: 'Parler' }).locator('.cap-status')).toHaveText('✕ Impossible');
  const textes = await page.locator('#capsContent .cap-text').allTextContents();
  expect(textes.filter((t) => /\(e\)/.test(t))).toEqual([]);
  await page.evaluate(() => validateCaps());
  await expect(page.locator('#capsPreview')).toContainText('Peut-être\u00a0: Lire');
});
