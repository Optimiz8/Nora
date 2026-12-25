import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';

// Tests du mode hors ligne et des mises à jour.
// Ce fichier lance son propre petit serveur, qui sert les fichiers comme GitHub Pages
// (adresses inchangées) et peut publier une « version B » de sw.js pour tester les mises à jour.
// Lancement : npx playwright test tests/offline.spec.js

/* ---------- Lecture de sw.js et des pages, côté disque ---------- */
const ROOT = process.cwd();
const SW_SOURCE = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const STATIC_ASSETS = eval(SW_SOURCE.match(/const STATIC_ASSETS = (\[[\s\S]*?\]);/)[1])
  .map(u => u.replace(/^\.\//, ''));
const CACHE_VERSION = SW_SOURCE.match(/const CACHE_VERSION = '([^']+)'/)[1];
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const SW_VERSION_B = SW_SOURCE.replace(`'${CACHE_VERSION}'`, `'nora-test-version-B'`);
const PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && f !== 'preview-logo.html');
// Pages qui renvoient ailleurs quand il manque un paramètre dans l'adresse (comportement voulu)
const PAGES_WITH_PARAMS = ['contexte-detail.html'];
// Anciennes pages V1 qui renvoient vers la V2 (lot 16, retirées au lot 17) : le titre attendu est celui de la page d'arrivée.
const REDIRECTIONS = {
  'carte.html': 'urgence.html', 'recap.html': 'ma-carte.html', 'carte-config.html': 'contextes-liste.html',
  'contexte-commun.html': 'contextes-liste.html', 'recap-exemple.html': 'contextes-liste.html',
  'cartes-com-config.html': 'cartes-communication.html',
};

function titleOf(page) {
  return fs.readFileSync(path.join(ROOT, page), 'utf8').match(/<title>([^<]*)<\/title>/)[1].trim();
}

/* ---------- Serveur de test ---------- */
const PORT = 8095 + Number(process.env.TEST_PARALLEL_INDEX || 0); // un port par copie du test
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.opus': 'audio/ogg',
};
let swBody = null; // null = vrai sw.js ; sinon, version publiée par le test
let networkDown = false; // true = le serveur refuse toute connexion (réseau coupé)
let server;

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    if (networkDown) return req.socket.destroy();
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const headers = { 'Cache-Control': 'no-store' };
    if (p === '/sw.js' && swBody !== null) {
      res.writeHead(200, { ...headers, 'Content-Type': TYPES['.js'] });
      return res.end(swBody);
    }
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { ...headers, 'Content-Type': TYPES['.html'] });
      return res.end(fs.readFileSync(path.join(ROOT, '404.html')));
    }
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(PORT, resolve));
});
test.afterAll(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); });
test.afterEach(() => { swBody = null; networkDown = false; });

// Coupe vraiment le réseau : celui de la page (setOffline, qui règle navigator.onLine)
// et celui du Service Worker (le serveur refuse les connexions).
async function goOffline(context) {
  await context.setOffline(true);
  networkDown = true;
}
test.use({ baseURL: `http://localhost:${PORT}` });

/* ---------- Installe Nora en ligne, comme une première visite ---------- */
async function installNora(page, { onboarding = true } = {}) {
  if (onboarding) {
    await page.addInitScript(() => {
      if (!localStorage.getItem('onboardingDone')) localStorage.setItem('onboardingDone', 'true');
    });
  }
  await page.goto('/index.html');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 60000 });
}

test.describe('Liste du pré-cache (sw.js)', () => {
  test('chaque page de l\'app est dans la liste', () => {
    const missing = PAGES.filter(p => !STATIC_ASSETS.includes(p));
    expect(missing, 'pages absentes de STATIC_ASSETS').toEqual([]);
  });

  test('chaque fichier de la liste existe', () => {
    const absent = STATIC_ASSETS.filter(u => u && !fs.existsSync(path.join(ROOT, u)));
    expect(absent, 'fichiers listés mais absents du dossier').toEqual([]);
  });

  test('chaque fichier local utilisé par une page est dans la liste', () => {
    const missing = new Set();
    for (const p of PAGES) {
      const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
      for (const m of html.matchAll(/(?:src|href)=["']([^"'#?]+)["']/g)) {
        const u = m[1].replace(/^\.\//, '');
        if (/^(https?:|mailto:|tel:|sms:|data:|javascript:|')/.test(u) || u.includes('${') || u.includes('+')) continue;
        if (u.startsWith('assets/audio/')) continue; // sons : cache à part
        if (!STATIC_ASSETS.includes(u)) missing.add(`${u} (dans ${p})`);
      }
    }
    expect([...missing], 'fichiers utilisés mais pas mis en cache').toEqual([]);
  });
});

test.describe('Hors ligne, réseau coupé', () => {
  test.describe.configure({ timeout: 180000 });

  test('toutes les pages s\'ouvrent hors ligne', async ({ page, context }) => {
    await installNora(page);
    await goOffline(context);

    for (const p of PAGES.filter(p => p !== '404.html' && !PAGES_WITH_PARAMS.includes(p))) {
      await page.goto('/' + p);
      await expect(page, `${p} hors ligne`).toHaveTitle(titleOf(REDIRECTIONS[p] || p));
    }
  });

  test('les pages avec « ?… » dans l\'adresse s\'ouvrent hors ligne', async ({ page, context }) => {
    await installNora(page);
    await goOffline(context);

    const cases = [
      ['enregistrement-crise.html?mode=nouveau&retour=index', 'enregistrement-crise.html'],
      ['enregistrement-crise.html?mode=nouveau&retour=journal', 'enregistrement-crise.html'],
      ['ma-carte.html?s=maison', 'ma-carte.html'],
    ];
    for (const [url, file] of cases) {
      await page.goto('/' + url);
      await expect(page, `${url} hors ligne`).toHaveTitle(titleOf(file));
    }
    // Le titre des réglages d'une situation porte son nom.
    await page.goto('/contexte-detail.html?id=maison');
    await expect(page, 'contexte-detail.html?id=maison hors ligne').toHaveTitle('Nora – Réglages de Maison');
  });

  test('une page inconnue affiche la page 404 hors ligne', async ({ page, context }) => {
    await installNora(page);
    await goOffline(context);
    await page.goto('/page-qui-n-existe-pas.html');
    await expect(page).toHaveTitle(titleOf('404.html'));
  });
});

/* ---------- Sons hors ligne ---------- */

// Le vrai filtre de sw.js, lancé hors du navigateur : renvoie les adresses qu'il accepte de télécharger.
async function adressesAcceptees(urls) {
  const ecoute = {}, attentes = [], demandes = [];
  const self = { location: new URL(`http://localhost:${PORT}/sw.js`), addEventListener: (type, f) => { ecoute[type] = f; } };
  vm.runInNewContext(SW_SOURCE, { self, URL, console, caches: { open: async () => ({ put: async () => {} }) }, fetch: async (u) => { demandes.push(u); return { ok: true }; } });
  ecoute.message({ data: { type: 'CACHE_AUDIO', urls }, waitUntil: (p) => attentes.push(p) });
  await Promise.all(attentes);
  return demandes;
}

test.describe('Sons hors ligne', () => {
  test.describe.configure({ timeout: 180000 });

  test('un son jamais écouté se lance réseau coupé, après une visite de Sons en ligne', async ({ page, context }) => {
    await installNora(page);
    await page.goto('/sons.html');
    const enCache = () => page.evaluate(async () => {
      const cles = await (await caches.open('nora-audio-stable')).keys();
      return cles.some(r => /\/orage\.(opus|mp3)$/.test(r.url));
    });
    await expect.poll(enCache, { message: 'orage mis en cache', timeout: 60000 }).toBe(true);
    await goOffline(context);
    await page.goto('/sons.html');
    await page.locator('.card', { hasText: /^\s*Orage\s*$/ }).click();
    await expect.poll(() => page.evaluate(() => document.getElementById('audio').currentTime), { message: 'le son avance' }).toBeGreaterThan(0.3);
    expect(await page.evaluate(() => document.getElementById('audio').error)).toBeNull();
  });

  for (const format of ['opus', 'mp3']) {
    test(`chaque adresse demandée par sons.html et sw-register.js passe le filtre (navigateur qui lit ${format})`, async ({ page }) => {
      // Les demandes sont notées au lieu d'être envoyées : aucun son n'est téléchargé.
      await page.addInitScript((lireOpus) => {
        window.demandes = [];
        ServiceWorker.prototype.postMessage = function (m) { if (m.type === 'CACHE_AUDIO') window.demandes.push(m.urls); };
        HTMLMediaElement.prototype.canPlayType = () => (lireOpus ? 'probably' : '');
      }, format === 'opus');
      await installNora(page);
      await page.evaluate(() => localStorage.setItem('mixerPresets', JSON.stringify([{ id: '1', name: 'Mix', volumes: { "nuit d'été": 40, 'orage': 20, 'train': 0 } }])));
      await page.goto('/sons.html');
      // sons.html en envoie deux (à l'ouverture, puis 3 s après), sw-register.js une (les préréglages).
      await expect.poll(() => page.evaluate(() => window.demandes.length), { timeout: 20000 }).toBe(3);
      const listes = await page.evaluate(() => window.demandes);
      expect(listes.map(l => l.length).sort((a, b) => a - b)).toEqual([2, 28, 28]);
      for (const urls of listes) {
        expect(await adressesAcceptees(urls)).toEqual(urls);
        for (const u of urls) expect(fs.existsSync(path.join(ROOT, u)), u).toBe(true);
      }
      expect(listes.filter(l => l.length === 28).flat().every(u => u.endsWith('.' + format))).toBe(true);
    });
  }
});

test.describe('Mise à jour', () => {
  test.describe.configure({ timeout: 180000 });

  test('une nouvelle version attend pendant une crise, puis s\'installe depuis l\'accueil hors crise', async ({ page, context }) => {
    await installNora(page);

    // Version B publiée : sw.js change de numéro de cache
    swBody = SW_VERSION_B; // la version B est publiée

    // Une crise est en cours
    await page.evaluate(() => localStorage.setItem('criseEnCours', 'true'));
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update();
    });
    await page.waitForFunction(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      return !!reg.waiting;
    }, null, { timeout: 60000, polling: 500 });

    // Pendant la crise : l'accueil et les autres pages restent sur la version A
    for (const p of ['index.html', 'ma-carte.html', 'index.html']) {
      await page.goto('/' + p);
      await page.waitForTimeout(500);
    }
    // Si la version B s'était activée, elle aurait supprimé le cache de la version A.
    // (On ne vérifie pas « en attente » : sous charge, le navigateur peut réinstaller
    // la version B une seconde fois, ce qui ne change rien à la version qui sert les pages.)
    const duringCrisis = await page.evaluate(() => caches.keys());
    expect(duringCrisis, 'la version A doit rester active pendant la crise').toContain(STATIC_CACHE);

    // Fin de crise : à l'ouverture de l'accueil, la version B s'active (un seul rechargement)
    await page.evaluate(() => localStorage.removeItem('criseEnCours'));
    let loads = 0;
    page.on('load', () => { loads++; });
    await page.goto('/index.html');
    const keysNow = async () => {
      try { return await page.evaluate(() => caches.keys()); } catch (e) { return null; } // page en train de recharger
    };
    await expect.poll(keysNow, { timeout: 30000 }).toContain('nora-test-version-B-static');
    await expect.poll(keysNow, { timeout: 15000 }).not.toContain(STATIC_CACHE);
    await page.waitForTimeout(3000);
    expect(loads, 'au plus un rechargement pour la mise à jour').toBeLessThanOrEqual(2);
  });

  test('une mise à jour n\'est jamais appliquée depuis une autre page que l\'accueil', async ({ page, context }) => {
    await installNora(page);
    swBody = SW_VERSION_B; // la version B est publiée
    await page.goto('/recap.html');
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting,
      null, { timeout: 60000, polling: 500 });
    await page.goto('/carte.html');
    await page.waitForTimeout(1000);
    const keys = await page.evaluate(() => caches.keys());
    expect(keys, 'la version A doit rester active hors de l\'accueil').toContain(STATIC_CACHE);
  });
});

test.describe('Mémoire vide', () => {
  test('le tutoriel s\'affiche, avec « Passer » dès le premier écran', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page).toHaveURL(/tutoriel\.html/);
    const skip = page.getByRole('button', { name: 'Passer et aller à l\'accueil' });
    await expect(skip).toBeVisible();
    await skip.click();
    await expect(page).toHaveURL(/index\.html/);
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/index\.html/);
  });
});

test.describe('Protection des données (navigator.storage.persist)', () => {
  async function spyPersist(page) {
    await page.addInitScript(() => {
      window.__persistCalls = 0;
      if (navigator.storage) {
        navigator.storage.persisted = () => Promise.resolve(false);
        navigator.storage.persist = () => { window.__persistCalls++; return Promise.resolve(true); };
      }
      if (!localStorage.getItem('onboardingDone')) localStorage.setItem('onboardingDone', 'true');
    });
  }

  test('demandée à l\'ouverture de l\'accueil hors crise', async ({ page }) => {
    await spyPersist(page);
    await page.goto('/index.html');
    await expect.poll(() => page.evaluate(() => window.__persistCalls)).toBe(1);
  });

  test('jamais demandée pendant une crise, ni sur une autre page', async ({ page }) => {
    await spyPersist(page);
    await page.addInitScript(() => localStorage.setItem('criseEnCours', 'true'));
    await page.goto('/index.html');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__persistCalls)).toBe(0);
    await page.goto('/carte.html');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__persistCalls)).toBe(0);
  });
});

test.describe('Réinitialiser', () => {
  test.describe.configure({ timeout: 180000 });

  test('connecté : la copie hors ligne est effacée puis retéléchargée', async ({ page }) => {
    await installNora(page);
    await page.evaluate(async (name) => {
      const c = await caches.open(name);
      await c.put('/fichier-piege.js', new Response('piège'));
      await c.put(new URL('./index.html', location.href).href, new Response('piège', { headers: { 'Content-Type': 'text/html' } }));
    }, STATIC_CACHE);

    await page.goto('/parametres.html');
    await page.evaluate(() => resetAllData());
    await page.waitForURL(/index\.html|tutoriel\.html/, { timeout: 15000 });

    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 60000 });
    // La copie neuve est téléchargée en arrière-plan, puis remplace l'ancienne.
    await expect.poll(() => page.evaluate(() => caches.keys().then(k => k.join())), { timeout: 60000 }).toBe(STATIC_CACHE);
    await expect.poll(() => page.evaluate(() => caches.match('/fichier-piege.js').then(r => !!r)), { message: 'le fichier piégé doit avoir disparu', timeout: 60000 }).toBe(false);
    await expect.poll(() => page.evaluate(() => caches.match('./index.html').then(r => r.text())), { message: 'une page modifiée est remplacée' }).not.toBe('piège');
    const hasIndex = await page.evaluate(() => caches.match('./index.html').then(r => !!r));
    expect(hasIndex, 'la copie hors ligne est retéléchargée').toBe(true);
  });

  test('wifi sans internet : données effacées, et Nora s\'ouvre encore, Urgence comprise', async ({ page }) => {
    await installNora(page);
    await page.evaluate(() => {
      localStorage.setItem('userPrenom', 'Alice');
      localStorage.setItem('journalCrises', '[{"horodatage":"2026-12-01T10:00:00.000Z"}]');
      sessionStorage.setItem('ecrireTexte', 'Un texte à moi');
    });
    await page.goto('/parametres.html');
    networkDown = true; // le téléphone se dit connecté (navigator.onLine), mais rien ne répond
    expect(await page.evaluate(() => navigator.onLine)).toBe(true);
    await page.evaluate(() => resetAllData());
    await page.waitForURL(/index\.html|tutoriel\.html/, { timeout: 15000 });
    await expect(page).toHaveTitle(/Nora/);
    const reste = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));
    expect(reste).not.toContain('Alice');
    expect(reste).not.toContain('horodatage');
    expect(reste).not.toContain('Un texte à moi');
    for (const p of ['urgence.html', 'index.html', 'parametres.html']) {
      await page.goto('/' + p);
      await expect(page, `${p} après la réinitialisation`).toHaveTitle(p === 'index.html' ? /Nora/ : titleOf(p));
    }
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([STATIC_CACHE]);
  });

  test('hors ligne : la copie hors ligne est gardée (Nora reste utilisable)', async ({ page, context }) => {
    await installNora(page);
    await page.goto('/parametres.html');
    await goOffline(context);
    await page.evaluate(() => resetAllData());
    await page.waitForURL(/index\.html|tutoriel\.html/, { timeout: 15000 });
    await expect(page).toHaveTitle(/Nora/);
    const keys = await page.evaluate(() => caches.keys());
    expect(keys).toContain(STATIC_CACHE);
  });
});
