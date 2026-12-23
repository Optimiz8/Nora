import { test, expect } from '@playwright/test';

// Lot 7 de la V2 : première prise en main (tutoriel.html) et Mon profil (mon-profil.html).
// Lancement : npx playwright test tests/v2-profil.spec.js

const PM = '/tutoriel.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule)
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
const stocke = (page, cle) => page.evaluate((c) => localStorage.getItem(c), cle);
const passer = (page) => page.getByRole('button', { name: "Passer et aller à l'accueil" });
const continuer = (page) => page.getByRole('button', { name: 'Continuer ›' });

test('mémoire vide : l\'accueil envoie vers une prise en main, et la V2 s\'ouvre sur l\'écran 1', async ({ page }) => {
  await preparer(page);
  await page.goto('/index.html');
  await expect(page).not.toHaveURL(/index\.html$/);
  await page.goto(PM);
  await expect(page.locator('#ecran-1')).toBeVisible();
  await expect(page.locator('#ecran-2')).toBeHidden();
  await expect(page.locator('#etape')).toHaveText('1 / 3');
  await expect(page.getByRole('heading', { level: 1, name: 'Quel est ton prénom ?' })).toBeVisible();
  await expect(page.getByText('Restaurer une sauvegarde')).toHaveCount(0);
});

for (const n of [1, 2, 3]) {
  test(`« Passer » sur l'écran ${n} : onboardingSkipped, accord sans accord, rien de l'écran en cours gardé`, async ({ page }) => {
    await preparer(page);
    await page.goto(PM);
    if (n >= 2) { await page.getByRole('textbox', { name: 'Prénom' }).fill('Alice'); await continuer(page).click(); }
    if (n >= 2) await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
    if (n >= 3) { await continuer(page).click(); }
    await passer(page).click();
    await page.waitForURL((u) => !u.pathname.includes('prise-en-main'));
    expect(await stocke(page, 'onboardingSkipped')).toBe('true');
    expect(await stocke(page, 'onboardingDone')).toBeNull();
    // L'écran 2 est gardé par « Continuer » ; sur l'écran 2 lui-même, « Passer » ne garde pas l'accord.
    expect(await stocke(page, 'profilAccord')).toBe(n === 3 ? 'feminin' : null);
    expect(await stocke(page, 'profilAccordDemande')).toBe(n === 3 ? 'true' : null);
    expect(await stocke(page, 'userPrenom')).toBe(n >= 2 ? 'Alice' : null);
  });
}

test('fin normale : tout est gardé, onboardingDone, plus de onboardingSkipped', async ({ page }) => {
  await preparer(page, { onboardingSkipped: 'true' });
  await page.goto(PM);
  await page.getByRole('textbox', { name: 'Prénom' }).fill('  Alice  ');
  await page.getByRole('textbox', { name: 'Nom de famille' }).fill('Dupont');
  await continuer(page).click();
  await expect(page.locator('#titre-2')).toBeFocused();
  await page.getByRole('radio', { name: 'Masculin', exact: true }).click();
  await continuer(page).click();
  await expect(page.getByRole('radio', { name: /Avec emojis/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: /Sans image/ }).click();
  await expect(page.locator('#adapt')).toBeHidden();
  await page.getByRole('radio', { name: 'Oui', exact: true }).click();
  await expect(page.locator('#adapt')).toBeVisible();
  await expect(page.locator('#adapt [aria-pressed="true"], #adapt [aria-checked="true"]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Je ne parle pas' }).click();
  await expect(page.getByRole('button', { name: 'Urgence : le SMS en premier' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#annonce')).toContainText('cochée aussi');
  await page.getByRole('button', { name: 'Valider et commencer', exact: true }).click();
  await page.waitForURL((u) => !u.pathname.includes('prise-en-main'));
  expect(await stocke(page, 'userPrenom')).toBe('Alice');
  expect(await stocke(page, 'userNom')).toBe('Dupont');
  expect(await stocke(page, 'profilAccord')).toBe('masculin');
  expect(await stocke(page, 'profilAccordDemande')).toBe('true');
  expect(await stocke(page, 'profilPictos')).toBe('sans');
  expect(JSON.parse(await stocke(page, 'profilAdaptations'))).toEqual({ actif: true, vue: false, audition: false, urgenceSms: true, parole: 'non' });
  expect(await stocke(page, 'onboardingDone')).toBe('true');
  expect(await stocke(page, 'onboardingSkipped')).toBeNull();
});

for (const [w, h] of [[375, 667], [360, 640]]) {
  test(`écran 1 sans défilement à 130 % (${w}×${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await preparer(page);
    await page.goto(PM);
    await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
    const d = await page.evaluate(() => ({ s: document.documentElement.scrollHeight, c: window.innerHeight, l: document.documentElement.scrollWidth }));
    expect(d.s, 'hauteur de la page').toBeLessThanOrEqual(d.c);
    expect(d.l).toBeLessThanOrEqual(w);
    await expect(continuer(page)).toBeInViewport({ ratio: 1 });
  });
}

test('écran 2 : sélecteur de l\'accord sur une ligne, au clavier, exemple dessous', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  await continuer(page).click();
  const groupe = page.getByRole('radiogroup', { name: "Comment veux-tu que j'écrive les mots qui parlent de toi ?" });
  await expect(groupe.getByRole('radio')).toHaveCount(3);
  await expect(groupe.locator('[aria-checked="true"]')).toHaveCount(0);
  await expect(groupe.locator('[tabindex="0"]')).toHaveCount(1);
  const tops = await groupe.getByRole('radio').evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)));
  expect(new Set(tops).size, 'les trois cases sur une ligne').toBe(1);
  await expect(page.locator('#accord-ex')).toHaveText('');
  await groupe.getByRole('radio').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Masculin' })).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Masculin' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#accord-ex')).toHaveText('Ex : je suis fatigué');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Sans accord' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#accord-ex')).toHaveText('Ex : je suis fatigué(e)');
  expect(await page.locator('#accord-ex').evaluate((e) => getComputedStyle(e).fontStyle)).toBe('italic');
  await expect(groupe.locator('[aria-checked="true"]')).toHaveCount(1);
});

test('écran 2 : l\'accord est obligatoire, « Continuer » sans choix reste sur l\'écran et le dit', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  await continuer(page).click();
  await continuer(page).click();
  await expect(page.locator('#ecran-2')).toBeVisible();
  await expect(page.locator('#accord-msg')).toHaveText('Choisis une réponse pour continuer. Tu pourras la changer plus tard.');
  expect(await stocke(page, 'profilAccord')).toBeNull();
  await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
  await expect(page.locator('#accord-msg')).toHaveText('');
  await continuer(page).click();
  await expect(page.locator('#ecran-3')).toBeVisible();
  expect(await stocke(page, 'profilAccord')).toBe('feminin');
});

test('écran 2 : rien de coché d\'avance si l\'accord n\'a jamais été choisi, même après Mon profil', async ({ page }) => {
  await preparer(page, { profilAccordDemande: 'true', onboardingDone: 'true' });
  await page.goto(PM);
  await continuer(page).click();
  await expect(page.locator('#radios-accord [aria-checked="true"]')).toHaveCount(0);
});

test('écran 2 : un accord déjà choisi est coché en arrivant', async ({ page }) => {
  await preparer(page, { profilAccord: 'masculin', onboardingDone: 'true' });
  await page.goto(PM);
  await continuer(page).click();
  await expect(page.getByRole('radio', { name: 'Masculin' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#accord-ex')).toHaveText('Ex : je suis fatigué');
});

test('Bonjour, explications des illustrations et des adaptations, dernier bouton', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  await expect(page.locator('#ecran-1 .pm-intro')).toHaveText("Bonjour. Je m'appelle Nora. Je suis là pour t'aider, en cas de surcharge ou de crise, à chercher de l'aide et à t'apaiser.");
  await continuer(page).click();
  await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
  await continuer(page).click();
  await expect(page.getByRole('heading', { level: 1, name: "Souhaites-tu des illustrations dans l'application ?" })).toBeVisible();
  await expect(page.locator('#pictos-aide')).toContainText('trop d\'images peut surcharger');
  await expect(page.locator('#pictos-aide')).toContainText('plus tard, dans Mon profil');
  await expect(page.locator('#adapt-aide')).toContainText('Nora peut s\'adapter');
  await expect(page.locator('#adapt-aide')).toContainText('envoyer un SMS');
  await expect(page.getByRole('button', { name: 'Valider et commencer', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: "Aller à l'accueil", exact: true })).toHaveCount(0);
});

test('illustrations : un seul exemple « Ex : », l\'emoji suit le choix ; plus de « Réduire le bruit »', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  await continuer(page).click();
  await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
  await continuer(page).click();
  const ap = page.locator('#pictos-apercu .pv2-apercu');
  await expect(ap).toHaveCount(1);
  await expect(ap).toHaveAttribute('aria-hidden', 'true');
  await expect(ap).toContainText('Ex :');
  await expect(ap).toContainText('Casque / écouteurs');
  await expect(ap).toContainText('Manger');
  await expect(page.getByText('Réduire le bruit')).toHaveCount(0);
  await expect(ap.locator('.nora-choix-emoji').first()).toBeVisible();
  await page.getByRole('radio', { name: 'Sans image' }).click();
  await expect(ap.locator('.nora-choix-emoji').first()).toBeHidden();
  await page.getByRole('radio', { name: 'Avec emojis' }).click();
  await expect(ap.locator('.nora-choix-emoji').first()).toBeVisible();
});

test('« Retour » revient à l\'écran d\'avant sans rien perdre ; absent à l\'écran 1', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  const retour = page.getByRole('button', { name: '‹ Retour' });
  await expect(retour).toBeHidden();
  await page.getByRole('textbox', { name: 'Prénom' }).fill('Alice');
  await continuer(page).click();
  await page.getByRole('radio', { name: 'Sans accord' }).click();
  await continuer(page).click();
  await page.getByRole('radio', { name: 'Sans image' }).click();
  await retour.click();
  await expect(page.locator('#ecran-2')).toBeVisible();
  await expect(page.locator('#etape')).toHaveText('2 / 3');
  await expect(page.locator('#titre-2')).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Sans accord' })).toHaveAttribute('aria-checked', 'true');
  await retour.click();
  await expect(page.getByRole('textbox', { name: 'Prénom' })).toHaveValue('Alice');
  await expect(retour).toBeHidden();
  await continuer(page).click();
  await continuer(page).click();
  await expect(page.getByRole('radio', { name: 'Sans image' })).toHaveAttribute('aria-checked', 'true');
});

for (const [w, h] of [[375, 667], [360, 640]]) {
  test(`pied de page fixe : Continuer et Retour toujours visibles, liste ouverte, à 130 % (${w}×${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await preparer(page);
    await page.goto(PM);
    await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
    await continuer(page).click();
    await page.getByRole('radio', { name: 'Sans accord' }).click();
    await expect(continuer(page)).toBeInViewport({ ratio: 1 });
    // Aucun mot coupé au milieu dans le sélecteur (« Masculi / n »).
    const lignes = await page.locator('#radios-accord [role="radio"]').evaluateAll((bs) => bs.map((b) => {
      const r = document.createRange(); r.selectNodeContents(b);
      const mots = b.textContent.split(' ').length;
      return new Set(Array.from(r.getClientRects()).map((x) => Math.round(x.top))).size <= mots;
    }));
    expect(lignes).toEqual([true, true, true]);
    await continuer(page).click();
    await page.getByRole('radio', { name: 'Oui', exact: true }).click();
    const valider = page.getByRole('button', { name: 'Valider et commencer', exact: true });
    await expect(valider).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: '‹ Retour' })).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(valider).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
  });
}

test('logo : même cadre, recadré sur le mot, image d\'origine', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  const logo = page.locator('.pm-logo');
  await expect(logo).toHaveAttribute('src', 'assets/images/logo.png');
  const st = await logo.evaluate((e) => ({ h: e.getBoundingClientRect().height, fit: getComputedStyle(e).objectFit, ok: e.complete && e.naturalWidth > 0 }));
  expect(st.h).toBeLessThanOrEqual(33);
  expect(st.fit).toBe('cover');
  expect(st.ok).toBe(true);
});

test.describe('glissement du doigt', () => {
  test.use({ hasTouch: true });
  async function glisser(page, dx) {
    await page.evaluate((dx) => {
      const cible = document.querySelector('.pm-ecran:not([hidden]) h1');
      const t = (x) => new Touch({ identifier: 1, target: cible, clientX: x, clientY: 300 });
      cible.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(200)], changedTouches: [t(200)] }));
      cible.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(200 + dx)] }));
    }, dx);
  }
  test('vers la gauche = Continuer (accord toujours obligatoire), vers la droite = Retour', async ({ page }) => {
    await preparer(page);
    await page.goto(PM);
    await glisser(page, 120);
    await expect(page.locator('#ecran-1')).toBeVisible();
    await glisser(page, -120);
    await expect(page.locator('#ecran-2')).toBeVisible();
    await glisser(page, -120);
    await expect(page.locator('#ecran-2')).toBeVisible();
    await expect(page.locator('#accord-msg')).not.toHaveText('');
    await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
    await glisser(page, -120);
    await expect(page.locator('#ecran-3')).toBeVisible();
    await glisser(page, 30);
    await expect(page.locator('#ecran-3')).toBeVisible();
    await glisser(page, 120);
    await expect(page.locator('#ecran-2')).toBeVisible();
    await expect(continuer(page)).toBeVisible();
  });
});

test('prénom avec <img onerror> : affiché comme du texte dans le champ, jamais exécuté', async ({ page }) => {
  await preparer(page, { userPrenom: IMG, onboardingSkipped: 'true' });
  await page.goto(PM);
  await expect(page.getByRole('textbox', { name: 'Prénom' })).toHaveValue(IMG);
  expect(await page.locator('main img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
});

/* ---------- Mon profil ---------- */
const MP = '/mon-profil.html';

test('Mon profil : titres, sélecteur de l\'accord, plus de note « Je ne te le redemanderai pas »', async ({ page }) => {
  await preparer(page, { onboardingDone: 'true' });
  await page.goto(MP);
  await expect(page.getByRole('heading', { level: 2, name: 'Mon identité' })).toBeVisible();
  await expect(page.getByText('Mon nom', { exact: true })).toHaveCount(0);
  await expect(page.getByText("Ma façon d'écrire")).toHaveCount(0);
  await expect(page.getByText('Je ne te le redemanderai pas')).toHaveCount(0);
  await expect(page.locator('#radios-accord [aria-checked="true"]')).toHaveCount(0);
  await expect(page.locator('#pictos-aide')).toContainText('surcharger');
  await expect(page.locator('#adapt-aide')).toContainText('Nora peut s\'adapter');
  expect(await stocke(page, 'profilAccordDemande')).toBeNull();
});

test('points roses : accueil, Paramètres, Mon profil ; chacun part dès qu\'on touche un choix', async ({ page }) => {
  await preparer(page, { onboardingDone: 'true', profilAccordDemande: 'true' });
  await page.goto('/index.html');
  // Depuis le groupe 6, Paramètres est dans le Menu : le point est sur « Menu » et sur Paramètres dans le Menu.
  const param = page.locator('#btn-menu');
  await expect(param.locator('.nora-point-nouveau')).toBeVisible();
  await expect(param).toHaveAccessibleName(/^Menu/);
  await expect(param).toHaveAccessibleDescription('Nouveau : des questions à compléter dans Mon profil.');
  await expect(page.locator('#menu-parametres .nora-point-nouveau')).toHaveCount(1);
  await page.goto('/parametres.html');
  await expect(page.locator('#label-mon-profil .nora-point-nouveau')).toBeVisible();
  await expect(page.locator('#label-mon-profil')).toContainText('(nouveau)');
  await page.goto(MP);
  for (const id of ['#t-accord', '#t-pictos', '#t-adapt']) await expect(page.locator(id + ' .nora-point-nouveau')).toHaveCount(1);
  await expect(page.locator('#t-identite, #t-nom').locator('.nora-point-nouveau')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
  await expect(page.locator('#t-accord .nora-point-nouveau')).toHaveCount(0);
  await expect(page.locator('#accord-ex')).toHaveText('Ex : je suis fatiguée');
  // Toucher le choix déjà coché compte comme une réponse.
  await page.getByRole('radio', { name: 'Avec emojis' }).click();
  await expect(page.locator('#t-pictos .nora-point-nouveau')).toHaveCount(0);
  expect(await stocke(page, 'profilPictos')).toBe('couleur');
  await page.goto('/index.html');
  await expect(param.locator('.nora-point-nouveau')).toHaveCount(1);
  await page.goto(MP);
  await page.getByRole('radio', { name: 'Non', exact: true }).click();
  await expect(page.locator('#t-adapt .nora-point-nouveau')).toHaveCount(0);
  await page.goto('/index.html');
  await expect(param.locator('.nora-point-nouveau')).toHaveCount(0);
  await expect(param).not.toHaveAttribute('aria-describedby', /.+/);
  await page.goto('/parametres.html');
  await expect(page.locator('#label-mon-profil .nora-point-nouveau')).toHaveCount(0);
});

test('points roses : aucun après une prise en main finie', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  await continuer(page).click();
  await page.getByRole('radio', { name: 'Masculin', exact: true }).click();
  await continuer(page).click();
  await page.getByRole('button', { name: 'Valider et commencer', exact: true }).click();
  await page.waitForURL((u) => !u.pathname.includes('tutoriel'));
  await expect(page.locator('.entete')).toBeVisible();
  await expect(page.locator('.nora-point-nouveau')).toHaveCount(0);
  await page.goto(MP);
  await expect(page.locator('.nora-point-nouveau')).toHaveCount(0);
});

test('Mon profil : changer l\'accord le garde et propose de relire ses textes', async ({ page }) => {
  await preparer(page, { profilAccord: 'feminin', profilAccordDemande: 'true' });
  await page.goto(MP);
  await expect(page.locator('#relire')).toBeHidden();
  await page.getByRole('radio', { name: /Sans accord/ }).click();
  expect(await stocke(page, 'profilAccord')).toBe('neutre');
  await expect(page.locator('#relire')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Relire mes situations ›' })).toHaveAttribute('href', 'contextes-liste.html');
  await page.getByRole('radio', { name: 'Féminin', exact: true }).click();
  await expect(page.locator('#relire')).toBeHidden();
});

test('Mon profil : prénom, nom et date de naissance gardés ; date impossible refusée ; vide = enlevée', async ({ page }) => {
  await preparer(page, { profilAccordDemande: 'true' });
  await page.goto(MP);
  await page.getByRole('textbox', { name: 'Prénom' }).fill('Alice');
  await page.getByRole('textbox', { name: 'Nom de famille' }).fill('Dupont');
  await page.getByRole('textbox', { name: 'Prénom' }).focus();
  await page.locator('#naissance').fill('1990-05-14');
  await page.locator('#naissance').blur();
  expect(await stocke(page, 'userPrenom')).toBe('Alice');
  expect(await stocke(page, 'userNom')).toBe('Dupont');
  expect(await stocke(page, 'userNaissance')).toBe('1990-05-14');
  await expect(page.locator('label[for="naissance"]')).toHaveText('Date de naissance :');
  await page.locator('#naissance').fill('2999-01-01');
  await page.locator('#naissance').blur();
  expect(await stocke(page, 'userNaissance')).toBe('1990-05-14');
  await expect(page.locator('#statut-nom')).toContainText('Rien n\'a changé');
  await page.locator('#naissance').fill('');
  await page.locator('#naissance').blur();
  expect(await stocke(page, 'userNaissance')).toBeNull();
});

test('Mon profil : images et adaptations gardées tout de suite ; « Non » garde les cases', async ({ page }) => {
  await preparer(page, { profilAccordDemande: 'true' });
  await page.goto(MP);
  await page.getByRole('radio', { name: /Sans image/ }).click();
  expect(await stocke(page, 'profilPictos')).toBe('sans');
  await page.getByRole('radio', { name: 'Oui', exact: true }).click();
  await page.getByRole('button', { name: 'J\'entends mal ou pas du tout' }).click();
  await expect(page.getByRole('button', { name: 'Urgence : le SMS en premier' })).toHaveAttribute('aria-pressed', 'true');
  expect(JSON.parse(await stocke(page, 'profilAdaptations'))).toEqual({ actif: true, vue: false, audition: true, urgenceSms: true });
  await page.getByRole('radio', { name: 'Non', exact: true }).click();
  await expect(page.locator('#adapt')).toBeHidden();
  expect(JSON.parse(await stocke(page, 'profilAdaptations'))).toEqual({ actif: false, vue: false, audition: true, urgenceSms: true });
});

test('Mon profil : un prénom <img onerror> reste du texte, jamais exécuté', async ({ page }) => {
  await preparer(page, { userPrenom: IMG, userNom: IMG, profilAccordDemande: 'true' });
  await page.goto(MP);
  await expect(page.getByRole('textbox', { name: 'Prénom' })).toHaveValue(IMG);
  expect(await page.locator('main img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
});

test('import : date de naissance, accord, images et adaptations invalides mis de côté, le reste restauré', async ({ page }) => {
  await preparer(page);
  await page.goto(MP);
  const r = await page.evaluate(() => {
    const f = { app: 'nora', formatVersion: 2, stockage: { userPrenom: 'Bob', userNaissance: '1990-02-31', profilAccord: 'feminine', profilPictos: 'trait', profilAdaptations: '{"vue":"oui"}' } };
    const res = NoraStore.importBackup(f);
    return { ok: res.ok, refusees: res.refusees.slice().sort(), prenom: localStorage.getItem('userPrenom'), date: localStorage.getItem('userNaissance') };
  });
  expect(r.ok).toBe(true);
  expect(r.refusees).toEqual(['profilAccord', 'profilAdaptations', 'profilPictos', 'userNaissance']);
  expect(r.prenom).toBe('Bob');
  expect(r.date).toBeNull();
});

