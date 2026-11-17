// Partes comuns do site do cliente: header, menu mobile, rodapé, WhatsApp flutuante e fade entre páginas.
(function () {
  window.TWO = window.TWO || {};

  // ---------- TWO.ui (mesma implementação em admin-common.js; definida só se ausente) ----------
  if (!window.TWO.ui) {
    var el = function (tag, attrs) {
      var no = document.createElement(tag);
      Object.keys(attrs || {}).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') no.className = v;
        else if (k === 'text') no.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(no.style, v);
        else if (k === 'dataset' && typeof v === 'object') Object.assign(no.dataset, v);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') no.addEventListener(k.slice(2).toLowerCase(), v);
        else no.setAttribute(k, v === true ? '' : String(v));
      });
      (function anexar(filhos) {
        filhos.forEach(function (f) {
          if (f === null || f === undefined || f === false) return;
          if (Array.isArray(f)) anexar(f);
          else if (typeof f === 'object' && f.nodeType) no.appendChild(f);
          else no.appendChild(document.createTextNode(String(f)));
        });
      })(Array.prototype.slice.call(arguments, 2));
      return no;
    };
    var marcarQuebrada = function (img) { img.classList.add('img--quebrada'); };
    var imgFallback = function (img) {
      if (!img || img.tagName !== 'IMG') return;
      if (img.complete && img.getAttribute('src') && img.naturalWidth === 0) marcarQuebrada(img);
      else img.addEventListener('error', function () { marcarQuebrada(img); }, { once: true });
    };
    // Rede de segurança: qualquer <img> que falhar fica oculta mantendo o espaço (fundo --areia).
    document.addEventListener('error', function (e) {
      if (e.target && e.target.tagName === 'IMG') marcarQuebrada(e.target);
    }, true);
    window.TWO.ui = { el: el, imgFallback: imgFallback };
  }

  var ui = window.TWO.ui;
  var h = ui.el;

  // ---------- ícones (SVG inline, traço fino) ----------
  var NS = 'http://www.w3.org/2000/svg';
  function icone(d, viewBox, classe) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', viewBox || '0 0 24 24');
    svg.setAttribute('class', classe || 'ico');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    d.split('|').forEach(function (p) {
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', p);
      svg.appendChild(path);
    });
    return svg;
  }
  var ICONES = {
    menu: 'M3 9h20M3 17h20',
    fechar: 'M5 5l14 14M19 5L5 19',
    seta: 'M4 12h15M13 6l6 6-6 6',
    voltar: 'M20 12H4M10 6l-6 6 6 6',
    cadeado: 'M5 10.5h14v10H5z|M8 10.5V7.5a4 4 0 0 1 8 0v3',
    whats: 'M5 27l1.7-5.2A11.5 11.5 0 1 1 10.4 25.6Z|M12.3 10.2c-.6 0-1.3.6-1.3 1.8 0 3.6 4.4 8.6 8.8 9 1.3.1 2-.7 2-1.4v-.8l-2.6-1.2-1.2 1.3c-1.6-.6-3.2-2.2-3.9-3.9l1.3-1.2-1.2-2.6Z'
  };

  // ---------- dados ----------
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function horaCurta(hhmm) {
    var p = String(hhmm || '').split(':');
    return p[0] + 'h' + (p[1] && p[1] !== '00' ? p[1] : '');
  }
  // {diasSemana:[1..6], abre:'09:00', fecha:'20:00'} → 'Seg a sáb · 09h às 20h'
  function horarioTexto() {
    var hr = window.TWO.store.getObj('horarios');
    var dias = (hr.diasSemana || []).slice().sort(function (a, b) { return (a + 6) % 7 - (b + 6) % 7; });
    if (!dias.length) return 'Fechado no momento';
    var grupos = [], ini = 0;
    for (var i = 1; i <= dias.length; i++) {
      if (i === dias.length || (dias[i] + 6) % 7 !== (dias[i - 1] + 6) % 7 + 1) {
        var g = dias.slice(ini, i);
        if (g.length >= 3) grupos.push(DIAS[g[0]] + ' a ' + DIAS[g[g.length - 1]]);
        else g.forEach(function (d) { grupos.push(DIAS[d]); });
        ini = i;
      }
    }
    var txt = grupos.join(', ');
    return txt.charAt(0).toUpperCase() + txt.slice(1) + ' · ' + horaCurta(hr.abre) + ' às ' + horaCurta(hr.fecha);
  }
  function contato() {
    var c = {};
    try { c = window.TWO.store.getObj('conteudo').contato || {}; } catch (e) { c = {}; }
    return c;
  }
  function whatsVisivel(numero) {
    var d = String(numero || '').replace(/\D/g, '');
    if (d.length > 11 && d.slice(0, 2) === '55') d = d.slice(2);
    return window.TWO.format.mascaraWhats(d);
  }

  // ---------- header ----------
  var LINKS = [
    { texto: 'Início', href: 'index.html' },
    { texto: 'Experiência', href: 'index.html#experiencia' },
    { texto: 'Serviços', href: 'servicos.html' },
    { texto: 'Equipe', href: 'index.html#equipe' },
    { texto: 'Galeria', href: 'index.html#galeria' },
    { texto: 'Contato', href: 'index.html#contato' }
  ];
  function paginaAtual() {
    var p = location.pathname.split('/').pop();
    return p || 'index.html';
  }
  function linkNav(l) {
    var atual = l.href === paginaAtual() && l.href !== 'index.html';
    return h('a', { href: l.href, 'aria-current': atual ? 'page' : null }, l.texto);
  }
  function logo() {
    return h('a', { class: 'logo', href: 'index.html', 'aria-label': 'TWO Hair Design, início' }, h('b', null, 'TWO'), h('small', null, 'HAIR DESIGN'));
  }

  function renderHeader(slot) {
    slot.classList.add('header');
    if (slot.getAttribute('data-two-header') === 'simples') {
      slot.classList.add('header--simples');
      slot.replaceChildren(h('div', { class: 'container header__barra' },
        logo(),
        h('a', { class: 'header__voltar', href: 'index.html' },
          icone(ICONES.voltar),
          h('span', { class: 'rotulo longo' }, 'Voltar ao site'),
          h('span', { class: 'rotulo curto' }, 'Site'))
      ));
      return;
    }

    var botao = h('button', { class: 'header__menu', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'menu-mobile', 'aria-label': 'Abrir menu' }, icone(ICONES.menu, '0 0 26 26'));
    var fechar = h('button', { class: 'menu-mobile__fechar', type: 'button', 'aria-label': 'Fechar menu' }, icone(ICONES.fechar));
    var c = contato();
    var menu = h('div', { class: 'menu-mobile', id: 'menu-mobile', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu', inert: true },
      h('div', { class: 'container' },
        h('div', { class: 'menu-mobile__topo' }, logo(), fechar),
        h('nav', { class: 'menu-mobile__nav', 'aria-label': 'Principal' }, LINKS.map(function (l) {
          var a = linkNav(l);
          a.appendChild(icone(ICONES.seta));
          return a;
        })),
        h('div', { class: 'menu-mobile__acoes' },
          h('a', { class: 'btn btn--primario', href: 'agendar.html' }, 'Agende seu momento')),
        h('div', { class: 'menu-mobile__info' },
          h('p', { class: 'rotulo' }, 'Visite o TWO'),
          h('p', null, c.endereco || ''),
          h('p', null, horarioTexto()),
          c.instagram ? h('p', null, '@' + c.instagram) : null)
      )
    );

    slot.replaceChildren(
      h('div', { class: 'container header__barra' },
        logo(),
        h('nav', { class: 'header__nav', 'aria-label': 'Principal' }, LINKS.map(linkNav)),
        h('a', { class: 'btn btn--claro header__cta', href: 'agendar.html' }, 'Agendar'),
        botao),
      menu
    );

    function abrirMenu(abrir) {
      botao.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      menu.classList.toggle('aberto', abrir);
      menu.inert = !abrir;
      document.documentElement.classList.toggle('menu-aberto', abrir);
      if (window.TWO.anim) window.TWO.anim.pausar(abrir);
      (abrir ? fechar : botao).focus();
    }
    botao.addEventListener('click', function () { abrirMenu(true); });
    fechar.addEventListener('click', function () { abrirMenu(false); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) abrirMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aberto')) abrirMenu(false);
    });

    function solido() { slot.classList.toggle('header--solido', window.scrollY > 40); }
    window.addEventListener('scroll', solido, { passive: true });
    solido();
  }

  // ---------- rodapé ----------
  function renderFooter(slot) {
    slot.classList.add('rodape');
    var c = contato();
    var whats = c.whatsapp ? h('a', { href: window.TWO.format.waLink('Olá! Vim pelo site e quero agendar.'), target: '_blank', rel: 'noopener' }, whatsVisivel(c.whatsapp)) : null;
    var insta = c.instagram ? h('a', { href: 'https://instagram.com/' + c.instagram, target: '_blank', rel: 'noopener' }, '@' + c.instagram) : null;
    var base = h('div', { class: 'rodape__base' },
      h('span', null, '© ' + new Date().getFullYear() + ' TWO Hair Design · Fortaleza (CE)'),
      h('a', { href: 'admin/login.html' }, icone(ICONES.cadeado), 'Área do salão'));

    if (slot.getAttribute('data-two-footer') === 'simples') {
      slot.classList.add('rodape--simples');
      slot.replaceChildren(h('div', { class: 'container' },
        h('div', { class: 'rodape__linha' },
          h('span', { class: 'logo' }, h('b', null, 'TWO'), h('small', null, 'HAIR DESIGN')),
          h('p', null, (c.endereco || '') + ' · ' + horarioTexto()),
          h('p', null, whats, insta ? ' · ' : null, insta)),
        base));
      return;
    }

    function item(rotulo, valor) {
      if (!valor) return null;
      return h('li', null, h('span', { class: 'rotulo' }, rotulo), typeof valor === 'string' ? h('span', null, valor) : valor);
    }
    slot.replaceChildren(h('div', { class: 'container' },
      h('div', { class: 'rodape__topo' },
        logo(),
        h('nav', { class: 'rodape__links', 'aria-label': 'Rodapé' }, LINKS.slice(1).map(function (l) { return h('a', { href: l.href }, l.texto); }))),
      h('ul', { class: 'rodape__info' },
        item('Endereço', c.endereco),
        item('Horário', horarioTexto()),
        item('WhatsApp', whats),
        item('Instagram', insta)),
      base));
  }

  // ---------- WhatsApp flutuante ----------
  function renderWhats() {
    if (document.querySelector('.wa-flutuante')) return;
    var svg = icone(ICONES.whats, '0 0 32 32', '');
    document.body.appendChild(h('a', {
      class: 'wa-flutuante', href: window.TWO.format.waLink('Olá! Vim pelo site e quero agendar.'),
      target: '_blank', rel: 'noopener', 'aria-label': 'Conversar no WhatsApp'
    }, svg));
  }

  // ---------- links internos: âncora na mesma página e fade de saída ----------
  function reduzMovimento() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function ligarLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download') || a.protocol !== location.protocol || a.host !== location.host) return;
      var mesmaPagina = a.pathname === location.pathname && a.search === location.search;
      if (mesmaPagina && a.hash) {
        var alvo = document.getElementById(decodeURIComponent(a.hash.slice(1)));
        if (!alvo) return;
        e.preventDefault();
        history.pushState(null, '', a.hash);
        if (window.TWO.anim) window.TWO.anim.rolarPara(alvo);
        else alvo.scrollIntoView();
        return;
      }
      if (mesmaPagina || reduzMovimento()) return;
      e.preventDefault();
      document.documentElement.classList.add('saindo');
      setTimeout(function () { location.href = a.href; }, 250);
    });
    // volta pelo histórico (bfcache): página visível de novo
    window.addEventListener('pageshow', function () { document.documentElement.classList.remove('saindo'); });
  }

  function iniciar() {
    var header = document.querySelector('[data-two-header]');
    var footer = document.querySelector('[data-two-footer]');
    if (header) renderHeader(header);
    if (footer) renderFooter(footer);
    renderWhats();
    ligarLinks();
    if (window.TWO.anim) window.TWO.anim.init();
  }

  window.TWO.site = { horarioTexto: horarioTexto };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
