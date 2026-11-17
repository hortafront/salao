// Home editorial: todas as seções vêm do TWO.store; animações com GSAP/ScrollTrigger só quando TWO.anim está ativo.
(function () {
  var TWO = window.TWO;
  var h = TWO.ui.el;
  var store = TWO.store;
  var NS = 'http://www.w3.org/2000/svg';

  // ---------- utilidades ----------
  function icone(d, extra) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'ico' + (extra ? ' ' + extra : ''));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    d.split('|').forEach(function (p) {
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', p);
      svg.appendChild(path);
    });
    return svg;
  }
  var ICO = {
    seta: 'M4 12h15M13 6l6 6-6 6',
    voltar: 'M20 12H5M11 6l-6 6 6 6',
    chev: 'M6 9l6 6 6-6',
    tesoura: 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z|M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6z|M8.1 8.1L20 20M8.1 15.9L20 4',
    cal: 'M3.5 5h17v15.5h-17z|M3.5 10h17M8 3v4M16 3v4',
    pessoa: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z|M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5',
    pino: 'M12 21.5s-7-6.6-7-12a7 7 0 0 1 14 0c0 5.4-7 12-7 12z|M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'
  };

  function lista(v) { return Array.isArray(v) ? v : []; }
  function imagem(src, alt, extra) {
    var img = h('img', Object.assign({ class: 'foto', src: src || '', alt: alt || '', loading: 'lazy', decoding: 'async' }, extra || {}));
    TWO.ui.imgFallback(img);
    return img;
  }
  function rotulo(n, texto) {
    return h('p', { class: 'rotulo', 'data-reveal': '' }, n ? h('span', { class: 'n' }, n) : null, n ? ' — ' : null, texto);
  }
  // Título com uma palavra em itálico caramelo. Aceita "*palavra*" vindo do store;
  // sem marcação, destaca a palavra mais longa (≥ 4 letras, exceto "TWO").
  function titulo(tag, texto, attrs) {
    texto = String(texto || '');
    var no = h(tag, attrs);
    var m = texto.match(/^(.*?)\*([^*]+)\*(.*)$/);
    if (m) { no.append(m[1], h('em', null, m[2]), m[3]); return no; }
    var partes = texto.split(/(\s+)/), alvo = -1, maior = 3;
    partes.forEach(function (p, i) {
      var letras = p.replace(/[^\p{L}]/gu, '');
      if (letras.length > maior && letras.toUpperCase() !== 'TWO') { maior = letras.length; alvo = i; }
    });
    partes.forEach(function (p, i) {
      if (i !== alvo) { no.append(p); return; }
      var w = p.match(/^([\p{L}\p{N}'’-]+)(.*)$/u);
      no.append(h('em', null, w ? w[1] : p), w ? w[2] : '');
    });
    return no;
  }
  function capitalizar(p) { p = String(p || ''); return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); }
  function cidade(endereco) {
    var partes = String(endereco || '').split(',');
    return partes[partes.length - 1].replace(/\(.*\)/, '').trim();
  }
  function local(endereco) { return String(endereco || '').split(',').slice(0, -1).join(',').trim() || endereco || ''; }
  function urlSegura(u) { return /^https:\/\//i.test(String(u || '')) ? u : ''; }
  function instaUrl(handle) { return 'https://instagram.com/' + String(handle || '').replace(/^@/, ''); }
  function whatsVisivel(numero) {
    var d = String(numero || '').replace(/\D/g, '');
    if (d.length > 11 && d.slice(0, 2) === '55') d = d.slice(2);
    return TWO.format.mascaraWhats(d);
  }
  function linkSeta(href, texto, attrs) {
    return h('a', Object.assign({ class: 'link-seta', href: href }, attrs || {}), texto, icone(ICO.seta));
  }

  var C = store.getObj('conteudo') || {};
  var contato = C.contato || {};
  var categorias = store.list('categorias');
  var servicos = store.list('servicos').filter(function (s) { return s.ativo !== false; });
  var WA_TEXTO = 'Olá! Vim pelo site e quero agendar.';

  // ---------- 1. hero ----------
  function hero(sec) {
    var hr = C.hero || {};
    var tit = titulo('h1', hr.titulo, { class: 'hero__titulo', id: 'hero-titulo' });
    // máscara por palavra; as linhas são agrupadas depois (offsetTop) para revelar linha a linha
    Array.prototype.slice.call(tit.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          frag.append(/^\s+$/.test(p) ? p : h('span', { class: 'mascara' }, h('span', null, p)));
        });
        n.replaceWith(frag);
      } else {
        var dentro = h('span');
        n.replaceWith(h('span', { class: 'mascara' }, dentro));
        dentro.appendChild(n);
      }
    });

    var select = h('select', { name: 'servico', 'aria-label': 'Serviço' },
      h('option', { value: '' }, 'Serviço'),
      categorias.map(function (c) {
        var doGrupo = servicos.filter(function (s) { return s.categoria === c.id; });
        if (!doGrupo.length) return null;
        return h('optgroup', { label: c.nome }, doGrupo.map(function (s) { return h('option', { value: s.id }, s.nome); }));
      }));
    var atalhoData = h('a', { class: 'agenda-rapida__campo', href: 'agendar.html' }, icone(ICO.cal), h('span', null, 'Data'), icone(ICO.chev, 'chev'));
    var atalhoProf = h('a', { class: 'agenda-rapida__campo', href: 'agendar.html' }, icone(ICO.pessoa), h('span', null, 'Profissional'), icone(ICO.chev, 'chev'));
    function destino() { return 'agendar.html' + (select.value ? '?servico=' + encodeURIComponent(select.value) : ''); }
    select.addEventListener('change', function () {
      atalhoData.setAttribute('href', destino());
      atalhoProf.setAttribute('href', destino());
    });
    var form = h('form', {
      class: 'agenda-rapida', 'aria-label': 'Agendamento rápido', action: 'agendar.html',
      onsubmit: function (e) { e.preventDefault(); location.href = destino(); }
    },
      h('label', { class: 'agenda-rapida__campo agenda-rapida__campo--select' }, icone(ICO.tesoura), select, icone(ICO.chev, 'chev')),
      atalhoData, atalhoProf,
      h('button', { class: 'btn btn--primario', type: 'submit' }, 'Agendar'));

    var faixa = lista(C.faixa).map(capitalizar).join(' · ');
    var cid = cidade(contato.endereco);
    var fundo = h('img', { class: 'foto', src: hr.imagem || '', alt: '', fetchpriority: 'high' });
    TWO.ui.imgFallback(fundo);
    sec.replaceChildren(
      h('div', { class: 'hero__fundo', 'aria-hidden': 'true' }, fundo),
      h('div', { class: 'container hero__conteudo' },
        h('p', { class: 'rotulo hero__rotulo' }, faixa, faixa && cid ? ' — ' : null, cid),
        tit,
        hr.subtitulo ? h('p', { class: 'hero__sub' }, hr.subtitulo) : null,
        h('div', { class: 'hero__ctas' },
          h('a', { class: 'btn btn--primario', href: 'agendar.html' }, hr.cta || 'Agende seu momento'),
          h('a', { class: 'btn btn--claro', href: '#servicos' }, 'Ver serviços')),
        form),
      h('div', { class: 'hero__role', 'aria-hidden': 'true' }, h('span', null, 'Role'), h('i')));
  }

  // ---------- 2. faixa ----------
  function faixa(sec) {
    var palavras = lista(C.faixa);
    if (!palavras.length) { sec.hidden = true; return; }
    sec.setAttribute('aria-label', palavras.join(' | '));
    var trilho = h('div', { class: 'faixa__trilho', 'aria-hidden': 'true' });
    for (var r = 0; r < 4; r++) {
      palavras.forEach(function (p, i) {
        trilho.append(h('span', { class: i % 2 ? 'cheia' : null }, capitalizar(p)), h('b', null, '|'));
      });
    }
    sec.replaceChildren(trilho);
  }

  // ---------- 3. experiência ----------
  function experiencia(sec) {
    var s = C.sobre || {};
    var fotos = lista(s.imagens);
    // primeira frase vira citação; o resto é o texto corrido
    var texto = String(s.texto || '').trim();
    var corte = texto.search(/[.!?](\s|$)/);
    var frase = corte > -1 && corte < texto.length - 1 ? texto.slice(0, corte + 1) : '';
    var resto = frase ? texto.slice(corte + 1).trim() : texto;
    function quadro(classe, i, alt) {
      if (!fotos[i]) return null;
      return h('div', { class: classe }, imagem(fotos[i], alt, { 'data-parallax': '0.12' }));
    }
    sec.replaceChildren(h('div', { class: 'container' },
      h('div', { class: 'exp__grade' },
        h('div', { class: 'exp__texto' },
          rotulo('01', 'A experiência'),
          titulo('h2', s.titulo, { class: 'titulo-l', id: 'exp-titulo', 'data-reveal': '' }),
          resto ? h('p', { class: 'lede', 'data-reveal': '' }, resto) : null,
          frase ? h('p', { class: 'exp__citacao', 'data-reveal': '' }, frase) : null,
          h('div', { 'data-reveal': '' }, linkSeta('#contato', 'Conheça o salão'))),
        h('div', { class: 'exp__comp' },
          h('div', { class: 'exp__halo', 'aria-hidden': 'true' }),
          quadro('exp__arco', 0, 'O salão TWO'),
          quadro('exp__q1', 1, 'Ambiente do salão'),
          quadro('exp__q2', 2, 'Resultado de cabelo no TWO'),
          h('p', { class: 'exp__legenda' }, local(contato.endereco).split(',')[0]))),
      h('div', { class: 'numeros' }, lista(C.numeros).map(function (n) {
        var v = String(n.valor || '');
        var m = v.match(/^([\d.,]+)(\s+)(.+)$/);
        var forte = m
          ? h('strong', null, h('span', { class: 'numero__v' }, m[1]), h('span', { class: 'numero__esp' }, m[2]), h('sup', null, m[3]))
          : h('strong', null, h('span', { class: 'numero__v' }, v));
        return h('div', { class: 'numero' }, forte, h('span', { class: 'numero__rotulo' }, n.rotulo || ''));
      }))));
  }

  // ---------- 4. serviços por categoria ----------
  function categoriasSec(sec) {
    var grade = h('div', { class: 'cats__grade', 'data-reveal': 'stagger' }, categorias.map(function (c) {
      var doGrupo = servicos.filter(function (s) { return s.categoria === c.id; });
      var precos = doGrupo.map(function (s) { return s.preco; }).filter(function (p) { return p !== null && p !== undefined; });
      var menor = precos.length ? Math.min.apply(null, precos) : null;
      return h('a', { class: 'cat', href: 'servicos.html#' + encodeURIComponent(c.id) },
        h('div', { class: 'cat__img' }, imagem(c.imagem, '')),
        h('h3', null, c.nome),
        h('div', { class: 'cat__meta' },
          h('p', { class: 'cat__preco' }, h('i', null, menor === null ? 'valor' : 'a partir de'), TWO.format.moeda(menor)),
          h('span', { class: 'cat__qtd' }, doGrupo.length + (doGrupo.length === 1 ? ' serviço' : ' serviços')),
          h('span', { class: 'cat__ir', 'aria-hidden': 'true' }, icone(ICO.seta))));
    }));
    sec.replaceChildren(h('div', { class: 'container' },
      h('div', { class: 'cabeca' },
        h('div', null,
          rotulo('02', 'Serviços'),
          h('h2', { class: 'titulo-l', id: 'cats-titulo', 'data-reveal': '' }, 'Cuidado do fio à ', h('em', null, 'ponta dos dedos'), '.')),
        h('p', { class: 'lede', 'data-reveal': '' }, 'O verdadeiro luxo começa com um cabelo saudável. E não para por aí.')),
      grade,
      h('div', { class: 'cats__pe' }, linkSeta('servicos.html', 'Ver todos os serviços'))));
  }

  // ---------- 5. equipe ----------
  function equipe(sec) {
    var pessoas = store.list('equipe');
    if (!pessoas.length) { sec.hidden = true; return; }
    sec.replaceChildren(h('div', { class: 'container' },
      rotulo('03', 'Quem cuida de você'),
      h('h2', { class: 'titulo-l', id: 'equipe-titulo', 'data-reveal': '' }, 'Mãos que conhecem o ', h('em', null, 'seu'), ' fio.'),
      h('div', { class: 'equipe__grade', 'data-reveal': 'stagger' }, pessoas.map(function (p) {
        return h('article', { class: 'pro' },
          h('div', { class: 'pro__moldura' }, h('div', { class: 'pro__img arco' }, imagem(p.foto, p.nome))),
          h('h3', null, p.nome),
          p.especialidade ? h('p', null, p.especialidade) : null,
          p.instagram ? h('a', { href: instaUrl(p.instagram), target: '_blank', rel: 'noopener' }, '@' + String(p.instagram).replace(/^@/, '')) : null);
      }))));
  }

  // ---------- 6. galeria ----------
  var galeriaEstado = { itens: [], atualizar: null };
  function galeria(sec) {
    var fotos = lista(C.galeria);
    if (!fotos.length) { sec.hidden = true; return; }
    var nomes = {};
    categorias.forEach(function (c) { nomes[c.id] = c.nome.split(/\s+&\s+|\s+/)[0]; });
    var presentes = [];
    fotos.forEach(function (f) { if (f.categoria && presentes.indexOf(f.categoria) === -1) presentes.push(f.categoria); });

    var nomeCompleto = {};
    categorias.forEach(function (c) { nomeCompleto[c.id] = c.nome; });
    var itens = fotos.map(function (f) {
      var legenda = String(f.legenda || '').trim();
      var alt = legenda || 'Resultado TWO' + (nomeCompleto[f.categoria] ? ' — ' + nomeCompleto[f.categoria] : '');
      return h('figure', { class: 'gal__item', dataset: { categoria: f.categoria || '' } },
        imagem(f.imagem, alt),
        legenda ? h('figcaption', null, legenda) : null);
    });
    galeriaEstado.itens = itens;
    var contador = h('span', { class: 'gal__contador' });
    var barra = h('i');
    var chips = [{ id: '', nome: 'Todos' }].concat(presentes.map(function (id) { return { id: id, nome: nomes[id] || capitalizar(id) }; }));
    var botoes = chips.map(function (c) {
      return h('button', { class: 'chip', type: 'button', 'aria-pressed': c.id ? 'false' : 'true', onclick: function () { filtrar(c.id); } }, c.nome);
    });

    function arrumar() {
      // forma de cada item visível: desktop alterna 7 formatos; mobile usa linhas de 2 com uma larga a cada 5
      var vis = itens.filter(function (f) { return !f.hidden; });
      var col = 0;
      vis.forEach(function (f, i) {
        f.dataset.forma = String(i % 7);
        // larga a cada 5 só se o resto fechar em pares; a última sozinha também vira larga
        var resto = vis.length - i - 1;
        var larga = col === 0 && ((i % 5 === 2 && resto % 2 === 0) || resto === 0);
        f.classList.toggle('gal__item--larga', larga);
        if (!larga) col = 1 - col;
      });
      progresso(0);
    }
    function progresso(p) {
      var vis = itens.filter(function (f) { return !f.hidden; }).length;
      var atual = Math.min(vis, Math.round(p * (vis - 1)) + 1);
      contador.textContent = (atual < 10 ? '0' : '') + atual + ' / ' + (vis < 10 ? '0' : '') + vis;
      barra.style.transform = 'scaleX(' + Math.max(0.08, p) + ')';
    }
    function filtrar(id) {
      botoes.forEach(function (b, i) { b.setAttribute('aria-pressed', chips[i].id === id ? 'true' : 'false'); });
      itens.forEach(function (f) { f.hidden = !!id && f.dataset.categoria !== id; });
      arrumar();
      trilhoWrap.scrollLeft = 0;
      if (galeriaEstado.atualizar) galeriaEstado.atualizar();
    }
    galeriaEstado.progresso = progresso;

    var trilho = h('div', { class: 'gal__trilho' }, itens);
    var trilhoWrap = h('div', { class: 'gal__palco' }, trilho);
    // sem animação (CDN fora ou movimento reduzido) o trilho do desktop rola na horizontal por conta própria
    trilhoWrap.addEventListener('scroll', function () {
      var max = trilhoWrap.scrollWidth - trilhoWrap.clientWidth;
      progresso(max > 0 ? trilhoWrap.scrollLeft / max : 0);
    }, { passive: true });

    sec.replaceChildren(
      h('div', { class: 'container gal__cabeca' },
        h('div', null,
          rotulo('04', 'Resultados'),
          h('h2', { class: 'titulo-l', id: 'galeria-titulo', 'data-reveal': '' }, 'Direto da cadeira para o ', h('em', null, 'feed'), '.')),
        h('div', { class: 'gal__chips', role: 'group', 'aria-label': 'Filtrar resultados' }, botoes)),
      h('div', { class: 'gal__pino' },
        trilhoWrap,
        h('div', { class: 'container gal__pe', 'aria-hidden': 'true' }, contador, h('div', { class: 'gal__barra' }, barra), h('span', null, 'Role para ver mais'))));
    arrumar();
    galeriaEstado.sec = sec;
    galeriaEstado.trilho = trilho;
    galeriaEstado.palco = trilhoWrap;
    galeriaEstado.pino = sec.querySelector('.gal__pino');
  }

  // ---------- 7. depoimentos ----------
  function depoimentos(sec) {
    var deps = lista(C.depoimentos).filter(function (d) { return d && d.texto; });
    if (!deps.length) { sec.hidden = true; return; }
    var i = 0;
    var texto = h('p'), autor = h('footer');
    var quote = h('blockquote', null, texto, autor);
    var cont = h('span', { class: 'depos__contador' });
    var ant = h('button', { type: 'button', 'aria-label': 'Depoimento anterior', onclick: function () { ir(-1); } }, icone(ICO.voltar));
    var prox = h('button', { type: 'button', 'aria-label': 'Próximo depoimento', onclick: function () { ir(1); } }, icone(ICO.seta));
    function mostrar() {
      var d = deps[i];
      texto.textContent = d.texto;
      autor.textContent = d.autor || d.autora || 'Cliente TWO';
      cont.replaceChildren(String(i + 1), ' ', h('i', null, '/ ' + deps.length));
      ant.setAttribute('aria-disabled', i === 0 ? 'true' : 'false');
      prox.setAttribute('aria-disabled', i === deps.length - 1 ? 'true' : 'false');
    }
    function ir(passo) {
      var novo = i + passo;
      if (novo < 0 || novo >= deps.length) return;
      i = novo;
      if (TWO.anim.ativo) {
        window.gsap.timeline()
          .to(quote, { opacity: 0, x: -16 * passo, duration: 0.25, ease: 'power2.in', onComplete: mostrar })
          .fromTo(quote, { x: 16 * passo }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform' });
      } else mostrar();
    }
    mostrar();
    sec.replaceChildren(h('div', { class: 'container depos__grade' },
      h('div', { class: 'depos__aspas', 'aria-hidden': 'true' }, '“'),
      h('div', { 'data-reveal': '' },
        h('div', { 'aria-live': 'polite' }, quote),
        deps.length > 1 ? h('div', { class: 'depos__ctrl' }, ant, prox, cont) : null)));
  }

  // ---------- 8. dicas ----------
  function dicas(sec) {
    var lst = lista(C.dicas);
    if (!lst.length) { sec.hidden = true; return; }
    sec.replaceChildren(h('div', { class: 'container' },
      h('div', { class: 'cabeca' },
        h('div', null,
          rotulo('05', '#TWOtips'),
          h('h2', { class: 'titulo-l', id: 'dicas-titulo', 'data-reveal': '' }, 'Seu cabelo entre uma ', h('em', null, 'visita'), ' e outra.')),
        contato.instagram ? linkSeta(instaUrl(contato.instagram), 'Mais dicas no Instagram', { target: '_blank', rel: 'noopener' }) : null),
      h('div', { class: 'dicas__grade', 'data-reveal': 'stagger' }, lst.map(function (d, n) {
        return h('article', { class: 'dica' },
          h('span', { class: 'dica__num', 'aria-hidden': 'true' }, (n < 9 ? '0' : '') + (n + 1)),
          h('h3', null, d.titulo || ''),
          d.texto ? h('p', null, d.texto) : null);
      }))));
  }

  // ---------- 9. contato ----------
  function contatoSec(sec) {
    var wa = TWO.format.waLink(WA_TEXTO);
    var mapsBusca = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('TWO Hair Design ' + (contato.endereco || ''));
    function item(k, v) { return v ? h('li', null, h('span', { class: 'k' }, k), h('span', { class: 'v' }, v)) : null; }
    var mapa = urlSegura(contato.mapaUrl);
    sec.replaceChildren(h('div', { class: 'container contato__grade' },
      h('div', null,
        rotulo('06', 'Contato'),
        h('h2', { class: 'titulo-l', id: 'contato-titulo', 'data-reveal': '' }, 'Venha nos ', h('em', null, 'visitar'), '.'),
        h('ul', { class: 'contato__lista' },
          item('Endereço', contato.endereco),
          item('Horário', TWO.site.horarioTexto()),
          item('WhatsApp', contato.whatsapp ? h('a', { href: wa, target: '_blank', rel: 'noopener' }, whatsVisivel(contato.whatsapp)) : null),
          item('Instagram', contato.instagram ? h('a', { href: instaUrl(contato.instagram), target: '_blank', rel: 'noopener' }, '@' + contato.instagram) : null)),
        h('div', { class: 'contato__ctas' },
          h('a', { class: 'btn btn--primario', href: wa, target: '_blank', rel: 'noopener' }, 'Agendar pelo WhatsApp'),
          h('a', { class: 'btn btn--claro', href: mapsBusca, target: '_blank', rel: 'noopener' }, 'Como chegar'))),
      h('div', { class: 'contato__mapa' },
        // aparece enquanto o mapa carrega (ou se ele não vier); o iframe cobre quando pinta
        h('div', { class: 'contato__mapa-espera', 'aria-hidden': 'true' }, icone(ICO.pino), h('span', null, local(contato.endereco) || contato.endereco || '')),
        mapa ? h('iframe', { src: mapa, title: 'Mapa: ' + (contato.endereco || 'TWO Hair Design'), loading: 'lazy', referrerpolicy: 'no-referrer-when-downgrade' }) : null,
        h('div', { class: 'contato__cartao' },
          h('div', null, h('strong', null, 'TWO Hair Design'), h('span', null, local(contato.endereco))),
          h('a', { href: mapsBusca, target: '_blank', rel: 'noopener' }, 'Abrir no mapa')))));
  }

  // ---------- render ----------
  function secao(id, fn) {
    var sec = document.getElementById(id);
    if (!sec) return;
    try { fn(sec); } catch (e) { sec.hidden = true; if (window.console) console.warn('home: seção', id, e); }
  }
  secao('inicio', hero);
  secao('faixa', faixa);
  secao('experiencia', experiencia);
  secao('servicos', categoriasSec);
  secao('equipe', equipe);
  secao('galeria', galeria);
  secao('depoimentos', depoimentos);
  secao('dicas', dicas);
  secao('contato', contatoSec);

  // ---------- animações próprias da home ----------
  function animarHero() {
    var gsap = window.gsap;
    var mascaras = Array.prototype.slice.call(document.querySelectorAll('.hero__titulo .mascara > span'));
    var tl = gsap.timeline({ delay: 0.15 });
    // agrupa por linha visual
    var linhas = [], topo = null;
    mascaras.forEach(function (s) {
      var t = s.parentNode.offsetTop;
      if (topo === null || Math.abs(t - topo) > 4) { linhas.push([]); topo = t; }
      linhas[linhas.length - 1].push(s);
    });
    linhas.forEach(function (l, i) {
      tl.fromTo(l, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'power4.out' }, i * 0.14);
    });
    tl.fromTo('.hero__rotulo, .hero__sub, .hero__ctas, .agenda-rapida', { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, clearProps: 'transform' }, 0.35);
    gsap.to('.hero__fundo img', {
      yPercent: 12, scale: 1.06, ease: 'none',
      scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  function animarFaixa() {
    var trilho = document.querySelector('.faixa__trilho');
    if (!trilho) return;
    window.gsap.fromTo(trilho, { xPercent: 0 }, {
      xPercent: -25, ease: 'none',
      scrollTrigger: { trigger: '#faixa', start: 'top bottom', end: 'bottom top', scrub: 0.6 }
    });
  }

  function animarNumeros() {
    var nf = function (casas, agrupar) {
      return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: agrupar });
    };
    document.querySelectorAll('.numero__v').forEach(function (el) {
      var final = el.textContent;
      if (!/^[\d.,]+$/.test(final)) return;
      var casas = final.indexOf(',') > -1 ? final.split(',')[1].length : 0;
      var alvo = parseFloat(final.replace(/\./g, '').replace(',', '.'));
      if (!isFinite(alvo)) return;
      var fmt = nf(casas, final.indexOf('.') > -1);
      el.setAttribute('data-final', final);
      var obj = { v: 0 };
      el.textContent = fmt.format(0);
      window.gsap.to(obj, {
        v: alvo, duration: 1.8, ease: 'power2.out',
        onUpdate: function () { el.textContent = fmt.format(obj.v); },
        onComplete: function () { el.textContent = final; },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });
  }

  function animarGaleria() {
    var g = galeriaEstado;
    if (!g.sec) return;
    var mm = window.gsap.matchMedia();
    mm.add('(min-width: 1024px)', function () {
      g.sec.classList.add('galeria--pinada');
      function distancia() { return Math.max(0, g.trilho.scrollWidth - g.palco.clientWidth); }
      var tween = window.gsap.to(g.trilho, {
        x: function () { return -distancia(); }, ease: 'none',
        scrollTrigger: {
          trigger: g.pino, pin: g.pino, start: 'top top', end: function () { return '+=' + Math.max(1, distancia()); },
          scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
          // os reveals abaixo (criados antes, no TWO.anim.init) só acertam a posição se o pin calcular primeiro
          refreshPriority: 1,
          onUpdate: function (self) { g.progresso(self.progress); }
        }
      });
      window.ScrollTrigger.sort();
      g.atualizar = function () { window.ScrollTrigger.refresh(); };
      return function () {
        g.sec.classList.remove('galeria--pinada');
        g.atualizar = null;
        tween.kill();
        window.gsap.set(g.trilho, { clearProps: 'transform' });
      };
    });
  }

  function animar() {
    if (!TWO.anim || !TWO.anim.ativo) return;
    try {
      animarFaixa();
      animarNumeros();
      animarGaleria();
      TWO.anim.refresh();
      var pronto = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      var limite = new Promise(function (r) { setTimeout(r, 1200); });
      Promise.race([pronto, limite]).then(function () {
        try { animarHero(); window.ScrollTrigger.refresh(); } catch (e) { mostrarTudo(); }
      });
    } catch (e) { mostrarTudo(); }
  }
  // falha em qualquer animação: tira o estado escondido e deixa o conteúdo à vista
  function mostrarTudo() {
    var raiz = document.documentElement;
    raiz.classList.remove('has-anim');
    galeriaEstado.atualizar = null;
    var gsap = window.gsap;
    if (!gsap) return;
    try {
      // para tudo (triggers, pin, tweens em andamento) e devolve os elementos ao estado do CSS
      if (window.ScrollTrigger) window.ScrollTrigger.getAll().forEach(function (st) { st.kill(); });
      gsap.globalTimeline.getChildren(true, true, false).forEach(function (t) { t.kill(); });
      document.querySelectorAll('.galeria--pinada').forEach(function (s) { s.classList.remove('galeria--pinada'); });
      gsap.set('.hero__titulo .mascara > span, .hero__rotulo, .hero__sub, .hero__ctas, .agenda-rapida, [data-reveal], [data-reveal="stagger"] > *, [data-parallax], .hero__fundo img, .faixa__trilho, .gal__trilho, .depos blockquote', { clearProps: 'all' });
      document.querySelectorAll('.numero__v[data-final]').forEach(function (el) { el.textContent = el.getAttribute('data-final'); });
    } catch (e) { /* o CSS já mostra tudo sem has-anim */ }
  }

  // site-common inicia TWO.anim no DOMContentLoaded (registrado antes deste script)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', animar);
  else animar();
})();
