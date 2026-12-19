import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import os from 'os';
import zlib from 'zlib';

// Sécurité : rien de ce qui est écrit dans Nora ne doit s'exécuter comme du code.
// Les données piégées doivent s'afficher telles quelles, sur toutes les pages.
// Lancement : npx playwright test tests/securite.spec.js
// Utilise le Google Chrome installé sur l'ordinateur (aucun téléchargement).

// Le mode hors ligne (service worker) est coupé : le serveur de test raccourcit les adresses,
// ce qui le perturberait, et ce n'est pas ce que ce fichier vérifie.
test.use({ channel: 'chrome', viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });

const AMI = 'Bob <ami>';
const ET = 'a < b & c';
// S'il est interprété comme du HTML, ce texte crée une image dont l'erreur incrémente window.__pirate.
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';
// Sort d'un attribut entre guillemets, puis crée la même image.
const ATTR = 'x"><img src=x onerror="window.__pirate=(window.__pirate||0)+1">';
// Sort d'une chaîne JavaScript écrite dans un attribut.
const JS = "'); window.__pirate=1; ('";
const CTX = 'Train <rapide>';

// Crises récentes (toutes dans les 7 derniers jours) pour qu'elles entrent dans la période des statistiques.
function entree(i) {
  const d = new Date(Date.now() - (i + 1) * 12 * 3600 * 1000);
  return {
    horodatage: d.toISOString(),
    profil: 'custom_17',
    typeCrise: 'Sensoriel',
    typeManifestation: 'Meltdown',
    intensite: 7,
    duree: ET,
    declencheurs: [{ nom: 'Divers — ' + AMI, intensite: 8 }, { nom: 'Divers — ' + JS, intensite: 6 }],
    remarques: IMG,
    besoins: [{ label: ET, icon: ATTR }],
    etats: [{ label: AMI, icon: '😰' }],
    capacites: { impossible: [IMG], difficile: [], possible: [], incertain: [] },
    energie: 4, chargeMentale: 6, chargeSociale: 3,
  };
}

const PERSO = {
  presentation: { inclure: true, texte: '' },
  capacites: { inclure: true, visibles: ['parler', 'perso_cap'], personnalisees: [{ id: 'perso_cap', emoji: '✋', nom: IMG, custom: true }] },
  besoins: { inclure: true, visibles: ['boire', 'perso_bes'], personnalisees: [{ id: 'perso_bes', emoji: ATTR, nom: ET, custom: true }] },
  etats: { inclure: true, visibles: ['perso_eta'], personnalisees: [{ id: 'perso_eta', emoji: '🌀', nom: AMI, custom: true }] },
  contacts: { inclure: true, selection: [1] },
  medical: { inclure: true },
};

const DONNEES = {
  onboardingDone: 'true', tutorielContextesFait: 'true', carteConfigured: 'true',
  userPrenom: 'Alice', userNom: ATTR,
  contactsUrgence: JSON.stringify([{ id: 1, nom: AMI, lien: ET, telephone: '06 00 00 00 00', remarque: IMG }]),
  carteContacts: JSON.stringify([1]),
  carteContactsInitialized: 'true',
  carteConsignes: AMI, carteInformations: ET, cartePresentation: IMG, carteRemarques: IMG,
  carteShowIdentity: 'true', carteShowContacts: 'true', carteShowInformations: 'true', carteShowConsignes: 'true', carteMedical: 'true',
  infosMedicales: JSON.stringify({ groupeSanguin: 'A+', traitements: IMG, antecedents: ET, autresInfos: AMI }),
  contextes: JSON.stringify([
    { id: 'maison', emoji: '🏠', nom: 'Maison', default: true },
    { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
    { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
    { id: 'secours', emoji: '🙏', nom: 'Secours', default: true },
    { id: 'custom_17', emoji: ATTR, nom: CTX, default: false },
  ]),
  contexte_messageUnique: 'false',
  contexte_maison: JSON.stringify(PERSO),
  contexte_commun: JSON.stringify(PERSO),
  contexte_custom_17: JSON.stringify(PERSO),
  // 12 crises : le profil de crise en demande au moins 10.
  journalCrises: JSON.stringify(Array.from({ length: 12 }, (_, i) => entree(i))),
  cartesCommunication: JSON.stringify([{ id: 'c1', emoji: ATTR, text: AMI, sousTexte: ET }]),
  cartesShowIcons: 'true',
  mixerPresets: JSON.stringify([{ id: 'p1', name: AMI, volumes: {} }]),
  playlistName: AMI, lienPlaylist: 'https://example.org/liste',
  breathingSessions: JSON.stringify([{ date: '2026-12-01', dureeMin: 5, programme: IMG }]),
  listeConseils: JSON.stringify([IMG]),
  // Crise en cours (pour besoins, états, capacités, récapitulatif)
  criseEnCours: 'true', profilActuel: 'maison', crisisStartTime: String(Date.now() - 600000),
  currentBesoins: JSON.stringify([{ label: ET, icon: ATTR }]),
  currentEtats: JSON.stringify([{ label: AMI, icon: IMG }]),
  currentCapacites: JSON.stringify({ impossible: [IMG], difficile: [], possible: [], incertain: [] }),
};

// Page → textes piégés qui doivent apparaître tels quels (même dans une fenêtre encore fermée).
// Avec des paramètres, l'adresse est écrite sans « .html » : le serveur de test les perdrait en la raccourcissant.
// Pages où il faut ouvrir une fenêtre pour voir les données.
const ACTIONS = {
  'sons.html': page => page.click('#openMixer'),
};

const PAGES = {
  'index.html': [CTX],
  'carte.html': [AMI, ET],
  'carte-config.html': [AMI],
  'contacts-urgence.html': [AMI, IMG],
  'contextes-liste.html': [CTX],
  'contexte-detail?id=maison': [AMI, ET, IMG],
  'contexte-commun.html': [AMI, ET, IMG],
  'contextes-liste-v2.html': [CTX],
  'contexte-detail-v2?id=custom_17': [CTX],
  'besoins.html': [ET],
  'besoins-v2.html': [ET],
  'etats-v2.html': [AMI],
  'capacites-v2.html': [IMG],
  'etats.html': [AMI],
  'capacites.html': [IMG],
  'recap.html': [AMI, ET],
  'recap-exemple.html': [],
  'enregistrement-crise?mode=edition&id=0&retour=journal': [AMI],
  'journal.html': [AMI, ET, IMG],
  'stats.html': [AMI],
  'stats-approfondie.html': [AMI],
  'profil-crise.html': [AMI],
  'cartes-communication.html': [AMI],
  'cartes-com-config.html': [AMI, ET],
  'sons.html': [AMI],
  'playlist.html': [AMI],
  'coherence.html': [],
  'conseils.html': [IMG],
  'timer.html': [],
  'mon-profil.html': [],
  'mon-profil-v2.html': [],
  'ecrire.html': [],
  'urgence.html': [AMI, ET, IMG],
  'ma-carte.html': [AMI, ET, IMG],
  'repondre.html': [],
  'comment-m-aider.html': [],
  'index-v2.html': [CTX],
  'prise-en-main-v2.html': [],
  'infos-medicales.html': [],
  'parametres.html': [],
  'confidentialite.html': [],
  'tutoriel.html': [],
  'a-propos.html': [],
  'faq.html': [],
  'fidgets.html': [],
  'harmonie-visuelle.html': [],
  'cliqueur.html': [],
  'Pop-it.html': [],
  'Slider.html': [],
  'lire.html': [],
};

async function preparer(page, donnees = DONNEES) {
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
  });
  await page.goto('/robots.txt');
  await page.evaluate(d => {
    localStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v);
  }, donnees);
}

// Texte de la page, fenêtres fermées comprises, sans le code des <script> et <style>.
async function texteDeLaPage(page) {
  return page.evaluate(() => {
    const copie = document.body.cloneNode(true);
    copie.querySelectorAll('script, style').forEach(el => el.remove());
    return copie.textContent;
  });
}

for (const [url, attendus] of Object.entries(PAGES)) {
  test(`affiche les données piégées en texte simple : ${url}`, async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    await preparer(page);
    await page.goto('/' + url);
    await page.waitForTimeout(800);
    if (ACTIONS[url]) { await ACTIONS[url](page); await page.waitForTimeout(300); }

    expect(await page.evaluate(() => window.__pirate), 'du code piégé s\'est exécuté').toBeUndefined();
    expect(await page.evaluate(() => window.__csp), 'la CSP a bloqué quelque chose').toEqual([]);
    expect(await page.locator('ami, rapide').count(), 'une balise piégée a été créée').toBe(0);

    const texte = await texteDeLaPage(page);
    for (const t of attendus) expect(texte, `« ${t} » doit s'afficher tel quel`).toContain(t);
    expect(erreurs, 'erreur JavaScript').toEqual([]);
  });
}

test('déclencheur avec apostrophe : le curseur d\'intensité fonctionne sans exécuter de code', async ({ page }) => {
  await preparer(page);
  await page.goto('/enregistrement-crise?mode=edition&id=0&retour=journal');
  await page.waitForTimeout(500);
  const curseurs = page.locator('input[type="range"]');
  for (let i = 0; i < await curseurs.count(); i++) {
    if (await curseurs.nth(i).isVisible()) await curseurs.nth(i).fill('3');
  }
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test.describe('playlist', () => {
  test('refuse d\'enregistrer un lien qui ne commence pas par https://', async ({ page }) => {
    await preparer(page, { onboardingDone: 'true' });
    await page.goto('/playlist.html');
    await page.click('#btnAdd');
    await page.fill('#playlistName', 'Piège');
    await page.fill('#playlistUrl', 'javascript:window.__pirate=1');
    await page.click('#playlistForm button[type="submit"]');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => localStorage.getItem('lienPlaylist'))).toBeNull();

    await page.fill('#playlistUrl', 'https://open.spotify.com/playlist/abc');
    await page.click('#playlistForm button[type="submit"]');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => localStorage.getItem('lienPlaylist'))).toBe('https://open.spotify.com/playlist/abc');
  });

  test('n\'ouvre jamais un ancien lien javascript: déjà enregistré', async ({ page, context }) => {
    await preparer(page, { onboardingDone: 'true', playlistName: 'Ancienne', lienPlaylist: 'javascript:window.__pirate=1' });
    await page.goto('/playlist.html');
    let ouvert = false;
    context.on('page', () => { ouvert = true; });
    await page.click('#btnOpen');
    await page.waitForTimeout(500);
    expect(ouvert).toBe(false);
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  });
});

test.describe('import de sauvegarde', () => {
  function fichier(contenu) {
    const p = path.join(os.tmpdir(), `nora-securite-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
    fs.writeFileSync(p, JSON.stringify(contenu));
    return p;
  }

  async function importer(page, contenu) {
    const choix = page.waitForEvent('filechooser');
    await page.click('#cardImport');
    await (await choix).setFiles(fichier(contenu));
    await page.locator('#importModal.visible').waitFor();
    await page.click('#btnDoImport');
    await page.waitForTimeout(400);
  }

  const BASE = {
    version: '2.0', dateExport: '2026-12-01T10:00:00.000Z',
    prenom: 'Alice', nom: 'Dupont',
    contacts: [{ id: 1, nom: AMI, telephone: '0600000000' }],
    journalCrises: [entree(0)],
    contextes: { messageUnique: false, liste: JSON.parse(DONNEES.contextes), commun: {}, configs: { maison: PERSO } },
    playlistName: 'Calme',
  };

  test('met de côté un lien de playlist javascript: et restaure le reste', async ({ page }) => {
    await preparer(page, { onboardingDone: 'true', userPrenom: 'Avant', lienPlaylist: 'https://example.org/avant' });
    await page.goto('/parametres.html');
    await importer(page, { ...BASE, lienPlaylist: 'javascript:window.__pirate=1' });
    await expect(page.locator('#noraDialogMsg')).toContainText('Le lien de ta playlist n\'a pas pu être repris');
    expect(await page.evaluate(() => localStorage.getItem('lienPlaylist'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('userPrenom'))).toBe('Alice');
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  });

  test('importe un fichier correct, ignore les clés étranges et garde le tutoriel terminé', async ({ page }) => {
    await preparer(page, { onboardingDone: 'true', userPrenom: 'Avant' });
    await page.goto('/parametres.html');
    const piege = { ...BASE, lienPlaylist: 'https://example.org/liste' };
    piege.contextes = { ...BASE.contextes, configs: { maison: PERSO, ['x"><img src=x onerror=alert(1)>']: PERSO } };
    await importer(page, piege);
    await expect(page.locator('.nora-toast')).toContainText('importées');
    const etat = await page.evaluate(() => ({
      onboarding: localStorage.getItem('onboardingDone'),
      prenom: localStorage.getItem('userPrenom'),
      contacts: localStorage.getItem('contactsUrgence'),
      lien: localStorage.getItem('lienPlaylist'),
      cles: Object.keys(localStorage).filter(k => k.startsWith('contexte_')),
    }));
    expect(etat.onboarding).toBe('true');
    expect(etat.prenom).toBe('Alice');
    expect(JSON.parse(etat.contacts)[0].nom).toBe(AMI);
    expect(etat.lien).toBe('https://example.org/liste');
    expect(etat.cles.sort()).toEqual(['contexte_maison', 'contexte_messageUnique']);

    // Après le rechargement automatique, les réglages de la carte affichent le contact tel quel.
    await page.waitForTimeout(3000);
    await page.waitForLoadState('load');
    await page.goto('/carte-config.html');
    await page.waitForTimeout(500);
    expect(await texteDeLaPage(page)).toContain(AMI);
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  });
});

// ---------- QR CODE ----------
// lire.html affiche un contenu que n'importe qui peut fabriquer : il doit rester du texte,
// et la page ne doit jamais toucher au stockage du téléphone qui scanne.

function lienQR(objet, compresse = true) {
  const octets = Buffer.from(JSON.stringify(objet), 'utf8');
  return compresse
    ? '/lire.html#1z.' + zlib.deflateRawSync(octets).toString('base64url')
    : '/lire.html#1j.' + octets.toString('base64url');
}

// Compte tout accès au stockage fait par la page.
async function espionnerStockage(page) {
  await page.addInitScript(() => {
    window.__acces = 0;
    for (const m of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) {
      const orig = Storage.prototype[m];
      Storage.prototype[m] = function (...a) { window.__acces++; return orig.apply(this, a); };
    }
  });
}

const QR_PIEGE = {
  t: IMG, n: ATTR, x: JS, f: AMI,
  s: [[IMG, [AMI, 'NE PAS ' + IMG + ' (' + ATTR + ')', ET], 'l'], [ATTR, [IMG], 't']],
  k: [IMG, [[AMI, ATTR, 'javascript:window.__pirate=1', IMG]]],
  m: [[IMG, ATTR]],
};

test.describe('QR code : page de lecture', () => {
  for (const compresse of [true, false]) {
    test(`affiche un contenu piégé en texte simple, sans toucher au stockage (${compresse ? 'compressé' : 'non compressé'})`, async ({ page }) => {
      const erreurs = [];
      page.on('pageerror', e => erreurs.push(e.message));
      await preparer(page);
      const avant = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
      await espionnerStockage(page);
      await page.goto(lienQR(QR_PIEGE, compresse));
      await page.waitForTimeout(800);

      expect(await page.evaluate(() => window.__pirate), 'du code piégé s\'est exécuté').toBeUndefined();
      expect(await page.evaluate(() => window.__csp), 'la CSP a bloqué quelque chose').toEqual([]);
      expect(await page.evaluate(() => window.__acces), 'la page a touché au stockage').toBe(0);
      expect(await page.locator('#carte img, #carte a, ami').count(), 'une balise ou un lien a été créé').toBe(0);
      const texte = await page.locator('body').textContent();
      for (const t of [IMG, ATTR, JS, AMI, ET, 'javascript:window.__pirate=1']) expect(texte).toContain(t);
      expect(texte).toContain('Ces informations viennent de la personne qui vous a montré ce QR code.');
      expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(avant);
      expect(erreurs, 'erreur JavaScript').toEqual([]);
    });
  }

  const bombe = zlib.deflateRawSync(Buffer.from(JSON.stringify({ x: ' '.repeat(200000) }))).toString('base64url');
  const MAUVAIS = {
    'sans contenu': '/lire.html',
    'format inconnu': '/lire.html#2z.abc',
    'caractères interdits': '/lire.html#1j.<img src=x onerror=window.__pirate=1>',
    'pas un objet': lienQR([IMG]),
    'champ du mauvais type': lienQR({ t: { a: IMG } }),
    'style inconnu': lienQR({ s: [['Titre', [IMG], 'html']] }),
    'texte trop long': lienQR({ x: 'a'.repeat(5000) }),
    'énorme une fois décompressé': '/lire.html#1z.' + bombe,
  };
  for (const [nom, url] of Object.entries(MAUVAIS)) {
    test(`refuse un code mal formé : ${nom}`, async ({ page }) => {
      await preparer(page);
      await espionnerStockage(page);
      await page.goto(url);
      await page.waitForTimeout(600);
      await expect(page.locator('#erreur')).toContainText("Ce code n'est pas lisible");
      await expect(page.locator('#carte')).toBeHidden();
      expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
      expect(await page.evaluate(() => window.__acces)).toBe(0);
    });
  }
});

test.describe('QR code : contenu fabriqué par Nora', () => {
  const AVEC_NOM = { ...DONNEES, userNom: 'DUPONT' };

  // Fabrique le lien comme le bouton de la page, puis l'ouvre comme le ferait la personne qui scanne.
  async function lireLeQR(page) {
    const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
    expect(lien).toContain('/lire.html#1z.');
    await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
    await page.waitForTimeout(600);
    await expect(page.locator('#carte')).toBeVisible();
    return page.locator('#carte').textContent();
  }

  test('carte : QR affiché tout de suite, nom complet, contacts avec numéros, pas de médical', async ({ page }) => {
    await preparer(page, AVEC_NOM);
    await page.goto('/carte.html');
    await page.click('#btnQR');
    await expect(page.locator('#qrcode canvas')).toBeVisible();
    await expect(page.locator('#qrcode')).toContainText('touchez le lien');
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();

    const texte = await lireLeQR(page);
    for (const t of ['Alice', 'DUPONT', AMI, ET, '06 00 00 00 00', 'Merci pour votre aide bienveillante']) expect(texte).toContain(t);
    expect(texte).not.toContain('A+');
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  });

  test('récap hors contexte Secours : nom complet, infos médicales affichées aussi dans le QR', async ({ page }) => {
    await preparer(page, AVEC_NOM);
    await page.goto('/recap.html');
    await page.waitForTimeout(600);
    await expect(page.locator('#medicalSection')).toBeVisible();
    const texte = await lireLeQR(page);
    for (const t of ['Alice', 'DUPONT', ET, AMI, '06 00 00 00 00', 'A+']) expect(texte).toContain(t);
  });

  test('récap du contexte Secours : les infos médicales sont dans le QR, repliées', async ({ page }) => {
    await preparer(page, { ...AVEC_NOM, profilActuel: 'secours', contexte_secours: JSON.stringify(PERSO) });
    await page.goto('/recap.html');
    await page.waitForTimeout(600);
    await page.click('#btnShowQRCode');
    await expect(page.locator('.nqr-zone canvas')).toBeVisible();
    const texte = await lireLeQR(page);
    expect(texte).toContain('A+');
    expect(texte).toContain(IMG);
    expect(texte).toContain('DUPONT');
    const groupe = page.locator('.medical-info-value', { hasText: 'A+' });
    await expect(groupe).toBeHidden();
    await page.click('.medical summary');
    await expect(groupe).toBeVisible();
    expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  });

  test('récap avec infos médicales masquées dans le contexte : pas dans le QR', async ({ page }) => {
    await preparer(page, { ...AVEC_NOM, profilActuel: 'secours', contexte_secours: JSON.stringify({ ...PERSO, medical: { inclure: false } }) });
    await page.goto('/recap.html');
    await page.waitForTimeout(600);
    await expect(page.locator('#medicalSection')).toBeHidden();
    const texte = await lireLeQR(page);
    expect(texte).toContain('DUPONT');
    expect(texte).not.toContain('A+');
  });

  test('texte long : QR dense ; texte énorme : message au lieu du QR', async ({ page }) => {
    await preparer(page, { ...DONNEES, carteRemarques: 'Phrase de test assez longue, avec accents éàù et emojis 😊🎧. '.repeat(25) });
    await page.goto('/carte.html');
    await page.click('#btnQR');
    await expect(page.locator('#qrcode canvas')).toBeVisible();

    const aleatoire = Array.from({ length: 6000 }, (_, i) => String.fromCharCode(0x4e00 + ((i * 7919) % 20000))).join('');
    await preparer(page, { ...DONNEES, carteRemarques: aleatoire });
    await page.goto('/carte.html');
    await page.click('#btnQR');
    await expect(page.locator('#qrcode')).toContainText('trop de texte');
    await expect(page.locator('#qrcode canvas')).toHaveCount(0);
  });
});
