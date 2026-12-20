import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import os from 'os';

// Données de base réalistes pour les tests
const SEED_DATA = {
  userPrenom: 'Alice',
  userNom: 'Dupont',
  journalCrises: [
    {
      horodatage: '2024-03-10T14:30:00',
      profil: 'maison',
      typeCrise: 'Sensoriel',
      typeManifestation: 'Retrait',
      intensite: 7,
      duree: '30 min',
      declencheurs: [{ nom: 'Sensoriel — Auditif', intensite: 8 }],
      remarques: 'Test remarque',
      besoins: [{ label: 'Silence', icon: '🤫' }],
      etats: [{ label: 'Anxieux', icon: '😰' }],
      capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] },
      energie: 4,
      chargeMentale: 6,
      chargeSociale: 3,
    },
  ],
  cartesCommunication: [
    { id: 'test1', emoji: '🚫', text: 'Ne me touchez pas', sousTexte: '' },
  ],
  cartesShowIcons: 'true',
  carteConsignes: 'Rester calme',
  carteInformations: 'Autiste',
  infosMedicales: { groupeSanguin: 'A+', traitements: '' },
  contextes: [
    { id: 'maison', emoji: '🏠', nom: 'Maison', default: true },
    { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
    { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
    { id: 'secours', emoji: '🚑', nom: 'Secours', default: true },
    { id: 'custom_17', emoji: '🚆', nom: 'Train', default: false },
  ],
  contexte_custom_17: { capacites: { inclure: true, visibles: ['parler'], personnalisees: [] } },
  contexte_commun: { besoins: { inclure: true } },
  contexte_messageUnique: 'true',
  "mixer_nuit d'été": '25',
  'mixer_pluie sur la fenêtre': '40',
  noraFormatVersion: '1',
};

test.describe('Export / Import', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/parametres.html');
    // Injecter des données de base dans localStorage
    await page.evaluate((data) => {
      Object.entries(data).forEach(([key, value]) => {
        localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      });
    }, SEED_DATA);
  });

  test('export produit un fichier JSON valide', async ({ page }) => {
    await page.goto('/parametres.html');

    // Déclencher l'export et intercepter le téléchargement
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(() => {
        // Appel direct à la fonction exportData (évite de cliquer sur la modale)
        exportData();
      }),
    ]);

    const filePath = path.join(os.tmpdir(), download.suggestedFilename());
    await download.saveAs(filePath);

    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    // Nouveau format (NoraStore.exportBackup) : chaque clé telle qu'elle est rangée
    expect(content.app).toBe('nora');
    expect(content.formatVersion).toBe(3);   // format 3 depuis la bascule V2 (lot 16)
    expect(content.stockage.situationsAvantMigration3).toBeUndefined();
    expect(content.stockage.journalCrisesAvantMigration2).toBeUndefined();
    expect(content.dateExport).toBeTruthy();
    expect(content.stockage.userPrenom).toBe('Alice');
    expect(content.stockage.userNom).toBe('Dupont');
    expect(JSON.parse(content.stockage.journalCrises)).toHaveLength(1);
    expect(JSON.parse(content.stockage.cartesCommunication)).toHaveLength(1);
    expect(content.stockage["mixer_nuit d'été"]).toBe('25');
    expect(content.stockage.noraFormatVersion).toBeUndefined();

    fs.unlinkSync(filePath);
  });

  test('export puis import : tout revient à l\'identique, clé par clé', async ({ page }) => {
    await page.goto('/parametres.html');
    const avant = await page.evaluate(() => {
      const o = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
      return o;
    });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(() => exportData()),
    ]);
    const filePath = path.join(os.tmpdir(), 'nora-aller-retour.json');
    await download.saveAs(filePath);
    const buffer = fs.readFileSync(filePath);
    fs.unlinkSync(filePath);

    // Tout effacer, puis mettre une donnée qui n'est pas dans le fichier (doit disparaître)
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('userPrenom', 'Autre'); localStorage.setItem('mixer_orage', '80'); });
    await page.goto('/parametres.html');

    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.click('#cardImport'),
    ]);
    await fileChooser.setFiles({ name: 'nora-sauvegarde.json', mimeType: 'application/json', buffer });
    await expect(page.locator('#importModal')).toBeVisible();
    await expect(page.locator('#importDateInfo')).toContainText('Sauvegarde du');
    await page.click('#btnDoImport');
    await expect(page.locator('.nora-toast')).toContainText('importées avec succès', { timeout: 5000 });

    const apres = await page.evaluate(() => {
      const o = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
      return o;
    });
    for (const k of Object.keys(avant)) {
      if (k === 'lastExportDate') continue; // date de sauvegarde : propre à l'appareil
      if (k === 'journalCrisesAvantMigration2') continue; // copie d'avant 1f : reste sur l'appareil, hors sauvegarde
      if (k === 'situationsAvantMigration3') continue; // copie d'avant la bascule V2 : reste sur l'appareil, hors sauvegarde
      expect(apres[k], k).toBe(avant[k]);
    }
    expect(apres.mixer_orage).toBeUndefined();
  });

  test('import restaure les données correctement', async ({ page }) => {
    await page.goto('/parametres.html');

    // Construire un fichier d'export valide
    const exportData = {
      version: '2.5',
      prenom: 'Bob',
      nom: 'Martin',
      contacts: [],
      carteContacts: [],
      carteConsignes: 'Ne pas toucher',
      carteInformations: '',
      carteRemarques: '',
      cartePresentation: '',
      carteShowIdentity: 'true',
      carteShowPresentation: 'true',
      carteShowConsignes: 'true',
      carteShowInformations: 'true',
      carteShowContacts: 'true',
      carteShowRemarques: 'false',
      carteMedical: 'true',
      carteContactsInitialized: 'false',
      carteContactsNote: '',
      infosMedicales: { groupeSanguin: 'B+' },
      contextes: {
        messageUnique: false,
        liste: [],
        commun: {},
        configs: {},
      },
      journalCrises: [
        {
          horodatage: '2024-05-01T10:00:00',
          profil: 'exterieur',
          typeCrise: 'Social',
          intensite: 5,
          duree: '15 min',
          declencheurs: [],
          remarques: '',
        },
      ],
      cartesCommunication: [
        { id: 'c1', emoji: '✋', text: 'Stop', sousTexte: '' },
      ],
      cartesShowIcons: 'true',
      mixerPresets: [],
      mixerVolumes: {},
      playlistName: '',
      lienPlaylist: '',
      breathingSessions: [],
      customInhale: '',
      customExhale: '',
      listeConseils: null,
      timerLastDuration: '',
      timerSonMode: '',
      timerFinMode: '',
      timerStyle: '',
    };

    // Simuler la sélection d'un fichier
    const buffer = Buffer.from(JSON.stringify(exportData));
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.click('#cardImport'),
    ]);

    await fileChooser.setFiles({
      name: 'nora-export.json',
      mimeType: 'application/json',
      buffer,
    });

    // L'import demande une confirmation avant de remplacer les données
    await expect(page.locator('#importModal')).toBeVisible();
    await page.click('#btnDoImport');

    // Attendre le toast de succès et le reload
    await expect(page.locator('.nora-toast')).toContainText('importées avec succès', { timeout: 5000 });

    await page.waitForFunction(() => {
      return localStorage.getItem('userPrenom') === 'Bob';
    }, { timeout: 5000 });

    const stored = await page.evaluate(() => ({
      prenom: localStorage.getItem('userPrenom'),
      nom: localStorage.getItem('userNom'),
      journal: JSON.parse(localStorage.getItem('journalCrises') || '[]'),
      cartes: JSON.parse(localStorage.getItem('cartesCommunication') || '[]'),
    }));

    expect(stored.prenom).toBe('Bob');
    expect(stored.nom).toBe('Martin');
    expect(stored.journal).toHaveLength(1);
    expect(stored.cartes).toHaveLength(1);
    expect(stored.cartes[0].text).toBe('Stop');
  });

  test('import rejette un JSON malformé sans crasher', async ({ page }) => {
    await page.goto('/parametres.html');

    const badData = Buffer.from('{ pas du json valide !!!');
    // Un fichier illisible est refusé dès sa lecture, par la fenêtre de message de Nora
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.click('#cardImport'),
    ]);
    await fileChooser.setFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: badData,
    });

    await expect(page.locator('#noraDialogMsg')).toContainText('Fichier invalide');
    await expect(page.locator('#importModal')).toBeHidden();
    // Les données précédentes doivent être intactes
    const prenom = await page.evaluate(() => localStorage.getItem('userPrenom'));
    expect(prenom).toBe('Alice');
  });

  test('import ignore les balises HTML dans les champs texte (anti-XSS)', async ({ page }) => {
    await page.goto('/parametres.html');

    const xssData = {
      version: '2.5',
      prenom: '<script>window.__xss=1</script>Alice',
      nom: '<img src=x onerror="window.__xss=2">Dupont',
      contacts: [],
      carteContacts: [],
      infosMedicales: {},
      contextes: { messageUnique: false, liste: [], commun: {}, configs: {} },
      journalCrises: [],
      cartesCommunication: [],
      mixerPresets: [],
      mixerVolumes: {},
      breathingSessions: [],
      listeConseils: null,
    };

    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.click('#cardImport'),
    ]);
    await fileChooser.setFiles({
      name: 'xss.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(xssData)),
    });
    await expect(page.locator('#importModal')).toBeVisible();
    await page.click('#btnDoImport');

    await page.waitForFunction(() => {
      const p = localStorage.getItem('userPrenom');
      return p !== null && p !== 'Alice';
    }, { timeout: 5000 });

    const stored = await page.evaluate(() => ({
      prenom: localStorage.getItem('userPrenom'),
      nom: localStorage.getItem('userNom'),
      xss: window.__xss,
    }));

    // Les balises HTML doivent avoir été supprimées (pas de < ou > dans les valeurs stockées)
    expect(stored.prenom).not.toContain('<');
    expect(stored.prenom).not.toContain('>');
    expect(stored.nom).not.toContain('<');
    expect(stored.nom).not.toContain('>');
    // Le script ne doit pas s'être exécuté
    expect(stored.xss).toBeUndefined();
  });
});
