import { test, expect } from '@playwright/test';

// Chantier 1f : identifiants dans le journal (migration 2) et statistiques par identifiant.
// Les données sont posées au format 1 (avant 1f) : la conversion se fait au rechargement.

function ancienJournal() {
  const ilYa = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  return [
    {
      horodatage: ilYa(2), profil: 'maison', intensite: '8',
      besoins: [{ label: "Qu'on m'explique calmement", icon: '💬' }, { label: 'Être seule', icon: '🚪' }],
      etats: [{ label: 'Je ne sais pas ce que je ressens', icon: '❔' }],
      capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] },
      declencheurs: [{ nom: 'Cognitif — Appel téléphonique', intensite: 6 }, { nom: 'Divers — Bruit du voisin', intensite: null }],
    },
    {
      horodatage: ilYa(5), profil: 'maison', intensite: '5',
      besoins: [{ label: 'Comprendre ce qui se passe', icon: '❓' }, { label: 'Être seul(e)', icon: '🚪' }],
      etats: [{ label: 'Surchargé(e)', icon: '🤯' }, { label: 'Je ne sais pas ce que je ressens', icon: '❔' }],
      capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] },
      declencheurs: [{ nom: 'Social — Appel téléphonique', intensite: 4 }],
    },
  ];
}

async function poserAncienFormat(page, url) {
  await page.goto(url);
  const brut = JSON.stringify(ancienJournal());
  await page.evaluate((j) => {
    localStorage.clear();
    localStorage.setItem('noraFormatVersion', '1');
    localStorage.setItem('journalCrises', j);
  }, brut);
  await page.reload();
  return brut;
}

test.describe('Identifiants dans le journal (1f)', () => {
  test('conversion au démarrage : copie, identifiants, textes gardés', async ({ page }) => {
    const brut = await poserAncienFormat(page, '/stats.html');
    const r = await page.evaluate(() => ({
      version: localStorage.getItem('noraFormatVersion'),
      copie: localStorage.getItem('journalCrisesAvantMigration2'),
      journal: JSON.parse(localStorage.getItem('journalCrises')),
    }));
    expect(r.version).toBe('3');   // 1 → 2 → 3 depuis la bascule (lot 16)
    expect(r.copie).toBe(brut);
    expect(r.journal[0].besoins[0]).toEqual({ label: "Qu'on m'explique calmement", icon: '💬', id: 'expliquer-situation' });
    expect(r.journal[0].declencheurs[1]).toEqual({ nom: 'Divers — Bruit du voisin', intensite: null, id: 'divers-autre' });
    expect(r.journal[0].capacitesIds).toEqual({ impossible: ['parler'], difficile: [], possible: [], incertain: [] });
  });

  test('statistiques : comptées par identifiant', async ({ page }) => {
    await poserAncienFormat(page, '/stats.html');
    const s = await page.evaluate(() => computeStats(7, null, null));
    const besoins = Object.fromEntries(s.besoinCounts.map((b) => [b.name, b.count]));
    expect(besoins["M'expliquer ce qui se passe et ce qui va se passer"]).toBe(2);
    expect(besoins['Être seul(e)']).toBe(2);
    expect(besoins["Qu'on m'explique calmement"]).toBeUndefined();
    const decl = Object.fromEntries(s.triggerStats.map((t) => [t.name, t.count]));
    expect(decl['Social — Appel téléphonique']).toBe(2);
    expect(decl['Divers — Bruit du voisin']).toBe(1);
    const etats = s.etatCounts.map((e) => e.name);
    expect(etats).toEqual(['Surchargé(e)']);
    await expect(page.locator('body')).not.toContainText('Je ne sais pas ce que je ressens');
  });

  test('statistiques approfondies : « Je ne sais pas ce que je ressens » hors classement', async ({ page }) => {
    await poserAncienFormat(page, '/stats-approfondie.html');
    const etats = await page.evaluate(() => computeStats(7, null, null).etatCounts.map((e) => e.name));
    expect(etats).toEqual(['Surchargé(e)']);
  });

  test('export CSV : textes d\'origine', async ({ page }) => {
    await poserAncienFormat(page, '/stats.html');
    const csv = await page.evaluate(() => buildCSV(computeStats(7, null, null).entries));
    expect(csv).toContain("Qu'on m'explique calmement");
    expect(csv).toContain('Cognitif — Appel téléphonique');
  });

  test('journal : « — » quand « Je ne sais pas ce que je ressens » est seul', async ({ page }) => {
    await poserAncienFormat(page, '/journal.html');
    const lignes = page.locator('table tbody tr:not(.year-header-row)');
    await expect(lignes).toHaveCount(2, { timeout: 5000 });
    const colonneEtats = await lignes.evaluateAll((trs) => trs.map((tr) => {
      const badge = tr.querySelector('[data-badge-type="etats"]');
      return badge ? badge.textContent.trim() : '—';
    }));
    expect(colonneEtats.sort()).toEqual(['2', '—']);
  });
});
