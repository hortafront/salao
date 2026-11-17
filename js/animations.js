// Animações do site do cliente: GSAP + ScrollTrigger + Lenis (CDN).
// Sem GSAP/ScrollTrigger ou com prefers-reduced-motion: no-op total e conteúdo visível (sem html.has-anim).
(function () {
  window.TWO = window.TWO || {};
  var raiz = document.documentElement;
  var estado = { ativo: false, iniciado: false, lenis: null };

  function reduzMovimento() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function revelar(el) {
    var alvos = el.getAttribute('data-reveal') === 'stagger' ? el.children : el;
    window.gsap.fromTo(alvos, { opacity: 0, y: 28 }, {
      opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, clearProps: 'transform',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  }

  function parallax(el) {
    var v = parseFloat(el.getAttribute('data-parallax')) || 0.2;
    window.gsap.fromTo(el, { yPercent: v * 50 }, {
      yPercent: -v * 50, ease: 'none',
      scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  // Liga elementos ainda não animados (permite chamar de novo para conteúdo renderizado depois).
  function ligar() {
    document.querySelectorAll('[data-reveal]:not([data-anim-ligado])').forEach(function (el) {
      el.setAttribute('data-anim-ligado', '');
      revelar(el);
    });
    document.querySelectorAll('[data-parallax]:not([data-anim-ligado])').forEach(function (el) {
      el.setAttribute('data-anim-ligado', '');
      parallax(el);
    });
  }

  function desligar() {
    estado.ativo = false;
    raiz.classList.remove('has-anim');
  }

  function init() {
    if (estado.iniciado) return;
    estado.iniciado = true;
    if (!window.gsap || !window.ScrollTrigger || reduzMovimento()) return;
    try {
      var gsap = window.gsap;
      gsap.registerPlugin(window.ScrollTrigger);
      raiz.classList.add('has-anim');
      estado.ativo = true;
      if (window.Lenis) {
        estado.lenis = new window.Lenis({ autoRaf: false });
        estado.lenis.on('scroll', window.ScrollTrigger.update);
        gsap.ticker.add(function (t) { estado.lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      }
      ligar();
    } catch (e) {
      // qualquer falha: mostra o conteúdo sem animação
      desligar();
    }
  }

  function refresh() {
    if (!estado.ativo) return;
    try {
      ligar();
      window.ScrollTrigger.refresh();
    } catch (e) { desligar(); }
  }

  // Rolagem suave até um elemento, descontando o header fixo.
  function rolarPara(el) {
    var offset = -(parseFloat(getComputedStyle(raiz).getPropertyValue('--altura-header')) || 0);
    if (estado.lenis) { estado.lenis.scrollTo(el, { offset: offset }); return; }
    var y = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: y, behavior: reduzMovimento() ? 'auto' : 'smooth' });
  }

  function pausar(sim) {
    if (!estado.lenis) return;
    if (sim) estado.lenis.stop(); else estado.lenis.start();
  }

  window.TWO.anim = {
    init: init,
    refresh: refresh,
    rolarPara: rolarPara,
    pausar: pausar,
    get ativo() { return estado.ativo; }
  };
})();
