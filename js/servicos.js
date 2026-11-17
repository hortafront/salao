// Página de serviços: cardápio por categoria vindo do store (só serviços ativos).
(function () {
  window.TWO = window.TWO || {};
  var store = window.TWO.store, fmt = window.TWO.format, h = window.TWO.ui.el;

  // Complementos editoriais por categoria (rótulo curto e legenda da foto). Categoria nova cai no padrão.
  var EDITORIAL = {
    cabelo: { rotulo: 'Cabelo', legenda: 'Hair · Color' },
    tratamentos: { rotulo: 'Tratamentos', legenda: 'Saúde do fio' },
    beleza: { rotulo: 'Beleza', legenda: 'Design' },
    unhas: { rotulo: 'Mãos e pés', legenda: 'Mãos & pés' },
    estetica: { rotulo: 'Estética', legenda: 'Pele' },
    spa: { rotulo: 'Spa', legenda: 'Pausa' }
  };

  function dois(n) { return (n < 10 ? '0' : '') + n; }

  // "Cabelo & Coloração" → ["Cabelo & ", <em>Coloração</em>] (última palavra em itálico caramelo)
  function tituloCategoria(nome) {
    var i = nome.lastIndexOf(' ');
    if (i === -1) return [h('em', null, nome)];
    return [nome.slice(0, i + 1), h('em', null, nome.slice(i + 1))];
  }

  function foto(src, alt, quente) {
    var img = h('img', { class: 'foto', src: src, alt: alt || '', loading: quente ? null : 'lazy', decoding: 'async' });
    window.TWO.ui.imgFallback(img);
    return img;
  }

  function itemServico(s) {
    var dur = fmt.duracao(s.duracaoMin);
    var consulta = s.preco === null || s.preco === undefined;
    return h('li', { class: 'svc-item' },
      h('div', { class: 'svc-item__linha' },
        h('h3', { class: 'svc-item__nome' }, s.nome),
        h('span', { class: 'svc-item__pontos', 'aria-hidden': 'true' }),
        h('span', { class: 'svc-item__dur' }, dur),
        h('span', { class: 'svc-item__preco' + (consulta ? ' svc-item__preco--consulta' : '') }, fmt.moeda(s.preco))),
      h('div', { class: 'svc-item__rodape' },
        h('p', { class: 'svc-item__desc' }, h('span', { class: 'svc-item__dur-m' }, dur), s.descricao || ''),
        h('a', { class: 'svc-item__agendar', href: 'agendar.html?servico=' + encodeURIComponent(s.id), 'aria-label': 'Agendar ' + s.nome }, 'Agendar →')));
  }

  function blocoCategoria(cat, servicos, n) {
    var ed = EDITORIAL[cat.id] || { rotulo: cat.nome.split(' ')[0], legenda: '' };
    var escuro = n % 2 === 1;
    var qtd = servicos.length + (servicos.length === 1 ? ' serviço' : ' serviços');
    return h('section', { class: 'svc-cat' + (escuro ? ' svc-cat--escura' : ''), id: cat.id, 'aria-labelledby': 'svc-titulo-' + cat.id },
      h('div', { class: 'container svc-cat__grade' },
        h('figure', { class: 'svc-cat__midia', 'data-reveal': '' },
          h('div', { class: 'svc-cat__foto' }, foto(cat.imagem, cat.nome)),
          h('figcaption', null, h('span', null, ed.legenda), h('span', null, qtd))),
        h('div', { class: 'svc-cat__conteudo' },
          h('div', { class: 'svc-cat__cab' },
            h('span', { class: 'svc-cat__num', 'aria-hidden': 'true' }, dois(n + 1)),
            h('div', null,
              h('p', { class: 'rotulo svc-cat__rotulo' }, ed.rotulo),
              h('h2', { class: 'svc-cat__titulo', id: 'svc-titulo-' + cat.id }, tituloCategoria(cat.nome))),
            cat.descricao ? h('p', { class: 'svc-cat__lede' }, cat.descricao) : null),
          h('ul', { class: 'svc-menu', 'data-reveal': 'stagger' }, servicos.map(itemServico)))));
  }

  function meta(nCats, nServ) {
    // "Seg a sáb · 09h às 20h" → strong "09h–20h", rótulo "seg a sáb"
    var partes = window.TWO.site.horarioTexto().split(' · ');
    var itens = [
      h('span', null, h('strong', null, String(nCats)), nCats === 1 ? 'categoria' : 'categorias'),
      h('span', null, h('strong', null, String(nServ)), nServ === 1 ? 'serviço' : 'serviços')
    ];
    if (partes.length === 2) itens.push(h('span', null, h('strong', null, partes[1].replace(' às ', '–')), partes[0].toLowerCase()));
    return itens;
  }

  function ligarChips(nav) {
    var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    function marcar(id) {
      links.forEach(function (a) {
        var ativo = a.getAttribute('href') === '#' + id;
        a.classList.toggle('ativo', ativo);
        if (ativo) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        if (ativo && nav.scrollWidth > nav.clientWidth) {
          nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 20, behavior: 'smooth' });
        }
      });
    }
    if (!('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) marcar(e.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    links.forEach(function (a) {
      var alvo = document.getElementById(a.getAttribute('href').slice(1));
      if (alvo) obs.observe(alvo);
    });
  }

  function render() {
    var ativos = store.list('servicos').filter(function (s) { return s.ativo !== false; });
    var grupos = store.list('categorias').map(function (c) {
      return { cat: c, servicos: ativos.filter(function (s) { return s.categoria === c.id; }) };
    }).filter(function (g) { return g.servicos.length; });

    var lista = document.querySelector('[data-svc-categorias]');
    var chips = document.querySelector('[data-svc-chips]');
    if (!grupos.length) {
      lista.replaceChildren(h('section', { class: 'svc-cat' }, h('div', { class: 'container' },
        h('div', { class: 'vazio' }, h('strong', null, 'Nosso cardápio está sendo atualizado.'),
          h('p', null, 'Fale com a gente pelo WhatsApp e montamos o seu atendimento.')))));
      chips.closest('.svc-chips').hidden = true;
    } else {
      lista.replaceChildren.apply(lista, grupos.map(function (g, n) { return blocoCategoria(g.cat, g.servicos, n); }));
      chips.replaceChildren.apply(chips, grupos.map(function (g, n) {
        return h('a', { class: 'chip svc-chip' + (n === 0 ? ' ativo' : ''), href: '#' + g.cat.id }, h('i', null, dois(n + 1)), g.cat.nome);
      }));
      ligarChips(chips);
    }

    var metaEl = document.querySelector('[data-svc-meta]');
    metaEl.replaceChildren.apply(metaEl, meta(grupos.length, ativos.length));

    var conteudo = store.getObj('conteudo');
    var cats = store.list('categorias');
    // foto do hero: primeira da galeria que não repete a foto de uma categoria
    function base(u) { return String(u || '').split('?')[0]; }
    var usadas = cats.map(function (c) { return base(c.imagem); });
    var livre = (conteudo.galeria || []).filter(function (g) { return g.imagem && usadas.indexOf(base(g.imagem)) === -1; })[0];
    var heroSrc = (livre && livre.imagem) || (cats[0] && cats[0].imagem);
    if (heroSrc) document.querySelector('[data-svc-hero-foto]').appendChild(foto(heroSrc, '', true));
    if (conteudo.hero && conteudo.hero.imagem) document.querySelector('[data-svc-cta-foto]').appendChild(foto(conteudo.hero.imagem, ''));

    document.querySelector('[data-svc-whats]').href = fmt.waLink('Olá! Vim pelo site e quero agendar. Pode me ajudar a escolher o serviço?');

    if (window.TWO.anim) window.TWO.anim.refresh();
  }

  render();
})();
