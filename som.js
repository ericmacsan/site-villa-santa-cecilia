// Som ambiente (audio/ambiente.m4a) e entrada suave das seções ao rolar.
// O navegador só deixa tocar som depois de um gesto da pessoa: o botão começa desligado.
// Ligado uma vez, o som segue nas outras páginas (volta a tocar no primeiro clique ou toque).
(function () {
  var CHAVE = 'vsc-som', POS = 'vsc-som-pos', ALVO = 0.55;
  var a = new Audio('audio/ambiente.m4a');
  a.loop = true; a.preload = 'none'; a.volume = 0;

  var b = document.createElement('button');
  b.type = 'button'; b.className = 'som rotulo'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<span class="barras" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="txt">Som ambiente</span>';
  document.body.appendChild(b);
  var txt = b.querySelector('.txt'), raf, pendente = false, oculto = false;

  function fade(para, ms, fim) {
    cancelAnimationFrame(raf);
    var v0 = a.volume, t0 = performance.now();
    (function passo(agora) {
      var k = Math.min(1, (agora - t0) / ms), s = k * k * (3 - 2 * k);
      a.volume = Math.max(0, Math.min(1, v0 + (para - v0) * s));
      if (k < 1) raf = requestAnimationFrame(passo); else if (fim) fim();
    })(t0);
  }
  function marcar(ligado) {
    b.classList.toggle('ligado', ligado); b.setAttribute('aria-pressed', String(ligado));
    txt.textContent = ligado ? 'Som ligado' : 'Som ambiente';
  }
  function ligar() {
    pendente = false;
    var p = parseFloat(sessionStorage.getItem(POS));
    if (p && !a.currentTime) { try { a.currentTime = p; } catch (e) {} }
    var r = a.play();
    (r && r.then ? r : Promise.resolve()).then(function () {
      marcar(true); fade(ALVO, 3500); localStorage.setItem(CHAVE, '1');
    }).catch(function () {});
  }
  function desligar() {
    marcar(false); localStorage.setItem(CHAVE, '0');
    fade(0, 1400, function () { a.pause(); });
  }
  b.addEventListener('click', function (e) { e.stopPropagation(); b.classList.contains('ligado') ? desligar() : ligar(); });

  if (localStorage.getItem(CHAVE) === '1') {
    pendente = true;
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (pendente) ligar(); }, { once: true, capture: true });
    });
  }
  window.addEventListener('pagehide', function () { if (a.currentTime) sessionStorage.setItem(POS, a.currentTime); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && !a.paused) { oculto = true; a.pause(); }
    else if (!document.hidden && oculto) { oculto = false; a.play().catch(function () {}); }
  });

  // cabeçalho: selo branco na abertura; ao rolar, faixa creme com menu e brasão em cores
  var cab = document.querySelector('header');
  var rolar = function () { if (cab && !document.body.classList.contains('menu-aberto')) cab.classList.toggle('rolado', window.scrollY > 40); };
  if (cab) { window.addEventListener('scroll', rolar, { passive: true }); rolar(); }

  // menu do celular (2026-12-04): as quatro casas, para ir direto a uma delas, e os atalhos de contato
  var btnMenu = document.querySelector('.menu-btn');
  if (cab && btnMenu) {
    var naHome = !!document.getElementById('casas'), raiz = naHome ? '' : 'index.html';
    var CASAS = [['Villa Monteriggioni', 'casa-monteriggioni.html'], ['Villa Pienza', 'casa-pienza.html'],
                 ['Villa Cortona', 'casa-cortona.html'], ['Villa Montalcino', 'casa-montalcino.html']];
    var aqui = location.pathname.split('/').pop().replace(/\.html$/, '');
    var painel = document.createElement('div');
    painel.className = 'menu-painel'; painel.id = 'menu-painel';
    painel.innerHTML = '<span class="rotulo">As casas</span><ul class="menu-casas">' +
      CASAS.map(function (c) { return '<li><a href="' + c[1] + '"' + (c[1].replace('.html', '') === aqui ? ' aria-current="page"' : '') + '>' + c[0] + '</a></li>'; }).join('') +
      '</ul><ul class="rotulo menu-mais">' +
      '<li><a href="' + raiz + '#experiencias">Experiências</a></li>' +
      '<li><a href="' + raiz + '#contato">Contato</a></li>' +
      '<li><a href="https://wa.me/5521986041707" target="_blank" rel="noopener">WhatsApp (21) 98604-1707</a></li>' +
      '<li><a href="https://www.instagram.com/villasantaceciliarj/" target="_blank" rel="noopener">Instagram</a></li></ul>';
    document.body.appendChild(painel);
    btnMenu.setAttribute('aria-controls', 'menu-painel'); btnMenu.setAttribute('aria-expanded', 'false');
    var abrir = function (sim) {
      document.body.classList.toggle('menu-aberto', sim);
      btnMenu.setAttribute('aria-expanded', String(sim));
      btnMenu.setAttribute('aria-label', sim ? 'Fechar menu' : 'Abrir menu');
      btnMenu.textContent = sim ? 'Fechar' : 'Menu';
      if (sim) cab.classList.add('rolado'); else rolar();
    };
    btnMenu.addEventListener('click', function () { abrir(!document.body.classList.contains('menu-aberto')); });
    painel.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') abrir(false); });
  }

  // passeios em carrossel: as setas andam um card por vez e somem nas pontas
  document.querySelectorAll('.carrossel').forEach(function (car) {
    var lista = car.querySelector('.exp-lista'), ant = car.querySelector('.seta-ant'), prox = car.querySelector('.seta-prox');
    if (!lista || !ant || !prox) return;
    var passo = function () {
      var li = lista.children[0], gap = parseFloat(getComputedStyle(lista).columnGap) || 0;
      return li ? li.getBoundingClientRect().width + gap : lista.clientWidth;
    };
    var pontas = function () {
      ant.disabled = lista.scrollLeft < 4;
      prox.disabled = lista.scrollLeft + lista.clientWidth > lista.scrollWidth - 4;
    };
    var alvo = null, parou;   // cliques seguidos somam: cada um anda mais um card, mesmo com a rolagem ainda em curso
    var andar = function (dir) {
      var max = lista.scrollWidth - lista.clientWidth, base = alvo === null ? lista.scrollLeft : alvo, p = passo();
      alvo = Math.max(0, Math.min(max, Math.round(base / p + dir) * p));
      lista.scrollTo({ left: alvo, behavior: 'smooth' });
    };
    ant.addEventListener('click', function () { andar(-1); });
    prox.addEventListener('click', function () { andar(1); });
    lista.addEventListener('scroll', function () { pontas(); clearTimeout(parou); parou = setTimeout(function () { alvo = null; }, 200); }, { passive: true });
    window.addEventListener('resize', pontas);
    pontas();
  });

  // entrada suave das seções
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var els = document.querySelectorAll('section:not(.hero) h2, .manifesto p, .casa, .carrossel, .atividades li, .pilar, .dif, .int-ext article, .outras a, .tit-atividades');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { el.classList.add('revelar'); io.observe(el); });
})();
