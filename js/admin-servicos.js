(function () {
  var TWO = window.TWO, h = TWO.ui.el, store = TWO.store, A = TWO.admin;
  var main = document.getElementById('conteudo');
  if (!main) return;

  function futurosDoServico(id) {
    var agora = store.agora();
    var d = agora.getFullYear() + '-' + ('0' + (agora.getMonth() + 1)).slice(-2) + '-' + ('0' + agora.getDate()).slice(-2);
    var chave = d + ' ' + ('0' + agora.getHours()).slice(-2) + ':' + ('0' + agora.getMinutes()).slice(-2);
    return store.list('agendamentos').filter(function (a) {
      return a.status !== 'cancelado' && a.servicoIds.indexOf(id) !== -1 && (a.data + ' ' + a.hora) >= chave;
    }).length;
  }

  // ---------- modal com formulário ----------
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
    var primeiro = form.querySelector('input, select, textarea');
    if (primeiro) primeiro.focus();
    return fechar;
  }

  function campo(rotulo, controle, ajuda) {
    var id = controle.id;
    return h('div', { class: 'campo' }, h('label', { for: id }, rotulo), controle, ajuda ? h('p', { class: 'campo__ajuda' }, ajuda) : null);
  }

  function formulario(servico) {
    var s = servico || { nome: '', categoria: '', descricao: '', duracaoMin: 60, preco: '', ativo: true };
    var sob = s.preco === null;
    var form = h('form', { id: 'form-servico', class: 'form-cadastro', novalidate: true });
    var preco = h('input', { id: 'f-preco', name: 'preco', type: 'text', inputmode: 'decimal', value: sob || s.preco === '' ? '' : String(s.preco).replace('.', ','), disabled: sob ? true : null });
    var sobChk = h('input', { id: 'f-sob', name: 'sobConsulta', type: 'checkbox', checked: sob ? true : null });
    sobChk.addEventListener('change', function () { preco.disabled = sobChk.checked; if (sobChk.checked) preco.value = ''; });
    var cats = h('select', { id: 'f-cat', name: 'categoria' }, store.list('categorias').map(function (c) {
      return h('option', { value: c.id, selected: c.id === s.categoria ? true : null }, c.nome);
    }));
    form.append(
      campo('Nome', h('input', { id: 'f-nome', name: 'nome', type: 'text', value: s.nome, autocomplete: 'off' })),
      campo('Categoria', cats),
      campo('Descrição', h('textarea', { id: 'f-desc', name: 'descricao', rows: 3 }, s.descricao || '')),
      h('div', { class: 'form-par' },
        campo('Duração (min)', h('input', { id: 'f-dur', name: 'duracaoMin', type: 'number', min: 15, step: 15, value: s.duracaoMin }), 'Múltiplos de 15.'),
        campo('Preço (R$)', preco)),
      h('label', { class: 'marca' }, sobChk, 'Sob consulta'),
      h('label', { class: 'marca' }, h('input', { name: 'ativo', type: 'checkbox', checked: s.ativo !== false ? true : null }), 'Ativo no site'),
      h('div', { class: 'modal__acoes' },
        h('button', { class: 'btn btn--contorno', type: 'button', 'data-fechar': true }, 'Cancelar'),
        h('button', { class: 'btn btn--primario', type: 'submit' }, 'Salvar')));
    return form;
  }

  function validar(d) {
    var erros = {};
    if (!String(d.nome || '').trim()) erros.nome = 'Informe o nome.';
    var dur = Number(d.duracaoMin);
    if (!(dur >= 15) || dur % 15 !== 0 || Math.floor(dur) !== dur) erros.duracaoMin = 'Use múltiplos de 15 minutos.';
    if (!d.sobConsulta) {
      var p = Number(String(d.preco).replace(/\./g, '').replace(',', '.'));
      if (String(d.preco).indexOf(',') === -1 && /^\d+\.\d{1,2}$/.test(String(d.preco).trim())) p = Number(d.preco);
      if (!(p > 0)) erros.preco = 'Informe um preço maior que zero.';
    }
    return erros;
  }

  function precoDe(d) {
    if (d.sobConsulta) return null;
    var t = String(d.preco).trim();
    return /^\d+\.\d{1,2}$/.test(t) ? Number(t) : Number(t.replace(/\./g, '').replace(',', '.'));
  }

  function editar(servico) {
    var form = formulario(servico);
    var fechar = abrirModal(servico ? 'Editar serviço' : 'Novo serviço', form);
    form.querySelector('[data-fechar]').addEventListener('click', fechar);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = A.formParaObjeto(form);
      if (A.mostrarErros(form, validar(d))) return;
      var dados = {
        nome: d.nome.trim(), categoria: d.categoria, descricao: d.descricao.trim(),
        duracaoMin: Number(d.duracaoMin), preco: precoDe(d), ativo: !!d.ativo
      };
      if (servico) store.update('servicos', servico.id, dados);
      else store.create('servicos', Object.assign({ imagem: '' }, dados));
      fechar();
      desenhar();
      A.toast(servico ? 'Serviço atualizado — já está no site.' : 'Serviço criado — já está no site.');
    });
  }

  function alternar(s) {
    store.update('servicos', s.id, { ativo: !s.ativo });
    desenhar();
    A.toast(s.ativo ? s.nome + ' saiu do site.' : s.nome + ' voltou ao site.');
  }

  function excluir(s) {
    var n = futurosDoServico(s.id);
    var msg = n > 0
      ? 'Há ' + n + (n === 1 ? ' agendamento futuro' : ' agendamentos futuros') + ' com este serviço. Excluir mesmo assim?'
      : 'Excluir "' + s.nome + '"? Essa ação não pode ser desfeita.';
    A.confirmar(msg, { titulo: 'Excluir serviço', botao: 'Excluir' }).then(function (ok) {
      if (!ok) return;
      store.remove('servicos', s.id);
      desenhar();
      A.toast('Serviço excluído.');
    });
  }

  function linha(s) {
    var chave = h('button', {
      type: 'button', class: 'chave', role: 'switch', 'aria-checked': String(s.ativo !== false),
      'aria-label': 'Ativo: ' + s.nome, onClick: function () { alternar(s); }
    }, h('span'));
    return h('tr', { 'data-id': s.id, class: s.ativo === false ? 'inativo' : null },
      h('td', null, h('strong', { class: 'nome' }, s.nome)),
      h('td', null, TWO.format.duracao(s.duracaoMin)),
      h('td', null, TWO.format.moeda(s.preco)),
      h('td', null, chave),
      h('td', { class: 'acoes' },
        h('button', { type: 'button', class: 'btn btn--contorno btn--mini', 'aria-label': 'Editar ' + s.nome, onClick: function () { editar(s); } }, 'Editar'),
        h('button', { type: 'button', class: 'btn btn--contorno btn--mini', 'aria-label': 'Excluir ' + s.nome, onClick: function () { excluir(s); } }, 'Excluir')));
  }

  function bloco(titulo, itens) {
    return h('section', { class: 'grupo' },
      h('h2', { class: 'admin-bloco__titulo' }, titulo),
      h('div', { class: 'tabela-rolagem' }, h('table', { class: 'tabela' },
        h('thead', null, h('tr', null, h('th', null, 'Serviço'), h('th', null, 'Duração'), h('th', null, 'Preço'), h('th', null, 'Ativo'), h('th', null, h('span', { class: 'sr-only' }, 'Ações')))),
        h('tbody', null, itens.map(linha)))));
  }

  function desenhar() {
    var servicos = store.list('servicos'), cats = store.list('categorias');
    var conhecidas = cats.map(function (c) { return c.id; });
    var blocos = cats.map(function (c) {
      var itens = servicos.filter(function (s) { return s.categoria === c.id; });
      return itens.length ? bloco(c.nome, itens) : null;
    });
    var orfaos = servicos.filter(function (s) { return conhecidas.indexOf(s.categoria) === -1; });
    if (orfaos.length) blocos.push(bloco('Sem categoria', orfaos));
    main.replaceChildren(
      h('header', { class: 'admin-topo' },
        h('div', null, h('h1', null, 'Serviços'),
          h('p', { class: 'admin-topo__sub' }, servicos.length + ' serviços. O que estiver ativo aparece no site e na agenda.')),
        h('div', { class: 'admin-topo__acoes' },
          h('button', { class: 'btn btn--primario', type: 'button', onClick: function () { editar(null); } }, 'Novo serviço'))),
      servicos.length ? h('div', { class: 'grupos' }, blocos) : h('p', { class: 'vazio' }, h('strong', null, 'Nenhum serviço ainda.'), ' Crie o primeiro em "Novo serviço".'));
  }

  desenhar();
})();
