/* Kliknięcia w linki z atrybutem data-klik (np. kafelki i oferty na stronie głównej).
   Każde kliknięcie liczy GoatCounter jako zdarzenie o ścieżce z data-klik,
   np. glowna-klik/oferta/mentoring. Środkowy przycisk myszy też się liczy. */
(function () {
  function track(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var a = e.target.closest && e.target.closest('a[data-klik]');
    if (!a) return;
    var gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: a.getAttribute('data-klik'), title: (a.textContent || '').trim().slice(0, 80), event: true });
  }
  document.addEventListener('click', track);
  document.addEventListener('auxclick', track);
})();
