import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 4 de la V2 : « J'ai besoin de » (besoins-v2.html).
// Lancement : npx playwright test tests/v2-choix.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/besoins-v2.html';
const SEC = 'risque-me-faire-mal';

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
async function ouvrir(page, donnees = {}) {
  await preparer(page, donnees);
  await page.goto(URL);
  await expect(page.locator('.nora-choix-item').first()).toBeVisible();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const ligne = (page, nom) => page.locator('.nora-choix-item', { hasText: nom }).first();

test('34 besoins en 8 groupes, dans l\'ordre ; « Pour ma sécurité » à part ; un seul h1', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('h1')).toHaveCount(1);
  const titres = await page.locator('h2').allTextContents();
  expect(titres).toEqual(['Ambiance', 'Parole', 'Contact', 'Lieux', 'Présence', 'Mon corps', 'Le temps', 'Aide', 'Pour ma sécurité']);
  expect(await page.locator('#liste .nora-choix-item').count()).toBe(34);
  expect(await page.locator('#liste .nora-groupe').count()).toBe(8);
  expect(await page.locator('#securite .nora-choix-item').count()).toBe(1);
  await expect(page.locator('#securite .securite-consigne')).toHaveText("Seulement si c'est vrai maintenant.");
  // Les groupes sont des listes, les besoins des vrais boutons
  expect(await page.locator('#liste ul > li > button.nora-choix-item').count()).toBe(34);
  expect(await page.locator('main').count()).toBe(1);
});

test('cocher, décocher, revenir, retrouver : chaque choix est écrit tout de suite', async ({ page }) => {
  await ouvrir(page);
  const boire = ligne(page, 'Boire');
  await expect(boire).toHaveAttribute('aria-pressed', 'false');
  await boire.click();
  await expect(boire).toHaveAttribute('aria-pressed', 'true');
  expect(await stocke(page, 'currentBesoins')).toEqual([{ id: 'boire', label: 'Boire', icon: expect.any(String) }]);
  await page.reload();
  await expect(ligne(page, 'Boire')).toHaveAttribute('aria-pressed', 'true');
  await ligne(page, 'Boire').click();
  await expect(ligne(page, 'Boire')).toHaveAttribute('aria-pressed', 'false');
  expect(await stocke(page, 'currentBesoins')).toEqual([]);
});

test('lecteur d\'écran : aria-pressed sur chaque choix, compteur « 3 choisis » dans une zone polie', async ({ page }) => {
  await ouvrir(page);
  const compteur = page.locator('#compteur');
  await expect(compteur).toHaveAttribute('role', 'status');
  await expect(compteur).toHaveAttribute('aria-live', 'polite');
  await expect(compteur).toHaveText('Aucun choisi');
  await ligne(page, 'Boire').click();
  await expect(compteur).toHaveText('1 choisi');
  await ligne(page, 'Manger').click();
  await ligne(page, 'Dormir').click();
  await expect(compteur).toHaveText('3 choisis');
  expect(await page.locator('#liste .nora-choix-item[aria-pressed]').count()).toBe(34);
  // La coche est dessinée et l'emoji masqué au lecteur d'écran
  expect(await page.locator('.nora-choix-emoji:not([aria-hidden="true"])').count()).toBe(0);
  expect(await page.locator('.nora-choix-coche:not([aria-hidden="true"])').count()).toBe(0);
});

test('faire défiler ne change rien', async ({ page }) => {
  await ouvrir(page);
  await ligne(page, 'Boire').click();
  const avant = await stocke(page, 'currentBesoins');
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(50); }
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.locator('.nora-choix-item[aria-pressed="true"]').count()).toBe(1);
  expect(await stocke(page, 'currentBesoins')).toEqual(avant);
});

test('accord : « Être seul(e) » et « Être accompagné(e) » suivent le profil, le texte enregistré est celui qu\'on lit', async ({ page }) => {
  const cas = [
    ['feminin', 'Être seule', 'Être accompagnée'],
    ['masculin', 'Être seul', 'Être accompagné'],
    ['neutre', 'Être seul(e)', 'Être accompagné(e)'],
  ];
  for (const [accord, seul, accompagne] of cas) {
    await ouvrir(page, { profilAccord: accord });
    const noms = await page.locator('.nora-choix-nom').allTextContents();
    expect(noms, accord).toContain(seul);
    expect(noms, accord).toContain(accompagne);
    await ligne(page, seul).click();
    expect(await stocke(page, 'currentBesoins'), accord).toEqual([{ id: 'etre-seule', label: seul, icon: expect.any(String) }]);
  }
  // Sans réponse : sans accord
  await ouvrir(page);
  expect(await page.locator('.nora-choix-nom').allTextContents()).toContain('Être seul(e)');
});

test('choix déjà faits avec l\'ancienne liste : retrouvés par leur texte, même fusionné', async ({ page }) => {
  await ouvrir(page, { currentBesoins: [{ label: 'Boire', icon: '💧' }, { label: 'Comprendre ce qui se passe', icon: '❓' }, { label: 'Être seul(e)', icon: '🚪' }] });
  await expect(ligne(page, 'Boire')).toHaveAttribute('aria-pressed', 'true');
  await expect(ligne(page, 'M\'expliquer ce qui se passe')).toHaveAttribute('aria-pressed', 'true');
  await expect(ligne(page, 'Être seul(e)')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#compteur')).toHaveText('3 choisis');
});

test('« Tout enlever » puis « Les remettre » : sans fenêtre, sur la ligne du compteur, focus suivi', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('#btn-enlever')).toBeHidden();
  await ligne(page, 'Boire').click();
  await ligne(page, 'Manger').click();
  await page.locator('#securite .nora-choix-item').click();
  await expect(page.locator('#compteur')).toHaveText('3 choisis');
  const avantB = await stocke(page, 'currentBesoins');

  await page.locator('#btn-enlever').click();
  expect(await page.locator('.nora-modal.visible, .nora-modal-overlay.visible, [role="dialog"]:visible').count()).toBe(0);
  await expect(page.locator('#compteur')).toHaveText('Aucun choisi');
  expect(await stocke(page, 'currentBesoins')).toEqual([]);
  expect(await stocke(page, 'currentSecurite')).toEqual([]);
  await expect(page.locator('#btn-enlever')).toBeHidden();
  await expect(page.locator('#btn-remettre')).toBeVisible();
  await expect(page.locator('#btn-remettre')).toBeFocused();
  // Les deux boutons sont sur la même ligne que le compteur
  const y = (s) => page.locator(s).evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(Math.abs((await y('#btn-remettre')) - (await y('#compteur')))).toBeLessThan(20);

  await page.locator('#btn-remettre').click();
  await expect(page.locator('#compteur')).toHaveText('3 choisis');
  expect(await stocke(page, 'currentBesoins')).toEqual(avantB);
  expect((await stocke(page, 'currentSecurite'))[0].id).toBe(SEC);
  await expect(page.locator('#btn-remettre')).toBeHidden();
  await expect(page.locator('#btn-enlever')).toBeFocused();

  // Toucher un autre choix après « Tout enlever » : on ne peut plus revenir en arrière
  await page.locator('#btn-enlever').click();
  await ligne(page, 'Dormir').click();
  await expect(page.locator('#btn-remettre')).toBeHidden();
});

test('un seul bouton « Enregistrer » ; rien « Tout effacer » ; il revient à la page d\'où l\'on vient', async ({ page }) => {
  await preparer(page);
  await page.goto('/ma-carte.html');
  await page.evaluate(() => { location.href = '/besoins-v2.html'; });
  await expect(page.locator('#btn-enregistrer')).toBeVisible();
  expect(await page.getByRole('button', { name: 'Enregistrer' }).count()).toBe(1);
  expect(await page.getByText('Tout effacer').count()).toBe(0);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
});

test('« Pour ma sécurité » : à part, dans currentSecurite, jamais dans les besoins ; le ⓘ montre les 4 phrases', async ({ page }) => {
  await ouvrir(page);
  const ligneSecu = page.locator('#securite .nora-choix-item');
  await expect(ligneSecu).toContainText('Risque de me faire mal / de me frapper');
  await expect(ligneSecu).toHaveAttribute('aria-describedby', 'secu-consigne');
  await ligneSecu.click();
  await expect(ligneSecu).toHaveAttribute('aria-pressed', 'true');
  expect(await stocke(page, 'currentSecurite')).toEqual([{ id: SEC, label: 'Risque de me faire mal / de me frapper' }]);
  expect(await stocke(page, 'currentBesoins')).toEqual([]);
  await expect(page.locator('#compteur')).toHaveText('1 choisi');
  const info = page.locator('#secu-info');
  const bouton = page.getByRole('button', { name: /Explication/ });
  await expect(info).toBeHidden();
  await expect(bouton).toHaveAttribute('aria-expanded', 'false');
  await bouton.click();
  await expect(bouton).toHaveAttribute('aria-expanded', 'true');
  await expect(info.locator('p')).toHaveCount(4);
  await expect(info).toContainText('Si je me blesse, appelez le 15 ou le 18.');
  await page.reload();
  await expect(page.locator('#securite .nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
});

test('réglages de la situation : visibles, ordre, besoins ajoutés dans « Ajoutés par moi »', async ({ page }) => {
  await ouvrir(page, {
    profilActuel: 'travail',
    contexte_travail: {
      besoins: {
        inclure: true,
        visibles: ['boire', 'manger', 'etre-calme', 'custom_1'],
        ordre: ['manger', 'boire'],
        personnalisees: [{ id: 'custom_1', emoji: '🧸', nom: 'Mon doudou', custom: true }, { id: 'custom_2', emoji: '🪑', nom: 'Caché', custom: true }],
      },
    },
  });
  const noms = await page.locator('.nora-choix-nom').allTextContents();
  expect(noms).toEqual(['Être au calme', 'Manger', 'Boire', 'Mon doudou', 'Risque de me faire mal / de me frapper']);
  expect(await page.locator('h2').allTextContents()).toEqual(['Ambiance', 'Mon corps', 'Ajoutés par moi', 'Pour ma sécurité']);
  await ligne(page, 'Mon doudou').click();
  expect(await stocke(page, 'currentBesoins')).toEqual([{ id: 'custom_1', label: 'Mon doudou', icon: '🧸' }]);
  await page.reload();
  await expect(ligne(page, 'Mon doudou')).toHaveAttribute('aria-pressed', 'true');
});

test('liste « visibles » vide et jamais réglée : tout est visible ; réglée vide : rien', async ({ page }) => {
  await ouvrir(page, { profilActuel: 'maison', contexte_maison: { besoins: { inclure: true, visibles: [], personnalisees: [] } } });
  expect(await page.locator('#liste .nora-choix-item').count()).toBe(34);
  await ouvrir(page, { profilActuel: 'maison', contexte_maison: { _userConfigured: true, besoins: { inclure: true, visibles: [], personnalisees: [] } } });
  expect(await page.locator('#liste .nora-choix-item').count()).toBe(0);
  await expect(page.locator('#securite .nora-choix-item')).toBeVisible();
});

test('images dans les listes : « Avec emojis » au départ, « Sans image » masque les emojis, les mots restent', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.nora-choix-emoji').first()).toBeVisible();
  await ouvrir(page, { profilPictos: 'sans' });
  await expect(page.locator('.nora-choix-emoji').first()).toBeHidden();
  await expect(page.locator('.nora-choix-nom').first()).toBeVisible();
  // Jamais d'image sur les titres de groupe
  expect(await page.locator('.nora-groupe-titre img, .nora-groupe-titre svg').count()).toBe(0);
});

test('la maison est celle dessinée dans nora-common.css, pas l\'emoji', async ({ page }) => {
  await ouvrir(page);
  const maison = page.getByRole('button', { name: 'Accueil' });
  await expect(maison).toHaveClass(/header-icon/);
  expect(await maison.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('svg');
  expect((await maison.innerText()).trim()).toBe('');
  expect(await page.locator('header').innerText()).not.toContain('🏠');
});

test('toutes les tailles en rem : à texte 150 %, les textes grandissent ; aucune taille de police en px dans la page', async ({ page }) => {
  const source = fs.readFileSync('besoins-v2.html', 'utf8');
  const style = source.slice(source.indexOf('<style>'), source.indexOf('</style>'));
  expect(style).not.toMatch(/font-size:\s*[\d.]+px/);
  await ouvrir(page);
  const taille = (s) => page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const avant = { nom: await taille('.nora-choix-nom'), h1: await taille('h1'), groupe: await taille('.nora-groupe-titre'), compteur: await taille('#compteur') };
  await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
  expect(await taille('.nora-choix-nom')).toBeCloseTo(avant.nom * 1.5, 0);
  expect(await taille('h1')).toBeCloseTo(avant.h1 * 1.5, 0);
  expect(await taille('.nora-groupe-titre')).toBeCloseTo(avant.groupe * 1.5, 0);
  expect(await taille('#compteur')).toBeCloseTo(avant.compteur * 1.5, 0);
});

test('au clavier : Tab dans l\'ordre, Espace et Entrée choisissent, focus visible de 3 px', async ({ page }) => {
  await ouvrir(page);
  const attendus = await page.evaluate(() => Array.from(document.querySelectorAll('button, a[href]')).filter((e) => e.tabIndex >= 0 && e.offsetParent !== null).length);
  expect(attendus).toBe(1 + 34 + 1 + 1 + 1); // Accueil, 34 besoins, sécurité, ⓘ, Enregistrer
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))).toBe('Accueil');
  await page.keyboard.press('Tab');
  const premier = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { texte: e.textContent, vu: e.matches(':focus-visible'), w: s.outlineWidth, st: s.outlineStyle }; });
  expect(premier.texte).toContain('Être au calme');
  expect(premier.vu && premier.w === '3px' && premier.st === 'solid').toBe(true);
  await page.keyboard.press('Space');
  await expect(ligne(page, 'Être au calme')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(ligne(page, 'Être au calme')).toHaveAttribute('aria-pressed', 'false');
});

test('axe-core : aucune violation (contrastes compris), avec des choix faits et le ⓘ ouvert', async ({ page }) => {
  await ouvrir(page, { currentBesoins: [{ label: 'Boire' }, { label: 'Manger' }], currentSecurite: [{ id: SEC, label: 'x' }] });
  await page.getByRole('button', { name: /Explication/ }).click();
  await page.addScriptTag({ path: AXE });
  // La flèche ▼ de nora-scroll.js (script commun à toutes les pages) est hors des zones de la page : à traiter à part.
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

const TAILLES = [
  { nom: '375×667', width: 375, height: 667 },
  { nom: '188×333 (zoom 200 %)', width: 188, height: 333 },
];
for (const t of TAILLES) {
  test(`cibles d'au moins 44 px, 8 px entre deux lignes — ${t.nom}`, async ({ page }) => {
    await page.setViewportSize({ width: t.width, height: t.height });
    await ouvrir(page);
    const boites = await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent !== null).map((b) => {
      const r = b.getBoundingClientRect();
      return { nom: b.textContent.trim() || b.getAttribute('aria-label'), l: r.width, h: r.height };
    }));
    for (const b of boites) {
      expect(b.l, `${b.nom} : largeur`).toBeGreaterThanOrEqual(44);
      expect(b.h, `${b.nom} : hauteur`).toBeGreaterThanOrEqual(44);
    }
    const ecarts = await page.evaluate(() => Array.from(document.querySelectorAll('#liste ul')).flatMap((ul) => {
      const li = Array.from(ul.children).map((e) => e.getBoundingClientRect());
      return li.slice(1).map((r, i) => r.top - li[i].bottom);
    }));
    for (const e of ecarts) expect(e).toBeGreaterThanOrEqual(8 - 0.5);
  });

  for (const texte150 of [false, true]) {
    test(`pas de défilement latéral, rien de coupé, en-tête et bas qui défilent s'ils sont trop grands — ${t.nom}${texte150 ? ', texte 150 %' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: t.width, height: t.height });
      await ouvrir(page, { currentBesoins: [{ label: 'Boire' }, { label: 'Manger' }, { label: 'Dormir' }] });
      if (texte150) {
        await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      }
      const m = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        coupes: Array.from(document.querySelectorAll('main *, .bas *, .entete *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName),
        dehors: Array.from(document.querySelectorAll('button')).filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length,
        collants: ['entete', 'bas'].map((id) => {
          const e = document.getElementById(id);
          return { id, pos: getComputedStyle(e).position, h: e.getBoundingClientRect().height, quart: innerHeight / 4 };
        }),
      }));
      expect(m.doc).toBeLessThanOrEqual(0);
      expect(m.coupes).toEqual([]);
      expect(m.dehors).toBe(0);
      for (const c of m.collants) {
        if (c.h > c.quart) expect(c.pos, `${c.id} trop grand pour rester collé`).toBe('static');
      }
    });
  }
}

test('à 375×667 l\'en-tête et le bas restent collés pendant le défilement ; le compteur reste en vue', async ({ page }) => {
  await ouvrir(page);
  await page.evaluate(() => window.scrollTo(0, 800));
  const m = await page.evaluate(() => ({
    entete: document.getElementById('entete').getBoundingClientRect().top,
    bas: document.getElementById('bas').getBoundingClientRect().bottom,
    haut: innerHeight,
  }));
  expect(m.entete).toBe(0);
  expect(Math.round(m.bas)).toBe(m.haut);
  await expect(page.locator('#btn-enregistrer')).toBeInViewport();
});

test('la V2 est construite à côté : aucune page actuelle ne pointe vers besoins-v2.html', async () => {
  const racine = path.resolve('.');
  const fichiers = fs.readdirSync(racine).filter((f) => /\.(html|js|webmanifest)$/.test(f) && f !== 'besoins-v2.html' && f !== 'ma-carte.html' && f !== 'sw.js');
  const trouves = fichiers.filter((f) => fs.readFileSync(path.join(racine, f), 'utf8').includes('besoins-v2'));
  expect(trouves).toEqual([]);
});
