/* Strony tylko dla osób z kodem (_plugins/szyfrowane-strony.rb).
   Wylicza klucz z wpisanego kodu (PBKDF2-SHA256), otwiera pasujący slot,
   odszyfrowuje treść (AES-GCM) i wstawia ją na stronę.
   GoatCounter: udane wejście jako <ścieżka strony>/wejscie/<id osoby>,
   zły kod jako <ścieżka strony>/zly-kod, otwarcie pliku jako
   <ścieżka strony>/plik/<nazwa>. Kod może zostać zapamiętany
   na urządzeniu (localStorage), wtedy strona otwiera się sama. */
(function () {
  var el = document.getElementById('szyfrowana-dane');
  if (!el) return;
  var dane;
  try { dane = JSON.parse(el.textContent); } catch (e) { dane = null; }
  var form = document.querySelector('[data-szyfrowana-form]');
  var out = document.querySelector('[data-szyfrowana-tresc]');
  var msg = document.querySelector('[data-szyfrowana-msg]');
  if (!form || !out) return;
  var subtle = window.crypto && window.crypto.subtle;
  var sciezka = location.pathname.replace(/^\/|\/$/g, '');

  function pokaz(t) { if (msg) { msg.textContent = t; msg.hidden = !t; } }
  if (!dane) { form.hidden = true; pokaz('Ta sekcja jest jeszcze w przygotowaniu.'); return; }
  if (!subtle) { form.hidden = true; pokaz('Ta przeglądarka nie obsługuje odszyfrowania. Otwórz stronę w aktualnej przeglądarce.'); return; }

  // Strony z tego samego folderu (grupy) mają te same kody: zapamiętany kod działa na każdej
  var schowek = 'szyfrowana:' + (dane.grupa || sciezka);

  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function norm(k) { return (k || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }
  // count.js ładuje się asynchronicznie: przy automatycznym wejściu może go jeszcze nie być
  function gc(path, proba) {
    var g = window.goatcounter;
    if (g && g.count) g.count({ path: path, title: document.title, event: true });
    else if ((proba || 0) < 20) setTimeout(function () { gc(path, (proba || 0) + 1); }, 500);
  }
  function otworz(klucz, blob) {
    return subtle.importKey('raw', klucz, 'AES-GCM', false, ['decrypt'])
      .then(function (k) { return subtle.decrypt({ name: 'AES-GCM', iv: b64(blob.iv) }, k, b64(blob.d)); });
  }

  function sprobuj(kod) {
    var enc = new TextEncoder();
    return subtle.importKey('raw', enc.encode(norm(kod)), 'PBKDF2', false, ['deriveBits'])
      .then(function (base) {
        return subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(dane.sol), iterations: dane.iter }, base, 256);
      })
      .then(function (kek) {
        var kek8 = new Uint8Array(kek);
        // Sprawdzamy sloty po kolei; pasuje co najwyżej jeden.
        return dane.sloty.reduce(function (p, slot) {
          return p.then(function (wynik) {
            return wynik || otworz(kek8, slot).then(function (buf) {
              return JSON.parse(new TextDecoder().decode(buf));
            }, function () { return null; });
          });
        }, Promise.resolve(null));
      })
      .then(function (wynik) {
        if (!wynik) return null;
        return otworz(b64(wynik.k), dane.tresc).then(function (buf) {
          return { id: wynik.id, klucz: b64(wynik.k), html: new TextDecoder().decode(buf) };
        });
      });
  }

  // Linki do zaszyfrowanych plików (data-plik): pobierz, odszyfruj, podepnij jako blob
  function pliki(klucz) {
    var linki = out.querySelectorAll('a[data-plik]');
    Array.prototype.forEach.call(linki, function (a) {
      a.classList.add('plik-laduje');
      a.addEventListener('click', function (e) { if (a.getAttribute('href') === '#') e.preventDefault(); });
      fetch(a.getAttribute('data-plik'))
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function (buf) {
          var u = new Uint8Array(buf);
          return subtle.importKey('raw', klucz, 'AES-GCM', false, ['decrypt'])
            .then(function (k) { return subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k, u.slice(12)); });
        })
        .then(function (jawny) {
          var url = URL.createObjectURL(new Blob([jawny], { type: a.getAttribute('data-typ') || 'application/octet-stream' }));
          a.href = url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.classList.remove('plik-laduje');
          a.addEventListener('click', function () { gc(sciezka + '/plik/' + a.getAttribute('data-nazwa')); });
        })
        .catch(function () { a.classList.remove('plik-laduje'); a.classList.add('plik-blad'); a.title = 'Nie udało się otworzyć pliku. Odśwież stronę.'; });
    });
  }

  // Przyciski w treści: data-drukuj-otwarte daje PDF (druk) tylko ze sprawami bez statusu „Zamknięte”
  // (wiersze tabeli i ich historie pod nagłówkami, do których linkuje tabela), data-drukuj-wszystko pełną listę
  function drukOtwartych() { druk(true); }
  function drukWszystkich() { druk(false); }
  function druk(tylkoOtwarte) {
    var ukryte = [];
    if (tylkoOtwarte) Array.prototype.forEach.call(out.querySelectorAll('tbody tr'), function (tr) {
      var td = tr.querySelectorAll('td');
      if (td.length < 2 || td[1].textContent.trim() !== 'Zamknięte') return;
      ukryte.push(tr);
      var a = td[0].querySelector('a[href^="#"]');
      var h = a && document.getElementById(a.getAttribute('href').slice(1));
      if (!h) return;
      ukryte.push(h);
      for (var n = h.nextElementSibling; n && !/^H[1-3]$/.test(n.tagName); n = n.nextElementSibling) ukryte.push(n);
    });
    ukryte.forEach(function (x) { x.classList.add('sz-bez-druku'); });
    var tytul = document.title;
    var d = new Date();
    document.title = (tylkoOtwarte ? 'Sprawy otwarte ' : 'Sprawy pełna lista ') + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    function sprzataj() {
      ukryte.forEach(function (x) { x.classList.remove('sz-bez-druku'); });
      document.title = tytul;
      window.removeEventListener('afterprint', sprzataj);
    }
    window.addEventListener('afterprint', sprzataj);
    gc(sciezka + (tylkoOtwarte ? '/pdf-otwarte' : '/pdf-wszystkie'));
    window.print();
  }

  function wejdz(kod, zapamietaj, auto) {
    var btn = form.querySelector('button');
    if (btn) btn.disabled = true;
    pokaz('Sprawdzam kod…');
    return sprobuj(kod).then(function (w) {
      if (btn) btn.disabled = false;
      if (!w) {
        try { localStorage.removeItem(schowek); } catch (e) {}
        if (auto) { pokaz(''); return; }
        pokaz('Ten kod nie pasuje. Sprawdź go i spróbuj jeszcze raz.');
        gc(sciezka + '/zly-kod');
        return;
      }
      try { if (zapamietaj) localStorage.setItem(schowek, kod); } catch (e) {}
      out.innerHTML = w.html;
      out.hidden = false;
      pliki(w.klucz);
      Array.prototype.forEach.call(out.querySelectorAll('[data-drukuj-otwarte]'), function (b) { b.addEventListener('click', drukOtwartych); });
      Array.prototype.forEach.call(out.querySelectorAll('[data-drukuj-wszystko]'), function (b) { b.addEventListener('click', drukWszystkich); });
      form.hidden = true;
      Array.prototype.forEach.call(document.querySelectorAll('[data-szyfrowana-przed]'), function (x) { x.hidden = true; });
      pokaz('');
      document.documentElement.classList.add('szyfrowana-otwarta');
      gc(sciezka + '/wejscie/' + w.id);
    }, function () {
      if (btn) btn.disabled = false;
      pokaz('Coś poszło nie tak. Odśwież stronę i spróbuj jeszcze raz.');
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var kod = form.querySelector('input[name="kod"]').value;
    var pam = form.querySelector('input[name="zapamietaj"]');
    if (norm(kod).length < 12) { pokaz('Kod ma 12 znaków, np. K7QM-2XRP-9VDA.'); return; }
    wejdz(kod, pam && pam.checked, false);
  });

  var zapisany = null;
  try { zapisany = localStorage.getItem(schowek); } catch (e) {}
  if (zapisany) wejdz(zapisany, true, true);
})();
