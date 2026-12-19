import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Lot 5 de la V2 : « Comment je me sens » (etats-v2.html). Mêmes tests que le lot 4, appliqués aux états.
// Lancement : npx playwright test tests/v2-etats.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/etats-v2.html';
const TETE = 'Je ne sais pas ce que je ressens';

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
const exact = (page, nom) => page.locator('.nora-choix-item').filter({ has: page.locator('.nora-choix-nom', { hasText: new RegExp('^' + nom.replace(/[()*+?.]/g, '\\$&') + '$') }) });

test('35 états : « Je ne sais pas » seul en tête, puis 3 groupes (15, 10, 9) ; un seul h1 ; rien de « sécurité »', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Comment je me sens');
  expect(await page.locator('h2').allTextContents()).toEqual(['Dans mon corps', 'Saturation et blocage', 'Émotions']);
  expect(await page.locator('#tete .nora-choix-item').count()).toBe(1);
  expect(await page.locator('#tete .nora-choix-nom').textContent()).toBe(TETE);
  const parGroupe = await page.locator('#liste .nora-groupe').evaluateAll((gs) => gs.map((g) => g.querySelectorAll('.nora-choix-item').length));
  expect(parGroupe).toEqual([15, 10, 9]);
  expect(await page.locator('.nora-choix-item').count()).toBe(35);
  expect(await page.locator('ul > li > button.nora-choix-item').count()).toBe(35);
  // La tête est avant tout le reste dans la page
  const premier = await page.locator('.nora-choix-nom').first().textContent();
  expect(premier).toBe(TETE);
  expect(await page.getByText('Pour ma sécurité').count()).toBe(0);
  expect(await page.locator('main').count()).toBe(1);
});

test('« Je ne sais pas ce que je ressens » est plus grand que les autres choix', async ({ page }) => {
  await ouvrir(page);
  const m = (s) => page.locator(s).first().evaluate((e) => ({ h: e.getBoundingClientRect().height, f: parseFloat(getComputedStyle(e).fontSize) }));
  const tete = await m('#tete .nora-choix-item');
  const autre = await m('#liste .nora-choix-item');
  expect(tete.h).toBeGreaterThan(autre.h);
  expect(tete.f).toBeGreaterThan(autre.f);
});

test('cocher, décocher, revenir, retrouver : chaque choix est écrit tout de suite, avec son identifiant', async ({ page }) => {
  await ouvrir(page);
  const triste = ligne(page, 'Triste');
  await expect(triste).toHaveAttribute('aria-pressed', 'false');
  await triste.click();
  await expect(triste).toHaveAttribute('aria-pressed', 'true');
  expect(await stocke(page, 'currentEtats')).toEqual([{ id: 'triste', label: 'Triste', icon: expect.any(String) }]);
  await page.reload();
  await expect(ligne(page, 'Triste')).toHaveAttribute('aria-pressed', 'true');
  await ligne(page, 'Triste').click();
  expect(await stocke(page, 'currentEtats')).toEqual([]);
});

test('« Je ne sais pas » : écrit dans currentEtats avec son identifiant à part, jamais compté dans les statistiques', async ({ page }) => {
  await ouvrir(page);
  await page.locator('#tete .nora-choix-item').click();
  expect(await stocke(page, 'currentEtats')).toEqual([{ id: 'ressenti-inconnu', label: TETE, icon: expect.any(String) }]);
  await expect(page.locator('#compteur')).toHaveText('1 choisi');
  const hors = await page.evaluate(() => ({
    id: horsStats({ id: 'ressenti-inconnu', label: 'x' }),
    texte: horsStats({ label: 'Je ne sais pas ce que je ressens' }),
    autre: horsStats({ id: 'triste', label: 'Triste' }),
  }));
  expect(hors).toEqual({ id: true, texte: true, autre: false });
});

test('lecteur d\'écran : aria-pressed sur chacun des 35 choix, compteur « 3 choisis » dans une zone polie', async ({ page }) => {
  await ouvrir(page);
  const compteur = page.locator('#compteur');
  await expect(compteur).toHaveAttribute('role', 'status');
  await expect(compteur).toHaveAttribute('aria-live', 'polite');
  await expect(compteur).toHaveText('Aucun choisi');
  await ligne(page, 'Triste').click();
  await expect(compteur).toHaveText('1 choisi');
  await ligne(page, 'En colère').click();
  await ligne(page, "J'ai peur").click();
  await expect(compteur).toHaveText('3 choisis');
  expect(await page.locator('.nora-choix-item[aria-pressed]').count()).toBe(35);
  expect(await page.locator('.nora-choix-emoji:not([aria-hidden="true"])').count()).toBe(0);
  expect(await page.locator('.nora-choix-coche:not([aria-hidden="true"])').count()).toBe(0);
});

test('faire défiler ne change rien', async ({ page }) => {
  await ouvrir(page);
  await ligne(page, 'Triste').click();
  const avant = await stocke(page, 'currentEtats');
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(50); }
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.locator('.nora-choix-item[aria-pressed="true"]').count()).toBe(1);
  expect(await stocke(page, 'currentEtats')).toEqual(avant);
});

test('accord : les 4 états à tournure et les mots en (e) suivent le profil ; « En surcharge » reste sans accord, le texte enregistré est celui qu\'on lit', async ({ page }) => {
  const cas = [
    ['feminin', 'Surchargée', 'Tendue (tension musculaire)', 'Fatiguée'],
    ['masculin', 'Surchargé', 'Tendu (tension musculaire)', 'Fatigué'],
    ['neutre', 'En surcharge', 'Mes muscles sont tendus', 'Fatigué(e)'],
  ];
  for (const [accord, surcharge, tendu, fatigue] of cas) {
    await ouvrir(page, { profilAccord: accord });
    const noms = await page.locator('.nora-choix-nom').allTextContents();
    expect(noms, accord).toContain(surcharge);
    expect(noms, accord).toContain(tendu);
    expect(noms, accord).toContain(fatigue);
    await exact(page, surcharge).click();
    await exact(page, tendu).click();
    expect(await stocke(page, 'currentEtats'), accord).toEqual([
      { id: 'tendu', label: tendu, icon: expect.any(String) },
      { id: 'surcharge', label: surcharge, icon: expect.any(String) },
    ]);
  }
  // Sans réponse : sans accord
  await ouvrir(page);
  const noms = await page.locator('.nora-choix-nom').allTextContents();
  expect(noms).toContain('En surcharge');
  expect(noms).toContain('Mes muscles sont tendus');
});

test('changer d\'accord ne coupe pas le choix en deux : l\'identifiant retrouve l\'état', async ({ page }) => {
  await ouvrir(page, { profilAccord: 'feminin', currentEtats: [{ id: 'surcharge', label: 'Surchargée', icon: '🤯' }] });
  await expect(exact(page, 'Surchargée')).toHaveAttribute('aria-pressed', 'true');
  await ouvrir(page, { profilAccord: 'neutre', currentEtats: [{ id: 'surcharge', label: 'Surchargée', icon: '🤯' }] });
  await expect(exact(page, 'En surcharge')).toHaveAttribute('aria-pressed', 'true');
});

test('choix déjà faits avec l\'ancienne liste : retrouvés par leur texte, même avec « (e) »', async ({ page }) => {
  await ouvrir(page, { currentEtats: [{ label: 'Triste', icon: '😢' }, { label: 'Surchargé(e)', icon: '🤯' }, { label: 'Tendu(e) (tension musculaire)', icon: '💪' }, { label: TETE, icon: '🤷' }] });
  await expect(ligne(page, 'Triste')).toHaveAttribute('aria-pressed', 'true');
  await expect(exact(page, 'En surcharge')).toHaveAttribute('aria-pressed', 'true');
  await expect(exact(page, 'Mes muscles sont tendus')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tete .nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#compteur')).toHaveText('4 choisis');
});

test('« Tout enlever » puis « Les remettre » : sans fenêtre, sur la ligne du compteur, focus suivi', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('#btn-enlever')).toBeHidden();
  await ligne(page, 'Triste').click();
  await ligne(page, 'En colère').click();
  await page.locator('#tete .nora-choix-item').click();
  await expect(page.locator('#compteur')).toHaveText('3 choisis');
  const avant = await stocke(page, 'currentEtats');

  await page.locator('#btn-enlever').click();
  expect(await page.locator('.nora-modal.visible, .nora-modal-overlay.visible, [role="dialog"]:visible').count()).toBe(0);
  await expect(page.locator('#compteur')).toHaveText('Aucun choisi');
  expect(await stocke(page, 'currentEtats')).toEqual([]);
  await expect(page.locator('#btn-enlever')).toBeHidden();
  await expect(page.locator('#btn-remettre')).toBeVisible();
  await expect(page.locator('#btn-remettre')).toBeFocused();
  const y = (s) => page.locator(s).evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(Math.abs((await y('#btn-remettre')) - (await y('#compteur')))).toBeLessThan(20);

  await page.locator('#btn-remettre').click();
  await expect(page.locator('#compteur')).toHaveText('3 choisis');
  expect(await stocke(page, 'currentEtats')).toEqual(avant);
  await expect(page.locator('#btn-remettre')).toBeHidden();
  await expect(page.locator('#btn-enlever')).toBeFocused();

  await page.locator('#btn-enlever').click();
  await ligne(page, 'Triste').click();
  await expect(page.locator('#btn-remettre')).toBeHidden();
});

test('un seul bouton « Enregistrer » ; pas de « Tout effacer » ; il revient à la page d\'où l\'on vient', async ({ page }) => {
  await preparer(page);
  await page.goto('/ma-carte.html');
  await page.evaluate(() => { location.href = '/etats-v2.html'; });
  await expect(page.locator('#btn-enregistrer')).toBeVisible();
  expect(await page.getByRole('button', { name: 'Enregistrer' }).count()).toBe(1);
  expect(await page.getByText('Tout effacer').count()).toBe(0);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
});

test('« Si ça ne passe pas : Urgence » : caché au départ, sous « J\'ai du mal à respirer » seulement quand il est choisi, dessiné comme un bouton', async ({ page }) => {
  await ouvrir(page);
  const lien = page.locator('.lien-urgence');
  await expect(lien).toHaveCount(1);
  await expect(lien).toBeHidden();
  await ligne(page, "J'ai du mal à respirer").click();
  await expect(lien).toBeVisible();
  await expect(lien).toHaveText('Si ça ne passe pas : Urgence');
  await expect(lien).toHaveAttribute('href', 'urgence.html');
  // Juste sous la ligne « J'ai du mal à respirer », dans le même élément de liste
  expect(await lien.evaluate((a) => a.previousElementSibling.textContent)).toContain("J'ai du mal à respirer");
  // Dessiné comme un bouton : bordure, au moins 44 px de haut, texte centré, pas de soulignement
  const st = await lien.evaluate((a) => { const s = getComputedStyle(a); return { h: a.getBoundingClientRect().height, b: s.borderTopWidth, t: s.textAlign, u: s.textDecorationLine }; });
  expect(st.h).toBeGreaterThanOrEqual(44);
  expect(parseFloat(st.b)).toBeGreaterThanOrEqual(2);
  expect(st.t).toBe('center');
  expect(st.u).toBe('none');
  // Atteignable au clavier juste après la ligne
  await ligne(page, "J'ai du mal à respirer").focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.className)).toContain('lien-urgence');
  // Il disparaît quand on enlève l'état, et revient au rechargement si l'état est enregistré
  await ligne(page, "J'ai du mal à respirer").click();
  await expect(lien).toBeHidden();
  await ligne(page, "J'ai du mal à respirer").click();
  await page.reload();
  await expect(page.locator('.lien-urgence')).toBeVisible();
});

test('réglages de la situation : visibles, ordre, états ajoutés dans « Ajoutés par moi »', async ({ page }) => {
  await ouvrir(page, {
    profilActuel: 'travail',
    contexte_travail: {
      etats: {
        inclure: true,
        visibles: ['triste', 'colere', 'peur', 'custom_1'],
        ordre: ['peur', 'triste'],
        personnalisees: [{ id: 'custom_1', emoji: '🌀', nom: 'Dans le brouillard', custom: true }, { id: 'custom_2', emoji: '🪑', nom: 'Caché', custom: true }],
      },
    },
  });
  const noms = await page.locator('.nora-choix-nom').allTextContents();
  expect(noms).toEqual(["J'ai peur", 'Triste', 'En colère', 'Dans le brouillard']);
  expect(await page.locator('h2').allTextContents()).toEqual(['Émotions', 'Ajoutés par moi']);
  await ligne(page, 'Dans le brouillard').click();
  expect(await stocke(page, 'currentEtats')).toEqual([{ id: 'custom_1', label: 'Dans le brouillard', icon: '🌀' }]);
  await page.reload();
  await expect(ligne(page, 'Dans le brouillard')).toHaveAttribute('aria-pressed', 'true');
});

test('liste « visibles » vide et jamais réglée : les 35 sont visibles ; réglée vide : aucun', async ({ page }) => {
  await ouvrir(page, { profilActuel: 'maison', contexte_maison: { etats: { inclure: true, visibles: [], personnalisees: [] } } });
  expect(await page.locator('.nora-choix-item').count()).toBe(35);
  await preparer(page, { profilActuel: 'maison', contexte_maison: { _userConfigured: true, etats: { inclure: true, visibles: [], personnalisees: [] } } });
  await page.goto(URL);
  await expect(page.locator('#btn-enregistrer')).toBeVisible();
  expect(await page.locator('.nora-choix-item').count()).toBe(0);
});

test('les 4 situations de départ : tous les états y sont, « Je ne sais pas » aussi', async ({ page }) => {
  await ouvrir(page, { profilActuel: 'exterieur' });
  expect(await page.locator('.nora-choix-item').count()).toBe(35);
  expect(await page.locator('#tete .nora-choix-item').count()).toBe(1);
});

test('images dans les listes : « Avec emojis » au départ, « Sans image » masque les emojis, les mots restent', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('.nora-choix-emoji').first()).toBeVisible();
  await ouvrir(page, { profilPictos: 'sans' });
  await expect(page.locator('.nora-choix-emoji').first()).toBeHidden();
  await expect(page.locator('.nora-choix-nom').first()).toBeVisible();
  expect(await page.locator('.nora-groupe-titre img, .nora-groupe-titre svg').count()).toBe(0);
});

test('sécurité : un état ajouté avec du HTML et un identifiant piégé s\'affichent comme du texte', async ({ page }) => {
  const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';
  await ouvrir(page, { contexte_exterieur: { etats: { inclure: true, visibles: ['custom_x'], personnalisees: [{ id: 'custom_x', emoji: IMG, nom: IMG }] } } });
  await expect(page.locator('.nora-choix-nom')).toHaveText(IMG);
  expect(await page.evaluate(() => window.__pirate || 0)).toBe(0);
  expect(await page.locator('.nora-choix-item img').count()).toBe(0);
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
  const source = fs.readFileSync('etats-v2.html', 'utf8');
  const style = source.slice(source.indexOf('<style>'), source.indexOf('</style>'));
  expect(style).not.toMatch(/font-size:\s*[\d.]+px/);
  await ouvrir(page);
  const taille = (s) => page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const avant = { nom: await taille('#liste .nora-choix-nom'), tete: await taille('#tete .nora-choix-nom'), h1: await taille('h1'), groupe: await taille('.nora-groupe-titre'), compteur: await taille('#compteur') };
  await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
  expect(await taille('#liste .nora-choix-nom')).toBeCloseTo(avant.nom * 1.5, 0);
  expect(await taille('#tete .nora-choix-nom')).toBeCloseTo(avant.tete * 1.5, 0);
  expect(await taille('h1')).toBeCloseTo(avant.h1 * 1.5, 0);
  expect(await taille('.nora-groupe-titre')).toBeCloseTo(avant.groupe * 1.5, 0);
  expect(await taille('#compteur')).toBeCloseTo(avant.compteur * 1.5, 0);
});

test('au clavier : Tab dans l\'ordre, Espace et Entrée choisissent, focus visible de 3 px', async ({ page }) => {
  await ouvrir(page);
  const attendus = await page.evaluate(() => Array.from(document.querySelectorAll('button, a[href]')).filter((e) => e.tabIndex >= 0 && e.offsetParent !== null).length);
  expect(attendus).toBe(1 + 35 + 1); // Accueil, 35 états, Enregistrer (le lien Urgence est caché)
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))).toBe('Accueil');
  await page.keyboard.press('Tab');
  const premier = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { texte: e.textContent, vu: e.matches(':focus-visible'), w: s.outlineWidth, st: s.outlineStyle }; });
  expect(premier.texte).toContain(TETE);
  expect(premier.vu && premier.w === '3px' && premier.st === 'solid').toBe(true);
  await page.keyboard.press('Space');
  await expect(page.locator('#tete .nora-choix-item')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('#tete .nora-choix-item')).toHaveAttribute('aria-pressed', 'false');
});

test('axe-core : aucune violation (contrastes compris), avec des choix faits et le lien Urgence visible', async ({ page }) => {
  await ouvrir(page, { currentEtats: [{ id: 'difficulte-respirer', label: "J'ai du mal à respirer" }, { id: 'ressenti-inconnu', label: TETE }, { label: 'Triste' }] });
  await expect(page.locator('.lien-urgence')).toBeVisible();
  await page.addScriptTag({ path: AXE });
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
    const ecarts = await page.evaluate(() => Array.from(document.querySelectorAll('#liste ul, #tete')).flatMap((ul) => {
      const li = Array.from(ul.children).map((e) => e.getBoundingClientRect());
      return li.slice(1).map((r, i) => r.top - li[i].bottom);
    }));
    for (const e of ecarts) expect(e).toBeGreaterThanOrEqual(8 - 0.5);
  });

  for (const texte150 of [false, true]) {
    test(`pas de défilement latéral, rien de coupé, en-tête et bas qui défilent s'ils sont trop grands — ${t.nom}${texte150 ? ', texte 150 %' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: t.width, height: t.height });
      await ouvrir(page, { currentEtats: [{ label: 'Triste' }, { label: 'En colère' }, { label: "J'ai peur" }] });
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

test('la V2 est construite à côté : aucune page actuelle ne pointe vers etats-v2.html', async () => {
  const racine = path.resolve('.');
  const fichiers = fs.readdirSync(racine).filter((f) => /\.(html|js|webmanifest)$/.test(f) && f !== 'etats-v2.html' && f !== 'ma-carte.html' && f !== 'sw.js');
  const trouves = fichiers.filter((f) => fs.readFileSync(path.join(racine, f), 'utf8').includes('etats-v2'));
  expect(trouves).toEqual([]);
});
