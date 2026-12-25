/**
 * NORA-UI.JS
 * Comportements d'interface partagés : échappement, toast, piège de focus,
 * modale, confirmation, retour.
 *
 * À charger dans le <head>, sans « defer », juste après nora-store.js :
 *   <script src="nora-ui.js"></script>
 * Les styles associés (.nora-toast, .nora-modal…) sont dans nora-common.css.
 *
 * Mode d'emploi et correspondances avec les anciennes fonctions : audits/plan-socle.md
 */
(function (global) {
    'use strict';

    var doc = global.document;

    function ready(fn) {
        if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', fn);
        else fn();
    }

    function resolve(target) {
        return typeof target === 'string' ? doc.getElementById(target) : target;
    }

    /* ---------- CLAVIER OU DOIGT ? ---------- */
    // Le contour des champs n'apparaît qu'au clavier (nora-common.css, .nora-clavier) : rien ne change au toucher.
    doc.addEventListener('keydown', function (e) {
        if (e.key === 'Tab') doc.documentElement.setAttribute('data-nora-clavier', '');
    }, true);
    doc.addEventListener('pointerdown', function () { doc.documentElement.removeAttribute('data-nora-clavier'); }, true);

    /* ---------- ÉCHAPPEMENT ---------- */
    function escapeHtml(s) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* ---------- TOAST ---------- */
    var toastEl = null;
    var toastTimer = null;

    function ensureToast() {
        if (toastEl || !doc.body) return toastEl;
        toastEl = doc.createElement('div');
        toastEl.className = 'nora-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        doc.body.appendChild(toastEl);
        return toastEl;
    }

    // options : durée en millisecondes (nombre), ou { duration, type }.
    // duration 0 = reste affiché jusqu'au prochain toast ou hideToast().
    // type 'alerte' = fond rouge, annoncé immédiatement par un lecteur d'écran.
    function toast(message, options) {
        var o = typeof options === 'number' ? { duration: options } : (options || {});
        var el = ensureToast();
        if (!el) { ready(function () { toast(message, options); }); return; }
        var alerte = o.type === 'alerte';
        el.classList.toggle('nora-toast--alerte', alerte);
        el.setAttribute('role', alerte ? 'alert' : 'status');
        el.setAttribute('aria-live', alerte ? 'assertive' : 'polite');
        el.textContent = String(message);
        el.classList.add('visible');
        clearTimeout(toastTimer);
        var duration = o.duration === undefined ? 3000 : o.duration;
        if (duration > 0) toastTimer = setTimeout(hideToast, duration);
    }

    function hideToast() {
        clearTimeout(toastTimer);
        if (toastEl) toastEl.classList.remove('visible');
    }

    /* ---------- PIÈGE DE FOCUS ---------- */
    var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    // Recalculé à chaque appui : le contenu d'une modale peut changer pendant qu'elle est ouverte.
    function focusables(el) {
        return Array.prototype.filter.call(el.querySelectorAll(FOCUSABLE), function (node) {
            return node.getClientRects().length > 0;
        });
    }

    // options : { initialFocus: élément à viser en premier }
    function trapFocus(target, options) {
        var el = resolve(target);
        if (!el) return;
        var o = options || {};
        var previous = el._noraTrap ? el._noraTrap.previous : doc.activeElement;
        if (el._noraTrap) el.removeEventListener('keydown', el._noraTrap.handler);

        function handler(e) {
            if (e.key !== 'Tab') return;
            var list = focusables(el);
            if (!list.length) { e.preventDefault(); return; }
            var idx = list.indexOf(doc.activeElement);
            if (e.shiftKey) {
                if (idx <= 0) { e.preventDefault(); list[list.length - 1].focus(); }
            } else if (idx === -1 || idx === list.length - 1) {
                e.preventDefault();
                list[0].focus();
            }
        }

        el._noraTrap = { handler: handler, previous: previous };
        el.addEventListener('keydown', handler);

        var first = o.initialFocus || focusables(el)[0];
        if (first && typeof first.focus === 'function') first.focus();
    }

    // Rend le focus à l'élément qui l'avait avant l'ouverture.
    function releaseFocus(target) {
        var el = resolve(target);
        if (!el || !el._noraTrap) return;
        var previous = el._noraTrap.previous;
        el.removeEventListener('keydown', el._noraTrap.handler);
        delete el._noraTrap;
        if (previous && typeof previous.focus === 'function' && doc.contains(previous)) previous.focus();
    }

    /* ---------- GESTE RETOUR DU TÉLÉPHONE ---------- */
    // Chaque fenêtre ouverte a son repère dans l'historique : le geste retour l'enlève et ferme la fenêtre.
    // Fermée autrement, son repère reste (un history.back() ici annulerait un départ vers une autre page) :
    // il est repris par la fenêtre suivante, ou sauté au prochain geste retour.
    var gardes = [];
    var dernierRepere = Date.now();
    var etatConnu = global.history.state;
    var repere = lireRepere();
    var adresse = global.location.href;

    function lireRepere() {
        var s = global.history.state;
        return s && typeof s === 'object' && s.noraRetour ? s.noraRetour : null;
    }
    function gardeDe(id) {
        for (var i = 0; i < gardes.length; i++) if (gardes[i].repere === id) return gardes[i];
        return null;
    }
    function liberer(garde) {
        var i = gardes.indexOf(garde);
        if (i !== -1) gardes.splice(i, 1);
    }
    function poser(garde) {
        var actuel = lireRepere();
        if (!actuel || gardeDe(actuel)) {
            actuel = ++dernierRepere;
            global.history.pushState({ noraRetour: actuel }, '');
        }
        garde.repere = repere = actuel;
        etatConnu = global.history.state;
        adresse = global.location.href;
    }

    // garderRetour(fermer, { modifie, demander }) : le geste retour appelle fermer() au lieu de quitter la page.
    //   modifie    fonction → vrai s'il y a une saisie à ne pas perdre : une question est posée avant fermer()
    //   demander   fonction(fermer) → pose la question à la place de celle de Nora
    // Renvoie la fonction à appeler quand le panneau se ferme autrement.
    function garderRetour(fermer, options) {
        var o = options || {};
        var garde = { fermer: fermer, modifie: o.modifie, demander: o.demander || demanderSaisie, page: o.page === true };
        poser(garde);
        gardes.push(garde);
        return function () { liberer(garde); };
    }

    // protegerSaisie(modifie, { demander }) : pour une page à remplir. Posé au premier appui ou à la première lettre.
    function protegerSaisie(modifie, options) {
        var o = options || {}, fin = null;
        function quitter() { if (fin) fin(); global.history.back(); }
        function installer() {
            doc.removeEventListener('click', installer, true);
            doc.removeEventListener('input', installer, true);
            fin = garderRetour(quitter, { modifie: modifie, demander: o.demander, page: true });
        }
        doc.addEventListener('click', installer, true);
        doc.addEventListener('input', installer, true);
        return { quitter: quitter };
    }

    function demanderSaisie(fermer) {
        confirm('Fermer sans enregistrer ? Ce que tu viens d\'écrire sera perdu.', {
            onOk: fermer, okLabel: 'Fermer sans enregistrer', cancelLabel: 'Continuer à écrire', garder: true
        });
    }

    global.addEventListener('popstate', function (e) {
        var avant = repere, memeAdresse = adresse === global.location.href;
        repere = lireRepere();
        etatConnu = global.history.state;
        adresse = global.location.href;
        if (!avant || avant === repere || !memeAdresse) return;   // étape posée par la page : elle s'en occupe
        e.stopImmediatePropagation();
        var garde = gardeDe(avant);
        if (!garde) { global.history.back(); return; }            // repère d'une fenêtre déjà fermée
        if (typeof garde.modifie === 'function' && garde.modifie()) {
            poser(garde);
            garde.demander(garde.fermer);
            return;
        }
        liberer(garde);
        garde.fermer();
    });

    // Textes tapés dans la fenêtre : comparés à ceux de l'ouverture.
    function saisieDe(el) {
        return Array.prototype.map.call(el.querySelectorAll('textarea, input'), function (c) {
            return /^(checkbox|radio|range|file|button|submit)$/.test(c.type) ? '' : c.value;
        }).join('\u0000');
    }

    /* ---------- MODALE ---------- */
    var stack = [];

    function findOpen(el) {
        for (var i = 0; i < stack.length; i++) if (stack[i].el === el) return i;
        return -1;
    }

    // options :
    //   onClose(raison)   appelé à chaque fermeture — raison : 'fermeture' | 'echap' | 'fond' | 'retour-telephone' | valeur passée à closeModal
    //   escape            false pour que la touche Échap ne ferme pas (défaut : ferme)
    //   closeOnBackdrop   true pour fermer en touchant le fond (défaut : non)
    //   initialFocus      élément à viser en premier
    //   visibleClass      classe d'affichage (défaut : 'visible')
    //   retour            false si la page gère elle-même le geste retour (inutile si elle appelle
    //                     history.pushState juste avant openModal : c'est reconnu)
    function openModal(target, options) {
        var el = resolve(target);
        if (!el) return null;
        var o = options || {};
        var existing = findOpen(el);
        // Rouverte alors qu'elle l'est déjà : la page qui gère son geste retour continue de le gérer.
        var dejaParLaPage = existing !== -1 && stack[existing].parLaPage;
        if (existing !== -1) closeEntry(existing, 'reouverture', true);
        var etat = global.history.state;
        var parLaPage = dejaParLaPage || o.retour === false || (!!etat && etat !== etatConnu && !lireRepere());
        etatConnu = etat;

        var entry = {
            el: el,
            onClose: typeof o.onClose === 'function' ? o.onClose : null,
            escape: o.escape !== false,
            visibleClass: o.visibleClass || 'visible',
            backdropHandler: null,
            parLaPage: parLaPage,
            finRetour: null
        };
        if (o.closeOnBackdrop === true) {
            entry.backdropHandler = function (e) {
                if (e.target === el) closeModal(el, 'fond');
            };
            el.addEventListener('click', entry.backdropHandler);
        }
        if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
        if (!el.hasAttribute('aria-modal')) el.setAttribute('aria-modal', 'true');

        el.classList.add(entry.visibleClass);
        stack.push(entry);
        trapFocus(el, { initialFocus: o.initialFocus });
        if (!parLaPage) {
            var depart = saisieDe(el);
            entry.finRetour = garderRetour(function () { closeModal(el, 'retour-telephone'); }, {
                modifie: function () { return saisieDe(el) !== depart; }
            });
        }
        return el;
    }

    function closeEntry(index, reason, silent) {
        var entry = stack.splice(index, 1)[0];
        if (entry.finRetour) entry.finRetour();
        if (entry.backdropHandler) entry.el.removeEventListener('click', entry.backdropHandler);
        releaseFocus(entry.el);
        entry.el.classList.remove(entry.visibleClass);
        if (entry.onClose && !silent) entry.onClose(reason);
    }

    // Sans effet si la modale n'est pas ouverte par openModal (on retire quand même la classe 'visible').
    function closeModal(target, reason) {
        var el = resolve(target);
        if (!el) return;
        var index = findOpen(el);
        if (index === -1) {
            releaseFocus(el);
            el.classList.remove('visible');
            return;
        }
        closeEntry(index, reason === undefined ? 'fermeture' : reason, false);
    }

    function isOpen(target) {
        var el = resolve(target);
        return !!el && findOpen(el) !== -1;
    }

    doc.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !stack.length) return;
        var top = stack[stack.length - 1];
        if (top.escape) closeModal(top.el, 'echap');
    });

    /* ---------- CONFIRMATION ET MESSAGE ---------- */
    var dialog = null;

    function ensureDialog() {
        if (dialog) return dialog;
        var root = doc.createElement('div');
        root.className = 'nora-modal nora-modal--dessus';
        root.id = 'noraDialog';
        root.setAttribute('role', 'alertdialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-labelledby', 'noraDialogMsg');

        var box = doc.createElement('div');
        box.className = 'nora-modal-box nora-modal-box--compact';
        var msg = doc.createElement('p');
        msg.className = 'nora-modal-text';
        msg.id = 'noraDialogMsg';
        var actions = doc.createElement('div');
        actions.className = 'nora-modal-actions';
        var cancel = doc.createElement('button');
        cancel.type = 'button';
        cancel.className = 'nora-btn nora-btn--secondary';
        var ok = doc.createElement('button');
        ok.type = 'button';
        ok.className = 'nora-btn nora-btn--primary';

        actions.appendChild(cancel);
        actions.appendChild(ok);
        box.appendChild(msg);
        box.appendChild(actions);
        root.appendChild(box);
        doc.body.appendChild(root);

        dialog = { root: root, msg: msg, cancel: cancel, ok: ok, current: null };
        cancel.addEventListener('click', function () { closeModal(root, 'annuler'); });
        ok.addEventListener('click', function () { closeModal(root, 'ok'); });
        return dialog;
    }

    function showDialog(message, o, withCancel) {
        var d = ensureDialog();
        // Une demande encore ouverte est annulée par la nouvelle.
        if (isOpen(d.root)) closeModal(d.root, 'remplacee');

        d.msg.textContent = String(message);
        d.cancel.textContent = o.cancelLabel || 'Annuler';
        d.cancel.hidden = !withCancel;
        d.ok.textContent = o.okLabel || (withCancel ? 'Confirmer' : 'OK');
        d.ok.classList.toggle('nora-btn--danger', o.danger === true);
        d.ok.classList.toggle('nora-btn--primary', o.danger !== true && o.garder !== true);
        d.ok.classList.toggle('nora-btn--secondary', o.garder === true);
        d.cancel.classList.toggle('nora-btn--primary', o.garder === true);
        d.cancel.classList.toggle('nora-btn--secondary', o.garder !== true);
        d.cancel.parentNode.classList.toggle('nora-modal-actions--pile', o.garder === true);

        var settle = null;
        var promise = typeof Promise === 'function'
            ? new Promise(function (res) { settle = res; })
            : undefined;

        openModal(d.root, {
            initialFocus: withCancel ? d.cancel : d.ok,
            onClose: function (reason) {
                var accepted = reason === 'ok';
                if (accepted && typeof o.onOk === 'function') o.onOk();
                if (!accepted && typeof o.onCancel === 'function') o.onCancel();
                if (settle) settle(accepted);
            }
        });
        return promise;
    }

    // confirm(message, onOk)  ou  confirm(message, { onOk, onCancel, okLabel, cancelLabel, danger, garder })
    // garder : true met en avant le bouton qui ne perd rien, au-dessus de l'autre.
    // Renvoie aussi une promesse : true si confirmé, false sinon.
    function confirm(message, options) {
        var o = typeof options === 'function' ? { onOk: options } : (options || {});
        return showDialog(message, o, true);
    }

    // alert(message, onClose)  ou  alert(message, { onClose, okLabel })
    function alert(message, options) {
        var o = typeof options === 'function' ? { onClose: options } : (options || {});
        return showDialog(message, { okLabel: o.okLabel, onOk: o.onClose, onCancel: o.onClose }, false);
    }

    /* ---------- RETOUR ET NAVIGATION ---------- */
    function goTo(url) {
        global.location.href = url;
    }

    // Vrai si la page d'avant (même site) est celle que nomme le bouton : on peut y revenir sans l'empiler une 2e fois.
    function venuDe(url) {
        try {
            var avant = new URL(doc.referrer);
            var cible = new URL(url, global.location.href);
            if (avant.origin !== global.location.origin || /[#?]/.test(url)) return false;
            var nom = function (u) { return (u.pathname.split('/').pop() || 'index.html').replace(/\.html$/, ''); };
            return nom(avant) === nom(cible) && global.history.length > 1;
        } catch (e) { return false; }
    }

    // goBack('parametres.html')            revient à cette page (en arrière dans l'historique si on en vient, sinon on l'ouvre)
    // goBack(null, { fallback })           page précédente de l'historique, sinon « fallback » (défaut : index.html)
    // options : { confirmIf: fonction → true s'il faut demander, message, before: fonction appelée juste avant de partir }
    function goBack(url, options) {
        var o = options || {};
        function go() {
            if (typeof o.before === 'function') o.before();
            gardes = gardes.filter(function (g) { return !g.page; });   // départ voulu : la saisie de la page n'est plus gardée
            if (url && venuDe(url)) global.history.back();
            else if (url) goTo(url);
            else if (global.history.length > 1) global.history.back();
            else goTo(o.fallback || 'index.html');
        }
        if (typeof o.confirmIf === 'function' && o.confirmIf()) {
            confirm(o.message || 'Modifications non enregistrées. Quitter sans enregistrer ?', go);
        } else {
            go();
        }
    }

    // Boutons déclarés dans le HTML : data-nora-back="page.html" (retour) et data-nora-go="page.html" (lien).
    doc.addEventListener('click', function (e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        var el = e.target.closest('[data-nora-back], [data-nora-go]');
        if (!el) return;
        if (el.hasAttribute('data-nora-back')) goBack(el.getAttribute('data-nora-back') || null);
        else goTo(el.getAttribute('data-nora-go'));
    });

    /* ---------- PROBLÈMES DE STOCKAGE ---------- */
    var STORE_MESSAGES = {
        'stockage-plein': '⚠️ Stockage plein — Cette donnée n\'a pas pu être sauvegardée. Libère de l\'espace dans ton téléphone, puis réessaie.',
        'ecriture-impossible': '⚠️ Cette donnée n\'a pas pu être sauvegardée.',
        'indisponible': '⚠️ Le stockage de ce navigateur est indisponible : rien ne sera enregistré.',
        'lecture-seule': '⚠️ Nora doit se mettre à jour : ferme puis rouvre l\'application. Rien n\'est enregistré pour l\'instant.',
        'obsolete': '⚠️ Nora doit se mettre à jour : ferme puis rouvre l\'application. Rien n\'est enregistré pour l\'instant.',
        'erreur-migration': '⚠️ Tes données n\'ont pas pu être mises à jour. Elles sont intactes, mais rien de nouveau n\'est enregistré. Fais une sauvegarde depuis Paramètres.'
    };

    // La crise en cours n'a pas pu être écrite au journal. À appeler juste après l'échec, et seulement si
    // elle est toujours en attente. Autre cause que le stockage plein : le message de cette cause reste affiché.
    function criseEnAttente() {
        if (dernierProbleme !== 'stockage-plein') return;
        toast('⚠️ Stockage plein — Ta crise n\'est pas perdue : elle reste en attente sur l\'accueil. Libère de l\'espace dans ton téléphone, puis réessaie.', { duration: 8000, type: 'alerte' });
    }

    var dernierProbleme = null;
    function reportStore(code) {
        dernierProbleme = code;
        if (STORE_MESSAGES[code]) toast(STORE_MESSAGES[code], { duration: 7000, type: 'alerte' });
    }

    ready(function () {
        ensureToast();
        var store = global.NoraStore;
        if (!store) return;
        store.onProblem(reportStore);
        if (store.status !== 'ok') reportStore(store.status);
    });

    global.NoraUI = {
        escapeHtml: escapeHtml,
        toast: toast,
        hideToast: hideToast,
        criseEnAttente: criseEnAttente,
        trapFocus: trapFocus,
        releaseFocus: releaseFocus,
        openModal: openModal,
        closeModal: closeModal,
        isOpen: isOpen,
        garderRetour: garderRetour,
        protegerSaisie: protegerSaisie,
        confirm: confirm,
        alert: alert,
        goBack: goBack,
        goTo: goTo
    };

    // Les pages appellent escapeHtml() directement : on garde ce nom disponible partout.
    if (typeof global.escapeHtml !== 'function') global.escapeHtml = escapeHtml;
})(window);
