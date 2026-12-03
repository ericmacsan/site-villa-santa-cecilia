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
  if (cab) {
    var rolar = function () { cab.classList.toggle('rolado', window.scrollY > 40); };
    window.addEventListener('scroll', rolar, { passive: true }); rolar();
  }

  // entrada suave das seções
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var els = document.querySelectorAll('section:not(.hero) h2, .manifesto p, .casa, .exp, .atividades li, .pilar, .dif, .int-ext article, .entorno-lista li, .outras a, .tit-atividades');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { el.classList.add('revelar'); io.observe(el); });
})();
