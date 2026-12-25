// ---------- SCROLL INDICATOR ----------
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    var indicator = document.createElement('div');
    indicator.className = 'scroll-indicator hidden';
    indicator.innerHTML = '<span>\u25BC</span>';

    var hasFooter = document.querySelector('.footer');
    if (hasFooter) {
      indicator.classList.add('above-footer');
    }

    document.body.appendChild(indicator);

    // Simple repère : le toucher passe à travers (nora-common.css), jamais un bouton caché dessous
    indicator.setAttribute('aria-hidden', 'true');

    // Barre fixe du bas sans la classe .footer (Exporter des statistiques…) : la flèche se place au-dessus
    function hauteurBarre() {
      var e = document.elementFromPoint(window.innerWidth - 30, window.innerHeight - 2);
      while (e && e !== document.body && e !== document.documentElement) {
        var position = getComputedStyle(e).position;
        if (position === 'fixed' || position === 'sticky') {
          var r = e.getBoundingClientRect();
          return r.bottom >= window.innerHeight - 1 && r.height < window.innerHeight / 3 ? window.innerHeight - r.top : 0;
        }
        e = e.parentElement;
      }
      return 0;
    }

    function check() {
      // Si le scroll est désactivé sur html ou body, ne jamais afficher l'indicateur
      var bodyOverflow = getComputedStyle(document.body).overflow;
      var htmlOverflow = getComputedStyle(document.documentElement).overflow;
      if (bodyOverflow === 'hidden' || htmlOverflow === 'hidden') {
        indicator.classList.add('hidden');
        return;
      }
      // Seuil 100px : évite les faux positifs dus au padding-bottom (footerHeight+20px)
      var footerHeight = hasFooter ? parseInt(getComputedStyle(document.documentElement).getPropertyValue('--footer-height')) || 64 : 0;
      var visibleHeight = window.innerHeight - footerHeight;
      var scrollable = document.documentElement.scrollHeight > visibleHeight + 100;
      var atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 30);

      if (!scrollable || atBottom) {
        indicator.classList.add('hidden');
      } else {
        if (!hasFooter) {
          var barre = hauteurBarre();
          indicator.style.bottom = barre ? (barre + 12) + 'px' : '';
        }
        indicator.classList.remove('hidden');
      }
    }

    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check, { passive: true });
    setTimeout(check, 300);
    setTimeout(check, 1000);
  });
})();
