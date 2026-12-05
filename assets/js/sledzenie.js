/* Zdarzenia GoatCounter dla <details data-track="…"> (np. strona /mentoring/):
   liczy rozwinięcie sekcji kliknięciem (nie stan startowy), np. mentoring/rozwin/scrum-master. */
(function () {
  function track(path, title) {
    var gc = window.goatcounter;
    if (gc && gc.count) gc.count({ path: path, title: title || path, event: true });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('details[data-track] > summary'), function (s) {
      s.addEventListener('click', function () {
        var d = s.parentNode;
        if (!d.open) track(d.getAttribute('data-track'), 'Rozwinięcie: ' + s.textContent.trim().slice(0, 80));
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
