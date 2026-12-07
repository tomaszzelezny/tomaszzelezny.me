/* Pasek „Podaj dalej” na górze wpisu (_includes/share.html).
   „Kopiuj link” kopiuje tytuł i adres wpisu, „Udostępnij…” otwiera systemowe
   okno udostępniania (Web Share API; bez niego przycisk jest ukryty, a na telefonie
   z nim chowamy linki do kanałów, bo są w oknie systemowym).
   Zdarzenia w GoatCounter: udostepnij/kopiuj/<slug> i udostepnij/systemowe/<slug>.
   Linki do LinkedIn, Facebooka, X i maila liczy klik.js (data-klik). */
(function () {
  function track(kanal, slug) {
    var gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: 'udostepnij/' + kanal + '/' + slug, title: 'Udostępnij: ' + kanal, event: true });
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok ? Promise.resolve() : Promise.reject();
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  function init() {
    var boxes = document.querySelectorAll('.share[data-share]');
    Array.prototype.forEach.call(boxes, function (box) {
      var slug = box.getAttribute('data-share') || 'bez-slug';
      var url = box.getAttribute('data-url') || location.href;
      var title = box.getAttribute('data-title') || document.title;
      var status = box.querySelector('.share-status');
      var timer = null;

      function say(msg) {
        if (!status) return;
        status.textContent = msg;
        clearTimeout(timer);
        timer = setTimeout(function () { status.textContent = ''; }, 2500);
      }

      var btnCopy = box.querySelector('.share-copy');
      if (btnCopy) btnCopy.addEventListener('click', function () {
        copy(title + '\n' + url).then(function () {
          say('Skopiowano tytuł i link');
          track('kopiuj', slug);
        }, function () {
          say('Nie udało się, skopiuj adres z paska');
        });
      });

      var btnNative = box.querySelector('.share-native');
      if (btnNative && navigator.share) {
        btnNative.parentNode.hidden = false;
        /* Na telefonie zostają tylko „Udostępnij…” i „Kopiuj link”, kanały są w oknie systemowym */
        if (window.matchMedia && window.matchMedia('(max-width: 880px)').matches) box.classList.add('has-native');
        btnNative.addEventListener('click', function () {
          navigator.share({ title: title, url: url }).then(function () {
            track('systemowe', slug);
          }, function () { /* anulowane */ });
        });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
