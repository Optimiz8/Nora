import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Lot « lisibilité et toucher » (v2.35) : contraste, consignes, flèche ▼, zones de toucher,
// texte à 130 %, zoom à deux doigts, clavier et noms.
// Lancement : npx playwright test tests/v2-lisibilite.spec.js

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 }, hasTouch: true, reducedMotion: 'reduce' });

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const CRISE = {
  horodatage: '2026-11-02T10:00:00.000Z', profil: 'exterieur', profilNom: 'Extérieur', capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] },
  besoins: [], etats: [], intensite: '6', duree: '45 min', declencheurs: [{ nom: 'Sensoriels — Bruit', intensite: 5 }], remarques: 'x',
};
const DONNEES = {
  contactsUrgence: [{ id: 1, nom: 'Contact A', lien: 'Sœur', telephone: '0600000000', remarque: 'Répond le soir' }],
  mixerPresets: [{ id: '1', name: 'Soir', volumes: {} }],
  playlistName: 'Calme', lienPlaylist: 'https://exemple.fr/x', journalCrises: [CRISE, CRISE, CRISE],
};

let erreurs;
test.beforeEach(async ({ page }) => {
  erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
});
test.afterEach(() => { expect(erreurs, 'aucune erreur JavaScript').toEqual([]); });

async function ouvrir(page, url, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('noraFormatVersion', '3');
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { profilAccordDemande: 'true', onboardingDone: 'true', ...DONNEES, ...donnees });
  await page.goto('/' + url);
}
async function axe(page, regles, exclure = []) {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async ([runOnly, exclude]) => (await window.axe.run({ include: [['body']], exclude: exclude.map((s) => [s]) }, { runOnly }))
    .violations.flatMap((v) => v.nodes.map((n) => v.id + ' ' + n.target.join(' ') + ' ' + ((n.any[0] && n.any[0].data && n.any[0].data.contrastRatio) || ''))), [regles, exclure]);
}
const taille = async (page, sel) => page.locator(sel).evaluateAll((l) => l.filter((e) => e.offsetWidth).map((e) => {
  const r = e.getBoundingClientRect(); return [e.id || e.textContent.trim(), Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10];
}));

/* ---------- 1. Contraste, et 7. un nom pour chaque champ et bouton ---------- */

const clic = (...sels) => async (page) => { for (const s of sels) await page.locator(s).first().click(); };
const ETATS = [
  ['parametres.html'], ['parametres.html', 'réinitialiser', clic('#btnConfirmReset')], ['parametres.html', 'voix', clic('#cardVoix')],
  ['coherence.html'], ['coherence.html', 'personnalisé', clic('#progCustom')], ['coherence.html', 'aide', clic('#btnInfoModal')],
  ['coherence.html', 'réglages', clic('#editLink')], ['coherence.html', 'en marche', clic('#btnStart')],
  ['playlist.html'], ['playlist.html', 'vide', null, { playlistName: '', lienPlaylist: '' }], ['fidgets.html'],
  ['faq.html', 'ouvertes', (page) => page.evaluate(() => document.querySelectorAll('.faq-question').forEach((b) => b.click()))],
  ...['cercle', 'barre', 'segments', 'pixels', 'kawaii', 'espace'].map((s) => ['timer.html', s, null, { timerStyle: s }]),
  ['timer.html', 'durée', clic('#timeDisplay1')], ['timer.html', 'styles', clic('#btnStyle')],
  ['infos-medicales.html'], ['profil-crise.html'], ['contexte-detail?id=exterieur'], ['contexte-detail?id=secours'],
  ['contacts-urgence.html'], ['enregistrement-crise.html'],
  ['enregistrement-crise.html', 'déclencheurs', clic('#btnOpenTriggers', '.trig-cat-header', '.trig-item')],
  ['sons.html'], ['sons.html', 'mixeur', clic('#openMixer')], ['sons.html', 'supprimer un préréglage', clic('#openMixer', '.preset-chip-delete')],
];
for (const [url, etat, action, donnees] of ETATS) {
  test(`contraste et noms : ${url} ${etat || ''}`, async ({ page }) => {
    await ouvrir(page, url, donnees);
    if (action) await action(page);
    await page.waitForTimeout(250);
    // « Zone de danger » : rouge gardé (décision de Marine, 25/12/2026).
    // Style Espace : le texte est posé sur un ciel dessiné (canvas) qu'axe ne voit pas.
    const fautes = await axe(page, ['color-contrast', 'label', 'button-name', 'link-name', 'select-name', 'aria-input-field-name', 'nested-interactive'],
      etat === 'espace' ? ['.ctrl-label'] : url === 'parametres.html' ? ['.danger-section h2'] : []);
    expect(fautes).toEqual([]);
  });
}

/* ---------- 2. Consignes d'une situation ---------- */

test('consigne longue : lisible en entier, « Enlever » dessous, sans retour à la ligne', async ({ page }) => {
  await ouvrir(page, 'contexte-detail?id=maison', { carteQuestionAutisteFaite: 'true', contexte_maison: { carte: { consignes: 'Une première consigne\nUne autre' } } });
  const champ = page.locator('#consignes textarea').first();
  await champ.fill('Ne me touche pas sans me prévenir, parle doucement, emmène-moi dans un endroit calme et reste à côté de moi.');
  const m = await champ.evaluate((e) => ({ cache: e.scrollHeight - e.clientHeight, haut: e.offsetHeight, bas: e.getBoundingClientRect().bottom,
    bouton: e.closest('.consigne').querySelector('button').getBoundingClientRect().top }));
  expect(m.cache).toBeLessThanOrEqual(0);
  expect(m.haut).toBeGreaterThan(60);
  expect(m.bouton).toBeGreaterThanOrEqual(m.bas);
  await champ.press('Enter');
  expect(await champ.inputValue()).not.toContain('\n');
  await champ.fill('Une\nDeux');
  expect(await champ.inputValue()).toBe('Une Deux');
  await page.reload();
  await expect(page.locator('#consignes textarea').first()).toHaveValue('Une Deux');
});

/* ---------- 3. Flèche ▼ ---------- */

for (const url of ['parametres.html', 'sons.html', 'faq.html', 'enregistrement-crise.html', 'contexte-detail?id=exterieur', 'stats.html', 'journal.html']) {
  test(`flèche ▼ : simple repère, laisse passer l'appui (${url})`, async ({ page }) => {
    await ouvrir(page, url);
    const fleche = page.locator('.scroll-indicator');
    await expect(fleche).toHaveAttribute('aria-hidden', 'true');
    expect(await fleche.evaluate((e) => {
      e.classList.add('visible');
      const r = e.getBoundingClientRect();
      const dessous = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return getComputedStyle(e).pointerEvents + ' ' + e.contains(dessous);
    })).toBe('none false');
  });
}

/* ---------- 4. Zones de toucher ---------- */

const ZONES = [
  ['enregistrement-crise.html', '#sliderIntensite'],
  ['coherence.html', '.main button, .start-footer button, #btnInfoModal'],
  ['cliqueur.html', 'footer button, #btnReset'],
  ['infos-medicales.html', 'main input, main textarea, main select, main button, footer button'],
  ['a-propos.html', '#btnMentions'],
];
for (const [url, sel] of ZONES) {
  test(`zones d'au moins 44 px : ${url}`, async ({ page }) => {
    await ouvrir(page, url);
    const t = await taille(page, sel);
    expect(t.length).toBeGreaterThan(0);
    expect(t.filter((x) => x[2] < 44)).toEqual([]);
  });
}

test('flèches de la durée : aspect d\'avant (38 px), mais 44 px à toucher', async ({ page }) => {
  await ouvrir(page, 'enregistrement-crise.html');
  for (const id of ['btnDurHUp', 'btnDurHDown', 'btnDurMUp', 'btnDurMDown']) {
    const b = page.locator('#' + id);
    await b.scrollIntoViewIfNeeded();
    expect(await b.evaluate((e) => {
      const r = e.getBoundingClientRect(); const x = r.left + r.width / 2;
      return [r.height, e.contains(document.elementFromPoint(x, r.top - 3.5)), e.contains(document.elementFromPoint(x, r.bottom + 3.5))];
    })).toEqual([38, true, true]);
  }
});

for (const [width, height] of [[360, 640], [375, 667]]) {
  test(`Respiration à ${width}×${height} : la durée se voit en entier sans défiler`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ouvrir(page, 'coherence.html');
    const bas = await page.locator('.stepper-display').evaluate((e) => e.getBoundingClientRect().bottom);
    const pied = await page.locator('#startFooter').evaluate((e) => e.getBoundingClientRect().top);
    expect(bas).toBeLessThanOrEqual(pied - 4);
  });
}

/* ---------- 5. Texte à 130 % ---------- */

// Pages en px : chaque taille de texte est agrandie, comme le fait le téléphone.
const agrandir = (page) => page.evaluate(() => {
  const l = [...document.querySelectorAll('body *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]);
  l.forEach(([e, f]) => e.style.setProperty('font-size', f * 1.3 + 'px', 'important'));
  window.dispatchEvent(new Event('resize'));
});
// Un texte qui sort de l'écran, d'un bouton ou d'un cadre qui coupe.
const debords = (page) => page.evaluate(() => {
  const v = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const p = n.parentElement; const q = p.getBoundingClientRect();
    if (!n.data.trim() || !q.width || !q.height || getComputedStyle(p).visibility === 'hidden') continue;
    if (p.closest('script, style, .nora-sr-only, .scroll-indicator, .header-icon, .back-button, option, .carousel-track')) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (!b.width) continue;
    if (b.right > innerWidth + 1 || b.left < -1) v.push('écran : ' + n.data.trim());
    const cadre = p.closest('button, a');
    if (cadre) { const c = cadre.getBoundingClientRect(); if (b.right > c.right + 1 || b.left < c.left - 1 || b.bottom > c.bottom + 1 || b.top < c.top - 1) v.push('bouton : ' + n.data.trim()); }
  }
  return [...new Set(v)];
});
for (const [width, height] of [[360, 640], [375, 667]]) {
  for (const [url, donnees] of [['coherence.html'], ...['cercle', 'barre', 'segments', 'pixels', 'kawaii', 'espace'].map((s) => ['timer.html', { timerStyle: s }])]) {
    test(`130 % à ${width} px : ${url} ${donnees ? donnees.timerStyle : ''}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await ouvrir(page, url, donnees);
      await agrandir(page);
      await page.waitForTimeout(250);
      expect(await debords(page)).toEqual([]);
    });
  }
}

const SITUATIONS = [['exterieur', 'Extérieur'], ['travail', 'Travail'], ['secours', 'Secours'], ['maison', 'Maison'], ['a1', 'Supermarché'], ['a2', 'Médecin'], ['a3', 'École']]
  .map(([id, nom]) => ({ id, nom, emoji: '🛒', visible: true }));
for (const [width, height] of [[360, 640], [375, 667]]) {
  for (const nb of [4, 5, 7]) {
    test(`accueil à 130 %, ${width} px, ${nb} situations : mots entiers, sans défilement ; heure du bandeau sur une ligne`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const contextes = SITUATIONS.slice(0, nb);
      // À 5 situations ou plus, l'accueil peut défiler avec un bandeau (décision du 11/12) ; à 4, jamais, rappel de sauvegarde compris.
      await ouvrir(page, 'index.html', { contextes, journalCrises: nb > 4 ? [] : [CRISE, CRISE, CRISE] });
      await expect(page.locator('#rappelSauvegarde')).toBeVisible({ visible: nb === 4 });
      await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
      await page.waitForTimeout(250);
      expect(await debords(page)).toEqual([]);
      expect(await page.locator('#situations .nom').evaluateAll((l) => l.filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects().length !== 1; }).map((e) => e.textContent))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);

      await ouvrir(page, 'index.html', { contextes, criseEnCours: 'true', profilActuel: 'exterieur', crisisStartTime: String(new Date().setHours(0, 0, 0, 0)) });
      await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
      await page.waitForTimeout(250);
      expect(await debords(page)).toEqual([]);
      if (nb === 4) expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
      expect(await page.locator('#bandeau-texte').textContent()).toMatch(/\d\u00a0h\u00a0\d\d$/);
    });
  }
}

test('accueil à 100 % : toujours 3 situations par ligne', async ({ page }) => {
  await ouvrir(page, 'index.html', { contextes: SITUATIONS });
  await expect(page.locator('#situations')).toHaveClass(/trois/);
  await expect(page.locator('#situations')).not.toHaveClass(/deux/);
});

/* ---------- 6. Zoom à deux doigts, et les jeux comme avant ---------- */

for (const url of ['coherence.html', 'harmonie-visuelle.html', 'cliqueur.html', 'Pop-it.html', 'Slider.html']) {
  test(`zoom à deux doigts permis : ${url}`, async ({ page }) => {
    await ouvrir(page, url);
    expect(await page.locator('meta[name="viewport"]').getAttribute('content')).not.toMatch(/user-scalable|maximum-scale/);
    // Ni 'none' (bloque deux doigts), ni 'auto' (zoom par double appui).
    expect(await page.evaluate(() => getComputedStyle(document.body).touchAction)).toMatch(/^(manipulation|pinch-zoom)$/);
  });
}

test('Cliqueur : 20 appuis rapides comptent 20, sans zoom', async ({ page }) => {
  await ouvrir(page, 'cliqueur.html');
  const r = await page.locator('#target').boundingBox();
  for (let i = 0; i < 20; i++) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  await expect(page.locator('#num')).toHaveText('20');
  expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
});

test('Pop-it : appuis rapides sur 12 bulles', async ({ page }) => {
  await ouvrir(page, 'Pop-it.html');
  for (let i = 0; i < 12; i++) {
    const r = await page.locator('.bubble').nth(i).boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  }
  await expect(page.locator('.bubble.pop')).toHaveCount(12);
  expect(await page.evaluate(() => [visualViewport.scale, scrollY])).toEqual([1, 0]);
});

test('Slider : un doigt fait glisser jusqu\'au bout, la page ne bouge pas', async ({ page }) => {
  await ouvrir(page, 'Slider.html');
  const r = await page.locator('#tr').boundingBox();
  const x = r.x + r.width / 2;
  const doigt = await page.context().newCDPSession(page);
  const envoyer = (type, y) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const haut = () => page.locator('#hd').evaluate((e) => e.offsetTop);
  await envoyer('touchStart', r.y + 20);
  const debut = await haut();
  for (let i = 1; i <= 10; i++) await envoyer('touchMove', r.y + 20 + (r.height - 40) * i / 10);
  await envoyer('touchEnd');
  expect(await haut()).toBeGreaterThan(debut + r.height / 2);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

/* ---------- 7. Clavier ---------- */

test('Paramètres : chaque carte s\'atteint avec Tab, contour visible, Entrée ouvre', async ({ page }) => {
  await ouvrir(page, 'parametres.html');
  expect(await page.locator('.settings-card').evaluateAll((l) => l.filter((e) => !/^(A|BUTTON)$/.test(e.tagName)).length)).toBe(0);
  await page.evaluate(() => document.querySelector('.settings-card').scrollIntoView());
  let ici = false;
  for (let i = 0; i < 6 && !ici; i++) { await page.keyboard.press('Tab'); ici = await page.evaluate(() => document.activeElement.matches('.settings-card')); }
  expect(ici).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).toBe('solid');
  await page.locator('#cardVoix').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[role="dialog"].visible, [role="dialog"].active, .modal.visible').first()).toBeVisible();
});

test('FAQ : Entrée ouvre et ferme une question, l\'état est annoncé', async ({ page }) => {
  await ouvrir(page, 'faq.html');
  const q = page.locator('.faq-question').first();
  await q.focus();
  await page.keyboard.press('Enter');
  await expect(q).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter');
  await expect(q).toHaveAttribute('aria-expanded', 'false');
});

test('Sons : ouvrir le mixeur et régler un son au clavier', async ({ page }) => {
  await ouvrir(page, 'sons.html');
  await page.locator('#openMixer').focus();
  await page.keyboard.press('Enter');
  const c = page.locator('#mixerList input[type="range"], .mixer input[type="range"]').first();
  await c.focus();
  const avant = Number(await c.inputValue());
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  expect(Number(await c.inputValue())).toBeGreaterThan(avant);
});

test('Sons : au doigt, effleurer un curseur ne change rien, glisser de côté le règle', async ({ page }) => {
  await ouvrir(page, 'sons.html');
  await page.locator('#openMixer').tap();
  const c = page.locator('#mixerList input[type="range"], .mixer input[type="range"]').first();
  const r = await c.boundingBox();
  const y = r.y + r.height / 2;
  await page.touchscreen.tap(r.x + r.width * 0.8, y);
  await expect(c).toHaveValue('0');
  const doigt = await page.context().newCDPSession(page);
  const envoyer = (type, x) => doigt.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await envoyer('touchStart', r.x + 10);
  for (let i = 1; i <= 10; i++) await envoyer('touchMove', r.x + 10 + r.width * 0.06 * i);
  await envoyer('touchEnd');
  expect(Number(await c.inputValue())).toBeGreaterThan(20);
});

test('au doigt, aucun contour nouveau : le contour des champs est réservé au clavier', async ({ page }) => {
  await ouvrir(page, 'infos-medicales.html');
  const champ = page.locator('main input, main textarea').first();
  const avant = await champ.evaluate((e) => getComputedStyle(e).outlineWidth + getComputedStyle(e).outlineStyle);
  await champ.tap();
  await expect(page.locator('html')).not.toHaveAttribute('data-nora-clavier', /.*/);
  expect(await champ.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('solid');
  expect(avant).toContain('none');
  await page.keyboard.press('Tab');
  await expect(page.locator('html')).toHaveAttribute('data-nora-clavier', '');
  expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).toBe('solid');
});

/* ---------- 8. Urgence : bloc « Contact personnel » ---------- */

const LEA = [{ id: 1, nom: 'Léa', lien: 'Sœur', telephone: '06 00 00 00 00' }];
const LONG = [{ id: 1, nom: 'Marie-Christine', lien: 'Assistante sociale', telephone: '06 00 00 00 00' }, { id: 2, nom: 'Paul', telephone: 'abc' }];

test('Urgence : le nom une seule fois, SMS à gauche, appeler à droite, consigne « appeler ou écrire »', async ({ page }) => {
  await ouvrir(page, 'urgence.html', { contactsUrgence: LEA });
  await expect(page.locator('main > .consigne')).toHaveText('Touche une ligne pour appeler ou écrire.');
  const bloc = page.locator('.contact');
  await expect(bloc.locator('.etiquette')).toHaveText('Contact personnel');
  await expect(bloc.locator('.nom-n')).toHaveText('Léa (Sœur)');
  const sms = page.getByRole('link', { name: 'Écrire un SMS à Léa (Sœur)' });
  const tel = page.getByRole('link', { name: 'Appeler Léa (Sœur)' });
  await expect(sms).toHaveAttribute('href', 'sms:0600000000');
  await expect(tel).toHaveAttribute('href', 'tel:0600000000');
  const [a, b] = [await sms.boundingBox(), await tel.boundingBox()];
  expect(b.x).toBeGreaterThanOrEqual(a.x + a.width + 8);
  expect(Math.min(a.height, b.height)).toBeGreaterThanOrEqual(56);
  await expect(bloc.locator('svg').first()).toBeVisible();
});

test('Urgence : profil « sans images », les deux boutons gardent leurs mots', async ({ page }) => {
  await ouvrir(page, 'urgence.html', { contactsUrgence: LEA, profilPictos: 'sans' });
  await expect(page.locator('.contact svg').first()).toBeHidden();
  await expect(page.locator('.contact .boutons')).toContainText('Appeler');
});

for (const width of [360, 375]) {
  test(`Urgence à 130 %, ${width} px, nom long : côte à côte, rien ne déborde, mots entiers`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await ouvrir(page, 'urgence.html', { contactsUrgence: LONG });
    await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
    expect(await debords(page)).toEqual([]);
    const r = await page.locator('.contact a').evaluateAll((l) => l.map((e) => { const n = document.createRange(); n.selectNodeContents(e.querySelector('span').firstChild); return [e.getBoundingClientRect().top, n.getClientRects().length]; }));
    expect(r[0][0]).toBe(r[1][0]);
    expect(r[0][1]).toBeLessThanOrEqual(2);
    expect(r[1][1]).toBe(1);
  });
}
