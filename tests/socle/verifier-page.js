/**
 * Ouvre des pages de Nora dans le navigateur de test et signale les erreurs JavaScript.
 * N'installe rien : utilise Playwright déjà présent et un petit serveur local temporaire.
 *
 * Depuis la racine du projet :
 *   node tests/socle/verifier-page.js                       toutes les pages
 *   node tests/socle/verifier-page.js carte.html            une ou plusieurs pages
 *   node tests/socle/verifier-page.js --migree carte.html   en plus : vérifie que la page
 *                                                           n'accède plus directement au stockage
 *                                                           et ne contient plus les fonctions recopiées
 *
 * Chaque page est ouverte deux fois, à 375×667 : stockage vide, puis avec des données fictives.
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');
const { DONNEES } = require('./donnees-exemple.js');

const ROOT = path.join(__dirname, '..', '..');
const EXCLUDED = ['preview-logo.html'];
const PARAMS = {
    'contexte-detail.html': '?id=maison',
    'enregistrement-crise.html': '?mode=nouveau&retour=index'
};
const CRISE = { profilActuel: 'maison', criseEnCours: 'true', crisisStartTime: String(Date.now() - 600000) };
const OLD_FUNCTIONS = ['showToast', 'trapFocus', 'releaseTrap', 'showConfirm', 'escapeHtml'];
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
    '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.opus': 'audio/ogg', '.mp3': 'audio/mpeg'
};

function startServer() {
    const server = http.createServer((req, res) => {
        let rel;
        try { rel = decodeURIComponent(req.url.split('?')[0]); } catch (e) { rel = '/'; }
        if (rel === '/') rel = '/index.html';
        const file = path.normalize(path.join(ROOT, rel));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
            res.writeHead(404); res.end(); return;
        }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    });
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function checkSource(page) {
    const text = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const problems = [];
    const direct = (text.match(/\b(localStorage|sessionStorage)\b/g) || []).length;
    if (direct) problems.push(direct + ' mention(s) de localStorage / sessionStorage (commentaires compris)');
    OLD_FUNCTIONS.forEach(name => {
        if (new RegExp('function\\s+' + name + '\\s*\\(').test(text)) problems.push('fonction recopiée encore présente : ' + name);
    });
    if (!/<script src="nora-store\.js"><\/script>\s*<script src="nora-ui\.js"><\/script>/.test(text)) {
        problems.push('nora-store.js puis nora-ui.js ne sont pas chargés dans cet ordre');
    }
    return problems;
}

async function openPage(browser, base, page, seed) {
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });
    await context.addInitScript(data => {
        if (sessionStorage.getItem('__essai')) return;
        sessionStorage.setItem('__essai', '1');
        Object.keys(data).forEach(k => localStorage.setItem(k, data[k]));
    }, seed);
    const tab = await context.newPage();
    const errors = [];
    tab.on('pageerror', e => errors.push(e.message));
    await tab.goto(base + '/' + page + (PARAMS[page] || ''), { waitUntil: 'load' });
    await tab.waitForTimeout(600);
    const info = await tab.evaluate(() => ({
        arrivee: location.pathname.slice(1),
        store: window.NoraStore ? { statut: NoraStore.status, inconnues: NoraStore.unknownKeys() } : null
    })).catch(() => ({ arrivee: '?', store: null }));
    await context.close();
    if (info.store && info.store.statut !== 'ok') errors.push('NoraStore : statut « ' + info.store.statut + ' »');
    if (info.store && info.store.inconnues.length) errors.push('clés hors registre : ' + info.store.inconnues.join(', '));
    return { errors, arrivee: info.arrivee, socle: !!info.store };
}

(async () => {
    const args = process.argv.slice(2);
    const migree = args.includes('--migree');
    let pages = args.filter(a => !a.startsWith('--'));
    if (!pages.length) pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && !EXCLUDED.includes(f)).sort();

    const server = await startServer();
    const base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch();
    let failures = 0;

    for (const page of pages) {
        const lines = [];
        if (migree) checkSource(page).forEach(p => lines.push('source : ' + p));
        const runs = [['stockage vide', {}], ['avec données', Object.assign({}, DONNEES, CRISE)]];
        let note = '';
        for (const [label, seed] of runs) {
            const r = await openPage(browser, base, page, seed);
            r.errors.forEach(e => lines.push(label + ' : ' + e));
            if (r.arrivee !== page) note += ' [' + label + ' → redirigée vers ' + r.arrivee + ']';
            if (label === 'avec données') note += r.socle ? ' [socle chargé]' : ' [socle absent]';
        }
        if (lines.length) failures++;
        console.log((lines.length ? 'ÉCHEC  ' : 'ok     ') + page + note);
        lines.forEach(l => console.log('         ' + l));
    }

    await browser.close();
    server.close();
    console.log(failures === 0
        ? pages.length + ' page(s) vérifiée(s), aucune erreur.'
        : failures + ' page(s) en échec sur ' + pages.length + '.');
    process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
