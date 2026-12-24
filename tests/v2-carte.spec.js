import { test, expect } from '@playwright/test';
import path from 'node:path';

// Lot 12 de la V2 : l'écran « Ma carte » (ma-carte.html). Il affiche ce que calcule nora-carte.js (lot 10).
// Lancement : npx playwright test tests/v2-carte.spec.js
// axe-core : outil de test seulement (décision du 12/12).

const AXE = path.resolve('node_modules/axe-core/axe.min.js');
const URL = '/ma-carte.html';
const IMG = '<img src=x onerror="window.__pirate=(window.__pirate||0)+1">';
// Pictogrammes en couleur seulement : ✕ ✓ ~ ? (formes des capacités) ne comptent pas.
const EMOJI = /\p{Extended_Pictographic}/u;

test.use({ serviceWorkers: 'block', viewport: { width: 375, height: 667 } });

const LEA = { id: 1, nom: 'Léa', lien: 'Sœur', telephone: '06 12 34 56 78', remarque: '' };
const MEDICAL = { groupeSanguin: 'A+', traitements: 'Aucun', allergiesMedic: 'Pénicilline', antecedents: '', autresInfos: '' };
const BASE = { profilActuel: 'exterieur', criseEnCours: true, userPrenom: 'Camille', userNom: 'Martin', carteQuestionAutisteFaite: true };

async function preparer(page, donnees = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('noraFormatVersion', '3'); // données déjà au format V2 (après la bascule) sessionStorage.clear();
    for (const [k, v] of Object.entries(d)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, donnees);
}
async function ouvrir(page, donnees = BASE, adresse = URL) {
  await preparer(page, donnees);
  await page.goto(adresse);
  await expect(page.locator('#carte h1')).toBeVisible();
}
const stocke = (page, cle) => page.evaluate((c) => JSON.parse(localStorage.getItem(c) || 'null'), cle);
const texteCarte = (page) => page.locator('#carte').innerText();

// Ce que le moteur renvoie pour les données de la page, comparé à ce que la page a dessiné.
async function carteAttendueEtVue(page) {
  return page.evaluate(() => {
    const attendu = NoraCarte.composer(entreeCarte()).map((b) => ({ id: b.id, titre: b.titre || null, lignes: b.lignes }));
    const vu = Array.from(document.querySelectorAll('#carte [data-bloc]')).map((n) => {
      // Contacts : une fiche par personne (nom, remarque, numéro), remise ici sur la ligne du moteur.
      if (n.getAttribute('data-bloc') === 'contacts') {
        const c = attendu.find((b) => b.id === 'contacts');
        const fiches = Array.from(n.querySelectorAll('.contact')).map((f) => Array.from(f.querySelectorAll('p')).map((p) => p.textContent));
        const ok = fiches.length === c.lignes.length && fiches.every((f, i) => f.length > 0 && f.every((t) => c.lignes[i].includes(t)));
        return { id: 'contacts', titre: n.querySelector('h2').textContent, lignes: ok ? c.lignes : fiches };
      }
      const cibles = n.matches('p') ? [n] : Array.from(n.querySelectorAll('p, li, h1 span'));
      const t = n.querySelector('h2, summary');
      return { id: n.getAttribute('data-bloc'), titre: t ? t.textContent : null, lignes: cibles.map((c) => c.textContent) };
    });
    return { attendu, vu };
  });
}

/* ---------- Parcours ---------- */

test('de l\'accueil (simulé) à une carte avec deux besoins en 5 gestes', async ({ page }) => {
  let gestes = 0;
  await preparer(page, { profilActuel: 'exterieur', criseEnCours: true, crisisStartTime: String(Date.now()) });
  await page.goto(URL); gestes++;                                                  // 1. toucher « Extérieur » sur l'accueil
  await page.getByRole('button', { name: 'Besoins' }).click(); gestes++;           // 2. « Besoins »
  await page.locator('.nora-choix-item', { hasText: 'Dormir' }).first().click(); gestes++;       // 3.
  await page.locator('.nora-choix-item', { hasText: 'Boire' }).first().click(); gestes++;        // 4.
  await page.getByRole('button', { name: 'Enregistrer' }).click(); gestes++;       // 5. retour à la carte
  expect(gestes).toBe(5);
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
  const t = await page.locator('[data-bloc="besoins"]').innerText();
  expect(t).toContain("J'AI BESOIN DE");
  expect(await page.locator('[data-bloc="besoins"] li').count()).toBe(2);
});

test('retour à la carte depuis chaque écran de choix (Enregistrer et retour du navigateur)', async ({ page }) => {
  await ouvrir(page);
  const ecrans = [
    ['Besoins', /besoins/, () => page.locator('.nora-choix-item', { hasText: 'Dormir' }).first().click(), 'besoins', 'Dormir'],
    ['Capacités', /capacites/, () => page.getByRole('radio', { name: 'Lire : possible', exact: true }).click(), 'capacites', 'Lire'],
    ['Je me sens', /etats/, () => page.locator('.nora-choix-item', { hasText: 'Triste' }).first().click(), 'etats', 'Triste'],
  ];
  for (const [bouton, adresse, choisir, bloc, mot] of ecrans) {
    await page.getByRole('button', { name: bouton, exact: true }).click();
    await expect(page).toHaveURL(adresse);
    await choisir();
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page).toHaveURL(/ma-carte(\.html)?$/);
    await expect(page.locator(`[data-bloc="${bloc}"]`)).toContainText(mot);
  }
  // Retour du navigateur : la carte montre ce qui vient d'être enregistré (même si la page revient du cache).
  await page.getByRole('button', { name: 'Besoins', exact: true }).click();
  await page.locator('.nora-choix-item', { hasText: 'Boire' }).first().click();
  await page.goBack();
  await expect(page).toHaveURL(/ma-carte(\.html)?$/);
  await expect(page.locator('[data-bloc="besoins"]')).toContainText('Boire');
});

/* ---------- La carte = le moteur ---------- */

const CAS = {
  'extérieur, profil neutre, rien coché': BASE,
  'tout rempli, autiste': {
    ...BASE, profilAccord: 'feminin', profilAdaptations: { actif: true, parole: 'peu', vue: true, audition: true },
    currentBesoins: [{ id: 'dormir', label: 'Dormir' }, { label: 'Un truc perso', icon: '🔇' }],
    currentEtats: [{ id: 'difficulte-respirer', label: "J'ai du mal à respirer" }, { label: 'Triste' }],
    currentCapacites: { impossible: ['Parler'], difficile: ['Marcher'], possible: ['Lire'], incertain: ['Écrire'] },
    currentSecurite: [{ id: 'risque-me-faire-mal', label: 'Risque' }],
    infosMedicales: MEDICAL, contactsUrgence: [LEA],
    contexte_exterieur: { carte: { direAutiste: true, contacts: true, medical: 'replie', consignes: 'Ne me touchez pas.\nParlez doucement.', aPropos: ['Je porte un casque.'] } },
  },
  'secours : médical déplié, contacts': {
    ...BASE, profilActuel: 'secours', infosMedicales: MEDICAL, contactsUrgence: [LEA, { id: 2, nom: 'Paul', telephone: '07 98 76 54 32' }],
    profilAdaptations: { actif: true, parole: 'non' }, contexte_secours: { contacts: { inclure: true, selection: [] } },
  },
  'maison, consignes retirées': { ...BASE, profilActuel: 'maison', contexte_maison: { carte: { consignes: '' } } },
  'mot « autiste » refusé': { ...BASE, carteQuestionAutisteFaite: false, contexte_exterieur: { carte: { direAutiste: true, consignes: 'Je suis autiste.' } } },
};
for (const [nom, donnees] of Object.entries(CAS)) {
  test(`la carte affichée = ce que renvoie nora-carte.js : ${nom}`, async ({ page }) => {
    await ouvrir(page, donnees);
    const { attendu, vu } = await carteAttendueEtVue(page);
    expect(vu).toEqual(attendu);
    expect(attendu[0].id).toBe('titre');
    expect(attendu[attendu.length - 1].id).toBe('merci');
  });
}

test('Secours : infos médicales dépliées ; ailleurs repliées ; jamais cachées', async ({ page }) => {
  await ouvrir(page, { ...BASE, profilActuel: 'secours', infosMedicales: MEDICAL });
  await expect(page.locator('[data-bloc="medical"]')).toHaveJSProperty('open', true);
  await ouvrir(page, { ...BASE, infosMedicales: MEDICAL });
  await expect(page.locator('[data-bloc="medical"]')).toHaveJSProperty('open', false);
  await expect(page.locator('[data-bloc="medical"] summary')).toBeVisible();
});

test('une situation demandée par l\'adresse (?s=secours) devient la situation montrée', async ({ page }) => {
  await ouvrir(page, { ...BASE, infosMedicales: MEDICAL }, '/ma-carte?s=secours');
  await expect(page.locator('h1')).toContainText("J'ai besoin d'aide");
  await expect(page.locator('[data-bloc="medical"]')).toHaveJSProperty('open', true);
  expect(await page.evaluate(() => localStorage.getItem('profilActuel'))).toBe('secours');
  await ouvrir(page, BASE, '/ma-carte?s=n_importe_quoi');
  await expect(page.locator('#carte h1')).toBeVisible();
});

test('depuis Urgence : « Ma carte pour les secours » vise la carte Secours', async ({ page }) => {
  await preparer(page, { ...BASE, infosMedicales: MEDICAL, contactsUrgence: [LEA] });
  await page.goto('/urgence.html');
  const lien = page.getByRole('link', { name: /Ma carte pour les secours/ });
  await expect(lien).toHaveAttribute('href', 'ma-carte.html?s=secours');
  // Le serveur de test perd « ?s= » quand l'adresse finit par .html : on ouvre l'adresse sans .html.
  await page.goto('/ma-carte?s=secours');
  await expect(page.locator('h1')).toContainText("J'ai besoin d'aide");
  await expect(page.locator('[data-bloc="medical"]')).toHaveJSProperty('open', true);
});

/* ---------- Le bas, le haut, le titre ---------- */

test('bas : « Ajouter à ma carte : », Besoins / Capacités / Je me sens, puis Répondre tout en bas ; boutons de 44 px', async ({ page }) => {
  await ouvrir(page);
  const noms = await page.locator('#bas button').evaluateAll((l) => l.map((b) => ({ n: b.textContent.trim(), y: b.getBoundingClientRect().top, h: b.getBoundingClientRect().height })));
  expect(noms.map((b) => b.n)).toEqual(['Ajouter à ma carte :', 'Besoins', 'Capacités', 'Je me sens', 'Répondre', "M'apaiser"]);
  expect(noms[4].y).toBeGreaterThan(noms[3].y);
  for (const b of noms.slice(1)) expect(b.h).toBeGreaterThanOrEqual(44);
  expect(noms[5].y).toBe(noms[4].y);
  await expect(page.getByRole('button', { name: 'Répondre', exact: true })).toHaveAttribute('data-nora-go', 'repondre.html');
  await expect(page.locator('#trois')).toHaveAttribute('role', 'group');
  // Pas de pictogramme dans le bas, ni d'accès à Urgence depuis la carte
  expect(await page.locator('#bas').innerText()).not.toMatch(EMOJI);
  expect(await page.locator('a[href*="urgence"], [data-nora-go*="urgence"]').count()).toBe(0);
});

test('bas : plié et déplié ; toujours déplié à l\'ouverture, jamais mémorisé ; Répondre reste visible', async ({ page }) => {
  await ouvrir(page);
  const plier = page.getByRole('button', { name: 'Ajouter à ma carte :' });
  await expect(plier).toHaveAttribute('aria-expanded', 'true');
  await expect(plier).toHaveAttribute('aria-controls', 'trois');
  const haut = await page.locator('#bas').evaluate((e) => e.getBoundingClientRect().height);
  await plier.click();
  await expect(plier).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#trois')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Répondre', exact: true })).toBeVisible();
  expect(await page.locator('#bas').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(haut);
  await page.reload();
  await expect(plier).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#trois')).toBeVisible();
});

test('le haut reste fixe (Marine, 24/12) ; le titre n\'est pas un bouton ; pas d\'image ; un seul h1', async ({ page }) => {
  await ouvrir(page, { ...BASE, currentBesoins: Array.from({ length: 30 }, (_, i) => ({ label: 'Besoin ' + i })) });
  expect(await page.locator('h1').count()).toBe(1);
  expect(await page.locator('h1 button, h1 a, button h1, a h1').count()).toBe(0);
  // Seul dessin permis : l'icône des haut-parleurs (un bouton, pas une image de la carte).
  expect(await page.locator('main img, main svg').evaluateAll((l) => l.filter((e) => !e.closest('button.lire-partie')).length)).toBe(0);
  const avant = await page.getByRole('button', { name: '✕ Fermer' }).evaluate((e) => e.getBoundingClientRect().top);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  expect(await page.getByRole('button', { name: '✕ Fermer' }).evaluate((e) => e.getBoundingClientRect().top)).toBe(avant);
  await page.getByRole('heading', { level: 1 }).click({ trial: true }).catch(() => {});
});

test('fermer : confirmation, « Non, garder la carte » par défaut, Échap garde la carte, rien n\'est effacé', async ({ page }) => {
  const donnees = { ...BASE, onboardingDone: 'true', currentBesoins: [{ id: 'dormir', label: 'Dormir' }], currentEtats: [{ label: 'Triste' }] };
  await ouvrir(page, donnees);
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  const fenetre = page.getByRole('dialog', { name: 'Fermer la carte ?' });
  await expect(fenetre).toContainText('Tout reste enregistré');
  await expect(page.getByRole('button', { name: 'Non, garder la carte' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(fenetre).toBeHidden();
  await expect(page).toHaveURL(/ma-carte/);
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await page.getByRole('button', { name: 'Non, garder la carte' }).click();
  await expect(page).toHaveURL(/ma-carte/);
  await page.getByRole('button', { name: '✕ Fermer' }).click();
  await page.getByRole('button', { name: /Mettre en pause/ }).click();
  await expect(page).toHaveURL(/(index(\.html)?|\/)$/);
  expect(await stocke(page, 'currentBesoins')).toEqual(donnees.currentBesoins);
  expect(await stocke(page, 'currentEtats')).toEqual(donnees.currentEtats);
  expect(await stocke(page, 'criseEnCours')).toBe(true);
});

test('la page n\'écrit rien dans les données (hors la situation montrée)', async ({ page }) => {
  await ouvrir(page, { ...BASE, infosMedicales: MEDICAL, contactsUrgence: [LEA], currentBesoins: [{ label: 'Dormir' }] });
  const avant = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await page.reload();
  await page.getByRole('button', { name: 'Ajouter à ma carte :' }).click();
  await page.getByRole('button', { name: 'Partager' }).click();
  await page.getByRole('button', { name: /Montrer un QR code/ }).click();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(avant);
});

/* ---------- Texte donné par la personne : du texte, jamais du code ---------- */

test('un prénom, un contact, une consigne <img onerror> s\'affichent comme du texte', async ({ page }) => {
  await ouvrir(page, {
    ...BASE, userPrenom: IMG, userNom: '<b>X</b>', currentBesoins: [{ label: IMG }], currentEtats: [{ label: IMG }],
    currentCapacites: { impossible: [IMG], difficile: [], possible: [], incertain: [] },
    infosMedicales: { traitements: IMG }, contactsUrgence: [{ id: 1, nom: IMG, telephone: '06 12 34 56 78' }],
    contexte_exterieur: { carte: { nomFamille: true, contacts: true, consignes: IMG, aPropos: [IMG] } },
  });
  await expect(page.locator('#carte')).toContainText('onerror=');
  expect(await page.locator('main img, #carte script, #carte b').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  // Même chose chez la personne qui scanne
  const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
  await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page.locator('#carte')).toContainText('onerror=');
  expect(await page.locator('#carte img').count()).toBe(0);
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
});

test('aucun emoji sur la carte, même avec des besoins qui en portent et des situations qui en ont', async ({ page }) => {
  await ouvrir(page, {
    ...BASE, profilPictos: 'couleur', profilAdaptations: { actif: true, parole: 'peu', vue: true, audition: true },
    contextes: [{ id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true }, { id: 'secours', emoji: '🚑', nom: 'Secours', default: true }],
    currentBesoins: [{ id: 'dormir', label: 'Dormir', icon: '😴' }, { label: 'Casque', icon: '🎧' }],
    currentEtats: [{ id: 'difficulte-respirer', label: 'J\'ai du mal', icon: '🫁' }, { label: 'Triste', icon: '😢' }],
    currentCapacites: { impossible: ['Parler'], difficile: ['Marcher'], possible: ['Lire'], incertain: ['Écrire'] },
    currentSecurite: [{ id: 'risque-me-faire-mal', label: 'Risque' }],
    infosMedicales: MEDICAL, contactsUrgence: [LEA],
    contexte_exterieur: { carte: { direAutiste: true, contacts: true } },
  });
  expect(await texteCarte(page)).not.toMatch(EMOJI);
  expect(await page.locator('main').innerText()).not.toMatch(EMOJI);
  const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
  await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page.locator('#carte')).toBeVisible();
  expect(await page.locator('#carte').innerText()).not.toMatch(EMOJI);
});

test('« autiste » n\'apparaît jamais sans accord : question non posée, ou réglage sur non', async ({ page }) => {
  await ouvrir(page, { ...BASE, carteQuestionAutisteFaite: false, contexte_exterieur: { carte: { direAutiste: true } } });
  expect(await texteCarte(page)).not.toMatch(/autis/i);
  await ouvrir(page, { ...BASE, contexte_exterieur: { carte: { direAutiste: false } } });
  expect(await texteCarte(page)).not.toMatch(/autis/i);
  await ouvrir(page, { ...BASE, contexte_exterieur: { carte: { direAutiste: true } } });
  expect(await texteCarte(page)).toMatch(/crise autistique/i);
});

/* ---------- Capacités : couleurs, forme et mot ---------- */

test('capacités : 4 couleurs, toujours la forme et le mot, jamais sur crème', async ({ page }) => {
  await ouvrir(page, { ...BASE, currentCapacites: { incertain: ['Écrire'], possible: ['Lire'], impossible: ['Parler', 'Bouger'], difficile: ['Marcher'] } });
  const lignes = await page.locator('[data-bloc="capacites"] li').allInnerTexts();
  // Une seule ligne par catégorie, toujours dans l'ordre Impossible, Difficile, Possible, Peut-être (essais V2, 20/12).
  expect(lignes).toEqual(['✕ Impossible : Parler, Bouger', '~ Difficile : Marcher', '✓ Possible : Lire', '? Peut-être : Écrire']);
  const couleurs = await page.locator('[data-bloc="capacites"] li').evaluateAll((l) => l.map((e) => getComputedStyle(e).color));
  expect(couleurs).toEqual(['rgb(245, 160, 154)', 'rgb(242, 181, 102)', 'rgb(159, 211, 160)', 'rgb(185, 192, 204)']);
  const fond = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(fond).toBe('rgb(56, 70, 87)');
});

/* ---------- Flèche ▼ ---------- */

for (const taille of [{ width: 375, height: 667 }, { width: 188, height: 334 }]) {
  test(`la flèche ▼ ne recouvre aucun bouton, bas fixe compris (${taille.width}×${taille.height})`, async ({ page }) => {
    await page.setViewportSize(taille);
    await ouvrir(page, { ...BASE, currentBesoins: Array.from({ length: 40 }, (_, i) => ({ label: 'Besoin ' + i })) });
    const fleche = page.locator('.scroll-indicator');
    await expect(fleche).toBeVisible();
    for (const y of [0, 300, 100000]) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      const res = await page.evaluate(() => {
        const f = document.querySelector('.scroll-indicator');
        const r = f.getBoundingClientRect();
        const visible = getComputedStyle(f).display !== 'none';
        const boutons = Array.from(document.querySelectorAll('button:not([hidden])')).filter((b) => {
          const q = b.getBoundingClientRect();
          return q.width > 0 && q.bottom > 0 && q.top < innerHeight;
        });
        return {
          pointer: getComputedStyle(f).pointerEvents,
          recouverts: boutons.filter((b) => {
            const q = b.getBoundingClientRect();
            const chevauche = visible && !(q.right < r.left || q.left > r.right || q.bottom < r.top || q.top > r.bottom);
            const x = Math.min(Math.max((r.left + r.right) / 2, q.left + 1), q.right - 1), yy = Math.min(Math.max((r.top + r.bottom) / 2, q.top + 1), q.bottom - 1);
            const dessus = document.elementFromPoint(x, yy);
            return chevauche && dessus && !b.contains(dessus);
          }).map((b) => b.textContent.trim()),
          bas: (() => { const b = document.getElementById('bas'); const q = b.getBoundingClientRect(); return b.classList.contains('libre') ? false : visible && !(q.right < r.left || q.left > r.right || q.bottom < r.top || q.top > r.bottom); })(),
        };
      });
      expect(res.pointer).toBe('none');
      expect(res.recouverts).toEqual([]);
      expect(res.bas).toBe(false);
    }
  });
}

/* ---------- Texte agrandi et zoom 200 % ---------- */

const RICHE = {
  ...BASE, profilAccord: 'feminin', profilAdaptations: { actif: true, parole: 'peu', vue: true, audition: true },
  currentBesoins: [{ id: 'dormir', label: 'Dormir' }, { label: 'Me laisser tranquille quelques instants, sans aucune question' }],
  currentEtats: [{ id: 'difficulte-respirer', label: "J'ai du mal à respirer" }, { label: 'Triste' }],
  currentCapacites: { impossible: ['Parler'], difficile: ['Marcher'], possible: ['Lire'], incertain: ['Écrire'] },
  currentSecurite: [{ id: 'risque-me-faire-mal', label: 'Risque' }],
  infosMedicales: MEDICAL, contactsUrgence: [LEA],
  contexte_exterieur: { carte: { direAutiste: true, contacts: true, consignes: 'Ne me touchez pas.\nParlez doucement.' } },
};
// Rien ne déborde sur le côté, aucun texte n'est coupé, tous les boutons restent atteignables.
// Partie « Ajouter à ma carte » repliée d'elle-même (texte agrandi) : vérifiée repliée, puis dépliée à la main.
async function verifierLisible(page) {
  if (await page.locator('#btn-plier').getAttribute('aria-expanded') === 'false') {
    await verifierEtat(page, ['✕ Fermer', 'Partager', 'Ajouter à ma carte :', 'Répondre', "M'apaiser", 'Tout lire']);
    await page.locator('#btn-plier').click();
  }
  await verifierEtat(page, ['✕ Fermer', 'Partager', 'Besoins', 'Capacités', 'Je me sens', 'Répondre', "M'apaiser", 'Tout lire']);
}
async function verifierEtat(page, noms) {
  const mesure = await page.evaluate(() => {
    const large = document.documentElement.clientWidth;
    const debordent = Array.from(document.querySelectorAll('#haut *, main *, #bas *')).filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && (r.right > large + 1 || r.left < -1);
    }).map((e) => e.tagName + ':' + (e.textContent || '').slice(0, 30));
    const coupes = Array.from(document.querySelectorAll('#haut *, main *, #bas *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible')
      .map((e) => e.tagName + ':' + (e.textContent || '').slice(0, 30));
    return { debord: document.documentElement.scrollWidth - large, debordent, coupes };
  });
  expect(mesure.debord).toBeLessThanOrEqual(0);
  expect(mesure.debordent).toEqual([]);
  expect(mesure.coupes).toEqual([]);
  for (const nom of noms) {
    const b = page.getByRole('button', { name: nom, exact: true });
    await b.evaluate((e) => e.scrollIntoView({ block: 'center' }));   // au milieu : jamais sous le bas fixe
    await expect(b).toBeVisible();
    const r = await b.evaluate((e) => { const q = e.getBoundingClientRect(); return { h: q.height, haut: q.top >= 0, bas: q.bottom <= innerHeight }; });
    expect(r.h).toBeGreaterThanOrEqual(44);
    expect(r.haut && r.bas).toBe(true);
    // Rien ne le recouvre
    expect(nom + ' ← ' + await b.evaluate((e) => { const q = e.getBoundingClientRect(); const d = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); return e.contains(d) ? 'libre' : d.tagName + '.' + d.className + ':' + (d.textContent || '').slice(0, 20); })).toBe(nom + ' ← libre');
  }
}

test('carte lisible à 200 % (écran de 188 px de large)', async ({ page }) => {
  await page.setViewportSize({ width: 188, height: 334 });
  await ouvrir(page, RICHE);
  await verifierLisible(page);
  // La fin de la carte n'est jamais cachée sous le bas
  await page.evaluate(() => window.scrollTo(0, 100000));
  const merci = await page.locator('.merci').evaluate((e) => e.getBoundingClientRect().bottom);
  const bas = await page.locator('#bas').evaluate((e) => (e.classList.contains('libre') ? Infinity : e.getBoundingClientRect().top));
  expect(merci).toBeLessThanOrEqual(bas + 1);
});

for (const pourcent of [130, 200]) {
  test(`carte lisible avec le texte à ${pourcent} % (375×667)`, async ({ page }) => {
    await ouvrir(page, RICHE);
    await page.addStyleTag({ content: `html { font-size: ${pourcent}% !important; }` });
    await verifierLisible(page);
    // Le titre et « À savoir » (donc la ligne du 15) restent dans la carte, lisibles
    await expect(page.locator('[data-bloc="a-savoir"]')).toContainText('Appelez le 15 ou le 18');
  });
}

test('à 130 %, le bas fixe ne prend pas plus d\'un quart de l\'écran ; sinon il défile avec la carte', async ({ page }) => {
  await ouvrir(page, RICHE);
  await page.addStyleTag({ content: 'html { font-size: 130% !important; }' });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  const m = await page.evaluate(() => { const b = document.getElementById('bas'); return { libre: b.classList.contains('libre'), h: b.getBoundingClientRect().height, ecran: innerHeight }; });
  if (!m.libre) expect(m.h).toBeLessThanOrEqual(m.ecran / 4 + 1);
});

/* ---------- QR code relu par lire.html ---------- */

test('le QR : fenêtre avec le dessin, phrase sur les infos médicales (sauf Secours)', async ({ page }) => {
  await ouvrir(page, RICHE);
  await page.getByRole('button', { name: 'Partager' }).click();
  await page.getByRole('button', { name: /Montrer un QR code/ }).click();
  await expect(page.locator('#qr-zone canvas')).toBeVisible();
  await expect(page.locator('#qr-zone')).toContainText('touchez le lien');
  await expect(page.locator('#qr-note')).toHaveText('Les infos médicales ne sont pas dans ce code.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#qr-modal')).toBeHidden();
  await ouvrir(page, { ...RICHE, profilActuel: 'secours', contexte_secours: { contacts: { inclure: true, selection: [] } } });
  await page.getByRole('button', { name: 'Partager' }).click();
  await page.getByRole('button', { name: /Montrer un QR code/ }).click();
  await expect(page.locator('#qr-note')).toBeEmpty();
});

async function lireLeQR(page) {
  const lien = await page.evaluate(() => NoraQR.lien(donneesQR()));
  expect(lien).toContain('/lire.html#1z.');
  const attendu = await page.evaluate(() => NoraCarte.composer(entreeCarte()));
  const racine = await page.evaluate(() => NoraCarte.racine(entreeCarte().situation));
  await page.goto(lien.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page.locator('#carte')).toBeVisible();
  await expect(page.locator('#erreur')).toBeHidden();
  // textContent : les infos médicales sont repliées chez la personne qui scanne (innerText ne les verrait pas)
  return { texte: await page.locator('#carte').textContent(), attendu, racine };
}

test('le QR est relu par lire.html (sans la modifier) : mêmes textes, même ordre, médical seulement pour Secours', async ({ page }) => {
  for (const [situation, donnees] of [['exterieur', RICHE], ['secours', { ...RICHE, profilActuel: 'secours', contexte_secours: { contacts: { inclure: true, selection: [] } } }]]) {
    await ouvrir(page, donnees);
    const { texte, attendu, racine } = await lireLeQR(page);
    expect(racine).toBe(situation);
    // Toutes les lignes de la carte sont dans la page de lecture (sauf le médical hors Secours)
    let position = -1;
    for (const b of attendu) {
      if (b.id === 'medical') {
        if (situation === 'secours') for (const l of b.lignes) expect(texte).toContain(l.split(' : ')[1]);
        else expect(texte).not.toContain('Pénicilline');
        continue;
      }
      if (b.id === 'contacts') { expect(texte).toContain('Léa'); expect(texte).toContain('06 12 34 56 78'); continue; }
      const lignes = b.titre ? [b.titre.toUpperCase() === b.titre ? b.titre : b.titre, ...b.lignes] : b.lignes;
      // Lignes gardées pour la carte seulement (code plus facile à scanner)
      const hors = (b.horsQR || []).map((i) => b.lignes[i]);
      for (const l of hors) expect(texte).not.toContain(l);
      for (const l of lignes.filter((x) => !hors.includes(x))) expect(texte.replace(/\s+/g, ' ').toLowerCase()).toContain(l.replace(/\s+/g, ' ').trim().toLowerCase());
      // Ordre : chaque bloc arrive après le précédent (la crise autistique et le contact sont rangés par lire.js)
      if (!['crise-autistique'].includes(b.id)) {
        const i = texte.replace(/\s+/g, ' ').indexOf(b.lignes[0].replace(/\s+/g, ' ').trim());
        expect(i).toBeGreaterThan(position);
        position = i;
      }
    }
    if (situation === 'secours') expect(texte).toContain('Informations médicales');
    else expect(texte).not.toContain('Informations médicales');
    expect(texte).toContain('Merci pour votre aide.');
    expect(texte).toContain('Camille');
  }
});

test('QR : champs trop longs coupés (lire.js refuse tout le code sinon)', async ({ page }) => {
  await ouvrir(page, { ...BASE, currentBesoins: [{ label: 'x'.repeat(3000) }], contactsUrgence: [{ id: 1, nom: 'n'.repeat(500), telephone: '0'.repeat(200), remarque: 'r'.repeat(900) }],
    contexte_exterieur: { carte: { contacts: true } } });
  const { texte } = await lireLeQR(page);
  expect(texte).toContain('x'.repeat(100));
});

/* ---------- Écran allumé ---------- */

test('l\'écran reste allumé : demandé à l\'ouverture, redemandé au retour, relâché en partant', async ({ page }) => {
  await page.addInitScript(() => {
    window.__verrous = { demandes: 0, relaches: 0 };
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async (type) => {
      window.__verrous.demandes++; window.__verrous.type = type;
      const cible = new EventTarget();
      cible.release = async () => { window.__verrous.relaches++; cible.dispatchEvent(new Event('release')); };
      return cible;
    } } });
  });
  await ouvrir(page);
  await expect.poll(() => page.evaluate(() => window.__verrous.demandes)).toBe(1);
  expect(await page.evaluate(() => window.__verrous.type)).toBe('screen');
  // Le navigateur le relâche en arrière-plan : on le redemande au retour
  await page.evaluate(() => { window.__verrous.demandes = 0; document.dispatchEvent(new Event('visibilitychange')); });
  expect(await page.evaluate(() => window.__verrous.demandes)).toBe(0); // déjà tenu : pas de doublon
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => window.__verrous.relaches)).toBe(1);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => page.evaluate(() => window.__verrous.demandes)).toBe(1);
});

test('téléphone sans Wake Lock : rien ne casse', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'wakeLock', { value: undefined }); delete Navigator.prototype.wakeLock; });
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await ouvrir(page);
  expect(erreurs).toEqual([]);
});

/* ---------- Lire à voix haute ---------- */

function fauxSynth(voix) {
  return `(() => {
    window.__voix = { dites: [], cancel: 0, pause: 0, resume: 0, utterances: [] };
    const v = ${JSON.stringify(voix)};
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    let enPause = false;
    const synth = { getVoices: () => v, addEventListener() {}, removeEventListener() {}, get paused() { return enPause; },
      speak(u) { window.__voix.dites.push(u.text); window.__voix.utterances.push({ lang: u.lang, local: u.voice && u.voice.localService }); },
      cancel() { window.__voix.cancel++; }, pause() { enPause = true; window.__voix.pause++; }, resume() { enPause = false; window.__voix.resume++; } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  })();`;
}

test('voix : rien n\'est lu tout seul ; seulement la voix du téléphone ; pause et reprise', async ({ page }) => {
  await page.addInitScript(fauxSynth([{ lang: 'fr-FR', localService: false, name: 'en ligne' }, { lang: 'en-US', localService: true }, { lang: 'fr-FR', localService: true, name: 'locale' }]));
  await ouvrir(page, RICHE);
  expect(await page.evaluate(() => window.__voix.dites.length)).toBe(0);
  await page.locator('h1').click();
  await page.locator('#carte').click({ position: { x: 5, y: 5 } });
  expect(await page.evaluate(() => window.__voix.dites.length)).toBe(0);
  await expect(page.getByRole('button', { name: 'Pause' })).toBeHidden();
  await page.getByRole('button', { name: 'Tout lire' }).click();
  await expect.poll(() => page.evaluate(() => window.__voix.dites.length)).toBeGreaterThan(5);
  const v = await page.evaluate(() => window.__voix);
  expect(v.utterances.every((u) => u.lang === 'fr-FR' && u.local === true)).toBe(true);
  expect(v.dites[0]).toContain("J'ai besoin d'aide");
  expect(v.dites.join(' ')).toContain('Appelez le 15 ou le 18');
  expect(v.dites.join(' ')).toContain('Impossible : Parler');
  expect(v.dites.join(' ')).not.toMatch(/✕|✓/);
  expect(v.dites.join(' ')).not.toContain('Pénicilline');   // les infos médicales repliées ne sont pas lues
  const pause = page.getByRole('button', { name: 'Pause' });
  await pause.click();
  expect(await page.evaluate(() => window.__voix.pause)).toBe(1);
  await page.getByRole('button', { name: 'Reprendre la lecture' }).click();
  expect(await page.evaluate(() => window.__voix.resume)).toBe(1);
});

test('voix : sans voix du téléphone en français, on le dit par un texte, jamais en silence', async ({ page }) => {
  await page.addInitScript(fauxSynth([{ lang: 'fr-FR', localService: false }]));
  await ouvrir(page);
  await page.getByRole('button', { name: 'Tout lire' }).click();
  await expect(page.locator('#voix-message')).toContainText('pas de voix française');
  expect(await page.evaluate(() => window.__voix.dites.length)).toBe(0);
});

test('voix : un haut-parleur par groupe (début, À savoir et consignes, puis chaque partie), de 44 px, avec un nom ; il ne lit que son groupe', async ({ page }) => {
  await page.addInitScript(fauxSynth([{ lang: 'fr-FR', localService: true, name: 'locale' }]));
  await ouvrir(page, { ...RICHE, currentCapacites: { impossible: ['Parler', 'Lire'] } });
  const boutons = page.locator('.lire-partie');
  expect(await boutons.evaluateAll((l) => l.map((b) => b.getAttribute('data-lire')))).toEqual(
    ['titre respiration identite adaptations securite', 'a-savoir consignes', 'besoins', 'capacites', 'etats', 'contacts', 'medical', 'crise-autistique']);
  const tailles = await boutons.evaluateAll((l) => l.map((b) => { const d = b.closest('details'); if (d) d.open = true; const r = b.getBoundingClientRect(); return [r.width, r.height]; }));
  expect(tailles.every(([w, h]) => w >= 44 && h >= 44)).toBe(true);
  expect(await boutons.evaluateAll((l) => l.every((b) => b.querySelector('svg') && !/\p{Extended_Pictographic}/u.test(b.textContent)))).toBe(true);
  await page.getByRole('button', { name: 'Lire à voix haute : Ce que je peux faire maintenant' }).click();
  await expect.poll(() => page.evaluate(() => window.__voix.dites)).toEqual(['Ce que je peux faire maintenant', 'Impossible : Parler, Lire']);
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.getByRole('button', { name: 'Lire à voix haute : À savoir' }).click();
  const dites = await page.evaluate(() => window.__voix.dites.slice(2));
  expect(dites[0]).toBe('À savoir');
  expect(dites.slice(-2)).toEqual(['Ne me touchez pas.', 'Parlez doucement.']);
});

test('voix : les infos médicales ne sont jamais lues avec « Tout lire », même dépliées ; leur haut-parleur les lit', async ({ page }) => {
  await page.addInitScript(fauxSynth([{ lang: 'fr-FR', localService: true, name: 'locale' }]));
  await ouvrir(page, { ...BASE, infosMedicales: MEDICAL, contexte_exterieur: { carte: { medical: 'ouvert' } } });
  await expect(page.locator('[data-bloc="medical"]')).toHaveJSProperty('open', true);
  await page.getByRole('button', { name: 'Tout lire' }).click();
  await expect.poll(() => page.evaluate(() => window.__voix.dites.length)).toBeGreaterThan(3);
  const tout = await page.evaluate(() => window.__voix.dites.join(' '));
  expect(tout).not.toContain('Pénicilline');
  expect(tout).not.toContain('Informations médicales');
  const avant = await page.evaluate(() => window.__voix.dites.length);
  await page.locator('[data-lire="medical"]').click();
  await expect.poll(() => page.evaluate((n) => window.__voix.dites.slice(n).join(' '), avant)).toContain('Allergies : Pénicilline');
});

/* ---------- Accessibilité ---------- */

for (const taille of [{ width: 375, height: 667 }, { width: 188, height: 334 }]) {
  test(`axe-core : aucune violation (${taille.width}×${taille.height})`, async ({ page }) => {
    await page.setViewportSize(taille);
    await ouvrir(page, RICHE);
    await page.addScriptTag({ path: AXE });
    const res = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}


