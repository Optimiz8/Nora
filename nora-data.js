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

// Contextes par défaut (toujours présents), dans l'ordre de la V2 (même ordre que la migration 3)
const DEFAULT_CONTEXTES = [
    { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
    { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
    { id: 'secours', emoji: '🚑', nom: 'Secours', default: true },
    { id: 'maison', emoji: '🏠', nom: 'Maison', default: true }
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
 * Phrases prêtes de départ : la seule liste, lue par Répondre, Phrases prêtes et « Gérer mes phrases ».
 * Elles ne sont enregistrées que lorsque la personne change quelque chose.
 */
const PHRASES_DEPART = [
    { id: '1', emoji: '🚫', text: 'Ne me touchez pas svp', sousTexte: 'Ne me touchez pas, même pour aider. Merci.' },
    { id: '2', emoji: '🤫', text: 'Je ne peux pas parler', sousTexte: 'Je suis temporairement mutique. Je vous entends mais je ne peux pas répondre verbalement. C\'est involontaire et ça peut être transitoire.' },
    { id: '3', emoji: '🔕', text: 'Besoin de silence', sousTexte: "J'ai besoin de calme et de silence complet. Merci de ne pas me parler svp." },
    { id: '4', emoji: '🚪', text: "Besoin de m'isoler", sousTexte: "Je suis en surcharge sensorielle. J'ai besoin de m'isoler dans un endroit calme svp." },
    { id: '5', emoji: '🆘', text: "J'ai besoin d'aide", sousTexte: "Je fais une crise autistique. Aidez-moi svp à trouver un endroit calme et sombre." },
    { id: '6', emoji: '🪪', text: 'Passage prioritaire CMI', sousTexte: "Je bénéficie d'une CMI mention priorité. Pourriez-vous me laisser passer en priorité svp ?" },
    { id: '7', emoji: '🙏', text: 'Ouvrir une caisse', sousTexte: "Pourriez-vous ouvrir une caisse prioritaire svp ? Je suis en situation de handicap." },
    { id: '8', emoji: '✋', text: 'Laissez-moi svp', sousTexte: "J'ai besoin de temps. Je reviendrai vers vous quand je pourrai." },
    { id: '9', emoji: '🧠', text: 'Je suis en surcharge', sousTexte: "Merci de me laisser tranquille et de m'aider à réduire au maximum les stimulations sensorielles." }
];

function phrasesPretes() {
    if (!NoraStore.getRaw('cartesCommunication')) return PHRASES_DEPART.map(p => Object.assign({}, p));
    return NoraStore.get('cartesCommunication', []);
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

// Vrai si « Je ne sais pas ce que je ressens » était coché. crise : enregistrée, ou lue par vueStats().
function ressentiInconnu(crise) {
    const etats = crise && (crise._origine || crise).etats;
    return Array.isArray(etats) && etats.some(horsStats);
}

/* ---------- V2 : LISTES, ACCORDS, RÉGLAGES DE DÉPART (lot 1, pas encore utilisés) ---------- */
// Construits à côté des listes actuelles (BESOINS, ETATS, CAPACITES), qui restent celles de Nora en ligne.
// Sources : ateliers 3a (besoins), 3b (états), 4b (emojis), conception V2 5.2 (capacités, 19 confirmées
// par Marine le 13/12/2026), 2b et décisions du 11-12/12 (réglages de départ), table 1f (identifiants).
// Un texte qui s'accorde est un objet { feminin, masculin, neutre } : les trois formes sont écrites
// à la main, le code n'en fabrique jamais. Affichage : accorder(nom), puis textContent.
// Les groupes n'ont pas d'image (atelier 4b) : le mot et un trait fin.
const NORA_V2 = {
    ACCORDS: ['feminin', 'masculin', 'neutre'],

    GROUPES_BESOINS: [
        { id: 'ambiance', nom: 'Ambiance' },
        { id: 'parole', nom: 'Parole' },
        { id: 'contact', nom: 'Contact' },
        { id: 'lieux', nom: 'Lieux' },
        { id: 'presence', nom: 'Présence' },
        { id: 'corps', nom: 'Mon corps' },
        { id: 'temps', nom: 'Le temps' },
        { id: 'aide', nom: 'Aide' }
    ],

    BESOINS: [
        { id: 'etre-calme', groupe: 'ambiance', emoji: '🤫', nom: 'Être au calme' },
        { id: 'reduire-bruit', groupe: 'ambiance', emoji: '🔇', nom: 'Réduire le bruit' },
        { id: 'etre-noir', groupe: 'ambiance', emoji: '🌑', nom: 'Être dans le noir / pénombre' },
        { id: 'casque', groupe: 'ambiance', emoji: '🎧', nom: 'Casque / écouteurs' },
        { id: 'odeur-forte', groupe: 'ambiance', emoji: '👃', nom: 'Éloigner une odeur forte' },

        { id: 'ne-pas-parler', groupe: 'parole', emoji: '🤐', nom: 'Ne pas me parler' },
        { id: 'questions-fermees', groupe: 'parole', emoji: '❓', nom: 'Me poser des questions fermées (oui / non)' },
        { id: 'parler-doucement', groupe: 'parole', emoji: '🐢', nom: 'Me parler doucement, une phrase à la fois' },
        { id: 'expliquer-situation', groupe: 'parole', emoji: '💬', nom: "M'expliquer ce qui se passe et ce qui va se passer" },

        { id: 'ne-pas-toucher', groupe: 'contact', emoji: '✋', nom: 'Ne pas me toucher' },
        { id: 'rester-distance', groupe: 'contact', emoji: '↔️', nom: 'Rester, mais à distance' },
        { id: 'calin', groupe: 'contact', emoji: '🤗', nom: 'Un câlin' },
        { id: 'serrer-fort', groupe: 'contact', emoji: '🫂', nom: 'Me serrer fort' },

        { id: 'sortir', groupe: 'lieux', emoji: '🚪', nom: "Sortir d'ici" },
        { id: 'prendre-air', groupe: 'lieux', emoji: '🍃', nom: "Prendre l'air" },
        { id: 'rentrer-chez-soi', groupe: 'lieux', emoji: '🏠', nom: 'Rentrer chez moi' },
        { id: 'ne-pas-deplacer', groupe: 'lieux', emoji: '⚓', nom: 'Rester ici, ne pas me déplacer' },

        { id: 'rester-avec-moi', groupe: 'presence', emoji: '🧑‍🤝‍🧑', nom: 'Rester avec moi' },
        { id: 'etre-seule', groupe: 'presence', emoji: '👤',
          nom: { feminin: 'Être seule', masculin: 'Être seul', neutre: 'Être seul(e)' } },
        { id: 'etre-accompagnee', groupe: 'presence', emoji: '👥',
          nom: { feminin: 'Être accompagnée', masculin: 'Être accompagné', neutre: 'Être accompagné(e)' } },
        { id: 'appeler-pour-moi', groupe: 'presence', emoji: '☎️', nom: "Appeler quelqu'un pour moi" },

        { id: 'asseoir', groupe: 'corps', emoji: '🪑', nom: "M'asseoir" },
        { id: 'coucher', groupe: 'corps', emoji: '🛏️', nom: "Me coucher / m'allonger" },
        { id: 'boire', groupe: 'corps', emoji: '💧', nom: 'Boire' },
        { id: 'manger', groupe: 'corps', emoji: '🍽️', nom: 'Manger' },
        { id: 'aller-wc', groupe: 'corps', emoji: '🚻', nom: 'Aller aux WC' },
        { id: 'dormir', groupe: 'corps', emoji: '😴', nom: 'Dormir' },
        { id: 'traitement', groupe: 'corps', emoji: '💊', nom: 'Prendre mon traitement' },
        { id: 'retirer-gene', groupe: 'corps', emoji: '👕', nom: 'Retirer ce qui me gêne : vêtement, sac' },
        { id: 'gestes-stimming', groupe: 'corps', emoji: '🤲', nom: 'Faire mes gestes de réassurance (stimming)' },

        { id: 'attendre', groupe: 'temps', emoji: '⏳', nom: 'Me laisser du temps' },
        { id: 'annuler-prevu', groupe: 'temps', emoji: '📅', nom: 'Annuler ce qui est prévu' },
        { id: 'connaitre-heure', groupe: 'temps', emoji: '🕐', nom: "Connaître l'heure" },

        { id: 'appeler-secours', groupe: 'aide', emoji: '🚑', nom: 'Appeler les secours pour moi' }
    ],

    // « Je ne sais pas ce que je ressens » est à part, en tête (groupe null) : jamais compté
    // comme un état dans les statistiques (ETATS_HORS_STATS).
    GROUPES_ETATS: [
        { id: 'corps', nom: 'Dans mon corps' },
        { id: 'saturation', nom: 'Saturation et blocage' },
        { id: 'emotions', nom: 'Émotions' }
    ],

    ETATS: [
        { id: 'ressenti-inconnu', groupe: null, emoji: '🤷', nom: 'Je ne sais pas ce que je ressens' },

        { id: 'coeur-rapide', groupe: 'corps', emoji: '💓', nom: 'Cœur qui bat vite' },
        { id: 'ventre-noue', groupe: 'corps', emoji: '🪢', nom: 'Ventre noué' },
        { id: 'chaud', groupe: 'corps', emoji: '☀️', nom: "J'ai chaud" },
        { id: 'froid', groupe: 'corps', emoji: '❄️', nom: "J'ai froid" },
        { id: 'souffle-court', groupe: 'corps', emoji: '💨', nom: 'Souffle court' },
        { id: 'tremble', groupe: 'corps', emoji: '📳', nom: 'Je tremble' },
        { id: 'fourmillements', groupe: 'corps', emoji: '🐜', nom: 'Fourmillements' },
        { id: 'tendu', groupe: 'corps', emoji: '💪',
          nom: { feminin: 'Tendue (tension musculaire)', masculin: 'Tendu (tension musculaire)', neutre: 'Mes muscles sont tendus' } },
        { id: 'etourdi', groupe: 'corps', emoji: '😵‍💫',
          nom: { feminin: 'Étourdie', masculin: 'Étourdi', neutre: "J'ai la tête qui tourne" } },
        { id: 'nausee', groupe: 'corps', emoji: '🤢',
          nom: { feminin: 'Nauséeuse', masculin: 'Nauséeux', neutre: "J'ai la nausée" } },
        { id: 'mal-tete', groupe: 'corps', emoji: '🤕', nom: 'Mal à la tête' },
        { id: 'fatigue', groupe: 'corps', emoji: '😴',
          nom: { feminin: 'Fatiguée', masculin: 'Fatigué', neutre: 'Fatigué(e)' } },
        { id: 'besoin-bouger', groupe: 'corps', emoji: '🏃',
          nom: { feminin: 'Agitée, besoin de bouger', masculin: 'Agité, besoin de bouger', neutre: 'Agité(e), besoin de bouger' } },
        { id: 'besoin-pleurer', groupe: 'corps', emoji: '😭', nom: 'Besoin de pleurer' },
        { id: 'difficulte-respirer', groupe: 'corps', emoji: '🫁', nom: "J'ai du mal à respirer" },

        { id: 'surcharge', groupe: 'saturation', emoji: '🤯',
          nom: { feminin: 'Surchargée', masculin: 'Surchargé', neutre: 'En surcharge' } },
        { id: 'saturation-sociale', groupe: 'saturation', emoji: '👥', nom: 'Saturation sociale' },
        { id: 'saturation-cognitive', groupe: 'saturation', emoji: '🧠', nom: 'Saturation cognitive' },
        { id: 'confus', groupe: 'saturation', emoji: '😵',
          nom: { feminin: 'Confuse', masculin: 'Confus', neutre: 'Confus(e)' } },
        { id: 'ne-sais-plus-quoi-faire', groupe: 'saturation', emoji: '🤔', nom: 'Je ne sais plus quoi faire' },
        { id: 'fige-partiel', groupe: 'saturation', emoji: '🧊',
          nom: { feminin: 'Figée partiellement', masculin: 'Figé partiellement', neutre: 'Figé(e) partiellement' } },
        { id: 'fige-total', groupe: 'saturation', emoji: '⛔',
          nom: { feminin: 'Figée totalement', masculin: 'Figé totalement', neutre: 'Figé(e) totalement' } },
        { id: 'muet', groupe: 'saturation', emoji: '😶', nom: 'Incapable de parler' },
        { id: 'epuise', groupe: 'saturation', emoji: '🪫',
          nom: { feminin: 'Épuisée', masculin: 'Épuisé', neutre: 'Épuisé(e)' } },
        { id: 'vide-deconnecte', groupe: 'saturation', emoji: '🌫️',
          nom: { feminin: 'Vide, déconnectée', masculin: 'Vide, déconnecté', neutre: 'Vide, déconnecté(e)' } },

        { id: 'anxieux', groupe: 'emotions', emoji: '😰',
          nom: { feminin: 'Anxieuse', masculin: 'Anxieux', neutre: 'Anxieux(se)' } },
        { id: 'panique', groupe: 'emotions', emoji: '😱',
          nom: { feminin: 'Paniquée', masculin: 'Paniqué', neutre: 'Paniqué(e)' } },
        { id: 'stresse', groupe: 'emotions', emoji: '😣',
          nom: { feminin: 'Stressée', masculin: 'Stressé', neutre: 'Stressé(e)' } },
        { id: 'triste', groupe: 'emotions', emoji: '😢', nom: 'Triste' },
        { id: 'colere', groupe: 'emotions', emoji: '😠', nom: 'En colère' },
        { id: 'impuissant', groupe: 'emotions', emoji: '😞',
          nom: { feminin: 'Impuissante', masculin: 'Impuissant', neutre: 'Impuissant(e)' } },
        { id: 'peur', groupe: 'emotions', emoji: '😨', nom: "J'ai peur" },
        { id: 'honte', groupe: 'emotions', emoji: '😳', nom: "J'ai honte" },
        { id: 'envie-fuir', groupe: 'emotions', emoji: '🚪', nom: 'Envie de fuir' }
    ],

    GROUPES_CAPACITES: [
        { id: 'communiquer', nom: 'Communiquer' },
        { id: 'bouger', nom: 'Bouger' },
        { id: 'autres', nom: 'Avec les autres' },
        { id: 'penser', nom: 'Penser et décider' },
        { id: 'entoure', nom: "Ce qui m'entoure" }
    ],

    // « M'asseoir » n'est plus une capacité (reste un besoin). Emojis de « Supporter le bruit » 🔊
    // et « Supporter la lumière » 💡 : choisis par Marine le 18/12/2026 (lot 6).
    CAPACITES: [
        { id: 'parler', groupe: 'communiquer', emoji: '💬', nom: 'Parler' },
        { id: 'ecrire', groupe: 'communiquer', emoji: '⌨️', nom: 'Écrire / taper sur un clavier' },
        { id: 'lire', groupe: 'communiquer', emoji: '📖', nom: 'Lire' },
        { id: 'comprendre', groupe: 'communiquer', emoji: '🧠', nom: "Comprendre ce qu'on me dit" },
        { id: 'repondre', groupe: 'communiquer', emoji: '💭', nom: 'Répondre à des questions' },

        { id: 'bouger', groupe: 'bouger', emoji: '🚶', nom: 'Bouger' },
        { id: 'marcher', groupe: 'bouger', emoji: '🚶‍♀️', nom: 'Marcher' },
        { id: 'rester-debout', groupe: 'bouger', emoji: '🧍', nom: 'Rester debout' },
        { id: 'lever', groupe: 'bouger', emoji: '⬆️', nom: 'Me lever' },
        { id: 'changer-endroit', groupe: 'bouger', emoji: '🔄', nom: "Changer d'endroit" },
        { id: 'rester-ici', groupe: 'bouger', emoji: '📍', nom: 'Rester ici' },

        { id: 'etre-touchee', groupe: 'autres', emoji: '🤝',
          nom: { feminin: 'Être touchée', masculin: 'Être touché', neutre: 'Être touché(e)' } },
        { id: 'proche-autres', groupe: 'autres', emoji: '👥', nom: 'Être proche des autres' },

        { id: 'attendre', groupe: 'penser', emoji: '⏳', nom: 'Attendre' },
        { id: 'concentrer', groupe: 'penser', emoji: '🎯', nom: 'Me concentrer' },
        { id: 'prendre-decision', groupe: 'penser', emoji: '🤔', nom: 'Prendre une décision' },
        { id: 'arreter', groupe: 'penser', emoji: '🛑', nom: 'Arrêter ce que je fais' },

        { id: 'supporter-bruit', groupe: 'entoure', emoji: '🔊', nom: 'Supporter le bruit' },
        { id: 'supporter-lumiere', groupe: 'entoure', emoji: '💡', nom: 'Supporter la lumière' }
    ],

    // Identifiants de statut inchangés (enregistrés dans currentCapacites et le journal) ; mot affiché V2.
    STATUTS_CAPACITE: [
        { id: 'impossible', symbole: '✕', nom: 'Impossible' },
        { id: 'difficile', symbole: '~', nom: 'Difficile' },
        { id: 'possible', symbole: '✓', nom: 'Possible' },
        { id: 'incertain', symbole: '?', nom: 'Peut-être' }
    ],

    // Phrases hors listes, rangées par nom stable. Même forme que les listes.
    // Celles de TEXTES_A_RELIRE ne doivent pas être affichées en ligne avant validation.
    TEXTES: {
        'carte.parole-non': 'Je ne parle pas. Je comprends tout ce que vous dites. Je réponds en écrivant ou avec mon téléphone.',
        'carte.parole-peu': "Je communique par écrit ou en montrant l'écran.",
        'carte.audition': "J'entends mal. Parlez en face, doucement, ou écrivez-moi.",
        'carte.vue': 'Je vois mal ou pas du tout. Dites-moi ce que vous faites avant de me toucher.',

        // Au-dessus des contacts : phrase de la V1, corrigée, modifiable (carteContactsNote ; Marine, 24/12).
        'carte.contacts-phrase': "S'il y a une urgence ou si je vous le demande, contacter :",

        // Liste des situations (décision du 12/12, texte validé par Marine le 20/12).
        'situations.une-seule-carte': 'Tu préfères une seule carte pour toutes les situations ? Tu peux l\'activer dans Paramètres.',
        // Phrase de la carte, en haut de chaque situation (texte validé par Marine le 20/12).
        'situations.phrase-carte': "Cette carte, c'est ce que tu montres quand tu ne peux plus parler, quand tu as besoin d'aide, quand tu es en surcharge. Elle dit à la personne ce dont tu as besoin.",

        // Accueil, bloc Communiquer : petite ligne sous chaque bouton (retours des essais, groupe 6, validée par Marine le 23/12).
        'accueil.repondre-ligne': 'oui, non, phrases prêtes',
        'accueil.ecrire-ligne': 'au clavier',

        // Ajouter ses propres besoins, états, capacités (nora-ajouts.js). Textes de la V1 (contexte-detail.html),
        // mis au tutoiement, et textes de la modification : validés par Marine le 23/12.
        'ajouts.bouton-besoins': '➕ Ajouter un besoin personnalisé',
        'ajouts.bouton-etats': '➕ Ajouter un état personnalisé',
        'ajouts.bouton-capacites': '➕ Ajouter une capacité personnalisée',
        'ajouts.titre-besoins': 'Ajouter un besoin',
        'ajouts.titre-etats': 'Ajouter un état',
        'ajouts.titre-capacites': 'Ajouter une capacité',
        'ajouts.emoji': 'Emoji',
        'ajouts.emoji-libre': 'Ou tape directement :',
        'ajouts.nom': 'Nom',
        'ajouts.annuler': 'Annuler',
        'ajouts.ajouter': 'Ajouter',
        'ajouts.ajoute': '✅ Ajouté',
        'ajouts.nom-vide': '⚠️ Entre un nom',
        'ajouts.supprimer': 'Supprimer',
        'ajouts.supprimer-question': 'Supprimer cet ajout ?',
        'ajouts.modifier-bouton': 'Modifier {nom}',
        'ajouts.modifier-titre': 'Modifier « {nom} »',
        'ajouts.enregistrer': 'Enregistrer',
        'ajouts.echec': "Ça n'a pas marché. Rien n'a changé.",

        // Masquer un besoin, un état, une capacité (réglages d'une situation). Textes de la V1 (contexte-detail.html),
        // « ce contexte » devenu « cette situation », et textes des questions Q7 et Q9 : validés par Marine le 23/12.
        'masquer.phrase-besoins': "Coche les besoins qui apparaîtront lors d'une crise dans cette situation. Tu pourras ensuite indiquer ce dont tu as réellement besoin.",
        'masquer.phrase-capacites': "Coche les éléments qui apparaîtront lors d'une crise dans cette situation. Tu choisiras ensuite lesquels s'appliquent sur le moment.",
        'masquer.phrase-etats': "Coche les états qui apparaîtront lors d'une crise dans cette situation. Tu pourras ensuite indiquer comment tu te sens vraiment.",
        'masquer.inclure-besoins': 'Inclure les besoins',
        'masquer.inclure-capacites': 'Inclure les capacités',
        'masquer.inclure-etats': 'Inclure les états',
        'masquer.gerer-besoins': 'Gérer les besoins',
        'masquer.gerer-capacites': 'Gérer les capacités',
        'masquer.gerer-etats': 'Gérer les états',
        'masquer.tout-afficher': '✅ Tout afficher',
        'masquer.tout-masquer': '⚪ Tout masquer',
        'masquer.tout-masque': 'Tu as tout masqué dans les réglages de cette situation.',
        'situations.remettre-question': 'Les réglages de cette situation reviendront comme au départ. Ce que tu as masqué et les contacts que tu as choisis ne changent pas.',

        // Manques V1 : cacher une situation de l'accueil, choisir les contacts, cacher « À propos de moi »
        // (réglages d'une situation). Textes validés par Marine le 24/12.
        'situation.accueil-titre': "Afficher cette situation à l'accueil",
        'situation.accueil-oui': "Son bouton est sur l'accueil.",
        'situation.accueil-non': "Son bouton n'est plus sur l'accueil. Tu la retrouves toujours dans Mes situations.",
        'situation.accueil-toutes': "Toutes tes situations sont cachées : l'accueil montre un seul bouton, Ma carte. Il ouvre Extérieur.",
        'situation.accueil-une-seule': "« Une seule carte » est activée : l'accueil montre seulement Ma carte. Ton choix servira si tu la désactives.",
        'situation.cachee': "Cachée de l'accueil",
        'situation.retour-accueil': "Tes situations sont de retour sur l'accueil, sauf celles que tu as cachées",
        'situation.contacts-phrase': "Sélectionne jusqu'à 3 contacts à afficher dans cette situation.",
        'situation.contacts-aucun-choix': "Aucun contact n'est coché : ils sont tous sur la carte.",
        'situation.contacts-disparus': "Les contacts que tu avais choisis ont été supprimés : aucun contact n'est sur la carte. Choisis-en un autre.",
        'situation.contacts-vide': "Tu n'as pas encore de contact. Ajoute-en dans Paramètres → Contacts d'urgence.",
        'situation.contacts-max': '⚠️ Tu ne peux sélectionner que 3 contacts maximum',
        'situation.apropos-titre': 'Afficher ces textes sur la carte',
        'situation.apropos-oui': 'Ces textes sont écrits sur la carte de cette situation, juste après les consignes.',
        'situation.apropos-non': 'Ces textes sont gardés ici, mais ils ne sont pas écrits sur la carte.',

        // Derniers petits manques V1 (réglages d'une situation). Textes de la V1 mis au tutoiement, et nouveaux textes : validés par Marine le 24/12.
        'situation.remettre-nom': ' Son nom et son emoji redeviendront {emoji} {nom}.',
        'situation.medical-modifier': 'Modifier les informations médicales',
        'situation.contacts-ajouter': "➕ Ajouter des contacts d'urgence",
        'situation.contacts-note': 'Phrase écrite au-dessus des contacts',
        'situation.contacts-note-aide': 'C\'est la même phrase pour toutes tes situations. Si tu effaces tout, la phrase de départ revient.',
        'situation.consignes-titre': 'Afficher mes consignes sur la carte',
        'situation.consignes-oui': 'Tes consignes sont écrites sur la carte de cette situation.',
        'situation.consignes-non': 'Tes consignes sont gardées ici, mais elles ne sont pas écrites sur la carte. La personne en face saura moins bien quoi faire pour t\'aider.',
        'situation.apropos-coches': 'Seuls les textes cochés sont écrits sur la carte de cette situation, juste après les consignes.',
        'situation.apropos-texte': 'Afficher sur la carte',
        'situation.conseils-bouton': '💡 Quelques conseils pour bien remplir cette carte',
        'situation.conseils-titre': '💡 Conseils pour bien remplir ta carte',
        'situation.conseil-1': "✂️ Garde l'essentiel : trop d'informations peut décourager la lecture dans l'urgence. Chaque mot compte.",
        'situation.conseil-2': "👤 Ta carte peut être lue par n'importe qui : un passant, un soignant, des pompiers. Utilise un langage simple et clair, sans jargon.",
        'situation.conseil-3': "🛟 Les consignes sont la partie la plus importante : c'est ce que la personne doit faire ou ne pas faire en premier.",
        'situation.conseil-4': '🔄 Mets à jour ta carte régulièrement si ta situation, tes contacts ou tes besoins évoluent.',
        'situation.conseil-5': '📞 Sélectionne des contacts facilement joignables et, idéalement, qui connaissent bien ta situation.',
        'situation.fermer': 'Fermer',
        'exemple.bouton': "👁️ Voir l'exemple",
        'exemple.titre': 'Exemple de ta carte',
        'exemple.phrase': "Ce sont tes vrais réglages, avec des besoins, des capacités et des états choisis pour l'exemple. Rien n'est enregistré.",

        // Paramètres : installer Nora (bouton du tutoriel de la V1, seulement si le navigateur le permet).
        'installer.titre': "Ajouter à mon écran d'accueil",
        'installer.aide': 'Ouvrir Nora comme une application',


        // Ma carte : Partager, Fermer, M'apaiser (maquette validée par Marine le 24/12).
        'macarte.partager': 'Partager',
        'macarte.partager-titre': 'Partager ma carte',
        'macarte.qr': 'Montrer un QR code',
        'macarte.qr-aide': 'La personne le scanne avec son téléphone',
        'macarte.envoyer': 'Envoyer ma carte',
        'macarte.envoyer-avec': 'Par message, avec ma position',
        'macarte.envoyer-sans': 'Par message, sans ma position',
        // « Risque de me faire mal » coché : il part avec le message, donc le bouton le dit (Marine, 24/12).
        'macarte.envoyer-avec-risque': 'Par message, avec ma position et « Risque de me faire mal »',
        'macarte.envoyer-sans-risque': 'Par message, sans ma position, avec « Risque de me faire mal »',
        'macarte.cherche': 'Je cherche ma position…',
        'macarte.retoucher': 'Position trouvée. Touche encore pour envoyer.',
        'macarte.sans-position': 'Position introuvable : le message part sans ma position.',
        'macarte.copie': '✅ Message copié : colle-le où tu veux',
        'macarte.copie-impossible': "❌ Impossible de copier. Tu peux faire une capture d'écran.",
        'macarte.annuler': 'Annuler',
        'macarte.appeler': 'Appeler',
        'macarte.message': 'Message',
        'macarte.fermer-titre': 'Fermer la carte ?',
        'macarte.garder': 'Non, garder la carte',
        'macarte.pause': 'Mettre en pause',
        'macarte.pause-aide': "Tout reste enregistré, la carte se reprend depuis l'accueil",
        'macarte.fermer': 'Oui, fermer',
        'macarte.fermer-aide': 'Ce qui est coché reste enregistré.',
        'macarte.passe': "C'est passé",
        'macarte.passe-aide': 'Terminer la crise',
        'macarte.retour': 'Retour à ma carte',
        'macarte.repondre': 'Répondre',
        'macarte.apaiser': "M'apaiser",
        'macarte.tout-lire': 'Tout lire',
        'macarte.arreter': 'Arrêter la lecture',

        // Message « Envoyer ma carte », lu par l'autre personne : textes de la V1 (recap.html) ;
        // version « neutre » si « Dire que je suis autiste » est sur non (Marine, 24/12).
        'message.titre-autiste': '🚨 Crise autistique en cours',
        'message.titre-neutre': "🚨 Besoin d'aide",
        'message.debut-autiste': '🚨 {prenom} est en train de faire une crise autistique.',
        'message.debut-neutre': "🚨 {prenom} est en difficulté et a besoin d'aide.",
        'message.sans-prenom-autiste': '🚨 Je suis en train de faire une crise autistique.',
        'message.sans-prenom-neutre': "🚨 Je suis en difficulté et j'ai besoin d'aide.",
        'message.securite': '⚠️ POUR MA SÉCURITÉ :',
        'message.capacites': 'MES CAPACITÉS ACTUELLES :',
        'message.capacites-impossible': "⛔ Ce qui m'est impossible : ",
        'message.capacites-difficile': "⚠️ Ce qui m'est difficile : ",
        'message.capacites-possible': "✅ Ce qui m'est possible : ",
        'message.besoins': "CE QUI VA M'AIDER :",
        'message.etats': 'COMMENT JE ME SENS :',
        'message.position': '📍 MA POSITION :',

        // Paramètres, Partage : réglage de la V1 (partageAvecPosition), de retour.
        'partage.description': 'Ce qui est ajouté quand tu envoies ta carte',
        'partage.position': 'Ajouter ma position',
        'partage.position-aide': "Un lien vers l'endroit où tu es est ajouté au message.",
        'partage.active': 'Ta position sera ajoutée au message',
        'partage.coupe': 'Ta position ne sera plus ajoutée au message',

        // Paramètres, Voix (textes validés par Marine le 24/12).
        'voix.description': 'Pour Ma carte, Écrire, Répondre et le Minuteur',
        'voix.titre': 'Choisir la voix',
        'voix.auto': 'Automatique',
        'voix.auto-aide': 'Nora choisit une voix du téléphone',
        'voix.aide': 'Touche une voix pour la choisir.',
        'voix.aide-une': "Ce téléphone a une seule voix française. C'est elle que Nora utilise.",
        'voix.aide-aucune': "Ce téléphone n'a pas de voix française. Nora ne peut pas lire à voix haute, mais tout le reste marche.",
        'voix.aide-perdue': "La voix que tu avais choisie n'est plus sur ce téléphone. Nora utilise la voix automatique.",
        'voix.note': 'Le téléphone ne dit pas à Nora si une voix est féminine ou masculine. Écoute-les pour choisir.',
        'voix.note-une': "D'autres voix peuvent parfois s'ajouter dans les réglages du téléphone.",
        'voix.note-aucune': "Une voix peut parfois s'ajouter dans les réglages du téléphone.",
        'voix.resume-une': 'Une seule voix sur ce téléphone',
        'voix.resume-aucune': 'Aucune voix française sur ce téléphone',
        'voix.ecouter': 'Écouter',
        'voix.arreter': 'Arrêter',
        'voix.essai': "Bonjour. J'ai besoin d'un peu de calme.",
        'voix.echec': "Cette voix n'a pas pu être lue.",

        // Mon profil et première prise en main (retours des essais, groupe 5, textes validés par Marine le 20/12).
        'profil.identite': 'Mon identité',
        'profil.accord-titre': "Comment veux-tu que j'écrive les mots qui parlent de toi ?",
        'profil.accord-exemple': {
            feminin: 'Ex : je suis fatiguée',
            masculin: 'Ex : je suis fatigué',
            neutre: 'Ex : je suis fatigué(e)'
        },
        'profil.accord-obligatoire': 'Choisis une réponse pour continuer. Tu pourras la changer plus tard.',
        'profil.pictos-titre': "Souhaites-tu des illustrations dans l'application ?",
        'profil.pictos-aide': "Les emojis peuvent t'aider à trouver un bouton sans lire, surtout en crise. Mais trop d'images peut surcharger. Tu pourras changer ce choix plus tard, dans Mon profil.",
        'profil.adapt-aide': "Si tu vois mal, entends mal ou parles peu, Nora peut s'adapter. Par exemple, ta carte dit à la personne en face comment communiquer avec toi, et Urgence te propose d'abord d'envoyer un SMS. Tu pourras changer ce choix plus tard, dans Mon profil.",
        'tutoriel.bonjour': "Bonjour. Je m'appelle Nora. Je suis là pour t'aider, en cas de surcharge ou de crise, à chercher de l'aide et à t'apaiser.",
        'tutoriel.valider': 'Valider et commencer',

        // « Comment m'aider » (lot 15) : modèle de 3.9, rubrique « Si je ne réponds plus » de 3c, tutoiement.
        'comment-aider.avant-signes': "Tu peux le voir quand : je parle moins, je m'agite ou je ne réponds plus.",
        'comment-aider.avant-aide': "Ce qui m'aide : me proposer de sortir, baisser le bruit et la lumière, ne pas insister.",
        'comment-aider.faire-bruit': 'Baisse le bruit et la lumière.',
        'comment-aider.faire-calme': 'Reste calme. Parle peu, une phrase à la fois.',
        'comment-aider.faire-telephone': "Regarde mon téléphone : je te montre ce dont j'ai besoin.",
        'comment-aider.faire-questions': 'Pose-moi des questions auxquelles je peux répondre par oui ou par non.',
        'comment-aider.pasfaire-toucher': 'Ne me touche pas sans que je le demande.',
        'comment-aider.pasfaire-bouger': "Ne m'empêche pas de bouger : cela m'aide.",
        'comment-aider.pasfaire-explications': "Ne me demande pas d'explications.",
        'comment-aider.mal-retenir': "Ne me retiens pas de force et ne me crie pas d'arrêter : cela peut aggraver la crise ou la faire durer.",
        'comment-aider.mal-eloigner': 'Éloigne ce qui pourrait me blesser gravement.',
        'comment-aider.mal-mou': 'Si tu peux, glisse quelque chose de mou entre moi et ce que je frappe : un coussin, un vêtement.',
        'comment-aider.mal-bruit': "Baisse le bruit et la lumière : c'est souvent ce qui m'aide à arrêter.",
        'comment-aider.mal-appeler': "Appelle le 15 ou le 18 si j'ai une blessure grave, si je perds connaissance, ou si je te le demande.",
        'comment-aider.silence-shutdown': "Pendant un shutdown, je peux ne plus parler ni bouger. Je t'entends peut-être encore : ne parle pas de moi comme si je n'étais pas là.",
        'comment-aider.silence-temps': "Laisse-moi du temps. Reste près de moi ou à distance, selon ce que je t'ai montré.",
        'comment-aider.silence-respire': 'Regarde si je respire normalement.',
        'comment-aider.silence-appeler': "Appelle le 15 ou le 18 si je respire mal, si j'ai fait une chute, ou si je ne réagis plus du tout, même quand tu dis mon prénom. Dans ce cas, tu peux me toucher.",
        'comment-aider.partir-passage': 'Ne me bloque pas le passage.',
        'comment-aider.partir-distance': "Suis-moi à distance si l'endroit est dangereux : une route, une gare.",
        'comment-aider.apres-fini': {
            feminin: "C'est fini, mais je suis épuisée, parfois pendant plusieurs jours.",
            masculin: "C'est fini, mais je suis épuisé, parfois pendant plusieurs jours.",
            neutre: "C'est fini, mais je suis à bout de forces, parfois pendant plusieurs jours."
        },
        'comment-aider.apres-explications': "Ne me demande pas d'explications tout de suite.",
        'comment-aider.apres-reparler': 'On pourra en reparler quand je te le dirai.',
        'comment-aider.merci': "Merci d'être là."
    },
    // Vide depuis la validation de Marine (19/12/2026). Un futur texte à relire s'ajoute ici (clé de TEXTES) ; le test tests/bascule-textes.spec.js bloque la bascule tant que la liste n'est pas vide.
    TEXTES_A_RELIRE: [],

    // Plan de la page « Comment m'aider » : titres des rubriques (noms de rubriques, jamais accordés), puis noms stables de TEXTES.
    COMMENT_AIDER: {
        titre: "Comment m'aider",
        sections: [
            { id: 'avant', titre: 'Avant la crise', groupes: [
                { id: 'avant', titre: null, lignes: ['comment-aider.avant-signes', 'comment-aider.avant-aide'] }
            ] },
            { id: 'pendant', titre: 'Pendant la crise', groupes: [
                { id: 'faire', titre: 'À faire', lignes: ['comment-aider.faire-bruit', 'comment-aider.faire-calme', 'comment-aider.faire-telephone', 'comment-aider.faire-questions'] },
                { id: 'pas-faire', titre: 'À ne pas faire', lignes: ['comment-aider.pasfaire-toucher', 'comment-aider.pasfaire-bouger', 'comment-aider.pasfaire-explications'] },
                { id: 'mal', titre: 'Comment réagir si je me fais du mal', lignes: ['comment-aider.mal-retenir', 'comment-aider.mal-eloigner', 'comment-aider.mal-mou', 'comment-aider.mal-bruit', 'comment-aider.mal-appeler'] },
                { id: 'silence', titre: 'Comment réagir si je ne réponds plus', lignes: ['comment-aider.silence-shutdown', 'comment-aider.silence-temps', 'comment-aider.silence-respire', 'comment-aider.silence-appeler'] },
                { id: 'partir', titre: 'Comment réagir si je veux partir', lignes: ['comment-aider.partir-passage', 'comment-aider.partir-distance'] }
            ] },
            { id: 'apres', titre: 'Après la crise', groupes: [
                { id: 'apres', titre: null, lignes: ['comment-aider.apres-fini', 'comment-aider.apres-explications', 'comment-aider.apres-reparler'] }
            ] }
        ],
        merci: 'comment-aider.merci'
    },

    // « Pour ma sécurité » (ateliers 3a et 3c) : une partie à part, après les besoins, avec une seule ligne.
    // Plus de relecture professionnelle avant mise en place (décision du 12/12) : Marine teste les textes.
    // Les phrases sont celles de la carte, lues par l'autre ; l'écran où l'on coche les montre dans le ⓘ.
    // Aucun mot ne s'accorde. Enregistré dans currentSecurite, jamais dans currentBesoins.
    SECURITE: {
        id: 'risque-me-faire-mal',
        titre: 'Pour ma sécurité',
        consigne: "Seulement si c'est vrai maintenant.",
        nom: 'Risque de me faire mal / de me frapper',
        phrases: [
            'Je peux me faire mal moi-même : me frapper, me mordre, me griffer, me cogner la tête…',
            'Éloignez ce qui pourrait me blesser.',
            'Me toucher ou me retenir peut augmenter la surcharge et faire continuer les gestes et durer la crise.',
            'Si je me blesse, appelez le 15 ou le 18.'
        ]
    },

    // Titres de carte (réglage 1), question 16 (13/12). Le sous-titre est facultatif.
    // « autiste: true » : titre qui dit le mot, proposé seulement si « dire que je suis autiste » est sur oui.
    // Aucun titre décidé ne contient ce mot (choix de Marine, 19/12).
    TITRES_CARTE: [
        { id: 'besoin-aide-svp', nom: "J'ai besoin d'aide, svp", sousTitre: 'Je suis en difficulté.', autiste: false },
        { id: 'difficulte', nom: 'Je suis en difficulté', autiste: false },
        { id: 'besoin-aide', nom: "J'ai besoin d'aide", autiste: false },
        { id: 'besoin-recuperer', nom: "J'ai besoin de récupérer", autiste: false }
    ],

    // Réglages de départ de Ma carte, par situation, dans l'ordre de l'accueil V2 (atelier 2b,
    // décisions du 11 et du 12/12, textes de la question 16). consignes : une consigne par ligne,
    // chacune se modifie ou se supprime seule. Maison (tutoiement) : la 4e consigne n'est pas écrite,
    // rien n'est affiché à sa place. direAutiste null = sans objet (« me connaissent »).
    // Situation créée : ceux d'Extérieur.
    REGLAGES_DEPART: {
        exterieur: { titre: 'besoin-aide-svp', connaissent: false, direAutiste: true, nomFamille: false,
                     medical: 'replie', contacts: true, eviterUrgences: false,
                     consignes: "Parlez-moi doucement et calmement.\nNe me touchez pas sans mon accord.\nLaissez-moi de l'espace.\nRéduisez au maximum les questions et les sollicitations.\nRestez à proximité si j'ai besoin d'aide." },
        travail:   { titre: 'difficulte', connaissent: false, direAutiste: false, nomFamille: false,
                     medical: 'replie', contacts: true, eviterUrgences: false,
                     consignes: "Ne me touchez pas sans mon accord.\nRéduisez les sollicitations au maximum.\nParlez-moi calmement et simplement.\nLaissez-moi m'isoler si j'en ai besoin.\nNe me demandez pas de reprendre immédiatement mon activité." },
        secours:   { titre: 'besoin-aide', connaissent: false, direAutiste: true, nomFamille: true,
                     medical: 'ouvert', contacts: true, eviterUrgences: false,
                     consignes: "Je peux avoir des difficultés à parler ou à répondre.\nParlez-moi lentement et avec des phrases simples.\nPrévenez-moi avant de me toucher, sauf urgence.\nLaissez-moi du temps pour comprendre et répondre.\nConsultez mes informations médicales ci-dessous." },
        maison:    { titre: 'besoin-recuperer', connaissent: true, direAutiste: null, nomFamille: false,
                     medical: 'replie', contacts: false, eviterUrgences: false,
                     consignes: "Réduis le bruit et les stimulations.\nNe me touche pas sans mon accord.\nRéduis les sollicitations au maximum." }
    },

    // Phrases des 8 réglages de Ma carte (lot 8, validées par Marine le 19/12). Tutoiement.
    // oui / non : la phrase qui dit ce qui se passe. Réglage 5 : ouvert / replie.
    REGLAGES_PHRASES: {
        titre: { nom: 'Titre de la carte', phrase: "C'est la première chose que la personne lit sur ta carte." },
        connaissent: { nom: 'Les personnes ici me connaissent',
            oui: 'Ta carte est pour un proche : ni prénom, ni nom de famille.',
            non: 'Ta carte est pour quelqu\'un qui ne te connaît pas : ton prénom est écrit.',
            fixe: "Extérieur est toujours pour des personnes qui ne te connaissent pas : ce réglage ne change pas." },
        direAutiste: { nom: 'Dire que je suis autiste',
            oui: 'La carte dit que tu es autiste et l\'explique.',
            non: 'Le mot « autiste » n\'est écrit nulle part sur la carte.',
            libre: { feminin: 'Tu n\'es jamais obligée de le dire. Tu choisis quand, et tu peux changer d\'avis.',
                     masculin: 'Tu n\'es jamais obligé de le dire. Tu choisis quand, et tu peux changer d\'avis.',
                     neutre: 'Tu n\'es jamais obligé(e) de le dire. Tu choisis quand, et tu peux changer d\'avis.' } },
        nomFamille: { nom: 'Montrer mon nom de famille',
            oui: 'Ton nom de famille est écrit sur la carte.',
            non: 'Seul ton prénom est écrit.',
            grise: 'Pas besoin ici : les personnes te connaissent, ta carte n\'a ni prénom ni nom.' },
        medical: { nom: 'Infos médicales',
            ouvert: 'Tes infos médicales sont lisibles dès que la carte s\'ouvre.',
            replie: 'Elles sont sur la carte, mais fermées : il faut toucher pour les lire.' },
        contacts: { nom: "Montrer mes contacts d'urgence",
            oui: "Tes contacts d'urgence sont sur la carte.",
            non: 'Ils ne sont pas sur la carte.' },
        consignes: { nom: 'Mes consignes',
            phrase: 'Ce que tu demandes aux autres. Tu peux changer ou enlever chaque consigne.',
            attention: "Évite d'écrire ici de ne pas appeler les secours : utilise plutôt la case ci-dessous." },
        eviterUrgences: { nom: 'Éviter les urgences',
            oui: "Si possible, évitez de m'emmener aux urgences : les urgences me surchargent. En cas de doute médical, appelez le 15 : le médecin décidera.",
            non: "Rien n'est écrit à ce sujet.",
            grise: "Dans Secours, cette phrase n'est jamais affichée." }
    },

    // Aperçu de la première question « dire que je suis autiste » : première ligne du bloc « À savoir » (3c).
    // Même texte que A_SAVOIR.premiere (vérifié par tests/v2-carte.js). Ligne « non » validée par Marine le 19/12.
    APERCU_AUTISTE: {
        oui: 'Je suis en crise autistique ou en surcharge.',
        non: 'Je ne vais pas bien, je suis peut-être en surcharge.'
    },

    // Textes fixes de Ma carte (atelier 3c section 3, atelier 4a section 2, lot 10). Lus par l'autre : vouvoiement.
    // « À savoir » : version oui (autiste) ou non ; la 2e ligne s'efface si respiration ou sécurité cochée ;
    // la dernière (le 15 ou le 18) ne s'efface jamais.
    A_SAVOIR: {
        titre: 'À savoir',
        premiere: {
            oui: 'Je suis en crise autistique ou en surcharge.',
            non: 'Je ne vais pas bien, je suis peut-être en surcharge.'
        },
        calme: 'Cela passe généralement avec le temps et un environnement calme.',
        gestes: "Mes gestes, parfois répétitifs, m'aident à me calmer et à me rassurer.",
        quinze: "Appelez le 15 ou le 18 si j'ai une blessure, si je respire mal, si je ne réagis plus du tout ou si je vous le demande."
    },
    // « J'ai du mal à respirer » coché (état difficulte-respirer) : en haut de la carte (3c, 3.2).
    RESPIRATION: {
        id: 'difficulte-respirer',
        lignes: ["J'ai du mal à respirer.", 'Restez près de moi. Si ça ne passe pas, ou si vous avez un doute, appelez le 15.']
    },
    // Titres des blocs de la carte (4a). Contact : « Contact » ou « Contacts » selon le nombre (comme carte.html).
    BLOCS_CARTE: {
        besoins: "J'ai besoin de",
        capacites: 'Ce que je peux faire maintenant',
        etats: 'Je me sens',
        aPropos: 'À propos de moi',
        contact: 'Contact',
        contacts: 'Contacts',
        medical: 'Informations médicales',
        merci: 'Merci pour votre aide.'
    },
    // Phrase de départ de Secours qui fait doublon avec « Je ne parle pas » (question 16, remarque 3).
    CONSIGNE_DOUBLON_PAROLE: 'Je peux avoir des difficultés à parler ou à répondre.',
    // Champs médicaux, dans l'ordre de recap.html. Les deux allergies sont réunies.
    MEDICAL_CARTE: [
        { cles: ['groupeSanguin'], nom: 'Groupe sanguin' },
        { cles: ['traitements'], nom: 'Traitements en cours' },
        { cles: ['allergiesMedic', 'autresAllergies'], nom: 'Allergies' },
        { cles: ['antecedents'], nom: 'Antécédents' },
        { cles: ['autresInfos'], nom: 'Informations utiles' }
    ],
    // « Qu'est-ce qu'une crise autistique ? » (4a, point 12), seulement si « dire que je suis autiste » est sur oui.
    // Repris de la fenêtre de recap.html SANS la partie « Ce que ce n'est PAS » ni la ligne du 112 (textes
    // retirés par 3c). Validé tel quel par Marine le 19/12/2026.
    // « Ce n'est pas un choix » et « Comment ça se manifeste » : textes de la V1 remis le 24/12 (Marine), sur la carte
    // seulement (horsQR) : dans le QR code, ils le rendraient plus serré, donc plus dur à scanner.
    CRISE_AUTISTIQUE: {
        titre: "Qu'est-ce qu'une crise autistique ?",
        lignes: [
            "Une crise autistique est une réaction involontaire du système nerveux face à une surcharge sensorielle, émotionnelle ou cognitive. Elle peut prendre deux formes : le meltdown (réaction extériorisée : agitation, cris, pleurs) ou le shutdown (repli intérieur : figement, mutisme, effacement). Les deux peuvent se combiner.",
            "Ce n'est pas un choix. La personne ne peut pas se contrôler ou se calmer par la volonté : son cerveau est saturé et a besoin de temps pour se réguler.",
            "Causes fréquentes : surcharge sensorielle (bruit, lumière, foule, textures), stress émotionnel intense ou prolongé, changement imprévu ou rupture de routine, fatigue accumulée, trop de sollicitations cognitives ou sociales.",
            "Comment ça se manifeste : cela varie d'une personne à l'autre. Par exemple : incapacité totale ou partielle de parler, pleurs intenses, cris, figement complet (shutdown), mouvements répétitifs (stims intensifiés), hypersensibilité extrême, désorientation, confusion.",
            "Ce qui aide : réduire les stimulations (lumière, bruit, sollicitations), ne pas toucher sans autorisation claire, laisser l'espace nécessaire, parler calmement avec des phrases courtes, respecter les mouvements de réassurance (stims), attendre que ça passe, sans forcer.",
            "Une crise peut durer de quelques minutes à plusieurs heures. La récupération peut prendre plusieurs jours."
        ],
        horsQR: [1, 3]
    },

    _accordLu: null
};

// Forme d'accord du profil, lue une fois par page. Absente, invalide ou illisible : sans accord.
function accordDuProfil() {
    if (NORA_V2._accordLu) return NORA_V2._accordLu;
    let v = null;
    try { v = (typeof NoraStore !== 'undefined') ? NoraStore.get('profilAccord') : null; } catch (e) { v = null; }
    NORA_V2._accordLu = NORA_V2.ACCORDS.includes(v) ? v : 'neutre';
    return NORA_V2._accordLu;
}

// Renvoie la forme à afficher. Un simple texte est renvoyé tel quel.
// accord : 'feminin' | 'masculin' | 'neutre' ; absent = celui du profil ; invalide = sans accord.
function accorder(texte, accord) {
    if (typeof texte === 'string') return texte;
    if (!texte || typeof texte !== 'object') return '';
    const forme = accord === undefined ? accordDuProfil()
        : (NORA_V2.ACCORDS.includes(accord) ? accord : 'neutre');
    if (typeof texte[forme] === 'string') return texte[forme];
    return typeof texte.neutre === 'string' ? texte.neutre : '';
}

/**
 * Durée d'une crise en minutes, ou null si elle est vide ou illisible. Seul calcul pour toutes les
 * statistiques : « 1h30 », « 47 min », « 2h », « 1 heure 15 », « 1,5 h », « 45 » (minutes).
 */
function dureeEnMinutes(duree) {
    if (typeof duree === 'number') return duree > 0 && isFinite(duree) ? duree : null;
    if (typeof duree !== 'string') return null;
    const texte = duree.toLowerCase().trim();
    const heures = texte.match(/(\d+(?:[.,]\d+)?)\s*h(?:eures?)?\s*(\d{1,2}(?!\d))?/);
    const minutes = texte.match(/(\d+)\s*(?:min|mn|m\b)/);
    let total = 0;
    if (heures) total += Math.round(parseFloat(heures[1].replace(',', '.')) * 60);
    if (minutes) total += parseInt(minutes[1], 10);
    else if (heures && heures[2]) total += parseInt(heures[2], 10);
    else if (!heures && /^\d+$/.test(texte)) total = parseInt(texte, 10);
    return total > 0 ? total : null;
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
