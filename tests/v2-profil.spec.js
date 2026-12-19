import { test, expect } from '@playwright/test';

// Lot 7 de la V2 : première prise en main (prise-en-main-v2.html) et Mon profil (mon-profil-v2.html).
// Lancement : npx playwright test tests/v2-profil.spec.js

const PM = '/prise-en-main-v2.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear();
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
    if (n >= 3) { await continuer(page).click(); }
    if (n === 2) await page.getByRole('radio', { name: /Au féminin/ }).click();
    await passer(page).click();
    await page.waitForURL((u) => !u.pathname.includes('prise-en-main'));
    expect(await stocke(page, 'onboardingSkipped')).toBe('true');
    expect(await stocke(page, 'onboardingDone')).toBeNull();
    expect(await stocke(page, 'profilAccord')).toBeNull();
    expect(await stocke(page, 'profilAccordDemande')).toBeNull();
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
  await page.getByRole('radio', { name: /Au masculin/ }).click();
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
  await page.getByRole('button', { name: "Aller à l'accueil", exact: true }).click();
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

test('écran 2 : radiogroup de l\'accord au clavier, exemple en italique non gras', async ({ page }) => {
  await preparer(page);
  await page.goto(PM);
  await continuer(page).click();
  const groupe = page.getByRole('radiogroup', { name: 'Comment veux-tu que je m\'adresse à toi ?' });
  await expect(groupe.getByRole('radio')).toHaveCount(3);
  await expect(groupe.locator('[tabindex="0"]')).toHaveCount(1);
  const ex = groupe.locator('.pv2-exemple').first();
  await expect(ex).toHaveText('(ex : je suis fatiguée)');
  expect(await ex.evaluate((e) => [getComputedStyle(e).fontStyle, getComputedStyle(e).fontWeight])).toEqual(['italic', '400']);
  await groupe.getByRole('radio').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: /Au masculin/ })).toBeFocused();
  await expect(page.getByRole('radio', { name: /Au masculin/ })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('radio', { name: /Sans accord/ })).toHaveAttribute('aria-checked', 'true');
  await expect(groupe.locator('[aria-checked="true"]')).toHaveCount(1);
});

test('prénom avec <img onerror> : affiché comme du texte dans le champ, jamais exécuté', async ({ page }) => {
  await preparer(page, { userPrenom: IMG, onboardingSkipped: 'true' });
  await page.goto(PM);
  await expect(page.getByRole('textbox', { name: 'Prénom' })).toHaveValue(IMG);
  expect(await page.locator('main img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
});

/* ---------- Mon profil ---------- */
const MP = '/mon-profil-v2.html';

test('Mon profil : l\'accord est redemandé une seule fois, à la première ouverture', async ({ page }) => {
  await preparer(page, { onboardingSkipped: 'true' });
  await page.goto(MP);
  await expect(page.locator('#note-accord')).toBeVisible();
  await expect(page.locator('#radios-accord [aria-checked="true"]')).toHaveCount(0);
  expect(await stocke(page, 'profilAccordDemande')).toBe('true');
  await page.reload();
  await expect(page.locator('#note-accord')).toBeHidden();
});

test('Mon profil : la note n\'apparaît pas si l\'accord a déjà été choisi', async ({ page }) => {
  await preparer(page, { profilAccord: 'feminin', profilAccordDemande: 'true' });
  await page.goto(MP);
  await expect(page.locator('#note-accord')).toBeHidden();
  await expect(page.getByRole('radio', { name: /Au féminin/ })).toHaveAttribute('aria-checked', 'true');
});

test('Mon profil : changer l\'accord le garde et propose de relire ses textes', async ({ page }) => {
  await preparer(page, { profilAccord: 'feminin', profilAccordDemande: 'true' });
  await page.goto(MP);
  await expect(page.locator('#relire')).toBeHidden();
  await page.getByRole('radio', { name: /Sans accord/ }).click();
  expect(await stocke(page, 'profilAccord')).toBe('neutre');
  await expect(page.locator('#relire')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Relire mes situations ›' })).toHaveAttribute('href', 'contextes-liste.html');
  await page.getByRole('radio', { name: /Au féminin/ }).click();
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

test('la V2 est construite à côté : aucune page actuelle ne pointe vers les pages du lot 7', async () => {
  const fs = await import('node:fs');
  const fichiers = fs.readdirSync('.').filter((f) => /\.(html|js|webmanifest)$/.test(f) && !['prise-en-main-v2.html', 'mon-profil-v2.html', 'contexte-detail-v2.html', 'index-v2.html', 'comment-m-aider.html', 'sw.js'].includes(f));
  const trouves = fichiers.filter((f) => /prise-en-main-v2|mon-profil-v2|nora-profil-v2/.test(fs.readFileSync(f, 'utf8')));
  expect(trouves).toEqual([]);
});
