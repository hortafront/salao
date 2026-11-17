(function () {
  var TWO = window.TWO, h = TWO.ui.el, store = TWO.store, A = TWO.admin;
  var main = document.getElementById('conteudo');
  if (!main) return;

  var ABAS = [
    { id: 'hero', nome: 'Hero', ancora: 'index.html' },
    { id: 'faixa', nome: 'Faixa', ancora: 'index.html' },
    { id: 'sobre', nome: 'Sobre', ancora: 'index.html#experiencia' },
    { id: 'numeros', nome: 'Números', ancora: 'index.html#experiencia' },
    { id: 'galeria', nome: 'Galeria', ancora: 'index.html#galeria' },
    { id: 'depoimentos', nome: 'Depoimentos', ancora: 'index.html#depoimentos' },
    { id: 'dicas', nome: 'Dicas', ancora: 'index.html#dicas' },
    { id: 'contato', nome: 'Contato', ancora: 'index.html#contato' }
  ];
  var NOMES = { hero: 'Hero', faixa: 'Faixa', sobre: 'Sobre', numeros: 'Números', galeria: 'Galeria', depoimentos: 'Depoimentos', dicas: 'Dicas', contato: 'Contato' };
  var URL_OK = /^https?:\/\/\S+$/i;
  var AJUDA_ITALICO = 'Para destacar uma palavra em itálico, escreva entre asteriscos: *experiência*. Sem asteriscos, o site destaca a palavra mais longa.';
  var ICO = {
    cima: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    baixo: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    mais: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
  };
  var uid = 0;

  function conteudo() { return store.getObj('conteudo'); }
  function salvarSecao(sec, valor) {
    var c = conteudo();
    c[sec] = valor;
    store.setObj('conteudo', c);
  }
  function icone(svg) { var s = h('span', { class: 'ico-bt' }); s.innerHTML = svg; return s; }

  // ---------- campos ----------
  function campo(rotulo, controle, ajuda) {
    if (!controle.id) controle.id = 'c-' + (++uid);
    return h('div', { class: 'campo' }, h('label', { for: controle.id }, rotulo), controle, ajuda ? h('p', { class: 'campo__ajuda' }, ajuda) : null, h('p', { class: 'campo__erro' }));
  }
  function texto(name, valor, extra) { return h('input', Object.assign({ name: name, type: 'text', value: valor == null ? '' : valor, autocomplete: 'off' }, extra || {})); }
  function area(name, valor, linhas) { return h('textarea', { name: name, rows: linhas || 3 }, valor == null ? '' : valor); }
  function urlCampo(rotulo, name, valor) {
    var img = h('img', { alt: '', src: valor || null });
    TWO.ui.imgFallback(img);
    var inp = h('input', { name: name, type: 'text', inputmode: 'url', value: valor || '', placeholder: 'https://' });
    inp.addEventListener('input', function () {
      var v = inp.value.trim();
      img.classList.remove('img--quebrada');
      if (URL_OK.test(v)) img.src = v; else img.removeAttribute('src');
    });
    var c = campo(rotulo, inp);
    c.insertBefore(h('div', { class: 'url' }, img, inp), c.querySelector('.campo__erro'));
    return c;
  }

  function marcar(input, msg) {
    var bloco = input.closest('.campo');
    input.setAttribute('aria-invalid', 'true');
    var e = bloco && bloco.querySelector('.campo__erro');
    if (e) e.textContent = msg;
  }
  function limpar(form) {
    form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
    form.querySelectorAll('.campo__erro').forEach(function (x) { x.textContent = ''; });
  }
  // Valida os campos marcados com data-req / data-url; devolve o primeiro inválido.
  function validarCampos(form) {
    limpar(form);
    var primeiro = null, n = 0;
    form.querySelectorAll('[data-req], [data-url]').forEach(function (inp) {
      var v = inp.value.trim(), msg = '';
      if (!v) msg = inp.hasAttribute('data-url') ? 'Informe o endereço da imagem.' : 'Preencha este campo.';
      else if (inp.hasAttribute('data-url') && !URL_OK.test(v)) msg = 'Use um endereço que comece com http:// ou https://.';
      if (msg) { marcar(inp, msg); n++; if (!primeiro) primeiro = inp; }
    });
    if (primeiro) primeiro.focus();
    return n;
  }
  function req(el) { el.querySelector('input, textarea').setAttribute('data-req', ''); return el; }
  function reqUrl(el) { el.querySelector('input').setAttribute('data-url', ''); return el; }

  // ---------- esqueleto de cada painel ----------
  function painel(sec, form, lateral) {
    var barra = h('div', { class: 'barra-acoes' },
      h('button', { class: 'btn btn--primario', type: 'submit' }, 'Salvar ' + NOMES[sec].toLowerCase()),
      h('button', { class: 'btn-link', type: 'button', onClick: function () { mostrar(sec, true); } }, 'Descartar'),
      h('a', { class: 'link-ext', href: '../' + ABAS.filter(function (a) { return a.id === sec; })[0].ancora, target: '_blank', rel: 'noopener' }, 'Ver no site ↗'));
    form.appendChild(barra);
    form.setAttribute('data-secao', sec);
    form.setAttribute('novalidate', '');
    form.classList.add('campos');
    return h('div', { class: lateral ? 'editor' : 'editor editor--uma', 'data-painel': sec }, form, lateral || null);
  }

  function aoSalvar(form, sec, coletar) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (validarCampos(form)) return;
      var erros = coletar.validar ? coletar.validar(form) : 0;
      if (erros) return;
      salvarSecao(sec, coletar.ler(form));
      base = retrato();
      A.toast(NOMES[sec] + ' atualizado — já está no site.');
    });
  }

  // ---------- Hero ----------
  function painelHero() {
    var d = conteudo().hero || {};
    var form = h('form');
    var t = req(campo('Título', area('titulo', d.titulo, 2), AJUDA_ITALICO));
    var s = req(campo('Subtítulo', area('subtitulo', d.subtitulo, 3)));
    var b = req(campo('Texto do botão', texto('cta', d.cta), 'O botão sempre leva para a página de agendamento.'));
    var u = reqUrl(urlCampo('URL da imagem', 'imagem', d.imagem));
    form.append(t, s, b, u);

    var pTit = h('h3'), pSub = h('p'), pCta = h('span', { class: 'b' }), mini = h('div', { class: 'mini' });
    var moldura = h('div', { class: 'moldura' });
    function atualizar() {
      var v = function (n) { return form.querySelector('[name="' + n + '"]').value; };
      // mesma regra do site: "*palavra*" vira itálico
      var m = v('titulo').match(/^(.*?)\*([^*]+)\*(.*)$/);
      if (m) pTit.replaceChildren(m[1], h('em', null, m[2]), m[3]); else pTit.textContent = v('titulo');
      pSub.textContent = v('subtitulo'); pCta.textContent = v('cta');
      var im = v('imagem').trim();
      mini.style.backgroundImage = URL_OK.test(im) ? 'url("' + im.replace(/"/g, '%22') + '")' : 'none';
    }
    form.addEventListener('input', atualizar);
    mini.append(
      h('div', { class: 'mini-head' },
        h('div', { class: 'mini-logo' }, h('b', null, 'TWO'), h('small', null, 'HAIR DESIGN')),
        h('div', { class: 'mini-links' }, h('span', null, 'Serviços'), h('span', null, 'Equipe'), h('span', null, 'Galeria'), h('span', null, 'Contato')),
        h('span', { class: 'mini-cta' }, 'Agendar')),
      h('span', { class: 'mini-arco', 'aria-hidden': 'true' }),
      h('div', { class: 'mini-body' }, h('p', { class: 'eyebrow' }, 'Hair · Color · Design'), pTit, pSub, pCta));
    moldura.append(h('div', { class: 'chrome' }, h('i'), h('i'), h('i'), h('span', null, 'twohairdesign.com.br')), mini);
    var pc = h('button', { type: 'button', 'aria-pressed': 'true' }, 'Computador');
    var cel = h('button', { type: 'button', 'aria-pressed': 'false' }, 'Celular');
    function modo(m) {
      pc.setAttribute('aria-pressed', String(!m)); cel.setAttribute('aria-pressed', String(m));
      moldura.classList.toggle('moldura--cel', m);
    }
    pc.addEventListener('click', function () { modo(false); });
    cel.addEventListener('click', function () { modo(true); });
    var previa = h('div', { class: 'previa previa-hero' },
      h('div', { class: 'previa-h' }, h('p', null, h('i'), 'Prévia ao vivo'), h('div', { class: 'seg', role: 'group', 'aria-label': 'Tamanho da prévia' }, pc, cel)),
      moldura,
      h('p', { class: 'previa-nota' }, 'A prévia muda enquanto você digita. Nada vai para o site antes de salvar.'));
    atualizar();
    aoSalvar(form, 'hero', { ler: function (f) {
      var o = Object.assign({}, conteudo().hero);
      ['titulo', 'subtitulo', 'cta', 'imagem'].forEach(function (n) { o[n] = f.querySelector('[name="' + n + '"]').value.trim(); });
      return o;
    } });
    return painel('hero', form, previa);
  }

  // ---------- Faixa ----------
  function painelFaixa() {
    var f = conteudo().faixa || [];
    var form = h('form');
    for (var i = 0; i < 3; i++) form.appendChild(req(campo('Palavra ' + (i + 1), texto('faixa' + i, f[i]))));
    aoSalvar(form, 'faixa', { ler: function (fm) {
      return [0, 1, 2].map(function (i) { return fm.querySelector('[name="faixa' + i + '"]').value.trim(); });
    } });
    return painel('faixa', form);
  }

  // ---------- Sobre ----------
  function painelSobre() {
    var d = conteudo().sobre || {};
    var form = h('form');
    form.append(req(campo('Título', texto('titulo', d.titulo), AJUDA_ITALICO)), req(campo('Texto', area('texto', d.texto, 6))));
    for (var i = 0; i < 3; i++) form.appendChild(reqUrl(urlCampo('Foto ' + (i + 1) + ' (URL)', 'imagem' + i, (d.imagens || [])[i])));
    aoSalvar(form, 'sobre', { ler: function (fm) {
      var o = Object.assign({}, conteudo().sobre);
      o.titulo = fm.querySelector('[name=titulo]').value.trim();
      o.texto = fm.querySelector('[name=texto]').value.trim();
      o.imagens = [0, 1, 2].map(function (i) { return fm.querySelector('[name="imagem' + i + '"]').value.trim(); });
      return o;
    } });
    return painel('sobre', form);
  }

  // ---------- Números ----------
  function painelNumeros() {
    var n = conteudo().numeros || [];
    var form = h('form');
    for (var i = 0; i < 3; i++) {
      var it = n[i] || {};
      form.appendChild(h('div', { class: 'form-par' },
        req(campo('Número ' + (i + 1), texto('valor' + i, it.valor))),
        req(campo('Rótulo ' + (i + 1), texto('rotulo' + i, it.rotulo)))));
    }
    aoSalvar(form, 'numeros', { ler: function (fm) {
      var atual = conteudo().numeros || [];
      return [0, 1, 2].map(function (i) {
        return Object.assign({}, atual[i], { valor: fm.querySelector('[name="valor' + i + '"]').value.trim(), rotulo: fm.querySelector('[name="rotulo' + i + '"]').value.trim() });
      });
    } });
    return painel('numeros', form);
  }

  // ---------- listas (galeria, depoimentos, dicas) ----------
  // estado: itens (objetos originais, preservam campos extras) + DOM; cada mutação lê o DOM antes.
  function lista(sec, opcoes) {
    var itens = (conteudo()[sec] || []).map(function (x) { return Object.assign({}, x); });
    var form = h('form');
    var cont = h('div', { class: opcoes.classe });
    var add = h('button', { type: 'button', class: opcoes.classeAdd || 'add-linha', onClick: function () { sincronizar(); itens.push(opcoes.novo()); desenhar(); var ult = cont.querySelector('.lista-item:last-child [name]'); if (ult) ult.focus(); } },
      icone(ICO.mais), opcoes.rotuloAdd);

    function sincronizar() {
      var linhas = cont.querySelectorAll('.lista-item');
      itens = Array.prototype.map.call(linhas, function (li, i) {
        var o = Object.assign({}, itens[i]);
        li.querySelectorAll('[name]').forEach(function (inp) { o[inp.name] = inp.value.trim(); });
        return o;
      });
    }
    function mover(i, d) {
      sincronizar();
      var j = i + d;
      if (j < 0 || j >= itens.length) return;
      var t = itens[i]; itens[i] = itens[j]; itens[j] = t;
      desenhar();
    }
    function remover(i) { sincronizar(); itens.splice(i, 1); desenhar(); }

    function ctrl(i) {
      var rot = opcoes.rotuloItem;
      function bt(label, svg, fn, desab, cls) {
        return h('button', { type: 'button', class: cls || null, 'aria-label': label + ' ' + rot + ' ' + (i + 1), disabled: desab ? true : null, onClick: fn }, icone(svg));
      }
      return h('div', { class: 'ctrl' },
        bt('Mover para cima', ICO.cima, function () { mover(i, -1); }, i === 0),
        bt('Mover para baixo', ICO.baixo, function () { mover(i, 1); }, i === itens.length - 1),
        bt('Remover', ICO.x, function () { remover(i); }, false, 'x'));
    }
    function desenhar() {
      var linhas = itens.map(function (it, i) {
        var li = opcoes.linha(it, i, ctrl(i));
        li.classList.add('lista-item');
        return li;
      });
      cont.replaceChildren.apply(cont, linhas.concat(opcoes.adicionarNaGrade ? [h('div', { class: 'item-add' }, add)] : []));
      cabecalho.textContent = opcoes.contagem(itens.length);
      if (!itens.length) cont.prepend(h('p', { class: 'vazio' }, h('strong', null, opcoes.vazio)));
    }
    var cabecalho = h('p', { class: 'lista-resumo' });
    form.append(cabecalho, cont);
    if (!opcoes.adicionarNaGrade) form.appendChild(add);
    desenhar();
    aoSalvar(form, sec, {
      validar: function () { sincronizar(); return 0; },
      ler: function () {
        return itens.map(function (it) { return Object.assign({}, it); });
      }
    });
    var p = painel(sec, form);
    p.classList.add('editor--lista');
    return p;
  }

  function painelGaleria() {
    var cats = store.list('categorias');
    return lista('galeria', {
      classe: 'grade-fotos', rotuloItem: 'foto', rotuloAdd: '+ Adicionar foto', adicionarNaGrade: true, classeAdd: 'add',
      vazio: 'Nenhuma foto ainda.',
      contagem: function (n) { return n + (n === 1 ? ' foto' : ' fotos') + '. A ordem aqui é a ordem no site.'; },
      novo: function () { return { imagem: '', categoria: cats[0] ? cats[0].id : '', legenda: '' }; },
      linha: function (it, i, ctrl) {
        var img = h('img', { alt: it.legenda || 'Foto ' + (i + 1), src: it.imagem || null });
        TWO.ui.imgFallback(img);
        var url = h('input', { name: 'imagem', type: 'text', inputmode: 'url', value: it.imagem, placeholder: 'https://', 'aria-label': 'URL da foto ' + (i + 1), 'data-url': '' });
        url.addEventListener('input', function () { var v = url.value.trim(); img.classList.remove('img--quebrada'); if (URL_OK.test(v)) img.src = v; else img.removeAttribute('src'); });
        var ids = cats.map(function (c) { return c.id; });
        var sel = h('select', { name: 'categoria', 'aria-label': 'Categoria da foto ' + (i + 1) },
          (ids.indexOf(it.categoria) === -1 && it.categoria ? [{ id: it.categoria, nome: it.categoria }] : []).concat(cats).map(function (c) {
            return h('option', { value: c.id, selected: c.id === it.categoria ? true : null }, c.nome);
          }));
        return h('div', { class: 'foto' },
          h('div', { class: 'img' }, img, h('span', { class: 'pos' }, String(i + 1))),
          h('div', { class: 'foto__campos campo' }, url, sel, h('p', { class: 'campo__erro' })),
          h('div', { class: 'meta' }, ctrl));
      }
    });
  }

  function painelDepoimentos() {
    return lista('depoimentos', {
      classe: 'linhas', rotuloItem: 'depoimento', rotuloAdd: '+ Adicionar depoimento', vazio: 'Nenhum depoimento ainda.',
      contagem: function (n) { return n + (n === 1 ? ' depoimento' : ' depoimentos') + '.'; },
      novo: function () { return { texto: '', autor: '' }; },
      linha: function (it, i, ctrl) {
        return h('div', { class: 'linha-item' },
          h('div', { class: 'linha-item__campos' },
            req(campo('Depoimento ' + (i + 1), area('texto', it.texto, 3))),
            req(campo('Autoria', texto('autor', it.autor)))),
          ctrl);
      }
    });
  }

  function painelDicas() {
    return lista('dicas', {
      classe: 'linhas', rotuloItem: 'dica', rotuloAdd: '+ Adicionar dica', vazio: 'Nenhuma dica ainda.',
      contagem: function (n) { return n + (n === 1 ? ' dica' : ' dicas') + '.'; },
      novo: function () { return { titulo: '', texto: '' }; },
      linha: function (it, i, ctrl) {
        return h('div', { class: 'linha-item' },
          h('div', { class: 'linha-item__campos' },
            req(campo('Título da dica ' + (i + 1), texto('titulo', it.titulo))),
            req(campo('Texto', area('texto', it.texto, 3)))),
          ctrl);
      }
    });
  }

  // ---------- Contato ----------
  function painelContato() {
    var d = conteudo().contato || {};
    var form = h('form');
    var zap = campo('WhatsApp', texto('whatsapp', d.whatsapp, { inputmode: 'numeric' }), 'Só dígitos, com DDI e DDD. Ex.: 5585981822504.');
    var insta = campo('Instagram', texto('instagram', d.instagram), 'Sem o @.');
    var mapa = campo('URL do mapa', texto('mapaUrl', d.mapaUrl, { inputmode: 'url', placeholder: 'https://' }), 'Link de incorporação do Google Maps, começando com https://. Em branco, fica só o cartão com o endereço.');
    form.append(req(campo('Endereço', texto('endereco', d.endereco))), zap, insta, mapa);
    aoSalvar(form, 'contato', {
      validar: function (f) {
        var erros = 0;
        var w = f.querySelector('[name=whatsapp]');
        if (!/^\d{12,13}$/.test(w.value.trim())) {
          marcar(w, 'Use só dígitos, com 12 ou 13 dígitos (ex.: 5585981822504).');
          w.focus();
          erros++;
        }
        var m = f.querySelector('[name=mapaUrl]');
        // o site só incorpora mapas em https (ver urlSegura em home.js)
        if (m.value.trim() && !/^https:\/\/\S+$/i.test(m.value.trim())) {
          marcar(m, 'Use um endereço que comece com https://.');
          if (!erros) m.focus();
          erros++;
        }
        return erros;
      },
      ler: function (f) {
        var o = Object.assign({}, conteudo().contato);
        ['endereco', 'whatsapp', 'mapaUrl'].forEach(function (n) { o[n] = f.querySelector('[name="' + n + '"]').value.trim(); });
        o.instagram = f.querySelector('[name=instagram]').value.trim().replace(/^@+/, '');
        return o;
      }
    });
    return painel('contato', form);
  }

  var CONSTRUTORES = {
    hero: painelHero, faixa: painelFaixa, sobre: painelSobre, numeros: painelNumeros,
    galeria: painelGaleria, depoimentos: painelDepoimentos, dicas: painelDicas, contato: painelContato
  };

  // ---------- abas ----------
  var abas = h('div', { class: 'abas', role: 'tablist', 'aria-label': 'Seções do site' });
  var area_ = h('div', { class: 'area-painel' });
  var verSite = h('a', { class: 'link-ext', href: '../index.html', target: '_blank', rel: 'noopener' }, 'Ver no site ↗');
  var atual = null, base = '';

  // Retrato dos campos do painel aberto: diferente do retrato inicial = há edição não salva.
  function retrato() {
    return Array.prototype.map.call(area_.querySelectorAll('input, textarea, select'), function (c) {
      return c.type === 'checkbox' || c.type === 'radio' ? String(c.checked) : c.value;
    }).join('\u0001');
  }
  // Troca de aba pedida pela pessoa: pergunta antes de descartar edições não salvas.
  function trocar(id, depois) {
    if (id === atual) { if (depois) depois(); return; }
    if (atual && retrato() !== base) {
      A.confirmar('Você tem alterações não salvas em ' + NOMES[atual] + '. Descartar?', { titulo: 'Descartar alterações?', botao: 'Descartar', cancelar: 'Voltar' }).then(function (ok) {
        if (ok) { mostrar(id); if (depois) depois(); }
      });
      return;
    }
    mostrar(id);
    if (depois) depois();
  }

  function mostrar(id, forcar, inicial) {
    if (id === atual && !forcar) return;
    atual = id;
    ABAS.forEach(function (a) {
      var b = abas.querySelector('[data-aba="' + a.id + '"]');
      b.setAttribute('aria-selected', String(a.id === id));
      b.tabIndex = a.id === id ? 0 : -1;
    });
    var corpo = CONSTRUTORES[id]();
    corpo.setAttribute('role', 'tabpanel');
    corpo.setAttribute('aria-label', 'Editar ' + NOMES[id]);
    area_.replaceChildren(corpo);
    base = retrato();
    verSite.href = '../' + ABAS.filter(function (a) { return a.id === id; })[0].ancora;
    if (!inicial) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// restrito */ } }
  }

  ABAS.forEach(function (a, i) {
    abas.appendChild(h('button', {
      type: 'button', role: 'tab', 'data-aba': a.id, 'aria-selected': 'false',
      onClick: function () { trocar(a.id); },
      onKeydown: function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (j === null) return;
        e.preventDefault();
        var alvo = ABAS[(j + ABAS.length) % ABAS.length].id;
        trocar(alvo, function () { abas.querySelector('[data-aba="' + alvo + '"]').focus(); });
      }
    }, a.nome));
  });

  main.replaceChildren(
    h('header', { class: 'admin-topo' },
      h('div', null, h('h1', null, 'Conteúdo do site'),
        h('p', { class: 'admin-topo__sub' }, 'Textos e fotos que os clientes veem no site. Ao salvar, a mudança entra no ar na hora.')),
      verSite),
    abas, area_);
  var inicial = location.hash.replace('#', '');
  mostrar(CONSTRUTORES[inicial] ? inicial : 'hero', false, true);
})();
