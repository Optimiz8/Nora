import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 9 de la V2 : l'écran « Écrire » (ecrire.html).
// Lancement : npx playwright test tests/v2-ecrire.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/ecrire.html';
const PIEGE_SCRIPT = '<script>window.__pirate=1</script>';
const PIEGE_IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const VOIX_LOCALE = { name: 'Voix du téléphone', lang: 'fr-FR', localService: true };
const VOIX_SERVEUR = { name: 'Voix en ligne', lang: 'fr-FR', localService: false };
const VOIX_ANGLAISE = { name: 'English', lang: 'en-US', localService: true };

// Fausse synthèse vocale : note tout ce qu'on lui demande, ne parle jamais.
async function fausseVoix(page, voix) {
  await page.addInitScript((v) => {
    window.__lu = [];
    window.__actions = [];
    class Enonce { constructor(t) { this.text = t; this.lang = ''; this.voice = null; } }
    window.SpeechSynthesisUtterance = Enonce;
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => v,
      speak: (u) => window.__lu.push({ text: u.text, lang: u.lang, voix: u.voice && u.voice.name }),
      cancel: () => window.__actions.push('cancel'),
      pause: () => window.__actions.push('pause'),
      resume: () => window.__actions.push('resume'),
      addEventListener: () => {},
    } });
  }, voix);
}
async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule) sessionStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
async function ouvrir(page, voix = [VOIX_LOCALE, VOIX_ANGLAISE], donnees = {}) {
  await fausseVoix(page, voix);
  await preparer(page, donnees);
  await page.goto(URL);
  await expect(page.locator('#champ')).toBeVisible();
}
const gardeSession = (page) => page.evaluate(() => sessionStorage.getItem('ecrireTexte'));
const lus = (page) => page.evaluate(() => window.__lu);

test('un <script> et un <img onerror> tapés s\'affichent comme du texte, dans le champ et en grand', async ({ page }) => {
  await ouvrir(page);
  const texte = PIEGE_SCRIPT + ' ' + PIEGE_IMG;
  await page.locator('#champ').fill(texte);
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  await expect(page.locator('#grand-texte')).toHaveText(texte);
  expect(await page.locator('#grand-texte img, #grand-texte script, main img').count()).toBe(0);
  await page.getByRole('button', { name: 'Retour au texte' }).click();
  // Aller-retour : le texte piégé revient tel quel, sans rien exécuter.
  await page.goto('/carte.html');
  await page.goto(URL);
  await expect(page.locator('#champ')).toHaveValue(texte);
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  await expect(page.locator('#grand-texte')).toHaveText(texte);
  expect(await page.locator('img[src="x"], body > script:not([src])').evaluateAll((l) => l.filter((e) => e.tagName === 'IMG').length)).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test('« Tout effacer » : sans fenêtre, le champ se vide, « Le remettre » apparaît et rend le texte', async ({ page }) => {
  await ouvrir(page);
  await page.locator('#champ').fill('Je ne peux pas parler');
  expect(await gardeSession(page)).toBe('Je ne peux pas parler');
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(page.locator('#champ')).toHaveValue('');
  expect(await gardeSession(page)).toBeNull();
  expect(await page.locator('.nora-modal.visible, [role="dialog"]:visible, [role="alertdialog"]:visible').count()).toBe(0);
  const remettre = page.getByRole('button', { name: 'Le remettre' });
  await expect(remettre).toBeVisible();
  await expect(remettre).toBeFocused();
  await remettre.click();
  await expect(page.locator('#champ')).toHaveValue('Je ne peux pas parler');
  expect(await gardeSession(page)).toBe('Je ne peux pas parler');
  await expect(page.getByRole('button', { name: 'Le remettre' })).toHaveCount(0);
});

test('« Le remettre » disparaît dès que la personne retape du texte', async ({ page }) => {
  await ouvrir(page);
  await page.locator('#champ').fill('Bonjour');
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await page.locator('#champ').fill('Autre');
  await expect(page.getByRole('button', { name: 'Le remettre' })).toHaveCount(0);
  await expect(page.locator('#champ')).toHaveValue('Autre');
});

test('« Tout effacer » est à côté du champ, dans la même ligne que « Écris ici »', async ({ page }) => {
  await ouvrir(page);
  const b = await page.getByRole('button', { name: 'Tout effacer' }).boundingBox();
  const c = await page.locator('#champ').boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(c.y + 1);
  expect(c.y - (b.y + b.height)).toBeLessThan(40);
  await expect(page.getByLabel('Écris ici')).toBeVisible();
});

test('rien n\'est lu sans appui : ni à l\'ouverture avec du texte gardé, ni en grand', async ({ page }) => {
  await ouvrir(page);
  await page.locator('#champ').fill('Bonjour');
  await page.reload();
  await expect(page.locator('#champ')).toHaveValue('Bonjour');
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  await page.waitForTimeout(500);
  expect(await lus(page)).toEqual([]);
  await page.getByRole('button', { name: 'Lire à voix haute' }).last().click();
  expect(await lus(page)).toEqual([{ text: 'Bonjour', lang: 'fr-FR', voix: 'Voix du téléphone' }]);
});

test('lire à voix haute : fr-FR, voix du téléphone choisie même si une voix en ligne existe ; pause et reprise', async ({ page }) => {
  await ouvrir(page, [VOIX_SERVEUR, VOIX_ANGLAISE, VOIX_LOCALE]);
  await page.locator('#champ').fill('Il me faut du calme');
  await expect(page.locator('#btn-pause')).toBeHidden();
  await page.locator('#btn-lire').click();
  expect(await lus(page)).toEqual([{ text: 'Il me faut du calme', lang: 'fr-FR', voix: 'Voix du téléphone' }]);
  await page.locator('#btn-pause').click();
  await expect(page.locator('#btn-pause')).toHaveText('Reprendre');
  await page.locator('#btn-pause').click();
  await expect(page.locator('#btn-pause')).toHaveText('Pause');
  expect((await page.evaluate(() => window.__actions)).filter((a) => a !== 'cancel')).toEqual(['pause', 'resume']);
});

const SANS_VOIX = "Ici, Nora ne peut pas lire à voix haute : aucune voix française n'est installée.";

test('voix en ligne seulement ou aucune voix : une phrase douce à la place du bouton, rien n\'est lu, « Montrer en grand » marche', async ({ page }) => {
  for (const voix of [[VOIX_SERVEUR, VOIX_ANGLAISE], []]) {
    const p = await page.context().newPage();
    await ouvrir(p, voix);
    await p.locator('#champ').fill('Texte privé');
    await expect(p.locator('#sans-voix')).toHaveText(SANS_VOIX + ' Tu peux montrer ton texte en grand.');
    await expect(p.locator('#btn-lire')).toBeHidden();
    await expect(p.getByText('Pas de voix française')).toHaveCount(0);
    await p.getByRole('button', { name: 'Montrer en grand' }).click();
    await expect(p.locator('#sans-voix-grand')).toHaveText(SANS_VOIX);
    await expect(p.locator('#btn-lire-grand')).toBeHidden();
    expect(await lus(p)).toEqual([]);
    await p.close();
  }
});

test('pas de synthèse vocale du tout : la phrase le dit, sans bouton', async ({ page }) => {
  await page.addInitScript(() => { delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; });
  await page.goto(URL);
  await expect(page.locator('#sans-voix')).toHaveText('Ici, Nora ne peut pas lire à voix haute. Tu peux montrer ton texte en grand.');
  await expect(page.locator('#btn-lire')).toBeHidden();
});

test('champ vide : « Montrer en grand » et « Lire » le disent, sans rien faire', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  await expect(page.locator('#message')).toHaveText('Écris d\'abord quelque chose.');
  await expect(page.locator('#grand')).toBeHidden();
  await page.locator('#btn-lire').click({ force: true });
  expect(await lus(page)).toEqual([]);
});

test('« Montrer en grand » se ferme par son bouton (ou le geste retour) : ni toucher, ni Échap, ni Entrée', async ({ page }) => {
  await ouvrir(page);
  await page.locator('#champ').fill('Merci de patienter');
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  const grand = page.locator('#grand');
  await expect(grand).toBeVisible();
  await expect(page.locator('#saisie')).toBeHidden();
  await page.locator('#grand-texte').click();
  await page.mouse.click(5, 300);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await expect(grand).toBeVisible();
  // Le texte est vraiment grand (au moins 2 rem au départ)
  expect(await page.locator('#grand-texte').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(32);
  await page.getByRole('button', { name: 'Retour au texte' }).click();
  await expect(grand).toBeHidden();
  await expect(page.locator('#champ')).toBeFocused();
});

test('« Montrer en grand » : le geste retour du téléphone revient au texte, sans quitter Écrire ; le bouton ne laisse rien dans l\'historique', async ({ page }) => {
  await ouvrir(page);
  await page.goto('/urgence.html');
  await page.goto(URL);
  await page.locator('#champ').fill('Merci de patienter');
  for (let i = 0; i < 2; i++) {
    await page.locator('#btn-grand').click();
    await page.goBack();
    await expect(page.locator('#grand')).toBeHidden();
    await expect(page.locator('#champ')).toHaveValue('Merci de patienter');
    await expect(page.locator('#champ')).toBeFocused();
  }
  await page.locator('#btn-grand').click();
  await page.locator('#btn-retour-texte').click();
  await expect(page.locator('#grand')).toBeHidden();
  await expect.poll(() => page.evaluate(() => history.state)).toBeNull();
  await page.goBack();
  await expect(page).toHaveURL(/urgence/);
});

for (const [w, h] of [[360, 640], [411, 807]]) {
  test(`« Montrer en grand » à ${w}×${h} : texte court centré, texte long à gauche et lisible en entier`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page);
    const mesurer = () => page.evaluate(() => {
      const t = document.getElementById('grand-texte').getBoundingClientRect(), b = document.querySelector('.grand-bas').getBoundingClientRect();
      return { haut: t.top + scrollY, dessous: b.top - t.bottom, h: t.height, aligne: getComputedStyle(document.getElementById('grand-texte')).textAlign, large: document.documentElement.scrollWidth - innerWidth };
    });
    await page.locator('#champ').fill("J'ai besoin d'eau.");
    await page.locator('#btn-grand').click();
    let m = await mesurer();
    expect(m.aligne).toBe('center');
    expect(Math.abs(m.haut - m.dessous), 'autant de place au-dessus qu\'en dessous').toBeLessThanOrEqual(20);
    await page.locator('#btn-retour-texte').click();
    await page.locator('#champ').fill('Je ne peux pas parler en ce moment, merci de m\'écrire. '.repeat(15) + 'FIN');
    await page.locator('#btn-grand').click();
    m = await mesurer();
    expect(m.aligne).not.toBe('center');
    expect(m.haut).toBeGreaterThanOrEqual(0);
    expect(m.haut).toBeLessThan(40);
    expect(m.large).toBeLessThanOrEqual(0);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect((await mesurer()).dessous, 'la fin du texte se lit au-dessus des boutons').toBeGreaterThanOrEqual(0);
  });
}

test('le champ n\'éblouit plus : fond de la page, texte crème', async ({ page }) => {
  await ouvrir(page);
  const c = await page.locator('#champ').evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.color]; });
  expect(c).toEqual(['rgba(0, 0, 0, 0)', 'rgb(245, 228, 204)']);
});

test('le texte est là après un aller-retour vers une autre page, et plus là après fermeture de l\'appli', async ({ page, browser }) => {
  await ouvrir(page);
  await page.locator('#champ').fill('J\'ai besoin d\'eau');
  await page.goto('/carte.html');
  await page.goto(URL);
  await expect(page.locator('#champ')).toHaveValue('J\'ai besoin d\'eau');
  await page.reload();
  await expect(page.locator('#champ')).toHaveValue('J\'ai besoin d\'eau');
  // Gardé en session seulement : jamais dans le stockage durable, jamais dans une sauvegarde.
  expect(await page.evaluate(() => localStorage.getItem('ecrireTexte'))).toBeNull();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => localStorage.getItem(k).includes('besoin d\'eau')))).toEqual([]);
  // Fermeture et réouverture : un nouveau contexte n'a plus la session.
  const neuf = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });
  const p2 = await neuf.newPage();
  await p2.goto(URL);
  await expect(p2.locator('#champ')).toHaveValue('');
  await neuf.close();
});

test('cible de 44 px, tailles en rem (texte 150 % : tout grandit), un seul h1', async ({ page }) => {
  const source = fs.readFileSync('ecrire.html', 'utf8');
  const style = source.slice(source.indexOf('<style>'), source.indexOf('</style>'));
  expect(style).not.toMatch(/font-size:\s*[\d.]+px/);
  await ouvrir(page, [VOIX_LOCALE]);
  await page.locator('#champ').fill('Bonjour');
  await page.locator('#btn-lire').click();
  await expect(page.locator('h1:visible')).toHaveCount(1);
  const boites = await page.evaluate(() => Array.from(document.querySelectorAll('button, textarea')).filter((b) => b.offsetParent !== null).map((b) => {
    const r = b.getBoundingClientRect();
    return { nom: b.textContent.trim() || b.getAttribute('aria-label') || b.id, l: r.width, h: r.height };
  }));
  for (const b of boites) { expect(b.l, b.nom).toBeGreaterThanOrEqual(44); expect(b.h, b.nom).toBeGreaterThanOrEqual(44); }
  const taille = (s) => page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const avant = { h1: await taille('h1:visible'), champ: await taille('#champ'), grand: await taille('#btn-grand') };
  await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
  expect(await taille('h1:visible')).toBeCloseTo(avant.h1 * 1.5, 0);
  expect(await taille('#champ')).toBeCloseTo(avant.champ * 1.5, 0);
  expect(await taille('#btn-grand')).toBeCloseTo(avant.grand * 1.5, 0);
});

for (const t of [{ nom: '375×667', width: 375, height: 667 }, { nom: '188×333 (zoom 200 %)', width: 188, height: 333 }]) {
  for (const texte150 of [false, true]) {
    test(`pas de défilement latéral, rien de coupé, tout appuyable — ${t.nom}${texte150 ? ', texte 150 %' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: t.width, height: t.height });
      await ouvrir(page, [VOIX_SERVEUR]);
      await page.locator('#champ').fill('Un texte assez long pour passer à la ligne plusieurs fois dans le champ');
      await expect(page.locator('#sans-voix')).not.toBeEmpty();
      await page.getByRole('button', { name: 'Tout effacer' }).click();
      if (texte150) { await page.addStyleTag({ content: 'html { font-size: 150% !important; }' }); await page.evaluate(() => window.dispatchEvent(new Event('resize'))); }
      const m = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        coupes: Array.from(document.querySelectorAll('main *, header *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && e.tagName !== 'TEXTAREA').map((e) => e.id || e.className || e.tagName),
        dehors: Array.from(document.querySelectorAll('button')).filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length,
      }));
      expect(m.doc).toBeLessThanOrEqual(0);
      expect(m.coupes).toEqual([]);
      expect(m.dehors).toBe(0);
    });

    test(`« Montrer en grand » : rien ne déborde, le bouton de retour est atteignable — ${t.nom}${texte150 ? ', texte 150 %' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: t.width, height: t.height });
      await ouvrir(page);
      await page.locator('#champ').fill('Supercalifragilisticexpialidocious '.repeat(6));
      if (texte150) { await page.addStyleTag({ content: 'html { font-size: 150% !important; }' }); await page.evaluate(() => window.dispatchEvent(new Event('resize'))); }
      await page.getByRole('button', { name: 'Montrer en grand' }).click();
      const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
      expect(m.doc).toBeLessThanOrEqual(0);
      await page.getByRole('button', { name: 'Retour au texte' }).scrollIntoViewIfNeeded();
      const r = await page.getByRole('button', { name: 'Retour au texte' }).boundingBox();
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.y + r.height).toBeLessThanOrEqual(t.height + 1);
    });
  }
}

test('la flèche ▼ (nora-scroll.js) ne recouvre aucun bouton, à 375×667 et à 188×333, en haut et en bas de page', async ({ page }) => {
  for (const [w, h] of [[375, 667], [188, 333]]) {
    await page.setViewportSize({ width: w, height: h });
    await ouvrir(page);
    await page.locator('#champ').fill('Texte');
    await page.getByRole('button', { name: 'Tout effacer' }).click();
    for (const haut of [true, false]) {
      await page.evaluate((hautDePage) => window.scrollTo(0, hautDePage ? 0 : document.body.scrollHeight), haut);
      await page.waitForTimeout(250);
      // La flèche laisse passer le toucher : au centre de chaque bouton et du champ, c'est lui qui reçoit l'appui.
      const rec = await page.evaluate(() => {
        const f = document.querySelector('.scroll-indicator');
        if (f && getComputedStyle(f).pointerEvents !== 'none') return ['pointer-events'];
        return Array.from(document.querySelectorAll('button, textarea')).filter((b) => b.offsetParent !== null).filter((b) => {
          const r = b.getBoundingClientRect();
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
          const t = document.elementFromPoint(x, y);
          return !t || (t !== b && !b.contains(t) && t.closest('.scroll-indicator'));
        }).map((b) => b.id);
      });
      expect(rec, `${w}×${h}, ${haut ? 'haut' : 'bas'} de page`).toEqual([]);
    }
  }
});

test('axe-core : aucune violation, avec du texte, le bouton « Le remettre » et la vue en grand', async ({ page }) => {
  await ouvrir(page, [VOIX_SERVEUR]);
  await page.locator('#champ').fill('Bonjour');
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await page.addScriptTag({ path: AXE });
  const regles = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } };
  let res = await page.evaluate((r) => axe.run(document, r), regles);
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  await page.getByRole('button', { name: 'Le remettre' }).click();
  await page.getByRole('button', { name: 'Montrer en grand' }).click();
  res = await page.evaluate((r) => axe.run(document, r), regles);
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

test('au clavier : Tab suit l\'ordre de la page, focus visible de 3 px', async ({ page }) => {
  await ouvrir(page, [VOIX_LOCALE]);
  const ordre = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    ordre.push(await page.evaluate(() => document.activeElement.id || document.activeElement.getAttribute('aria-label')));
  }
  expect(ordre.slice(0, 5)).toEqual(['Accueil', 'btn-effacer', 'champ', 'btn-grand', 'btn-lire']);
  await page.locator('#btn-grand').focus();
  await page.keyboard.press('Tab');
  const contour = await page.evaluate(() => parseFloat(getComputedStyle(document.activeElement).outlineWidth));
  expect(contour).toBeGreaterThanOrEqual(3);
});

