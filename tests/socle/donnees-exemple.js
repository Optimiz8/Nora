/**
 * Jeu de données fictif couvrant toutes les clés sauvegardables, tel qu'il est stocké
 * (clé → texte brut). Partagé par verifier-store.js et verifier-page.js.
 */
const DONNEES = {
    userPrenom: 'Alice', userNom: 'Dupont', userNaissance: '1990-05-14',
    profilAccord: 'feminin', profilAccordDemande: 'true', profilPictos: 'sans', carteQuestionAutisteFaite: 'true', repondreVoix: 'true', voixLecture: 'français France|fr-FR',
    commentAider: JSON.stringify({ 'comment-aider.faire-bruit': 'Baisse la musique, <b>merci</b>.' }),
    profilAdaptations: JSON.stringify({ actif: true, vue: false, parole: 'peu', audition: true, urgenceSms: true }),
    contactsUrgence: JSON.stringify([{ id: 1, nom: 'Bob <ami>', telephone: '0600000000', relation: 'Ami' }]),
    infosMedicales: JSON.stringify({ groupeSanguin: 'A+', allergiesMedic: '', autresAllergies: '', traitements: 'aucun', antecedents: '', autresInfos: '' }),
    carteContacts: JSON.stringify([1]),
    carteConsignes: '', carteInformations: 'Autiste', carteRemarques: 'a < b & c', cartePresentation: 'Bonjour',
    carteContactsNote: '', carteShowIdentity: 'true', carteShowPresentation: 'false', carteShowConsignes: 'true',
    carteShowInformations: 'true', carteShowContacts: 'true', carteShowRemarques: 'false', carteMedical: 'true',
    carteContactsInitialized: 'true', carteConfigured: 'true',
    contextes: JSON.stringify([
        { id: 'maison', emoji: '🏠', nom: 'Maison', default: true },
        { id: 'exterieur', emoji: '🌍', nom: 'Extérieur', default: true },
        { id: 'travail', emoji: '💼', nom: 'Travail', default: true },
        { id: 'secours', emoji: '🚑', nom: 'Secours', default: true },
        { id: 'custom_17', emoji: '🚆', nom: 'Train', default: false }
    ]),
    contexte_messageUnique: 'false',
    contexte_commun: JSON.stringify({ besoins: { inclure: true, visibles: ['boire'], personnalisees: [] } }),
    contexte_maison: JSON.stringify({ etats: { inclure: false } }),
    contexte_custom_17: JSON.stringify({ capacites: { inclure: true, visibles: ['parler'], personnalisees: [] } }),
    journalCrises: JSON.stringify([{
        horodatage: '2026-03-10T14:30:00', profil: 'maison', typeCrise: 'Sensoriel', typeManifestation: 'Retrait',
        intensite: 7, duree: '30 min', declencheurs: [{ nom: 'Sensoriel — Auditif', intensite: 8 }],
        remarques: 'Remarque d\'essai', besoins: [{ label: 'Silence', icon: '🤫' }], etats: [{ label: 'Anxieux', icon: '😰' }],
        capacites: { impossible: ['Parler'], difficile: [], possible: [], incertain: [] },
        energie: 4, chargeMentale: 6, chargeSociale: 3
    }]),
    cartesCommunication: JSON.stringify([{ id: 'c1', emoji: '✋', text: 'Stop', sousTexte: '' }]),
    cartesShowIcons: 'true',
    mixerPresets: JSON.stringify([{ id: 'p', nom: 'Pluie', volumes: { pluie: 60 } }]),
    mixer_pluie: '60', mixer_orage: '0',
    playlistName: 'Calme', lienPlaylist: 'https://example.org/liste',
    breathingSessions: JSON.stringify([{ date: '2026-03-01', duree: 300 }]),
    customInhale: '4', customExhale: '6',
    listeConseils: JSON.stringify(['Respirer']),
    timerLastDuration: '900', timerSonMode: 'doux', timerFinMode: 'fixe', timerStyle: 'cercle',
    onboardingDone: 'true', tutorielContextesFait: 'true'
};

module.exports = { DONNEES };
