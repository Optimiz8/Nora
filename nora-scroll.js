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

    // Rendre cliquable : scroll vers le bas
    // Pages V2 : la flèche est seulement un repère, le toucher passe à travers (jamais un bouton caché dessous)
    if (document.body.classList.contains('nora-v2')) {
      indicator.setAttribute('aria-hidden', 'true');
    } else {
      indicator.style.pointerEvents = 'auto';
      indicator.style.cursor = 'pointer';
      indicator.addEventListener('click', function() {
        window.scrollBy({ top: window.innerHeight * 0.6, behavior: 'smooth' });
      });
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
