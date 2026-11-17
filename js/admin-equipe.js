(function () {
  var TWO = window.TWO, h = TWO.ui.el, store = TWO.store, A = TWO.admin;
  var main = document.getElementById('conteudo');
  if (!main) return;
  var URL_OK = /^https?:\/\/\S+$/i;

  function futurosDa(id) {
    var a = store.agora();
    var chave = a.getFullYear() + '-' + ('0' + (a.getMonth() + 1)).slice(-2) + '-' + ('0' + a.getDate()).slice(-2) +
      ' ' + ('0' + a.getHours()).slice(-2) + ':' + ('0' + a.getMinutes()).slice(-2);
    return store.list('agendamentos').filter(function (x) {
      return x.status !== 'cancelado' && x.profissionalId === id && (x.data + ' ' + x.hora) >= chave;
    }).length;
  }

  function abrirModal(titulo, form) {
    var antes = document.activeElement;
    var caixa = h('div', { class: 'modal__caixa modal__caixa--form', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
      h('h2', { class: 'modal__titulo' }, titulo), form);
    var modal = h('div', { class: 'modal' }, caixa);
    function fechar() {
      document.removeEventListener('keydown', teclas, true);
      modal.remove();
      if (antes && antes.focus) antes.focus();
    }
    function teclas(e) { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } }
    modal.addEventListener('mousedown', function (e) { if (e.target === modal) fechar(); });
    document.addEventListener('keydown', teclas, true);
    document.body.appendChild(modal);
    var primeiro = form.querySelector('input');
    if (primeiro) primeiro.focus();
    return fechar;
  }

  function campo(rotulo, controle, ajuda) {
    return h('div', { class: 'campo' }, h('label', { for: controle.id }, rotulo), controle, ajuda ? h('p', { class: 'campo__ajuda' }, ajuda) : null);
  }

  function nomeCategoria(id) {
    var c = store.list('categorias').filter(function (x) { return x.id === id; })[0];
    return c ? c.nome : id;
  }

  function formulario(p) {
    var e = p || { nome: '', especialidade: '', foto: '', instagram: '', categorias: [] };
    var foto = h('input', { id: 'f-foto', name: 'foto', type: 'url', value: e.foto, placeholder: 'https://' });
    var previa = h('img', { class: 'previa-foto', alt: 'Pré-visualização da foto', src: e.foto || null });
    function atualizar() {
      previa.classList.remove('img--quebrada');
      // só pré-visualiza endereços http(s); o resto é recusado ao salvar
      var v = foto.value.trim();
      if (URL_OK.test(v)) { previa.src = v; previa.hidden = false; } else { previa.removeAttribute('src'); previa.hidden = true; }
    }
    foto.addEventListener('input', atualizar);
    TWO.ui.imgFallback(previa);
    previa.hidden = !e.foto;
    var form = h('form', { id: 'form-equipe', class: 'form-cadastro', novalidate: true });
    form.append(
      campo('Nome', h('input', { id: 'f-nome', name: 'nome', type: 'text', value: e.nome, autocomplete: 'off' })),
      campo('Especialidade', h('input', { id: 'f-esp', name: 'especialidade', type: 'text', value: e.especialidade })),
      h('div', { class: 'campo' }, h('label', { for: 'f-foto' }, 'Foto (URL)'), h('div', { class: 'url-previa' }, previa, foto)),
      campo('Instagram', h('input', { id: 'f-insta', name: 'instagram', type: 'text', value: String(e.instagram || '').replace(/^@/, '') }), 'Sem o @.'),
      h('fieldset', { class: 'campo grupo-cat' }, h('legend', { class: 'campo__rotulo' }, 'Categorias que atende'),
        store.list('categorias').map(function (c) {
          return h('label', { class: 'marca' },
            h('input', { type: 'checkbox', name: 'categorias', value: c.id, checked: (e.categorias || []).indexOf(c.id) !== -1 ? true : null }), c.nome);
        }),
        h('p', { class: 'campo__erro' })),
      h('div', { class: 'modal__acoes' },
        h('button', { class: 'btn btn--contorno', type: 'button', 'data-fechar': true }, 'Cancelar'),
        h('button', { class: 'btn btn--primario', type: 'submit' }, 'Salvar')));
    return form;
  }

  function editar(p) {
    var form = formulario(p);
    var fechar = abrirModal(p ? 'Editar profissional' : 'Nova pessoa', form);
    form.querySelector('[data-fechar]').addEventListener('click', fechar);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      // lê as categorias explicitamente: um único marcado não pode virar boolean
      var cats = Array.prototype.map.call(form.querySelectorAll('[name="categorias"]:checked'), function (c) { return c.value; });
      var d = A.formParaObjeto(form);
      var erros = {};
      if (!String(d.nome || '').trim()) erros.nome = 'Informe o nome.';
      if (!cats.length) erros.categorias = 'Escolha ao menos uma categoria.';
      var url = String(d.foto || '').trim();
      if (url && !URL_OK.test(url)) erros.foto = 'Use um endereço que comece com http:// ou https://.';
      if (A.mostrarErros(form, erros)) return;
      var dados = {
        nome: d.nome.trim(), especialidade: String(d.especialidade || '').trim(),
        foto: String(d.foto || '').trim(), instagram: String(d.instagram || '').trim().replace(/^@+/, ''), categorias: cats
      };
      if (p) store.update('equipe', p.id, dados); else store.create('equipe', dados);
      fechar();
      desenhar();
      A.toast(p ? 'Equipe atualizada — já está no site.' : 'Pessoa adicionada — já está no site.');
    });
  }

  function excluir(p) {
    var n = futurosDa(p.id);
    var msg = n > 0
      ? 'Há ' + n + (n === 1 ? ' agendamento futuro' : ' agendamentos futuros') + ' com esta profissional. Excluir mesmo assim?'
      : 'Excluir ' + p.nome + ' da equipe? Essa ação não pode ser desfeita.';
    A.confirmar(msg, { titulo: 'Excluir profissional', botao: 'Excluir' }).then(function (ok) {
      if (!ok) return;
      store.remove('equipe', p.id);
      desenhar();
      A.toast('Profissional excluída.');
    });
  }

  function card(p) {
    var img = h('img', { src: p.foto || null, alt: p.nome, loading: 'lazy' });
    TWO.ui.imgFallback(img);
    return h('article', { class: 'eq-card', 'data-id': p.id },
      h('div', { class: 'eq-card__foto' }, img),
      h('div', { class: 'eq-card__corpo' },
        h('h2', { class: 'eq-card__nome' }, p.nome),
        h('p', { class: 'eq-card__esp' }, p.especialidade),
        h('p', { class: 'eq-card__insta' }, p.instagram ? '@' + String(p.instagram).replace(/^@/, '') : 'Sem Instagram'),
        h('ul', { class: 'eq-card__cats' }, (p.categorias || []).map(function (c) { return h('li', { class: 'chip' }, nomeCategoria(c)); })),
        h('div', { class: 'eq-card__acoes' },
          h('button', { type: 'button', class: 'btn btn--contorno btn--mini', onClick: function () { editar(p); } }, 'Editar'),
          h('button', { type: 'button', class: 'btn btn--contorno btn--mini', onClick: function () { excluir(p); } }, 'Excluir'))));
  }

  function desenhar() {
    var equipe = store.list('equipe');
    main.replaceChildren(
      h('header', { class: 'admin-topo' },
        h('div', null, h('h1', null, 'Equipe'),
          h('p', { class: 'admin-topo__sub' }, 'Quem atende no salão. As categorias definem quem aparece em cada serviço na agenda.')),
        h('div', { class: 'admin-topo__acoes' },
          h('button', { class: 'btn btn--primario', type: 'button', onClick: function () { editar(null); } }, 'Nova pessoa'))),
      equipe.length ? h('div', { class: 'eq-grade' }, equipe.map(card))
        : h('p', { class: 'vazio' }, h('strong', null, 'Ninguém na equipe ainda.'), ' Adicione a primeira pessoa em "Nova pessoa".'));
  }

  desenhar();
})();
