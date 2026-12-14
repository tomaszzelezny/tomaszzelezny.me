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

    // Powiększenie na cały ekran (<dialog> leży w górnej warstwie, więc transformy animacji mu nie szkodzą)
    var dlg = g.querySelector('.galeria-zoom');
    var zbtn = g.querySelector('.galeria-zoom-btn');
    if (dlg && dlg.showModal && zbtn) {
      var pole = dlg.querySelector('.galeria-zoom-pole');
      var zimg = pole.querySelector('img');
      var zlicz = dlg.querySelector('.galeria-zoom-licznik');
      var zi = 0, zliczone = false;
      function pokaz(i) {
        zi = Math.min(Math.max(i, 0), n - 1);
        var src = slajdy[zi].querySelector('img');
        zimg.src = src.currentSrc || src.src;
        zimg.alt = src.alt;
        zlicz.textContent = (zi + 1) + ' / ' + n;
        dlg.querySelector('.galeria-zoom-prev').disabled = zi === 0;
        dlg.querySelector('.galeria-zoom-next').disabled = zi === n - 1;
        przybliz(false);
      }
      function przybliz(on, x, y) {
        pole.classList.toggle('is-blisko', on);
        if (on) {
          var w = pole.scrollWidth, h = pole.scrollHeight;
          pole.scrollLeft = (x || 0.5) * w - pole.clientWidth / 2;
          pole.scrollTop = (y || 0.5) * h - pole.clientHeight / 2;
        }
      }
      function otworz(i) {
        pokaz(i);
        dlg.showModal();
        if (!zliczone) {
          zliczone = true;
          var gc = window.goatcounter, id = g.getAttribute('data-galeria') || 'galeria';
          if (gc && gc.count) gc.count({ path: 'galeria-zoom/' + id, title: 'Galeria powiększenie: ' + id, event: true });
        }
      }
      function zamknij() {
        dlg.close();
        tor.scrollTo({ left: zi * tor.clientWidth, behavior: 'instant' });
        zbtn.focus();
      }
      zbtn.addEventListener('click', function () { otworz(biezacy()); });
      Array.prototype.forEach.call(slajdy, function (sl, i) {
        var im = sl.querySelector('img');
        im.style.cursor = 'zoom-in';
        im.addEventListener('click', function () { otworz(i); });
      });
      zimg.addEventListener('click', function (e) {
        var r = zimg.getBoundingClientRect();
        przybliz(!pole.classList.contains('is-blisko'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      });
      dlg.querySelector('.galeria-zoom-plus').addEventListener('click', function () { przybliz(!pole.classList.contains('is-blisko')); });
      dlg.querySelector('.galeria-zoom-prev').addEventListener('click', function () { pokaz(zi - 1); });
      dlg.querySelector('.galeria-zoom-next').addEventListener('click', function () { pokaz(zi + 1); });
      dlg.querySelector('.galeria-zoom-zamknij').addEventListener('click', zamknij);
      dlg.addEventListener('cancel', function (e) { e.preventDefault(); zamknij(); });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); pokaz(zi + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); pokaz(zi - 1); }
      });
      pole.addEventListener('click', function (e) { if (e.target === pole) zamknij(); });
    } else if (zbtn) {
      zbtn.hidden = true;
    }

    g.classList.add('is-ready');
    odswiez();
  }
  function start() { Array.prototype.forEach.call(document.querySelectorAll('.galeria'), init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
