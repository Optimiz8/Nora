import { test, expect } from '@playwright/test';

// Défilement fantôme (chantier 3) : sur chaque page, à deux tailles de téléphone,
// (a) la flèche ▼ est masquée quand il n'y a rien à faire défiler ou qu'on est en bas,
// (b) on ne peut pas faire défiler plus de 24 px de vide après le dernier contenu
//     (en comptant la place réservée au pied de page fixe).
// (c) la fin du contenu n'est jamais cachée sous la barre fixée en bas.
// Lancement : npx playwright test tests/defilement.spec.js --workers=2
// (plus de 2 en parallèle surcharge le serveur de test à cause des sons) ; RELEVE=1 affiche les mesures.

test.use({ channel: 'chrome', serviceWorkers: 'block' });

const PAGES = [
  '404.html', 'a-propos.html', 'besoins.html', 'besoins-v2.html', 'etats-v2.html', 'capacites-v2.html', 'prise-en-main-v2.html', 'mon-profil-v2.html', 'contextes-liste-v2.html', 'contexte-detail-v2?id=maison', 'ecrire.html', 'urgence.html', 'ma-carte.html', 'repondre.html', 'comment-m-aider.html', 'index-v2.html', 'capacites.html', 'carte-config.html', 'carte.html',
  'cartes-com-config.html', 'cartes-communication.html', 'cliqueur.html', 'coherence.html',
  'confidentialite.html', 'conseils.html', 'contacts-urgence.html', 'contexte-commun.html',
  'contexte-detail.html?id=maison', 'contextes-liste.html', 'enregistrement-crise.html', 'etats.html',
  'faq.html', 'fidgets.html', 'harmonie-visuelle.html', 'index.html', 'infos-medicales.html',
  'journal.html', 'mon-profil.html', 'parametres.html', 'playlist.html', 'Pop-it.html',
  'profil-crise.html', 'recap-exemple.html', 'recap.html', 'Slider.html', 'sons.html',
  'stats-approfondie.html', 'stats.html', 'timer.html', 'tutoriel.html',
];

const TAILLES = [{ width: 375, height: 667 }, { width: 412, height: 915 }];
const VIDE_MAX = 24;

const DONNEES = {
  onboardingDone: 'true', tutorielContextesFait: 'true', carteConfigured: 'true',
  userPrenom: 'Alice',
  contactsUrgence: JSON.stringify([{ id: 1, nom: 'Léa', lien: 'Sœur', telephone: '06 00 00 00 00', remarque: '' }]),
  carteContacts: JSON.stringify([1]), carteContactsInitialized: 'true',
};

// Mesure faite dans la page : hauteur défilable, bas du dernier contenu visible, état de la flèche.
function mesurer() {
  const doc = document.documentElement;
  // Place réservée en bas : la plus haute barre fixée en bas de l'écran sur toute la largeur
  // (pied de page commun, barre du QR de la carte, barre collée des pages V2…).
  let reserve = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (el.matches('.scroll-indicator, .toast')) continue;
    const cs = getComputedStyle(el);
    if ((cs.position !== 'fixed' && cs.position !== 'sticky') || cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.bottom >= window.innerHeight - 2 && r.width >= window.innerWidth * 0.8 && r.height < window.innerHeight / 2) {
      reserve = Math.max(reserve, r.height);
    }
  }
  let bas = 0;
  let basFeuille = 0;
  const estFixe = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const p = getComputedStyle(e).position;
      if (p === 'fixed' || p === 'sticky') return true; // une barre collée (V2) compte comme une barre fixe
    }
    return false;
  };
  for (const el of document.body.querySelectorAll('*')) {
    if (el.matches('script, style, .scroll-indicator, .scroll-indicator *')) continue;
    let r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
    if (estFixe(el)) continue;
    // Ce qui dépasse d'un bloc qui coupe son contenu (section repliée) ne se voit pas.
    let fond = r.bottom;
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      if (getComputedStyle(e).overflowY !== 'visible') fond = Math.min(fond, e.getBoundingClientRect().bottom);
    }
    if (fond <= r.top) continue;
    r = { bottom: fond };
    bas = Math.max(bas, r.bottom + window.scrollY);
    // Vrai contenu (texte, bouton, image…), pas un bloc conteneur et sa marge intérieure.
    if (el.children.length === 0 || el.matches('button, input, textarea, select, img, svg, canvas')) {
      basFeuille = Math.max(basFeuille, r.bottom + window.scrollY);
    }
  }
  const hauteur = doc.scrollHeight;
  const defilable = hauteur - window.innerHeight;
  // Vide qu'on peut faire défiler après le dernier contenu et la place du pied de page.
  const marge = Math.round(hauteur - bas - reserve);
  const vide = Math.max(0, Math.min(defilable, marge));
  const ind = document.querySelector('.scroll-indicator');
  const flecheVisible = !!ind && getComputedStyle(ind).display !== 'none' && getComputedStyle(ind).visibility !== 'hidden' && getComputedStyle(ind).opacity !== '0';
  const enBas = window.innerHeight + window.scrollY >= hauteur - 30;
  return { defilable: defilable > 0, vide, cache: defilable > 0 && hauteur - basFeuille - reserve < 0, flecheVisible, enBas };
}

for (const taille of TAILLES) {
  test.describe(`${taille.width}×${taille.height}`, () => {
    test.use({ viewport: taille });

    for (const page of PAGES) {
      test(page, async ({ page: p }) => {
        await p.addInitScript((d) => {
          if (sessionStorage.getItem('__init')) return;
          sessionStorage.setItem('__init', '1');
          localStorage.clear();
          for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v);
        }, DONNEES);
        await p.goto('/' + page, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(1200);

        const haut = await p.evaluate(mesurer);
        if (process.env.RELEVE) console.log(`RELEVE ${taille.width} ${page} defilable=${haut.defilable} vide=${haut.vide} fleche=${haut.flecheVisible}`);
        expect(haut.vide, `vide défilable en bas de ${page}`).toBeLessThanOrEqual(VIDE_MAX);
        expect(haut.cache, `fin du contenu cachée sous la barre du bas de ${page}`).toBe(false);
        if (!haut.defilable) {
          expect(haut.flecheVisible, `flèche affichée sur ${page} alors que rien ne défile`).toBe(false);
        }

        await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await p.waitForTimeout(300);
        const bas = await p.evaluate(mesurer);
        if (bas.enBas) {
          expect(bas.flecheVisible, `flèche encore affichée en bas de ${page}`).toBe(false);
        }
      });
    }
  });
}
