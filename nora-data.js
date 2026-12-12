/**
 * NORA-DATA.JS
 * Constantes partagées pour l'application Nora-2
 *
 * Ce fichier centralise toutes les données de référence :
 * - Capacités (18 items)
 * - Besoins (21 items)
 * - États/Ressentis (16 items)
 *
 * À inclure dans les pages avec : <script src="nora-data.js"></script>
 */

const NORA_DATA = {
    // CAPACITÉS PAR DÉFAUT (18 items)
    CAPACITES: [
        { id: 'parler', emoji: '💬', nom: 'Parler' },
        { id: 'etre-touchee', emoji: '🤝', nom: 'Être touché(e)' },
        { id: 'bouger', emoji: '🚶', nom: 'Bouger' },
        { id: 'rester-ici', emoji: '📍', nom: 'Rester ici' },
        { id: 'ecrire', emoji: '⌨️', nom: 'Écrire / taper sur un clavier' },
        { id: 'lire', emoji: '📖', nom: 'Lire' },
        { id: 'comprendre', emoji: '🧠', nom: 'Comprendre ce qu\'on me dit' },
        { id: 'repondre', emoji: '💭', nom: 'Répondre à des questions' },
        { id: 'marcher', emoji: '🚶‍♀️', nom: 'Marcher' },
        { id: 'rester-debout', emoji: '🧍', nom: 'Rester debout' },
        { id: 'asseoir', emoji: '🪑', nom: 'M\'asseoir' },
        { id: 'lever', emoji: '⬆️', nom: 'Me lever' },
        { id: 'proche-autres', emoji: '👥', nom: 'Être proche des autres' },
        { id: 'changer-endroit', emoji: '🔄', nom: 'Changer d\'endroit' },
        { id: 'attendre', emoji: '⏳', nom: 'Attendre' },
        { id: 'concentrer', emoji: '🎯', nom: 'Me concentrer' },
        { id: 'prendre-decision', emoji: '🤔', nom: 'Prendre une décision' },
        { id: 'arreter', emoji: '🛑', nom: 'Arrêter ce que je fais' }
    ],

    // BESOINS PAR DÉFAUT (21 items)
    BESOINS: [
        { id: 'reduire-bruit', emoji: '🔇', nom: 'Réduire le bruit' },
        { id: 'etre-noir', emoji: '🌑', nom: 'Être dans le noir / pénombre' },
        { id: 'etre-calme', emoji: '🤫', nom: 'Être au calme' },
        { id: 'casque', emoji: '🎧', nom: 'Casque / écouteurs' },
        { id: 'coucher', emoji: '🛏️', nom: 'Me coucher / m\'allonger' },
        { id: 'asseoir', emoji: '🪑', nom: 'M\'asseoir' },
        { id: 'appeler-secours', emoji: '🚑', nom: 'Appeler les secours' },
        { id: 'boire', emoji: '💧', nom: 'Boire' },
        { id: 'manger', emoji: '🍽️', nom: 'Manger' },
        { id: 'aller-wc', emoji: '🚻', nom: 'Aller aux WC' },
        { id: 'dormir', emoji: '😴', nom: 'Dormir' },
        { id: 'calin', emoji: '🤗', nom: 'Un câlin' },
        { id: 'etre-seule', emoji: '🚪', nom: 'Être seul(e)' },
        { id: 'etre-accompagnee', emoji: '👥', nom: 'Être accompagné(e)' },
        { id: 'rester-avec-moi', emoji: '🫂', nom: 'Qu\'on reste avec moi' },
        { id: 'attendre', emoji: '⏳', nom: 'Attendre' },
        { id: 'appeler-quelquun', emoji: '📞', nom: 'Appeler quelqu\'un' },
        { id: 'appeler-pour-moi', emoji: '☎️', nom: 'Qu\'on appelle quelqu\'un pour moi' },
        { id: 'connaitre-heure', emoji: '🕐', nom: 'Connaître l\'heure' },
        { id: 'comprendre-situation', emoji: '❓', nom: 'Comprendre ce qui se passe' },
        { id: 'expliquer-calmement', emoji: '💬', nom: 'Qu\'on m\'explique calmement' }
    ],

    // ÉTATS / RESSENTIS PAR DÉFAUT (16 items)
    ETATS: [
        { id: 'surcharge', emoji: '🤯', nom: 'Surchargé(e)' },
        { id: 'fatigue', emoji: '😴', nom: 'Fatigué(e)' },
        { id: 'confus', emoji: '😵', nom: 'Confus(e)' },
        { id: 'impuissant', emoji: '😞', nom: 'Impuissant(e)' },
        { id: 'fige-partiel', emoji: '🧊', nom: 'Figé(e) partiellement' },
        { id: 'fige-total', emoji: '⛔', nom: 'Figé(e) totalement' },
        { id: 'muet', emoji: '🤐', nom: 'Incapable de parler (muet/muette)' },
        { id: 'tendu', emoji: '💪', nom: 'Tendu(e) (tension musculaire)' },
        { id: 'anxieux', emoji: '😰', nom: 'Anxieux(se)' },
        { id: 'panique', emoji: '😱', nom: 'Paniqué(e)' },
        { id: 'stresse', emoji: '😣', nom: 'Stressé(e)' },
        { id: 'triste', emoji: '😢', nom: 'Triste' },
        { id: 'colere', emoji: '😠', nom: 'En colère' },
        { id: 'etourdi', emoji: '😵‍💫', nom: 'Étourdi(e)' },
        { id: 'nausee', emoji: '🤢', nom: 'Nauséeux(se)' },
        { id: 'mal-tete', emoji: '🤕', nom: 'Mal à la tête' }
    ]
};

// Export pour compatibilité avec les anciennes références
const CAPACITES = NORA_DATA.CAPACITES;
const BESOINS = NORA_DATA.BESOINS;
const ETATS = NORA_DATA.ETATS;

// Contextes par défaut (toujours présents)
const DEFAULT_CONTEXTES = [
    { id: 'maison', emoji: '🏠', nom: 'Maison', default: true },
    { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
    { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
    { id: 'secours', emoji: '🚑', nom: 'Secours', default: true }
];

// Garantit que les 4 contextes par défaut existent dans le stockage
function ensureDefaultContextes() {
    const contextes = NoraStore.get('contextes', []);

    let modified = false;
    DEFAULT_CONTEXTES.forEach(def => {
        if (!contextes.find(c => c.id === def.id)) {
            contextes.push(def);
            modified = true;
        }
    });

    if (modified) {
        NoraStore.set('contextes', contextes);
    }
    return contextes;
}

/**
 * Fonctions utilitaires pour le flux de crise
 */

// Retourne la config du profil actif (commun ou individuel)
function getProfileConfig(profilId) {
    const isCommun = NoraStore.get('contexte_messageUnique', false);
    const key = isCommun ? 'contexte_commun' : `contexte_${profilId}`;
    // Identifiant de contexte inattendu (refusé par le registre) : réglages par défaut, comme si rien n'était enregistré.
    let saved = null;
    try { saved = NoraStore.getRaw(key); } catch(e) { saved = null; }

    if (saved) {
        let data;
        try { data = JSON.parse(saved); } catch(e) {
            NoraStore.remove(key);
            return getProfileConfig(profilId);
        }
        // Fallbacks de sécurité (gère aussi l'ancien format où capacites/besoins/etats sont des booléens)
        if (!data.presentation || typeof data.presentation !== 'object') {
            data.presentation = { inclure: data.presentation !== false && data.afficherPresentation !== false, texte: data.textePresentation || '' };
        }
        if (!data.capacites || typeof data.capacites !== 'object') {
            data.capacites = { inclure: data.capacites !== false, visibles: CAPACITES.map(c => c.id), personnalisees: [] };
        }
        if (!data.besoins || typeof data.besoins !== 'object') {
            data.besoins = { inclure: data.besoins !== false, visibles: BESOINS.map(b => b.id), personnalisees: [] };
        }
        if (!data.etats || typeof data.etats !== 'object') {
            data.etats = { inclure: data.etats !== false, visibles: ETATS.map(e => e.id), personnalisees: [] };
        }
        if (!data.contacts || typeof data.contacts !== 'object') {
            data.contacts = { inclure: true, selection: data.contactsVisibles || [] };
        }
        if (!data.medical || typeof data.medical !== 'object') {
            data.medical = { inclure: data.medical !== false && data.afficherMedical !== false };
        }
        if (!data.capacites.visibles) data.capacites.visibles = CAPACITES.map(c => c.id);
        if (!data.capacites.personnalisees) data.capacites.personnalisees = [];
        if (!data.besoins.visibles) data.besoins.visibles = BESOINS.map(b => b.id);
        if (!data.besoins.personnalisees) data.besoins.personnalisees = [];
        if (!data.etats.visibles) data.etats.visibles = ETATS.map(e => e.id);
        if (!data.etats.personnalisees) data.etats.personnalisees = [];
        if (!data.contacts.selection) data.contacts.selection = [];
        return data;
    }

    // Fallback : tout inclus par défaut
    return {
        presentation: { inclure: true, texte: '' },
        capacites: { inclure: true, visibles: CAPACITES.map(c => c.id), personnalisees: [] },
        besoins: { inclure: true, visibles: BESOINS.map(b => b.id), personnalisees: [] },
        etats: { inclure: true, visibles: ETATS.map(e => e.id), personnalisees: [] },
        contacts: { inclure: true, selection: [] },
        medical: { inclure: true }
    };
}

// Retourne {emoji, nom} pour un profil donné
function getContexteInfo(profilId) {
    if (profilId === 'commun') {
        return { emoji: '🌐', nom: 'Profil commun' };
    }
    const contextes = NoraStore.get('contextes', []);
    const ctx = contextes.find(c => c.id === profilId);
    if (ctx) return { emoji: ctx.emoji, nom: ctx.nom };
    return { emoji: '📍', nom: 'Contexte' };
}

// Retourne la liste ordonnée des pages du flux selon la config
function getFlowPages(config) {
    const pages = [];
    if (config.capacites.inclure) pages.push('capacites.html');
    if (config.besoins.inclure) pages.push('besoins.html');
    if (config.etats.inclure) pages.push('etats.html');
    pages.push('recap.html');
    return pages;
}

// Retourne le texte de présentation par défaut avec prénom/nom
function getDefaultPresentationText() {
    const prenom = NoraStore.get('userPrenom') || '';
    const nom = NoraStore.get('userNom') || '';
    const prenomAffiche = prenom || '[Prénom]';
    const nomAffiche = nom || '[Nom]';

    return `Bonjour,
Je m'appelle ${prenomAffiche} ${nomAffiche}.

Si vous voyez ce message, je suis actuellement en difficulté ou en crise autistique.
Dans cet état, je peux être dans l'incapacité de parler ou de réagir normalement.

Ce n'est pas volontaire.
Ce n'est pas dangereux.
Ce n'est pas un malaise médical classique.

Mon état est involontaire et lié à une surcharge du système nerveux.
Il peut fluctuer : je peux aller un peu mieux puis moins bien.
Une crise peut durer de quelques dizaines de minutes à plusieurs heures.

Je peux pleurer, trembler, crier, me figer, avoir des mouvements involontaires ou de réassurance (stim)...
N'essayez pas de m'empêcher de bouger, cela m'aide à me réguler.`;
}

// Retourne le texte d'intro "Bonjour, je m'appelle..." pour le récap
function getIdentiteLine() {
    const prenom = NoraStore.get('userPrenom') || '';
    const nom = NoraStore.get('userNom') || '';
    const prenomAffiche = prenom || '[Prénom]';
    const nomAffiche = nom || '[Nom]';
    return `Bonjour,<br>Je m'appelle ${escapeHtml(prenomAffiche)} ${escapeHtml(nomAffiche)}.`;
}

// Retourne la page suivante dans le flux (ou null)
function getNextPage(currentPage, config) {
    const pages = getFlowPages(config);
    const idx = pages.indexOf(currentPage);
    if (idx === -1 || idx >= pages.length - 1) return 'recap.html';
    return pages[idx + 1];
}

// Retourne la page précédente dans le flux (ou index.html)
function getPrevPage(currentPage, config) {
    const pages = getFlowPages(config);
    const idx = pages.indexOf(currentPage);
    if (idx <= 0) return 'index.html';
    return pages[idx - 1];
}

/* ---------- DÉCLENCHEURS ---------- */
const TRIGGER_CATEGORIES = [
    {
        key: "Sensoriel",
        label: "Déclencheurs sensoriels",
        items: [
            { id: "sensoriel-auditif", name: "Auditif", desc: "Bruit soudain, répétitif ou de fond, brouhaha, conversations simultanées…" },
            { id: "sensoriel-visuel", name: "Visuel", desc: "Lumière vive, néon, clignotement, motifs, foule en mouvement…" },
            { id: "sensoriel-tactile", name: "Tactile", desc: "Contact physique non désiré, proximité subie (foule, transports en commun), étiquette ou matière de vêtement, variation de température…" },
            { id: "sensoriel-olfactif", name: "Olfactif", desc: "Parfum fort, odeur alimentaire, produit ménager, odeur persistante…" },
            { id: "sensoriel-gout", name: "Goût", desc: "Texture, mélange alimentaire, saveur intense…" }
        ]
    },
    {
        key: "Social",
        label: "Interactions sociales",
        items: [
            { id: "social-conversation-superficielle", name: "Conversation superficielle", desc: "Échange informel forcé, discussion banale prolongée…" },
            { id: "social-interaction-imposee", name: "Interaction sociale imposée", desc: "Obligation de participer, prise de parole forcée, présentation publique, réunion…" },
            { id: "social-conflit-relationnel", name: "Conflit relationnel", desc: "Dispute, tension familiale, désaccord marqué, reproche direct…" },
            { id: "social-codes-implicites", name: "Codes sociaux implicites / non-dits", desc: "Sous-entendus, ironie, sarcasme, règle implicite, message indirect…" },
            { id: "social-appel-telephonique", name: "Appel téléphonique", desc: "Appel imprévu, obligation d'appeler, sans langage corporel, avec pression de répondre immédiatement…" },
            { id: "social-epuisement-masking", name: "Épuisement dû au masking", desc: "Effort prolongé de paraître neurotypique, d'inhiber ses stims ou réponses naturelles, de s'adapter à un environnement non adapté…" }
        ]
    },
    {
        key: "Changement",
        label: "Changement d'habitude / d'environnement",
        items: [
            { id: "changement-imprevu", name: "Imprévu", desc: "Événement non anticipé, information soudaine, changement non préparé…" },
            { id: "changement-modification-plan", name: "Modification / annulation de plan", desc: "Rendez-vous annulé, itinéraire changé, programme prévu qui ne se fait plus…" },
            { id: "changement-transition", name: "Transition", desc: "Passage rapide d'une activité à une autre, interruption soudaine, fin brutale d'un moment sécurisant…" },
            { id: "changement-rupture-routine", name: "Rupture de routine", desc: "Impossibilité ou modification d'un rituel, changement d'ordre habituel…" },
            { id: "changement-regle-modifiee", name: "Règle modifiée", desc: "La règle elle-même a changé — consigne ajustée, nouvelle exigence, cadre revu. Pas une violation : la règle a bougé." }
        ]
    },
    {
        key: "Cadre",
        label: "Cadre, règles et contrôle",
        items: [
            { id: "cadre-non-respect-regle", name: "Non-respect d'une règle établie", desc: "Quelqu'un enfreint une règle qui existe — règle sociale, consigne, accord établi. La règle n'a pas changé : elle a été bafouée." },
            { id: "cadre-injustice", name: "Injustice", desc: "Subie ou constatée" },
            { id: "cadre-incoherence-logique", name: "Incohérence logique", desc: "Contradiction, raisonnement illogique, règle incohérente…" },
            { id: "cadre-limite-personnelle", name: "Limite personnelle non respectée", desc: "Insistance malgré un refus, non-respect d'un besoin exprimé, pression…" },
            { id: "cadre-intrusion-espace", name: "Intrusion dans l'espace sécurisant", desc: "Entrée non prévue dans un espace personnel, modification d'un lieu refuge, présence imposée…" },
            { id: "cadre-decision-imposee", name: "Décision imposée", desc: "Choix retiré, absence de négociation possible, obligation stricte / arbitraire…" }
        ]
    },
    {
        key: "Cognitif",
        label: "Surcharge cognitive",
        items: [
            { id: "cognitif-trop-informations", name: "Trop d'informations simultanées", desc: "Conversations multiples, instructions complexes, multitâche, accumulation de demandes…" },
            { id: "cognitif-instructions-floues", name: "Instructions floues ou ambiguës", desc: "Consigne imprécise, manque de clarté, double sens, sous-entendus…" },
            { id: "cognitif-demarches-administratives", name: "Démarches administratives", desc: "Démarches complexes, formulaires, procédures…" },
            { id: "cognitif-pression-resultat", name: "Pression de résultat", desc: "Exigence de perfection, crainte de se tromper…" }
        ]
    },
    {
        key: "Divers",
        label: "Autre / Divers",
        items: [
            { id: "divers-autre", name: "Autre déclencheur", desc: "", custom: true },
            { id: "divers-flou", name: "Déclencheur flou ou non identifié", desc: "Impression de déclenchement sans cause claire, ressenti diffus, difficulté à identifier l'élément précis" }
        ]
    }
];

/* ---------- IDENTIFIANTS : NOMS DANS LES STATISTIQUES (chantier 1f) ---------- */
// Les statistiques comptent par identifiant : deux textes d'un même élément
// (ancien texte, forme accordée…) sont comptés ensemble, sous un seul nom.
// La table texte → identifiant est dans nora-store.js (NoraStore.identifiant).

// Nom affiché pour un identifiant absent des listes actuelles.
const NOMS_HORS_LISTES = {
    besoin: { 'expliquer-situation': "M'expliquer ce qui se passe et ce qui va se passer" }
};

// États enregistrés dans le journal mais jamais comptés comme des états.
const ETATS_HORS_STATS = ['ressenti-inconnu'];

function texteElement(el) {
    if (typeof el === 'string') return el;
    if (el && typeof el === 'object') return el.label || el.nom || '';
    return '';
}

// liste : 'besoin' | 'etat' | 'capacite' | 'declencheur'
function idElement(liste, el) {
    if (el && typeof el === 'object' && typeof el.id === 'string') return el.id;
    return NoraStore.identifiant(liste, texteElement(el));
}

// Nom sous lequel un élément est compté : celui de son identifiant, sinon le texte enregistré.
// Le déclencheur libre garde toujours le texte tapé.
function nomStat(liste, el) {
    const texte = texteElement(el);
    const id = idElement(liste, el);
    if (!id || id === 'divers-autre') return texte;
    if (liste === 'declencheur') {
        for (const cat of TRIGGER_CATEGORIES) {
            const it = cat.items.find(i => i.id === id);
            if (it) return cat.key + ' — ' + it.name;
        }
        return texte;
    }
    const source = liste === 'besoin' ? BESOINS : liste === 'etat' ? ETATS : CAPACITES;
    const item = source.find(i => i.id === id);
    if (item) return item.nom;
    return (NOMS_HORS_LISTES[liste] && NOMS_HORS_LISTES[liste][id]) || texte;
}

function horsStats(el) {
    return ETATS_HORS_STATS.includes(idElement('etat', el));
}

// Copie d'une crise pour les statistiques : chaque élément porte son nom de comptage,
// les états hors statistiques sont retirés. La crise enregistrée n'est pas modifiée
// (« _origine » la garde, pour l'export qui reprend les textes d'origine).
function vueStats(crise) {
    if (!crise || typeof crise !== 'object') return crise;
    const v = Object.assign({}, crise, { _origine: crise });
    const objet = el => (el && typeof el === 'object') ? el : {};
    if (Array.isArray(crise.besoins)) {
        v.besoins = crise.besoins.map(b => Object.assign({}, objet(b), { label: nomStat('besoin', b) }));
    }
    if (Array.isArray(crise.etats)) {
        v.etats = crise.etats.filter(e => !horsStats(e)).map(e => Object.assign({}, objet(e), { label: nomStat('etat', e) }));
    }
    if (Array.isArray(crise.declencheurs)) {
        v.declencheurs = crise.declencheurs.map(d => typeof d === 'string'
            ? { nom: nomStat('declencheur', d), intensite: null }
            : Object.assign({}, objet(d), { nom: nomStat('declencheur', d) }));
    }
    if (crise.capacites && typeof crise.capacites === 'object' && !Array.isArray(crise.capacites)) {
        const ids = crise.capacitesIds || {};
        v.capacites = {};
        Object.keys(crise.capacites).forEach(col => {
            const textes = crise.capacites[col];
            v.capacites[col] = Array.isArray(textes)
                ? textes.map((t, i) => nomStat('capacite', { label: t, id: Array.isArray(ids[col]) && typeof ids[col][i] === 'string' ? ids[col][i] : undefined }))
                : textes;
        });
    }
    return v;
}
