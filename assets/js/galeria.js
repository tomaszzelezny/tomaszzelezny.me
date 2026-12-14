/* Galeria do przerzucania grafik (_includes/galeria.html).
   Strzałki, licznik, klawisze ←/→ na pasku; przesuwanie palcem daje scroll-snap z CSS.
   Pierwsze przełączenie w galerii liczy GoatCounter jako zdarzenie galeria/<id>. */
(function () {
  function init(g) {
    var tor = g.querySelector('.galeria-tor');
    var slajdy = g.querySelectorAll('.galeria-slajd');
    var prev = g.querySelector('.galeria-prev');
    var next = g.querySelector('.galeria-next');
    var licznik = g.querySelector('.galeria-licznik');
    if (!tor || !slajdy.length || !prev || !next) return;
    var n = slajdy.length, liczone = false;
    var plynnie = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function biezacy() { return Math.round(tor.scrollLeft / Math.max(tor.clientWidth, 1)); }
    function odswiez() {
      var i = Math.min(Math.max(biezacy(), 0), n - 1);
      licznik.textContent = (i + 1) + ' / ' + n;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    }
    function track() {
      if (liczone) return;
      liczone = true;
      var id = g.getAttribute('data-galeria') || 'galeria';
      var gc = window.goatcounter;
      if (gc && gc.count) gc.count({ path: 'galeria/' + id, title: 'Galeria: ' + id, event: true });
    }
    function idz(krok) {
      var i = Math.min(Math.max(biezacy() + krok, 0), n - 1);
      tor.scrollTo({ left: i * tor.clientWidth, behavior: plynnie ? 'smooth' : 'auto' });
      track();
    }
    prev.addEventListener('click', function () { idz(-1); });
    next.addEventListener('click', function () { idz(1); });
    tor.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); idz(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); idz(-1); }
    });
    var t;
    tor.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () { odswiez(); if (biezacy() > 0) track(); }, 80);
    }, { passive: true });
    window.addEventListener('resize', odswiez);

    // Pełny ekran: <dialog> leży w górnej warstwie, więc transformy animacji mu nie szkodzą.
    // Strzałki, ←/→ i przesunięcie palcem zmieniają krok; klik w grafikę, ✕ albo Esc zamyka; strona pod spodem stoi.
    var dlg = g.querySelector('.galeria-zoom');
    var zbtn = g.querySelector('.galeria-zoom-btn');
    if (dlg && dlg.showModal && zbtn) {
      var zimg = dlg.querySelector('img');
      var fprev = dlg.querySelector('.galeria-fs-prev');
      var fnext = dlg.querySelector('.galeria-fs-next');
      var flicz = dlg.querySelector('.galeria-fs-licznik');
      var zi = 0, zliczone = false, html = document.documentElement;
      function pokaz(i) {
        zi = Math.min(Math.max(i, 0), n - 1);
        var src = slajdy[zi].querySelector('img');
        zimg.src = src.currentSrc || src.src;
        zimg.alt = src.alt;
        flicz.textContent = (zi + 1) + ' / ' + n;
        fprev.disabled = zi === 0;
        fnext.disabled = zi === n - 1;
      }
      function otworz(i) {
        pokaz(i);
        html.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
        dlg.showModal();
        if (!zliczone) {
          zliczone = true;
          var gc = window.goatcounter, id = g.getAttribute('data-galeria') || 'galeria';
          if (gc && gc.count) gc.count({ path: 'galeria-zoom/' + id, title: 'Galeria pełny ekran: ' + id, event: true });
        }
      }
      zbtn.addEventListener('click', function () { otworz(Math.min(Math.max(biezacy(), 0), n - 1)); });
      Array.prototype.forEach.call(slajdy, function (sl, i) {
        sl.querySelector('img').addEventListener('click', function () { otworz(i); });
      });
      fprev.addEventListener('click', function (e) { e.stopPropagation(); pokaz(zi - 1); track(); });
      fnext.addEventListener('click', function (e) { e.stopPropagation(); pokaz(zi + 1); track(); });
      dlg.querySelector('.galeria-fs-zamknij').addEventListener('click', function (e) { e.stopPropagation(); dlg.close(); });
      var sx = null, sy = 0, przesuniecie = 0;
      dlg.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      dlg.addEventListener('touchend', function (e) {
        if (sx === null) return;
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        sx = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { przesuniecie = Date.now(); pokaz(zi + (dx < 0 ? 1 : -1)); track(); }
      });
      dlg.addEventListener('click', function () {
        if (Date.now() - przesuniecie < 500) return; // klik po przesunięciu palcem nie zamyka
        dlg.close();
      });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); pokaz(zi + 1); track(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); pokaz(zi - 1); track(); }
      });
      dlg.addEventListener('close', function () {
        html.style.overflow = ''; document.body.style.overflow = '';
        tor.scrollTo({ left: zi * tor.clientWidth, behavior: 'instant' });
        zbtn.focus({ preventScroll: true });
      });
    } else if (zbtn) {
      zbtn.hidden = true;
    }

    g.classList.add('is-ready');
    odswiez();
  }
  function start() { Array.prototype.forEach.call(document.querySelectorAll('.galeria'), init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
