/* Graf wpisów i szukajka na górze /blog/ (_layouts/blog-list.html).
   Dane: assets/data/graf.json (budowane z _posts). Style: landing.css, sekcja „Blog: graf”.
   Kropka to wpis, linia to link w treści jednego wpisu do drugiego, większa kropka = więcej linków do wpisu.
   Wyszukiwane frazy idą do GoatCounter jako zdarzenia „szukaj/<fraza>”, kliknięte wyniki jako „szukaj-klik/<wpis>”.
   Przeglądanie grafu: najechanie myszą na wpis (kropka albo pozycja w panelu) na co najmniej 0,8 s to „graf-hover/<temat>/<wpis>”,
   wybranie wpisu kliknięciem lub dotknięciem to „graf-wybor/<temat>/<wpis>”. Każde raz na wizytę. */
(function () {
  var box = document.getElementById('graf');
  if (!box) return;
  var input = document.getElementById('graf-q');
  var out = document.getElementById('graf-wyniki');
  var count = document.getElementById('graf-ile');
  var svg = box.querySelector('svg');
  var panel = document.getElementById('graf-panel');
  var NS = 'http://www.w3.org/2000/svg';
  /* Na telefonie (do 700 px) graf ma osobny, pionowy układ: tematy w siatce 3 × 3, mniejsze kropki z większym polem do dotknięcia */
  var mobile = window.matchMedia('(max-width: 700px)').matches;
  var W = mobile ? 400 : 1120, H = 560;
  var SHORT = { flow: 'Przepływ', prog: 'Prognozy', agile: 'Agile', prod: 'Produkt', team: 'Zespół', org: 'Organizacja', lean: 'Lean', risk: 'Bezpieczeństwo', me: 'Pisanie', ai: 'AI', inne: 'Inne' };
  if (mobile) box.classList.add('mobile');

  var norm = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };

  /* GoatCounter: fraza po 1,5 s bez pisania albo po Enter, od 3 znaków, każda raz na wizytę */
  var sent = {}, timer = null, lastQ = '', lastN = 0;
  function track(path, title) {
    if (sent[path]) return;
    sent[path] = true;
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: title, event: true });
  }
  function logQuery() {
    clearTimeout(timer);
    var q = lastQ.trim().toLowerCase().slice(0, 40);
    if (q.length >= 3) track('szukaj/' + q, q + ' (' + (lastN || 'brak') + ' wyników)');
  }

  /* Na telefonie mapa jest domyślnie złożona; rozwinięcia liczymy w GoatCounter jako „graf-mobile/pokaz” */
  var toggle = document.querySelector('.graf-toggle');
  if (toggle) toggle.addEventListener('click', function () {
    var open = box.parentNode.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Schowaj mapę wpisów' : 'Pokaż mapę wpisów';
    if (open) track('graf-mobile/pokaz', 'Rozwinięcie mapy wpisów na telefonie');
  });

  fetch(box.getAttribute('data-src')).then(function (r) { return r.json(); }).then(init).catch(function () {});

  function init(data) {
    /* Tematy z „poza_grafem” (_data/tematy.yml, np. Pisanie) nie mają kropek na grafie; ich wpisy są tylko w szukajce (ALL) */
    var ALL = data.wpisy, T = {}, byId = {}, poza = data.poza || [];
    Object.keys(data.tematy).forEach(function (k) { if (poza.indexOf(k) < 0) T[k] = data.tematy[k]; });
    var P = ALL.filter(function (p) { return T[p.c]; });
    ALL.forEach(function (p) { p.s = norm(p.t + ' ' + p.e + ' ' + p.g.join(' ')); });
    P.forEach(function (p) { byId[p.id] = p; p.in = 0; p.ins = []; });
    var E = [], seen = {};
    P.forEach(function (p) {
      p.l.forEach(function (l) {
        if (!byId[l]) return;
        byId[l].in++; byId[l].ins.push(p.id);
        var k = p.id < l ? p.id + '|' + l : l + '|' + p.id;
        if (!seen[k]) { seen[k] = 1; E.push([p, byId[l]]); }
      });
    });

    /* Liczba powiązanych wpisów (linki w obie strony, bez powtórzeń), ta sama co „Powiązane (N)” w panelu */
    P.forEach(function (p) { var u = {}; p.l.concat(p.ins).forEach(function (l) { if (byId[l] && l !== p.id) u[l] = 1; }); p.rel = Object.keys(u).length; });

    /* Układ: tematy na elipsie, w środku prosta symulacja sił (odpychanie, sprężyny linków, przyciąganie do tematu) */
    var keys = Object.keys(T).filter(function (k) { return P.some(function (p) { return p.c === k; }); });
    var C = {};
    /* Na telefonie siatka 3 kolumn, wysokość rośnie z liczbą rzędów tematów */
    if (mobile) { H = 160 + (Math.ceil(keys.length / 3) - 1) * 150; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); }
    keys.forEach(function (k, i) {
      /* Niepełny ostatni rząd siatki na telefonie jest wyśrodkowany */
      if (mobile) { var row = Math.floor(i / 3), inRow = Math.min(3, keys.length - row * 3); C[k] = { x: 68 + ((i % 3) + (3 - inRow) / 2) * 132, y: 85 + row * 150 }; return; }
      var a = -Math.PI / 2 + i * 2 * Math.PI / keys.length;
      C[k] = { x: W / 2 + Math.cos(a) * 380, y: H / 2 + 12 + Math.sin(a) * 190 };
    });
    var REP = mobile ? 70 : 90, CUT = mobile ? 10000 : 22500, PULL = mobile ? .012 : .012, SPREAD = mobile ? 30 : 60;
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    /* Wpis stoi przy pierwszym temacie; drugi temat („c2” w danych) widać tylko jako obwódkę, żeby środek grafu nie był zatłoczony */
    P.forEach(function (p) { p.home = C[p.c]; });
    P.forEach(function (p) {
      p.r = mobile ? 3 + Math.sqrt(p.in) * 1.9 : 4 + Math.sqrt(p.in) * 3.2;
      p.x = p.home.x + (rnd() - .5) * SPREAD; p.y = p.home.y + (rnd() - .5) * SPREAD; p.vx = 0; p.vy = 0;
    });
    for (var it = 0; it < 300; it++) {
      var alpha = 1 - it / 300;
      for (var i = 0; i < P.length; i++) {
        var a = P[i];
        for (var j = i + 1; j < P.length; j++) {
          var b = P[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy || .01, d = Math.sqrt(d2);
          if (d2 > CUT) continue;
          var f = REP / d2, min = a.r + b.r + (mobile ? 2.5 : 4);
          if (d < min) f += (min - d) / d * .5;
          a.vx -= dx * f * alpha; a.vy -= dy * f * alpha; b.vx += dx * f * alpha; b.vy += dy * f * alpha;
        }
        a.vx += (a.home.x - a.x) * PULL; a.vy += (a.home.y - a.y) * PULL;
      }
      E.forEach(function (e) {
        var dx = e[1].x - e[0].x, dy = e[1].y - e[0].y;
        e[0].vx += dx * .004 * alpha; e[0].vy += dy * .004 * alpha; e[1].vx -= dx * .004 * alpha; e[1].vy -= dy * .004 * alpha;
      });
      P.forEach(function (p) {
        var v = Math.sqrt(p.vx * p.vx + p.vy * p.vy); if (v > 8) { p.vx *= 8 / v; p.vy *= 8 / v; }
        p.x += p.vx; p.y += p.vy; p.vx *= .6; p.vy *= .6;
        p.x = Math.max(p.r + 6, Math.min(W - p.r - 6, p.x)); p.y = Math.max(p.r + (mobile ? 24 : 30), Math.min(H - p.r - 6, p.y));
      });
    }

    /* Rysowanie */
    var el = function (n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; };
    var gE = el('g', { 'class': 'edges' }), gN = el('g', { 'class': 'nodes' }), gL = el('g', { 'class': 'topics', 'aria-hidden': 'true' });
    E.forEach(function (e) {
      e.el = el('line', { x1: e[0].x.toFixed(1), y1: e[0].y.toFixed(1), x2: e[1].x.toFixed(1), y2: e[1].y.toFixed(1) });
      gE.appendChild(e.el);
    });
    P.forEach(function (p) {
      var a = el('a', { href: p.u, 'aria-label': p.t, 'class': 't-' + p.c });
      /* Drugi temat: obwódka wokół kropki w jego kolorze */
      if (p.c2 && T[p.c2]) a.appendChild(el('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: (p.r + (mobile ? 2 : 3)).toFixed(1), 'class': 'ring t-' + p.c2 }));
      a.appendChild(el('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: p.r.toFixed(1) }));
      var t = el('title', {}); t.textContent = p.t; a.appendChild(t);
      a.addEventListener('click', function (e) { e.preventDefault(); select(p.id); });
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hoverPost(p.id); });
      a.addEventListener('pointerleave', unhover);
      p.el = a; gN.appendChild(a);
    });
    keys.forEach(function (k) {
      var ns = P.filter(function (p) { return p.c === k; });
      var x = ns.reduce(function (s, p) { return s + p.x; }, 0) / ns.length;
      /* Nazwa nad zwartą częścią tematu: wpisy odciągnięte linkami daleko od środka nie przesuwają jej na inny temat */
      var cy = ns.reduce(function (s, p) { return s + p.y; }, 0) / ns.length, near = ns.filter(function (p) { return Math.hypot(p.x - x, p.y - cy) < (mobile ? 70 : 110); });
      var y = Math.min.apply(null, (near.length ? near : ns).map(function (p) { return p.y - p.r; })) - (mobile ? 8 : 12);
      var t = el('text', { x: x.toFixed(0), y: Math.max(16, y).toFixed(0), 'text-anchor': 'middle', 'class': 't-' + k });
      t.textContent = mobile ? (SHORT[k] || T[k]) : T[k]; gL.appendChild(t);
    });
    svg.appendChild(gE); svg.appendChild(gN); svg.appendChild(gL);
    box.classList.add('ready');

    /* Panel po prawej: wybrany wpis i jego powiązania, bez wyboru wpisy, do których prowadzi najwięcej linków */
    var selected = null;
    var fmt = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }); };
    var item = function (id) { var p = byId[id]; return '<li><button type="button" data-id="' + esc(id) + '"><i class="dot t-' + esc(p.c) + '"></i><span>' + esc(p.t) + '</span></button></li>'; };
    function renderPanel() {
      var p = selected && byId[selected];
      if (!p) {
        /* Z każdego tematu wpis z największą liczbą powiązań (linki w obie strony), przy remisie więcej linków do wpisu */
        var top = keys.filter(function (k) { return k !== 'inne'; }).map(function (k) {
          return P.filter(function (q) { return q.c === k; }).sort(function (a, b) { return b.rel - a.rel || b.in - a.in || b.d.localeCompare(a.d); })[0];
        });
        panel.innerHTML = '<span class="meta">Wybierz wpis</span><h3>Od czego zacząć</h3>' +
          '<p>Kliknij kropkę na grafie albo najbardziej połączony wpis z każdego tematu:</p><ul>' + top.map(function (t) { return item(t.id); }).join('') + '</ul>';
        return;
      }
      /* Powiązane: linki w obie strony, bez powtórzeń, od najnowszego */
      var rel = [], seenRel = {};
      p.l.concat(p.ins).forEach(function (l) { if (byId[l] && !seenRel[l]) { seenRel[l] = 1; rel.push(l); } });
      rel.sort(function (x, y) { return byId[y].d.localeCompare(byId[x].d); });
      var tag = function (k) { return '<span class="meta t-' + esc(k) + '">' + esc(T[k]) + '</span>'; };
      panel.innerHTML = tag(p.c) + (p.c2 && T[p.c2] ? ' <span class="meta-sep">·</span> ' + tag(p.c2) : '') + '<h3>' + esc(p.t) + '</h3><time>' + fmt(p.d) + '</time><p>' + esc(p.e) + '</p>' +
        '<a class="open" href="' + esc(p.u) + '" data-id="' + esc(p.id) + '">Otwórz wpis →</a>' +
        '<h4>Powiązane (' + rel.length + ')</h4>' + (rel.length ? '<ul>' + rel.map(item).join('') + '</ul>' : '<p>Ten wpis nie ma jeszcze powiązanych wpisów.</p>');
    }
    /* Najechanie myszą (kropka albo wpis w panelu) chwilowo podświetla połączenia, bez zmiany wyboru i panelu.
       Na dotyku nie działa celowo: tam dotknięcie od razu wybiera wpis. */
    function hover(ids, edges) {
      var on = {}; ids.forEach(function (id) { on[id] = 1; });
      box.classList.add('hovering');
      P.forEach(function (q) { q.el.classList.toggle('hn', !!on[q.id]); });
      E.forEach(function (e) { e.el.classList.toggle('hon', edges.indexOf(e) > -1); });
    }
    /* GoatCounter: wpis oglądany myszą dłużej niż 0,8 s (krótkie przejechanie kursorem po grafie się nie liczy) */
    var hoverTimer = null;
    function hoverPost(id) {
      var p = byId[id]; if (!p) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () { track('graf-hover/' + p.c + '/' + p.id, p.t + ' (' + T[p.c] + ')'); }, 800);
      var ids = [p.id].concat(p.l, p.ins);
      hover(ids, E.filter(function (e) { return e[0] === p || e[1] === p; }));
      p.el.classList.add('hsel');
    }
    function unhover() {
      clearTimeout(hoverTimer);
      if (!box.classList.contains('hovering')) return;
      box.classList.remove('hovering');
      P.forEach(function (q) { q.el.classList.remove('hn', 'hsel'); });
      E.forEach(function (e) { e.el.classList.remove('hon'); });
    }
    panel.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse') return;
      var b = e.target.closest('button[data-id]');
      if (b) hoverPost(b.getAttribute('data-id')); else unhover();
    });
    panel.addEventListener('pointerleave', unhover);

    function select(id) {
      unhover();
      selected = selected === id ? null : id;
      var p = selected && byId[selected], nb = {};
      if (p) { nb[p.id] = 1; p.l.forEach(function (l) { nb[l] = 1; }); p.ins.forEach(function (l) { nb[l] = 1; }); }
      box.classList.toggle('selecting', !!p);
      P.forEach(function (q) { q.el.classList.toggle('nb', !!nb[q.id]); q.el.classList.toggle('sel', q.id === selected); });
      E.forEach(function (e) { e.el.classList.toggle('on', !!(p && (e[0] === p || e[1] === p))); });
      if (p) track('graf-wybor/' + p.c + '/' + p.id, p.t + ' (' + T[p.c] + ')');
      renderPanel();
    }
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-id]');
      if (b) { select(b.getAttribute('data-id')); return; }
      var a = e.target.closest('a.open');
      if (a) track((input.value.trim() ? 'szukaj-klik/' : 'graf-klik/') + a.getAttribute('data-id'), byId[a.getAttribute('data-id')].t);
    });
    renderPanel();
    /* Kliknięcie w puste miejsce grafu wraca do stanu początkowego */
    /* Na telefonie kropki są małe, więc dotknięcie wybiera najbliższy wpis w promieniu ok. 14 px */
    function nearest(e) {
      var m = svg.getScreenCTM(); if (!m) return null;
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; pt = pt.matrixTransform(m.inverse());
      var lim = 14 / m.a, best = null, bd = Infinity;
      P.forEach(function (p) { var d = Math.hypot(p.x - pt.x, p.y - pt.y) - p.r; if (d < bd) { bd = d; best = p; } });
      return bd <= lim ? best : null;
    }
    svg.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var hit = mobile && nearest(e);
      if (hit) { select(hit.id); return; }
      if (selected) select(selected);
      if (input.value) { logQuery(); input.value = ''; search(); }
    });

    /* Szukanie */
    function search() {
      var q = norm(input.value.trim());
      lastQ = input.value;
      if (selected) select(selected);
      var words = q.split(/\s+/).filter(Boolean);
      var hit = words.length ? ALL.filter(function (p) { return words.every(function (w) { return p.s.indexOf(w) > -1; }); }) : [];
      var on = {}; hit.forEach(function (p) { on[p.id] = 1; });
      lastN = hit.length;
      box.classList.toggle('searching', words.length > 0);
      P.forEach(function (p) { p.el.classList.toggle('hit', !!on[p.id]); });
      E.forEach(function (e) { e.el.classList.toggle('hit', !!(on[e[0].id] && on[e[1].id])); });
      if (!words.length) { out.innerHTML = ''; count.textContent = ''; return; }
      count.textContent = hit.length ? (hit.length + ' ' + (hit.length === 1 ? 'wpis' : (hit.length % 10 >= 2 && hit.length % 10 <= 4 && (hit.length % 100 < 10 || hit.length % 100 >= 20) ? 'wpisy' : 'wpisów'))) : 'Nic nie znalazłem. Spróbuj innego słowa.';
      /* Ten sam wygląd co lista „Wszystkie wpisy” (.index-list), data z rokiem, bo wyniki są z różnych lat */
      out.innerHTML = hit.map(function (p) {
        var d = p.d.split('-');
        return '<li><time datetime="' + esc(p.d) + '">' + d[2] + '.' + d[1] + '.' + d[0] + '</time><a href="' + esc(p.u) + '" data-id="' + esc(p.id) + '"><h3>' + esc(p.t) + '</h3><p>' + esc(p.e) + '</p></a>' +
          (p.g[0] ? '<span class="meta">' + esc(p.g[0]) + '</span>' : '') + '</li>';
      }).join('');
    }
    input.addEventListener('input', function () { search(); clearTimeout(timer); timer = setTimeout(logQuery, 1500); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); logQuery(); } });
    input.form && input.form.addEventListener('submit', function (e) { e.preventDefault(); });
    out.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a) { logQuery(); track('szukaj-klik/' + a.getAttribute('data-id'), a.querySelector('h3').textContent); }
    });
    window.addEventListener('pagehide', logQuery);
    if (input.value) search();
  }
})();
