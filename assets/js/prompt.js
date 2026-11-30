/* Przycisk „Kopiuj” przy promptach (_includes/prompt.html).
   Każde skopiowanie liczy GoatCounter jako zdarzenie:
   kopiuj-prompt/<id> (przycisk) albo kopiuj-prompt/<id>/zaznaczenie (Ctrl+C na fragmencie). */
(function () {
  function track(id, how) {
    var path = 'kopiuj-prompt/' + id + (how ? '/' + how : '');
    var gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: path, title: 'Kopiuj prompt: ' + id + (how ? ' (' + how + ')' : ''), event: true });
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
    var boxes = document.querySelectorAll('.prompt[data-prompt]');
    Array.prototype.forEach.call(boxes, function (box) {
      var id = box.getAttribute('data-prompt') || 'bez-id';
      var btn = box.querySelector('.prompt-copy');
      var body = box.querySelector('.prompt-body');
      if (!btn || !body) return;
      var timer = null;

      btn.addEventListener('click', function () {
        copy(body.textContent).then(function () {
          btn.textContent = 'Skopiowano';
          btn.classList.add('is-done');
          track(id, '');
        }, function () {
          btn.textContent = 'Zaznacz i Ctrl+C';
        });
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = 'Kopiuj';
          btn.classList.remove('is-done');
        }, 2000);
      });

      /* Ktoś zaznacza tekst ręcznie i kopiuje skrótem */
      body.addEventListener('copy', function () { track(id, 'zaznaczenie'); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
