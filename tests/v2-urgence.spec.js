import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 11 de la V2 : l'écran « Urgence » (urgence.html).
// Lancement : npx playwright test tests/v2-urgence.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/urgence.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const LEA = { id: 1, nom: 'Léa', lien: 'Sœur', telephone: '06 12 34 56 78', remarque: '' };
const PAUL = { id: 2, nom: 'Paul', lien: 'Ami', telephone: '+33 7 98 76 54 32', remarque: '' };

async function ouvrir(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule) sessionStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
  await page.goto(URL);
  await expect(page.locator('#appels a').first()).toBeVisible();
}
// Ordre des lignes d'appel : les data-appel, dans l'ordre de la page.
const ordre = (page) => page.locator('#appels [data-appel]').evaluateAll((l) => l.map((e) => e.getAttribute('data-appel')));
const liens = (page) => page.locator('a[href^="tel:"], a[href^="sms:"]').evaluateAll((l) => l.map((e) => e.getAttribute('href')));

test('profil neutre : 18, 15, 17, 112, 114, puis mon contact ; le 3114 à part ; deux parties dans l\'ordre', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA] });
  expect(await ordre(page)).toEqual(['18', '15', '17', '112', '114', 'sms-contact', 'tel-contact']);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.locator('h2').allTextContents()).toEqual(['Appeler', 'Pour les secours']);
  await expect(page.locator('#a-part a')).toHaveAttribute('href', 'tel:3114');
  // le 3114 est après la liste des appels
  const [liste, trois] = await Promise.all([page.locator('#appels').boundingBox(), page.locator('#a-part a').boundingBox()]);
  expect(trois.y).toBeGreaterThan(liste.y + liste.height);
  await expect(page.getByText('Nora est une aide, pas un soin.')).toBeVisible();
});

test('« Quand appeler le 15 ? » est replié, juste sous le 15 ; « C\'est quoi, le 3114 ? » est replié', async ({ page }) => {
  await ouvrir(page);
  const apres15 = await page.locator('#appels > li').evaluateAll((l) => {
    const i = l.findIndex((li) => li.querySelector('[data-appel="15"]'));
    return l[i + 1].querySelector('summary').textContent;
  });
  expect(apres15).toBe('Quand appeler le 15 ?');
  const d = page.locator('details[data-replie="quand-15"]');
  await expect(d).not.toHaveAttribute('open', '');
  await expect(d.locator('p')).toBeHidden();
  await d.locator('summary').click();
  await expect(d.locator('p')).toContainText('Un problème au cœur peut ressembler à de l\'angoisse');
  const t = page.locator('details[data-replie="3114"]');
  await expect(t).not.toHaveAttribute('open', '');
  await t.locator('summary').click();
  await expect(t.locator('p').first()).toContainText('numéro national de prévention du suicide');
  await expect(t).not.toContainText('Léa');
});

const ADAPT_BASE = { actif: true, vue: false, audition: false, urgenceSms: false };
const CAS_SMS = {
  'je parle peu': { ...ADAPT_BASE, parole: 'peu' },
  'je ne parle pas (case cochée d\'office)': { ...ADAPT_BASE, parole: 'non', urgenceSms: true },
  'j\'entends mal (case cochée d\'office)': { ...ADAPT_BASE, audition: true, urgenceSms: true },
  'case « le SMS en premier » seule': { ...ADAPT_BASE, parole: 'parle', urgenceSms: true },
  'profil plus ancien, sans la case : je ne parle pas': { actif: true, parole: 'non' },
};
for (const [nom, adapt] of Object.entries(CAS_SMS)) {
  test(`SMS en premier — ${nom} : 114, mon contact (SMS puis appeler), puis 18, 15, 17, 112`, async ({ page }) => {
    await ouvrir(page, { contactsUrgence: [LEA], profilAdaptations: adapt });
    expect(await ordre(page)).toEqual(['114', 'sms-contact', 'tel-contact', '18', '15', '17', '112']);
    await expect(page.locator('.note-3114')).toContainText('Par téléphone seulement');
  });
}

const CAS_NORMAL = {
  'adaptations à « Non » (les cases restent en mémoire)': { ...ADAPT_BASE, actif: false, parole: 'non', urgenceSms: true },
  'je parle, j\'entends': { ...ADAPT_BASE, parole: 'parle' },
  'je ne parle pas mais la case est décochée': { ...ADAPT_BASE, parole: 'non', urgenceSms: false },
  'rien de réglé': null,
};
for (const [nom, adapt] of Object.entries(CAS_NORMAL)) {
  test(`ordre normal — ${nom}`, async ({ page }) => {
    await ouvrir(page, { contactsUrgence: [LEA], ...(adapt ? { profilAdaptations: adapt } : {}) });
    expect(await ordre(page)).toEqual(['18', '15', '17', '112', '114', 'sms-contact', 'tel-contact']);
    await expect(page.locator('.note-3114')).toHaveCount(0);
  });
}

test('sans contact : pas de boutons de contact ; la phrase du 3114 sur le contact n\'apparaît pas ; « Non renseigné »', async ({ page }) => {
  await ouvrir(page);
  expect(await ordre(page)).toEqual(['18', '15', '17', '112', '114']);
  await page.locator('details[data-replie="3114"] summary').click();
  await expect(page.locator('details[data-replie="3114"]')).not.toContainText('envoyer un message');
  await expect(page.locator('details[data-replie="3114"]')).toContainText('Si le danger est immédiat : le 15.');
  await expect(page.locator('#bloc-secours dt', { hasText: 'Contact' }).locator('xpath=following-sibling::dd[1]')).toHaveText('Non renseigné');
});

test('tel: et sms: seulement avec des chiffres : un numéro « javascript:… » ou avec des lettres ne donne aucun lien', async ({ page }) => {
  const mauvais = ['javascript:alert(1)', '06 12 34 56 7a', 'tel:0612345678', '06 12 34 56 78;rm', '0612345678 ext. 4', '06 12 34 56 78\nxx', '+33(0)6 12 34 56 78', '06 12 + 34', '++33612345678', '<script>', '12'];
  for (const tel of mauvais) {
    await ouvrir(page, { contactsUrgence: [{ id: 1, nom: 'Léa', telephone: tel }] });
    expect(await liens(page), `numéro « ${tel} »`).toEqual(['tel:18', 'tel:15', 'tel:17', 'tel:112', 'sms:114', 'tel:3114']);
    expect(await ordre(page)).toContain('contact-sans-lien');
    // le numéro s'affiche en texte
    await expect(page.locator('[data-appel="contact-sans-lien"]')).toContainText(tel.replace(/\s+/g, ' ').trim().slice(0, 8));
    expect(await page.locator('a[href^="javascript"]').count()).toBe(0);
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  }
});

test('un numéro de contact correct : liens tel: et sms: fabriqués avec des chiffres seulement (espaces, points et tirets retirés, + gardé au début)', async ({ page }) => {
  const bons = [['06 12 34 56 78', '0612345678'], ['06.12.34.56.78', '0612345678'], ['06-12-34-56-78', '0612345678'], ['+33 6 12 34 56 78', '+33612345678'], ['0033 6 12 34 56 78', '0033612345678']];
  for (const [tel, attendu] of bons) {
    await ouvrir(page, { contactsUrgence: [{ id: 1, nom: 'Léa', telephone: tel }] });
    const l = await liens(page);
    expect(l, `numéro « ${tel} »`).toContain('tel:' + attendu);
    expect(l).toContain('sms:' + attendu);
    await expect(page.getByRole('link', { name: 'Appeler Léa' })).toHaveAttribute('href', 'tel:' + attendu);
    await expect(page.getByRole('link', { name: 'Écrire un SMS à Léa' })).toHaveAttribute('href', 'sms:' + attendu);
  }
});

test('« Non renseigné » pour chaque champ vide ; la date de naissance n\'apparaît que si elle est remplie', async ({ page }) => {
  await ouvrir(page);
  const lignes = await page.locator('#bloc-secours dl').evaluate((dl) => {
    const r = {};
    dl.querySelectorAll('dt').forEach((dt) => { r[dt.textContent] = dt.nextElementSibling.textContent; });
    return r;
  });
  expect(lignes).toEqual({
    'Prénom': 'Non renseigné', 'Nom': 'Non renseigné',
    'Allergies médicamenteuses': 'Non renseigné', 'Autres allergies': 'Non renseigné', 'Traitement en cours': 'Non renseigné',
    'Antécédents médicaux majeurs': 'Non renseigné', 'Autres informations utiles': 'Non renseigné', 'Groupe sanguin': 'Non renseigné',
    'Contact': 'Non renseigné',
  });
  expect(await page.getByText('Date de naissance').count()).toBe(0);
});

test('champs remplis : prénom, nom, date de naissance, infos médicales, tous les contacts', async ({ page }) => {
  await ouvrir(page, {
    userPrenom: 'Camille', userNom: 'Martin', userNaissance: '1990-03-03',
    infosMedicales: { groupeSanguin: 'A+', allergiesMedic: 'Pénicilline', autresAllergies: '', traitements: 'Aucun', antecedents: '', autresInfos: 'Je ne supporte pas le bruit' },
    contactsUrgence: [LEA, PAUL],
  });
  const t = await page.locator('#bloc-secours').innerText();
  for (const a of ['Camille', 'Martin', '3 mars 1990', 'Pénicilline', 'Aucun', 'Je ne supporte pas le bruit', 'A+', 'Léa (Sœur) · 06 12 34 56 78', 'Paul (Ami) · +33 7 98 76 54 32']) expect(t).toContain(a);
  const vide = await page.locator('#bloc-secours dl').evaluate((dl) => Array.from(dl.querySelectorAll('dt')).filter((dt) => dt.nextElementSibling.textContent === 'Non renseigné').map((dt) => dt.textContent));
  expect(vide).toEqual(['Autres allergies', 'Antécédents médicaux majeurs']);
  await expect(page.getByRole('link', { name: /Ma carte pour les secours/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ma carte pour les secours/ })).toHaveAttribute('href', 'ma-carte.html?s=secours');
});

test('le lien de chaque contact est écrit partout : appeler, SMS, choix, 3114, secours, numéro non reconnu', async ({ page }) => {
  const ancien = { nom: 'Inès', relation: 'Mère', telephone: 'abc' };          // ancien nom de la clé, numéro non reconnu
  const pirate = { nom: 'Max', lien: IMG, telephone: '0600000000' };
  const sans = { nom: 'Zoé', lien: '  ', telephone: '0611111111' };
  await ouvrir(page, { contactsUrgence: [LEA, ancien, pirate, sans] });
  await expect(page.locator('[data-appel="tel-contact"]')).toHaveText('Appeler Léa (Sœur)');
  await expect(page.locator('[data-appel="sms-contact"]')).toHaveText('Écrire un SMS à Léa (Sœur)');
  expect(await page.locator('[data-replie="3114"]').textContent()).toContain('un message à Léa (Sœur).');
  const choix = page.locator('.autre-contact .choix button');
  expect(await choix.allTextContents()).toEqual(['Léa (Sœur)', 'Inès (Mère)', `Max (${IMG})`, 'Zoé']);
  expect(await page.locator('#bloc-secours li').allTextContents()).toEqual(['Léa (Sœur) · 06 12 34 56 78', 'Inès (Mère) · abc', `Max (${IMG}) · 0600000000`, 'Zoé · 0611111111']);
  await page.locator('[data-replie="autre"] summary').click();
  await choix.nth(1).click();
  await expect(page.locator('[data-appel="contact-sans-lien"] .nom-n')).toHaveText('Inès (Mère)');
  await expect(page.locator('main img')).toHaveCount(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test('question 13 : « Appeler [mon contact] » prend le premier contact, on peut en choisir un autre', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA, PAUL] });
  await expect(page.getByRole('link', { name: 'Appeler Léa' })).toHaveAttribute('href', 'tel:0612345678');
  await expect(page.getByRole('link', { name: 'Écrire un SMS à Léa' })).toBeVisible();
  const autre = page.locator('details[data-replie="autre"]');
  await expect(autre).not.toHaveAttribute('open', '');
  await autre.locator('summary').click();
  const btnLea = autre.getByRole('button', { name: 'Léa' });
  await expect(btnLea).toHaveAttribute('aria-pressed', 'true');
  await autre.getByRole('button', { name: 'Paul' }).click();
  await expect(page.getByRole('link', { name: 'Appeler Paul' })).toHaveAttribute('href', 'tel:+33798765432');
  await expect(page.getByRole('link', { name: 'Écrire un SMS à Paul' })).toHaveAttribute('href', 'sms:+33798765432');
  await expect(page.getByRole('link', { name: 'Appeler Léa' })).toHaveCount(0);
  // la liste reste ouverte, le bouton choisi garde le focus, rien n'est écrit dans le stockage
  await expect(page.locator('details[data-replie="autre"]')).toHaveAttribute('open', '');
  await expect(page.getByRole('button', { name: 'Paul' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Paul' })).toHaveAttribute('aria-pressed', 'true');
  const cles = await page.evaluate(() => Object.keys(localStorage).sort());
  expect(cles.filter((c) => c !== 'noraFormatVersion')).toEqual(['contactsUrgence']);
  // un seul contact : pas de choix
  await ouvrir(page, { contactsUrgence: [LEA] });
  await expect(page.locator('details[data-replie="autre"]')).toHaveCount(0);
});

test('lien d\'accès rapide : tout premier arrêt au clavier, caché à l\'œil, amène aux numéros d\'appel', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA] });
  const lien = page.locator('#lien-acces');
  const avant = await lien.boundingBox();
  expect(avant.y + avant.height).toBeLessThanOrEqual(0); // hors de l'écran tant qu'on ne tape pas Tab
  await page.keyboard.press('Tab');
  await expect(lien).toBeFocused();
  const apres = await lien.boundingBox();
  expect(apres.y).toBeGreaterThanOrEqual(0);
  expect(apres.height).toBeGreaterThanOrEqual(44);
  expect(await lien.evaluate((e) => getComputedStyle(e).outlineWidth)).toBe('3px');
  await page.keyboard.press('Enter');
  await expect(page.locator('#appeler')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-appel="18"]')).toBeFocused();
});

test('au clavier : Tab suit l\'ordre de la page, focus visible de 3 px', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA] });
  const attendus = await page.evaluate(() => Array.from(document.querySelectorAll('a[href], button, summary')).filter((e) => e.tabIndex >= 0 && e.getClientRects().length).length);
  const tops = [];
  for (let i = 0; i < attendus; i++) {
    await page.keyboard.press('Tab');
    const m = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { nom: e.textContent.trim().slice(0, 25), top: e.getBoundingClientRect().top + scrollY, vu: e.matches(':focus-visible'), w: s.outlineWidth, st: s.outlineStyle }; });
    expect(m.vu && m.st === 'solid' && m.w === '3px', JSON.stringify(m)).toBe(true);
    tops.push(m.top);
  }
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
});

test('le 15 et le 114 se trouvent en un geste à 375×667 : à l\'ouverture, ou après un seul défilement', async ({ page }) => {
  for (const donnees of [{ contactsUrgence: [LEA] }, { contactsUrgence: [LEA], profilAdaptations: { actif: true, parole: 'non', urgenceSms: true } }]) {
    await ouvrir(page, donnees);
    const vu = (sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    expect(await vu('[data-appel="15"]'), 'le 15 est à l\'écran à l\'ouverture').toBe(true);
    if (!(await vu('[data-appel="114"]'))) {
      await page.mouse.wheel(0, 400); // un seul geste de défilement
      await page.waitForTimeout(300);
    }
    expect(await vu('[data-appel="114"]'), 'le 114 est à l\'écran, au plus après un défilement').toBe(true);
  }
});

test('profil « SMS en premier » : le 114 et le SMS au contact sont à l\'écran dès l\'ouverture', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA], profilAdaptations: { actif: true, parole: 'non', urgenceSms: true } });
  for (const sel of ['[data-appel="114"]', '[data-appel="sms-contact"]', '[data-appel="15"]']) {
    expect(await page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), sel).toBe(true);
  }
});

test('toute la ligne lance l\'appel : le lien couvre le rond, le nom et le sous-titre ; le nom lu dit « Appeler le 15 »', async ({ page }) => {
  await ouvrir(page);
  const l = page.locator('[data-appel="15"]');
  const r = await l.boundingBox();
  expect(r.width).toBeGreaterThan(300);
  expect(r.height).toBeGreaterThanOrEqual(56);
  expect(await l.locator('.num').evaluate((e) => getComputedStyle(e).borderRadius)).not.toBe('0px');
  await expect(page.getByRole('link', { name: /^Appeler le 15/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Écrire au 114/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Appeler le 3114/ })).toBeVisible();
});

test('sécurité : un nom de contact <img onerror> et des infos piégées s\'affichent comme du texte', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await ouvrir(page, {
    userPrenom: IMG, userNom: '<b>x</b>',
    infosMedicales: { traitements: IMG, autresInfos: '<script>window.__pirate=1</script>' },
    contactsUrgence: [{ id: 1, nom: IMG, telephone: '06 12 34 56 78' }, { id: 2, nom: '<b>Gras</b>', telephone: '0611223344' }],
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  expect(await page.locator('main img, main b, main script').count()).toBe(0);
  const t = await page.locator('main').innerText();
  expect(t).toContain(IMG);
  expect(t).toContain('<b>Gras</b>');
  await expect(page.locator('[data-appel="tel-contact"]')).toHaveText('Appeler ' + IMG);
  expect(erreurs).toEqual([]);
});

test('les contacts mal formés dans le stockage ne cassent pas la page', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await ouvrir(page, { contactsUrgence: [null, 5, 'x', { nom: 12 }, { nom: '  ', telephone: '06 12 34 56 78' }, { nom: 'Léa' }] });
  expect(await ordre(page)).toContain('contact-sans-lien');
  await expect(page.locator('[data-appel="contact-sans-lien"]')).toContainText('Pas de numéro');
  expect(erreurs).toEqual([]);
});

test('toutes les tailles en rem ; à texte 150 % ou zoom 200 % : aucun défilement latéral, aucun texte coupé', async ({ page }) => {
  const sansPx = fs.readFileSync(path.resolve('urgence.html'), 'utf8').match(/font-size:\s*[\d.]+px/g);
  expect(sansPx).toBeNull();
  for (const [w, h, texte150] of [[375, 667, false], [375, 667, true], [188, 333, false], [188, 333, true]]) {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page, { contactsUrgence: [LEA, PAUL], userPrenom: 'Camille', userNom: 'Martin-Dupont-Très-Long', profilAdaptations: { actif: true, parole: 'non', urgenceSms: true } });
    if (texte150) await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
    const m = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      coupes: Array.from(document.querySelectorAll('main *')).filter((e) => !e.matches('.nora-sr-only') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName),
      dehors: Array.from(document.querySelectorAll('main a, main button')).filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length,
    }));
    expect(m.doc, `${w}×${h} texte150=${texte150}`).toBeLessThanOrEqual(0);
    expect(m.coupes).toEqual([]);
    expect(m.dehors).toBe(0);
  }
});

test('cibles d\'au moins 44 px, écart d\'au moins 8 px entre deux lignes d\'appel voisines', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA, PAUL] });
  await page.locator('details[data-replie="autre"] summary').click();
  await page.evaluate(() => window.scrollTo(0, 0));   // l'en-tête collant reprend sa place
  const boites = await page.evaluate(() => Array.from(document.querySelectorAll('a[href], button, summary')).map((b) => {
    const r = b.getBoundingClientRect();
    return { nom: b.textContent.trim().slice(0, 30), x: r.left, y: r.top + scrollY, l: r.width, h: r.height };
  }));
  for (const b of boites) { expect(b.h, b.nom).toBeGreaterThanOrEqual(44); expect(b.l, b.nom).toBeGreaterThanOrEqual(44); }
  for (let i = 0; i < boites.length; i++) for (let j = i + 1; j < boites.length; j++) {
    const a = boites[i], b = boites[j];
    const ecartY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
    const ecartX = Math.max(b.x - (a.x + a.l), a.x - (b.x + b.l));
    expect(Math.max(ecartY, ecartX), `${a.nom} / ${b.nom}`).toBeGreaterThanOrEqual(8);
  }
});

test('axe-core : aucune violation (contrastes compris), contacts, replis ouverts, SMS en premier', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA, PAUL], userPrenom: 'Camille', userNom: 'Martin', userNaissance: '1990-03-03', infosMedicales: { traitements: 'Aucun' }, profilAdaptations: { actif: true, parole: 'peu' } });
  for (const s of await page.locator('summary').all()) await s.click();
  await page.addScriptTag({ path: AXE });
  // La flèche ▼ de nora-scroll.js (hors du <main>) est mise à part : fichier commun, non modifié ici.
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

test('la flèche ▼ de nora-scroll.js laisse passer le toucher : aucune ligne n\'est cachée à 375×667', async ({ page }) => {
  await ouvrir(page, { contactsUrgence: [LEA, PAUL] });
  const cache = [];
  for (let y = 0; y <= 1200; y += 40) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(120);
    const r = await page.evaluate(() => {
      const f = document.querySelector('.scroll-indicator');
      if (f && getComputedStyle(f).pointerEvents !== 'none') return ['pointer-events'];
      return Array.from(document.querySelectorAll('main a, main button, main summary')).filter((e) => {
        const c = e.getBoundingClientRect();
        const x = c.left + c.width / 2, yy = c.top + c.height / 2;
        if (x < 0 || yy < 0 || x > innerWidth || yy > innerHeight) return false;
        const t = document.elementFromPoint(x, yy);
        return !t || (t !== e && !e.contains(t) && !!t.closest('.scroll-indicator'));
      }).map((e) => e.textContent.trim().slice(0, 25));
    });
    r.forEach((n) => cache.push(`${y}: ${n}`));
  }
  expect(cache).toEqual([]);
});

test('la page garde les deux scripts de fin et ne touche pas directement au stockage', async () => {
  const racine = path.resolve('.');
  const src = fs.readFileSync(path.join(racine, 'urgence.html'), 'utf8');
  expect(src).toMatch(/<script src="nora-scroll\.js"><\/script>\s*<script src="sw-register\.js"><\/script>\s*<\/body>/);
  expect(src).not.toMatch(/localStorage|sessionStorage|innerHTML/);
});
