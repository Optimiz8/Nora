import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

// Bloque la bascule vers la V2 tant qu'un texte est marqué « à relire » dans nora-data.js.
// Sans navigateur : le fichier est lu et évalué tel quel.
// Lancement : npx playwright test tests/bascule-textes.spec.js

function lireDonnees() {
  const code = fs.readFileSync(path.resolve('nora-data.js'), 'utf8');
  const ctx = { window: {}, console };
  ctx.self = ctx.globalThis = ctx;
  vm.createContext(ctx);
  return vm.runInContext(code + '\n;NORA_V2', ctx);
}

test('aucun texte « à relire » ne reste', () => {
  const V2 = lireDonnees();
  const restants = [...(V2.TEXTES_A_RELIRE || [])];
  for (const [nom, valeur] of Object.entries(V2)) {
    if (valeur && typeof valeur === 'object' && !Array.isArray(valeur) && valeur.aRelire === true) restants.push(nom);
  }
  expect(restants, 'Bascule bloquée : texte à relire').toEqual([]);
});
