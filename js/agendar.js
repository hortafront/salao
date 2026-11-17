// Fluxo de agendamento em 6 passos. Todo o estado mora no objeto `estado`; o DOM é derivado dele.
(function () {
  window.TWO = window.TWO || {};
  var store = window.TWO.store, fmt = window.TWO.format, ui = window.TWO.ui, h = ui.el;

  var PASSOS = ['Serviços', 'Profissional', 'Data', 'Horário', 'Seus dados', 'Confirmação'];
  var CONFIRMADO = 7; // tela final (depois do passo 6)
  var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  var DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var DIAS_PLURAL = ['domingos', 'segundas', 'terças', 'quartas', 'quintas', 'sextas', 'sábados'];
  var MESES_A_FRENTE = 2;

  var estado = {
    passo: 1,
    servicoIds: [],
    profissionalId: null,   // null = sem preferência
    data: null,             // 'YYYY-MM-DD'
    hora: null,             // 'HH:MM'
    mes: null,              // { a, m } mês exibido no calendário (m = 0..11)
    cliente: { nome: '', email: '', cpf: '', whatsapp: '' },
    erros: {},
    aviso: null,
    enviando: false,
    agendamento: null
  };

  // ---------- utilidades ----------
  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }
  function min(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function hhmm(m) { return dois(Math.floor(m / 60)) + ':' + dois(m % 60); }
  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function horaCurta(t) { var p = t.split(':'); return Number(p[0]) + 'h' + (p[1] !== '00' ? p[1] : ''); }
  function hoje() { return ymd(store.agora()); }
  function dow(data) { return new Date(data + 'T12:00:00').getDay(); }
  function juntar(lista) {
    if (lista.length < 2) return lista.join('');
    return lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1];
  }
  function primeiroNome(nome) { return String(nome || '').trim().split(/\s+/)[0]; }

  var NS = 'http://www.w3.org/2000/svg';
  function icone(d, classe) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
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
  var ICO = {
    voltar: 'M20 12H4M10 6l-6 6 6 6',
    seguir: 'M4 12h16M14 6l6 6-6 6',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    ant: 'M15 5l-7 7 7 7',
    prox: 'M9 5l7 7-7 7',
    agenda: 'M3.5 5h17v15.5h-17z|M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5',
    whats: 'M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z|M9 8.6c.2-.5.5-.6.8-.6h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.2-.1.4 0 .5.6 1 1.4 1.8 2.4 2.3.2.1.4.1.5 0l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .4-.2.7-.6.9-.6.3-1.5.4-2.5 0-1.9-.7-3.5-2.3-4.3-4.1-.4-1-.4-2.1-.1-2.7z',
    estrela: 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4'
  };
  function foto(src, alt) {
    var img = h('img', { src: src, alt: alt || '', loading: 'lazy', decoding: 'async' });
    ui.imgFallback(img);
    return img;
  }

  // ---------- dados derivados ----------
  function servicosAtivos() { return store.list('servicos').filter(function (s) { return s.ativo !== false; }); }
  function selecionados() {
    var todos = store.list('servicos');
    return estado.servicoIds.map(function (id) { return todos.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean);
  }
  function totais() {
    var servs = selecionados();
    var t = { duracao: 0, valor: 0, consulta: 0, n: servs.length };
    servs.forEach(function (s) {
      t.duracao += s.duracaoMin;
      if (s.preco === null || s.preco === undefined) t.consulta++; else t.valor += s.preco;
    });
    return t;
  }
  // { principal: 'R$ 180,00', extra: '+ sob consulta' | '' }
  function valorTotal() {
    var t = totais();
    if (t.n && t.consulta === t.n) return { principal: 'Sob consulta', extra: '' };
    return { principal: fmt.moeda(t.valor), extra: t.consulta ? '+ sob consulta' : '' };
  }
  function habilitados() { return estado.servicoIds.length ? store.profissionaisHabilitados(estado.servicoIds) : []; }
  function profissional() { return estado.profissionalId ? store.get('equipe', estado.profissionalId) : null; }
  function nomesServicos() { return selecionados().map(function (s) { return s.nome; }); }

  function podeAvancar() {
    switch (estado.passo) {
      case 1: return estado.servicoIds.length > 0;
      case 2: {
        var hab = habilitados();
        return hab.length > 0 && (estado.profissionalId === null || hab.some(function (p) { return p.id === estado.profissionalId; }));
      }
      case 3: return !!estado.data;
      case 4: return !!estado.hora;
      case 6: return !estado.enviando;
      default: return true;
    }
  }

  // ---------- navegação ----------
  var refs = {};
  function irPara(n, aviso) {
    estado.passo = n;
    estado.aviso = aviso || null;
    render();
    var titulo = document.getElementById(n === CONFIRMADO ? 'ag-titulo-confirmado' : 'ag-titulo-passo');
    if (titulo) {
      titulo.focus({ preventScroll: true });
      var topo = document.querySelector(n === CONFIRMADO ? '.ag-abertura' : '.ag-corpo');
      if (topo && topo.getBoundingClientRect().top < 0) {
        if (window.TWO.anim && window.TWO.anim.ativo) window.TWO.anim.rolarPara(topo);
        else topo.scrollIntoView();
      }
    }
  }

  function avancar() {
    if (!podeAvancar()) return;
    if (estado.passo === 5) {
      estado.erros = validar();
      if (Object.keys(estado.erros).length) { mostrarErros(); return; }
    }
    if (estado.passo === 6) { confirmar(); return; }
    irPara(estado.passo + 1);
  }
  function voltar() { if (estado.passo > 1) irPara(estado.passo - 1); }

  // ---------- validação (passo 5) ----------
  function validar() {
    var erros = {};
    var letras = (estado.cliente.nome.match(/\p{L}/gu) || []).length;
    if (!estado.cliente.nome.trim()) erros.nome = 'Escreva seu nome para a gente te receber.';
    else if (letras < 2) erros.nome = 'O nome precisa de pelo menos 2 letras.';
    if (!estado.cliente.email.trim()) erros.email = 'Informe seu e-mail.';
    else if (!fmt.emailValido(estado.cliente.email)) erros.email = 'Confira o e-mail: algo como nome@exemplo.com.';
    var cpf = estado.cliente.cpf.replace(/\D/g, '');
    if (!cpf) erros.cpf = 'Informe seu CPF.';
    else if (cpf.length !== 11) erros.cpf = 'O CPF tem 11 dígitos.';
    else if (!fmt.cpfValido(cpf)) erros.cpf = 'Esse CPF não é válido. Confira os números.';
    var dig = estado.cliente.whatsapp.replace(/\D/g, '');
    if (!dig) erros.whatsapp = 'Informe seu WhatsApp com DDD.';
    else if (dig.length !== 11) erros.whatsapp = 'Confira o número: são 11 dígitos com o DDD.';
    return erros;
  }
  function mostrarErros() {
    var primeiro = null;
    ['nome', 'email', 'cpf', 'whatsapp'].forEach(function (campo) {
      var input = document.getElementById('ag-' + campo);
      var erro = document.getElementById('ag-erro-' + campo);
      if (!input || !erro) return;
      var msg = estado.erros[campo] || '';
      erro.textContent = msg;
      if (msg) { input.setAttribute('aria-invalid', 'true'); if (!primeiro) primeiro = input; }
      else input.removeAttribute('aria-invalid');
    });
    if (primeiro) primeiro.focus();
  }

  // ---------- confirmação ----------
  function confirmar() {
    if (estado.enviando) return;
    estado.enviando = true;
    atualizar();
    var r = store.criarAgendamento({
      servicoIds: estado.servicoIds.slice(),
      profissionalId: estado.profissionalId,
      data: estado.data,
      hora: estado.hora,
      cliente: {
        nome: estado.cliente.nome.trim(),
        email: estado.cliente.email.trim(),
        cpf: estado.cliente.cpf.replace(/\D/g, ''),
        whatsapp: estado.cliente.whatsapp.replace(/\D/g, '')
      }
    });
    estado.enviando = false;
    if (r.ok) {
      estado.agendamento = r.agendamento;
      irPara(CONFIRMADO);
      return;
    }
    if (r.erro === 'horario_indisponivel') {
      estado.hora = null;
      irPara(4, 'Esse horário acabou de ser reservado. Escolha outro, por favor.');
    } else if (r.erro === 'sem_profissional') {
      irPara(2);
    } else {
      irPara(5, 'Confira seus dados antes de confirmar.');
    }
  }

  // ======================================================================
  // RENDER
  // ======================================================================
  function render() {
    renderAbertura();
    var corpo = document.querySelector('[data-ag-corpo]');
    var barra = document.querySelector('[data-ag-barra]');
    if (estado.passo === CONFIRMADO) {
      corpo.replaceChildren(telaConfirmado());
      barra.hidden = true;
      return;
    }
    barra.hidden = false;
    refs.lateral = h('aside', { class: 'ag-lateral', 'aria-label': 'Resumo do agendamento' });
    refs.acoes = acoes();
    corpo.replaceChildren(h('section', { class: 'ag-corpo' },
      h('div', { class: 'container ag-corpo__grade' },
        h('div', { class: 'ag-principal' },
          resumoEscolhas(),
          estado.aviso ? h('p', { class: 'ag-aviso', role: 'alert' }, estado.aviso) : null,
          conteudoPasso(),
          refs.acoes),
        refs.lateral)));
    atualizar();
  }

  // Partes que mudam a cada seleção, sem redesenhar o passo (mantém o foco do usuário).
  function atualizar() {
    if (estado.passo === CONFIRMADO) return;
    if (refs.lateral) refs.lateral.replaceChildren.apply(refs.lateral, lateral());
    var barra = document.querySelector('[data-ag-barra]');
    barra.replaceChildren.apply(barra, barraMobile());
    var pode = podeAvancar();
    document.querySelectorAll('[data-ag-avancar]').forEach(function (b) { b.disabled = !pode; });
  }

  // ---------- abertura: título + progresso ----------
  function renderAbertura() {
    var fim = estado.passo === CONFIRMADO;
    var antigo = document.querySelector('[data-ag-titulo-pagina]');
    var tag = fim ? 'p' : 'h1';
    if (antigo.tagName.toLowerCase() !== tag) {
      var novo = h(tag, { class: 'ag-titulo-pagina', 'data-ag-titulo-pagina': '' }, 'Agende seu ', h('em', null, 'momento'), '.');
      antigo.replaceWith(novo);
    }
    var ol = document.querySelector('[data-ag-progresso]');
    ol.classList.toggle('ag-progresso--fim', fim);
    ol.replaceChildren.apply(ol, PASSOS.map(function (nome, i) {
      var n = i + 1;
      var feito = fim || n < estado.passo;
      var atual = fim ? n === 6 : n === estado.passo;
      return h('li', { class: (feito ? 'feito' : '') + (atual ? ' atual' : ''), 'aria-current': atual ? 'step' : null },
        h('span', { class: 'ag-marco' }, feito ? icone(ICO.check) : String(n)),
        h('span', { class: 'rotulo' }, nome),
        feito && !atual ? h('span', { class: 'sr-only' }, ' (concluído)') : null);
    }));
    var n = fim ? 6 : estado.passo;
    document.querySelector('[data-ag-passo-n]').textContent = 'Passo ' + n + ' de 6';
    document.querySelector('[data-ag-passo-nome]').textContent = PASSOS[n - 1];
  }

  function titulo(partes, sub) {
    return [
      h('h2', { class: 'ag-titulo-passo', id: 'ag-titulo-passo', tabindex: '-1' }, partes),
      sub ? h('p', { class: 'ag-sub' }, sub) : null
    ];
  }

  // ---------- faixa "o que você já escolheu" (passos 2–5) ----------
  function resumoEscolhas() {
    var p = estado.passo;
    if (p < 2 || p > 5) return null;
    function escolha(rotulo, valor, passo) {
      return h('div', { class: 'ag-escolha' },
        h('span', { class: 'rotulo' }, rotulo),
        h('span', { class: 'ag-escolha__valor' }, valor),
        h('button', { type: 'button', class: 'ag-alterar', 'aria-label': 'Alterar ' + rotulo.toLowerCase(), onClick: function () { irPara(passo); } }, 'alterar'));
    }
    var prof = profissional();
    return h('div', { class: 'ag-escolhas' },
      escolha('Serviços', nomesServicos().join(' + '), 1),
      p >= 3 ? escolha('Profissional', prof ? prof.nome : 'Sem preferência', 2) : null,
      p === 4 ? escolha('Data', fmt.dataLonga(estado.data), 3) : null,
      p === 5 ? escolha('Data e horário', fmt.dataLonga(estado.data) + ' · ' + estado.hora, 3) : null);
  }

  function conteudoPasso() {
    return [null, passoServicos, passoProfissional, passoData, passoHorario, passoDados, passoRevisao][estado.passo]();
  }

  // ---------- passo 1: serviços ----------
  function passoServicos() {
    var ativos = servicosAtivos();
    var grupos = store.list('categorias').map(function (c) {
      return { cat: c, servicos: ativos.filter(function (s) { return s.categoria === c.id; }) };
    }).filter(function (g) { return g.servicos.length; });

    function aoMudar() {
      var marcados = Array.prototype.map.call(document.querySelectorAll('input[name="servico"]:checked'), function (i) { return i.value; });
      estado.servicoIds = marcados;
      // o que dependia dos serviços deixa de valer
      var hab = habilitados();
      if (estado.profissionalId && !hab.some(function (p) { return p.id === estado.profissionalId; })) estado.profissionalId = null;
      estado.hora = null;
      atualizar();
    }

    return h('div', { class: 'ag-passo' },
      titulo(['Quais serviços você ', h('em', null, 'quer'), ' hoje?'], 'Escolha um ou mais. A gente soma o tempo e o valor para você.'),
      grupos.length ? grupos.map(function (g) {
        return h('fieldset', { class: 'ag-grupo' },
          h('legend', { class: 'ag-grupo__cab' },
            h('span', { class: 'ag-grupo__nome' }, g.cat.nome),
            h('span', { class: 'rotulo' }, g.servicos.length + (g.servicos.length === 1 ? ' serviço' : ' serviços'))),
          h('div', { class: 'ag-servicos' }, g.servicos.map(function (s) {
            return h('label', { class: 'ag-serv' },
              h('input', { type: 'checkbox', name: 'servico', value: s.id, checked: estado.servicoIds.indexOf(s.id) !== -1, onChange: aoMudar }),
              h('span', { class: 'ag-serv__marca', 'aria-hidden': 'true' }, icone(ICO.check)),
              h('span', { class: 'ag-serv__nome' }, s.nome),
              h('span', { class: 'ag-serv__pontos', 'aria-hidden': 'true' }),
              h('span', { class: 'ag-serv__dur' }, fmt.duracao(s.duracaoMin)),
              h('span', { class: 'ag-serv__preco' + (s.preco === null ? ' ag-serv__preco--consulta' : '') }, fmt.moeda(s.preco)));
          })));
      }) : h('div', { class: 'vazio' }, h('strong', null, 'Nenhum serviço disponível agora.'), h('p', null, 'Fale com a gente pelo WhatsApp.')));
  }

  // ---------- passo 2: profissional ----------
  function passoProfissional() {
    var hab = habilitados();
    var cab = titulo(['Quem vai cuidar de ', h('em', null, 'você'), '?'], 'Mostramos só quem faz todos os serviços que você escolheu.');
    if (!hab.length) {
      return h('div', { class: 'ag-passo' }, cab,
        h('div', { class: 'vazio ag-vazio', role: 'status' },
          h('strong', null, 'Esses serviços são feitos por profissionais diferentes.'),
          h('p', null, 'Agende esses serviços separadamente.'),
          h('button', { type: 'button', class: 'btn btn--contorno', onClick: function () { irPara(1); } }, 'Alterar serviços')));
    }
    function aoMudar(e) {
      estado.profissionalId = e.target.value || null;
      estado.hora = null;
      atualizar();
    }
    function opcao(valor, midia, nome, detalhe) {
      return h('label', { class: 'ag-prof' },
        h('input', { type: 'radio', name: 'profissional', value: valor, checked: (estado.profissionalId || '') === valor, onChange: aoMudar }),
        midia,
        h('span', { class: 'ag-prof__texto' }, h('strong', null, nome), h('small', null, detalhe)),
        h('span', { class: 'ag-prof__radio', 'aria-hidden': 'true' }));
    }
    return h('div', { class: 'ag-passo' }, cab,
      h('fieldset', { class: 'ag-profs' },
        h('legend', { class: 'sr-only' }, 'Profissional'),
        opcao('', h('span', { class: 'ag-arco-mini ag-arco-mini--livre', 'aria-hidden': 'true' }, icone(ICO.estrela)), 'Sem preferência', 'Quem estiver livre no horário que você escolher'),
        hab.map(function (p) {
          return opcao(p.id, h('span', { class: 'ag-arco-mini' }, foto(p.foto, '')), p.nome, p.especialidade);
        })));
  }

  // ---------- passo 3: data ----------
  function diaFechado(data) {
    var hr = store.getObj('horarios');
    return hr.diasSemana.indexOf(dow(data)) === -1 || hr.bloqueios.indexOf(data) !== -1;
  }
  function limitesMes() {
    var a = store.agora();
    var max = new Date(a.getFullYear(), a.getMonth() + MESES_A_FRENTE, 1);
    return { min: { a: a.getFullYear(), m: a.getMonth() }, max: { a: max.getFullYear(), m: max.getMonth() } };
  }
  function chaveMes(x) { return x.a * 12 + x.m; }

  function passoData() {
    if (!estado.mes) {
      var base = estado.data ? new Date(estado.data + 'T12:00:00') : store.agora();
      estado.mes = { a: base.getFullYear(), m: base.getMonth() };
    }
    var area = h('div', { class: 'ag-data' });
    function desenhar(focarData) {
      area.replaceChildren(escolhidaInfo(), calendario());
      if (focarData) {
        var b = area.querySelector('.ag-dia[data-data="' + focarData + '"]');
        if (b) b.focus();
      }
    }
    function escolhidaInfo() {
      var hr = store.getObj('horarios');
      var fechados = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return hr.diasSemana.indexOf(d) === -1; });
      var info = (fechados.length ? maiuscula(juntar(fechados.map(function (d) { return DIAS_PLURAL[d]; }))) + ' o salão descansa. ' : '') +
        'Atendemos ' + window.TWO.site.horarioTexto().replace(' · ', ', ').toLowerCase() + '.';
      var tit;
      if (estado.data) {
        var longa = maiuscula(fmt.dataLonga(estado.data));
        var i = longa.lastIndexOf(' ');
        tit = [longa.slice(0, i + 1), h('em', null, longa.slice(i + 1))];
      } else tit = ['Escolha um ', h('em', null, 'dia'), ' no calendário'];
      return h('div', { class: 'ag-data__escolhida', 'aria-live': 'polite' },
        h('span', { class: 'rotulo' }, estado.data ? 'Data escolhida' : 'Nenhuma data ainda'),
        h('p', { class: 'ag-data__titulo' }, tit),
        h('p', { class: 'ag-data__info' }, info));
    }
    function calendario() {
      var lim = limitesMes();
      var mes = estado.mes;
      var primeiro = new Date(mes.a, mes.m, 1);
      var diasNoMes = new Date(mes.a, mes.m + 1, 0).getDate();
      var hj = hoje();
      var celulas = [];
      for (var v = 0; v < primeiro.getDay(); v++) celulas.push(h('span', { class: 'ag-dia ag-dia--vazio', 'aria-hidden': 'true' }));
      for (var d = 1; d <= diasNoMes; d++) {
        var data = mes.a + '-' + dois(mes.m + 1) + '-' + dois(d);
        var passado = data < hj, fechado = diaFechado(data), sel = data === estado.data;
        var rotulo = maiuscula(fmt.dataLonga(data)) + (data === hj ? ', hoje' : '') + (fechado ? ', fechado' : passado ? ', indisponível' : '');
        celulas.push(h('button', {
          type: 'button', class: 'ag-dia' + (passado ? ' passado' : '') + (fechado ? ' fechado' : '') + (data === hj ? ' hoje' : '') + (sel ? ' sel' : ''),
          'data-data': data, disabled: passado || fechado, 'aria-pressed': sel ? 'true' : 'false', 'aria-label': rotulo,
          onClick: (function (dt) { return function () { estado.data = dt; estado.hora = null; desenhar(dt); atualizar(); }; })(data)
        }, String(d)));
      }
      function navegar(delta) {
        var alvo = new Date(mes.a, mes.m + delta, 1);
        estado.mes = { a: alvo.getFullYear(), m: alvo.getMonth() };
        desenhar();
        var botao = area.querySelector(delta < 0 ? '[data-ag-mes="ant"]' : '[data-ag-mes="prox"]');
        if (botao && !botao.disabled) botao.focus();
        else { var outro = area.querySelector('[data-ag-mes]:not([disabled])'); if (outro) outro.focus(); }
      }
      return h('div', { class: 'ag-cal', role: 'group', 'aria-label': 'Calendário de ' + MESES[mes.m].toLowerCase() + ' de ' + mes.a },
        h('div', { class: 'ag-cal__cab' },
          h('strong', { 'aria-live': 'polite' }, MESES[mes.m] + ' ', h('em', null, String(mes.a))),
          h('div', { class: 'ag-cal__nav' },
            h('button', { type: 'button', 'data-ag-mes': 'ant', 'aria-label': 'Mês anterior', disabled: chaveMes(mes) <= chaveMes(lim.min), onClick: function () { navegar(-1); } }, icone(ICO.ant)),
            h('button', { type: 'button', 'data-ag-mes': 'prox', 'aria-label': 'Próximo mês', disabled: chaveMes(mes) >= chaveMes(lim.max), onClick: function () { navegar(1); } }, icone(ICO.prox)))),
        h('div', { class: 'ag-cal__grade' },
          ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (l) { return h('span', { class: 'ag-cal__dow', 'aria-hidden': 'true' }, l); }),
          celulas),
        h('div', { class: 'ag-cal__rodape' }, h('span', { class: 'ag-cal__hoje' }, 'hoje'), h('span', null, 'Riscado: salão fechado')));
    }
    desenhar();
    return h('div', { class: 'ag-passo' },
      titulo(['Qual ', h('em', null, 'dia'), ' combina com você?'], null),
      area);
  }

  // ---------- passo 4: horário ----------
  function passoHorario() {
    var hr = store.getObj('horarios');
    var t = totais();
    var prof = profissional();
    var livres = store.horariosLivres(estado.data, estado.servicoIds, estado.profissionalId);
    var livresSet = {};
    livres.forEach(function (l) { livresSet[l.hora] = true; });

    var quem = prof ? primeiroNome(prof.nome) + ' tem' : 'alguém da equipe tem';
    var qtd = t.n === 1 ? 'do seu serviço' : 'dos seus ' + t.n + ' serviços';
    var sub = h('p', { class: 'ag-sub' }, 'Mostramos os horários em que ' + quem + ' ', h('strong', null, fmt.duracao(t.duracao) + ' livres'), ' seguidas, o tempo ' + qtd + '.');
    var cab = [h('h2', { class: 'ag-titulo-passo', id: 'ag-titulo-passo', tabindex: '-1' }, 'Qual horário fica ', h('em', null, 'melhor'), ' para você?'), sub];

    if (!livres.length) {
      return h('div', { class: 'ag-passo' }, cab,
        h('div', { class: 'vazio ag-vazio', role: 'status' },
          h('strong', null, 'Sem horários disponíveis neste dia'),
          h('p', null, 'A agenda de ' + fmt.dataLonga(estado.data) + ' já está cheia para esse tempo de atendimento. Tente outro dia.'),
          h('button', { type: 'button', class: 'btn btn--contorno', onClick: function () { irPara(3); } }, 'Escolher outra data')));
    }

    // grade completa do dia (livres e ocupados), a partir de agora quando o dia é hoje
    var agora = store.agora();
    var minAgora = estado.data === hoje() ? agora.getHours() * 60 + agora.getMinutes() : -1;
    var inicios = [];
    for (var ini = min(hr.abre); ini + t.duracao <= min(hr.fecha); ini += hr.intervaloMin) {
      if (ini > minAgora) inicios.push(hhmm(ini));
    }
    var TURNOS = [
      { nome: 'Manhã', de: 0, ate: 12 * 60 },
      { nome: 'Tarde', de: 12 * 60, ate: 18 * 60 },
      { nome: 'Noite', de: 18 * 60, ate: 24 * 60 }
    ];
    var botoes = [];
    function escolher(hora, botao) {
      estado.hora = hora;
      estado.aviso = null;
      botoes.forEach(function (b) {
        var sel = b === botao;
        b.classList.toggle('sel', sel);
        b.setAttribute('aria-pressed', sel ? 'true' : 'false');
      });
      var aviso = document.querySelector('.ag-aviso');
      if (aviso) aviso.remove();
      atualizar();
    }
    var turnos = TURNOS.map(function (tr) {
      var doTurno = inicios.filter(function (x) { return min(x) >= tr.de && min(x) < tr.ate; });
      if (!doTurno.length) return null;
      var n = doTurno.filter(function (x) { return livresSet[x]; }).length;
      return h('div', { class: 'ag-turno', role: 'group', 'aria-labelledby': 'ag-turno-' + tr.nome },
        h('div', { class: 'ag-turno__cab' },
          h('h3', { id: 'ag-turno-' + tr.nome }, tr.nome),
          h('span', { class: 'rotulo' }, n + (n === 1 ? ' livre' : ' livres'))),
        h('div', { class: 'ag-slots' }, doTurno.map(function (x) {
          var livre = !!livresSet[x], sel = livre && x === estado.hora;
          var b = h('button', {
            type: 'button', class: 'ag-slot' + (livre ? '' : ' off') + (sel ? ' sel' : ''),
            disabled: !livre, 'aria-pressed': livre ? (sel ? 'true' : 'false') : null,
            'aria-label': livre ? null : x + ', ocupado'
          }, x);
          if (livre) { b.addEventListener('click', function () { escolher(x, b); }); botoes.push(b); }
          return b;
        })));
    }).filter(Boolean);
    var ultimo = inicios[inicios.length - 1];
    return h('div', { class: 'ag-passo' }, cab, turnos,
      ultimo ? h('p', { class: 'ag-nota' }, 'O salão fecha às ' + horaCurta(hr.fecha) + ', então ' + ultimo + ' é o último início ' + (t.n === 1 ? 'para o seu serviço.' : 'para os seus serviços.')) : null,
      h('div', { class: 'ag-legenda', 'aria-hidden': 'true' },
        h('span', null, h('i'), 'Livre'), h('span', null, h('i', { class: 's' }), 'Seu horário'), h('span', null, h('i', { class: 'o' }), 'Ocupado')));
  }

  // ---------- passo 5: dados ----------
  function passoDados() {
    function campo(id, rotulo, attrs, ajuda) {
      var input = h('input', Object.assign({ id: 'ag-' + id, name: id, 'aria-describedby': (ajuda ? 'ag-ajuda-' + id + ' ' : '') + 'ag-erro-' + id }, attrs));
      return h('div', { class: 'campo' },
        h('label', { for: 'ag-' + id }, rotulo),
        input,
        ajuda ? h('span', { class: 'campo__ajuda', id: 'ag-ajuda-' + id }, ajuda) : null,
        h('span', { class: 'campo__erro', id: 'ag-erro-' + id, 'aria-live': 'polite' }, estado.erros[id] || ''));
    }
    var form = h('form', { class: 'ag-form', novalidate: true, onSubmit: function (e) { e.preventDefault(); avancar(); } },
      campo('nome', 'Nome', { type: 'text', autocomplete: 'name', value: estado.cliente.nome, required: true }),
      campo('email', 'E-mail', { type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'nome@exemplo.com', value: estado.cliente.email, required: true }),
      campo('cpf', 'CPF', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '000.000.000-00', value: estado.cliente.cpf, required: true }),
      campo('whatsapp', 'WhatsApp', { type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national', placeholder: '(85) 99999-9999', value: estado.cliente.whatsapp, required: true },
        'Com DDD. É por lá que o salão confirma o seu horário.'),
      h('button', { type: 'submit', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true' }, 'Enviar'));
    var nome = form.querySelector('#ag-nome'), whats = form.querySelector('#ag-whatsapp');
    var email = form.querySelector('#ag-email'), cpf = form.querySelector('#ag-cpf');
    nome.addEventListener('input', function () {
      estado.cliente.nome = nome.value;
      if (estado.erros.nome && !validar().nome) { delete estado.erros.nome; limparErro('nome'); }
    });
    email.addEventListener('input', function () {
      estado.cliente.email = email.value;
      if (estado.erros.email && !validar().email) { delete estado.erros.email; limparErro('email'); }
    });
    cpf.addEventListener('input', function () {
      var mascarado = fmt.mascaraCPF(cpf.value);
      if (cpf.value !== mascarado) cpf.value = mascarado;
      estado.cliente.cpf = mascarado;
      if (estado.erros.cpf && !validar().cpf) { delete estado.erros.cpf; limparErro('cpf'); }
    });
    whats.addEventListener('input', function () {
      var mascarado = fmt.mascaraWhats(whats.value);
      if (whats.value !== mascarado) whats.value = mascarado;
      estado.cliente.whatsapp = mascarado;
      if (estado.erros.whatsapp && !validar().whatsapp) { delete estado.erros.whatsapp; limparErro('whatsapp'); }
    });
    if (estado.erros.nome) nome.setAttribute('aria-invalid', 'true');
    if (estado.erros.email) email.setAttribute('aria-invalid', 'true');
    if (estado.erros.cpf) cpf.setAttribute('aria-invalid', 'true');
    if (estado.erros.whatsapp) whats.setAttribute('aria-invalid', 'true');
    return h('div', { class: 'ag-passo' },
      titulo(['Como podemos te ', h('em', null, 'chamar'), '?'], 'Usamos seus dados só para este agendamento.'),
      form);
  }
  function limparErro(campo) {
    var e = document.getElementById('ag-erro-' + campo);
    var i = document.getElementById('ag-' + campo);
    if (e) e.textContent = '';
    if (i) i.removeAttribute('aria-invalid');
  }

  // ---------- passo 6: revisão ----------
  function passoRevisao() {
    var prof = profissional();
    var t = totais(), v = valorTotal();
    function linha(rotulo, conteudo, passo) {
      return h('div', { class: 'ag-revisao__linha' },
        h('dt', null, rotulo),
        h('dd', null, conteudo),
        h('dd', { class: 'ag-revisao__alterar' }, h('button', { type: 'button', class: 'ag-alterar', 'aria-label': 'Alterar ' + rotulo.toLowerCase(), onClick: function () { irPara(passo); } }, 'alterar')));
    }
    var fim = hhmm(min(estado.hora) + t.duracao);
    return h('div', { class: 'ag-passo' },
      titulo(['Confira e ', h('em', null, 'confirme'), '.'], 'Revise os detalhes antes de enviar. Se quiser mudar algo, toque em alterar.'),
      h('dl', { class: 'ag-revisao' },
        linha('Serviços', selecionados().map(function (s) {
          return h('span', { class: 'ag-revisao__serv' }, s.nome, h('span', null, fmt.moeda(s.preco)));
        }), 1),
        linha('Profissional', [prof ? prof.nome : 'Sem preferência', h('small', null, prof ? prof.especialidade : 'O salão escolhe quem estiver livre')], 2),
        linha('Data e horário', [maiuscula(fmt.dataLonga(estado.data)), h('small', null, estado.hora + ' às ' + fim + ' · ' + fmt.duracao(t.duracao))], 3),
        linha('Seus dados', [estado.cliente.nome.trim(),
          h('small', null, estado.cliente.email.trim()),
          h('small', null, 'CPF ' + estado.cliente.cpf),
          h('small', null, estado.cliente.whatsapp)], 5)),
      h('div', { class: 'ag-revisao__total' }, h('span', null, 'Total, pago no salão'), h('b', null, v.principal, v.extra ? h('small', null, v.extra) : null)));
  }

  // ---------- botões Voltar / Continuar ----------
  function rotuloAvancar() { return estado.passo === 6 ? (estado.enviando ? 'Enviando…' : 'Confirmar agendamento') : 'Continuar'; }
  function botaoAvancar(classe) {
    return h('button', { type: 'button', class: 'btn btn--primario ' + (classe || ''), 'data-ag-avancar': '', disabled: !podeAvancar(), onClick: avancar },
      rotuloAvancar(), estado.passo < 6 ? icone(ICO.seguir) : null);
  }
  function acoes() {
    return h('div', { class: 'ag-acoes' + (estado.passo === 1 ? ' ag-acoes--inicio' : '') },
      estado.passo > 1
        ? h('button', { type: 'button', class: 'btn btn--contorno ag-acoes__voltar', onClick: voltar }, icone(ICO.voltar), 'Voltar')
        : h('a', { class: 'ag-acoes__servicos', href: 'servicos.html' }, 'Ver o cardápio completo'),
      botaoAvancar('ag-acoes__avancar'));
  }

  // ---------- resumo lateral (desktop) ----------
  function lateral() {
    var servs = selecionados(), t = totais(), v = valorTotal(), prof = profissional();
    var blocos = [h('span', { class: 'rotulo ag-lateral__rotulo' }, 'Seu agendamento')];
    blocos.push(h('div', { class: 'ag-bloco' },
      h('span', { class: 'rotulo' }, 'Serviços'),
      servs.length ? servs.map(function (s) {
        return h('div', { class: 'ag-linha-serv' }, h('b', null, s.nome), h('span', { class: 'ag-linha-serv__preco' }, fmt.moeda(s.preco)), h('small', null, fmt.duracao(s.duracaoMin)));
      }) : h('p', { class: 'ag-lateral__vazio' }, 'Escolha um ou mais serviços para começar.')));
    if (estado.passo >= 2 && servs.length) {
      blocos.push(h('div', { class: 'ag-bloco' },
        h('span', { class: 'rotulo' }, 'Profissional'),
        h('div', { class: 'ag-lateral__prof' },
          prof ? h('span', { class: 'ag-arco-mini' }, foto(prof.foto, '')) : h('span', { class: 'ag-arco-mini ag-arco-mini--livre', 'aria-hidden': 'true' }, icone(ICO.estrela)),
          h('div', null, h('strong', null, prof ? prof.nome : 'Sem preferência'), h('small', null, prof ? prof.especialidade : 'Quem estiver livre no horário')))));
    }
    if (estado.data) {
      blocos.push(h('div', { class: 'ag-bloco' },
        h('span', { class: 'rotulo' }, 'Data e horário'),
        h('p', { class: 'ag-quando' }, maiuscula(fmt.dataLonga(estado.data)),
          h('span', null, estado.hora ? [h('b', null, estado.hora), ' às ' + hhmm(min(estado.hora) + t.duracao)] : 'Escolha o horário'))));
    }
    blocos.push(h('div', { class: 'ag-fio', 'aria-hidden': 'true' }));
    blocos.push(h('div', { class: 'ag-tot' }, h('span', null, 'Duração total'), h('b', null, t.n ? fmt.duracao(t.duracao) : '—')));
    blocos.push(h('div', { class: 'ag-tot ag-tot--grande' }, h('span', null, 'Total'), h('b', null, v.principal, v.extra ? h('small', null, v.extra) : null)));
    blocos.push(h('p', { class: 'ag-lateral__obs' }, 'Você paga no salão, no dia. O salão confirma o horário pelo WhatsApp.'));
    return blocos;
  }

  // ---------- barra fixa (celular) ----------
  function barraMobile() {
    var t = totais(), v = valorTotal(), prof = profissional();
    var detalhe = [];
    if (estado.data) {
      var dd = estado.data.split('-');
      detalhe.push(DIAS_CURTOS[dow(estado.data)] + ', ' + dd[2] + '/' + dd[1] + (estado.hora ? ' às ' + estado.hora : ''));
    }
    if (estado.passo >= 3) detalhe.push(prof ? prof.nome : 'Sem preferência');
    if (!detalhe.length) detalhe.push(t.n ? nomesServicos().join(' + ') : 'Nenhum serviço escolhido');
    return [
      h('div', { class: 'ag-barra__info' },
        h('span', { class: 'rotulo' }, t.n ? 'Total · ' + fmt.duracao(t.duracao) : 'Seu agendamento'),
        h('strong', null, v.principal, v.extra ? h('span', null, ' ' + v.extra) : null),
        h('small', null, detalhe.join(' · '))),
      botaoAvancar('ag-barra__avancar')
    ];
  }

  // ---------- tela de confirmação (recibo) ----------
  function codigo(id) { var n = parseInt(String(id).replace(/^\w+-/, ''), 36); return String(isNaN(n) ? 0 : n % 10000).padStart(4, '0'); }
  function ics(ag, servs, prof, endereco) {
    function esc(t) { return String(t).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'); }
    function dt(data, m) { return data.replace(/-/g, '') + 'T' + hhmm(m).replace(':', '') + '00'; }
    var ini = min(ag.hora);
    var linhas = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TWO Hair Design//Agendamento//PT-BR', 'BEGIN:VEVENT',
      'UID:' + ag.id + '@twohairdesign', 'DTSTAMP:' + new Date(ag.criadoEm).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
      'DTSTART:' + dt(ag.data, ini), 'DTEND:' + dt(ag.data, ini + ag.duracaoMin),
      'SUMMARY:' + esc('TWO Hair Design: ' + servs.join(' + ')),
      'LOCATION:' + esc(endereco || ''),
      'DESCRIPTION:' + esc((prof ? 'Com ' + prof.nome + '. ' : '') + 'Aguardando confirmação do salão.'),
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(linhas.join('\r\n'));
  }

  function telaConfirmado() {
    var ag = estado.agendamento;
    var prof = store.get('equipe', ag.profissionalId);
    var todos = store.list('servicos');
    var servs = ag.servicoIds.map(function (id) { return todos.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean);
    var nomes = servs.map(function (s) { return s.nome; });
    var conteudo = store.getObj('conteudo');
    var contato = conteudo.contato || {};
    var endereco = contato.endereco || '';
    var corte = endereco.lastIndexOf(', ');
    var end1 = corte === -1 ? endereco : endereco.slice(0, corte), end2 = corte === -1 ? '' : endereco.slice(corte + 2);

    var amanha = new Date(store.agora()); amanha.setDate(amanha.getDate() + 1);
    var quando = ag.data === hoje() ? 'logo' : ag.data === ymd(amanha) ? 'amanhã' : fmt.dataLonga(ag.data).split(',')[0];
    var fim = hhmm(min(ag.hora) + ag.duracaoMin);
    var consulta = servs.some(function (s) { return s.preco === null; });
    var totalTxt = servs.length && servs.every(function (s) { return s.preco === null; }) ? 'Sob consulta' : fmt.moeda(ag.valor);

    var msg = 'Olá! Vim pelo site e quero agendar: ' + juntar(nomes) + ' em ' + fmt.dataLonga(ag.data) + ' às ' + ag.hora +
      ' com ' + (prof ? prof.nome : 'a equipe') + '. Nome: ' + ag.cliente.nome + '.';

    return h('section', { class: 'ag-confirma' },
      h('div', { class: 'container ag-confirma__coluna' },
        h('figure', { class: 'ag-confirma__arco' },
          h('div', { class: 'ag-confirma__foto' }, conteudo.hero && conteudo.hero.imagem ? foto(conteudo.hero.imagem, 'Salão TWO com espelhos redondos iluminados') : null),
          h('span', { class: 'ag-confirma__selo', 'aria-hidden': 'true' }, icone(ICO.check))),
        h('p', { class: 'rotulo ag-confirma__ok' }, 'Agendamento recebido'),
        h('h1', { class: 'ag-confirma__titulo', id: 'ag-titulo-confirmado', tabindex: '-1' }, 'Até ', h('em', null, quando), ', ' + primeiroNome(ag.cliente.nome) + '.'),
        h('p', { class: 'ag-confirma__acolhe' }, 'Estamos preparando tudo para receber você. Assim que o salão confirmar, avisamos pelo WhatsApp.'),

        h('div', { class: 'ag-recibo' },
          h('div', { class: 'ag-recibo__topo' }, h('span', { class: 'rotulo' }, 'Seu horário no TWO'), h('span', { class: 'ag-recibo__cod' }, 'nº ' + codigo(ag.id))),
          h('div', { class: 'ag-recibo__picote', 'aria-hidden': 'true' }),
          h('dl', null,
            h('div', null, h('dt', null, 'Serviços'), h('dd', null, servs.map(function (s) {
              return h('div', { class: 'ag-recibo__serv' }, s.nome, h('span', null, fmt.moeda(s.preco)));
            }))),
            h('div', null, h('dt', null, 'Profissional'), h('dd', null, h('div', { class: 'ag-recibo__prof' },
              prof ? h('span', { class: 'ag-arco-mini ag-arco-mini--p' }, foto(prof.foto, '')) : null,
              h('span', null, prof ? prof.nome : 'Equipe TWO', prof ? h('small', null, prof.especialidade) : null)))),
            h('div', null, h('dt', null, 'Data e hora'), h('dd', null, maiuscula(fmt.dataLonga(ag.data)), h('small', null, ag.hora + ' às ' + fim + ' · ' + fmt.duracao(ag.duracaoMin)))),
            endereco ? h('div', null, h('dt', null, 'Endereço'), h('dd', null, end1, h('small', null, end2 ? end2 + ' · ' : '',
              h('a', { href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(endereco), target: '_blank', rel: 'noopener' }, 'ver no mapa')))) : null),
          h('div', { class: 'ag-recibo__total' }, h('span', null, 'Total, pago no salão'), h('b', null, totalTxt, consulta && totalTxt !== 'Sob consulta' ? h('small', null, '+ sob consulta') : null)),
          h('div', { class: 'ag-recibo__status', role: 'status' },
            h('i', { 'aria-hidden': 'true' }),
            h('div', null, h('strong', null, 'Aguardando confirmação do salão'),
              h('span', null, 'Respondemos no horário do salão: ' + window.TWO.site.horarioTexto().toLowerCase() + '.')))),

        h('div', { class: 'ag-confirma__botoes' },
          h('a', { class: 'btn btn--primario', href: fmt.waLink(msg), target: '_blank', rel: 'noopener' }, icone(ICO.whats), 'Confirmar pelo WhatsApp'),
          h('a', { class: 'btn btn--contorno', href: ics(ag, nomes, prof, endereco), download: 'two-hair-design.ics' }, icone(ICO.agenda), 'Adicionar à agenda')),
        h('a', { class: 'ag-confirma__inicio', href: 'index.html' }, 'Voltar ao início'),
        h('p', { class: 'ag-confirma__assina' }, 'O TWO é feito de pessoas e para ', h('em', null, 'pessoas'), '.')));
  }

  // ---------- início ----------
  var pedido = new URLSearchParams(location.search).get('servico');
  if (pedido && servicosAtivos().some(function (s) { return s.id === pedido; })) estado.servicoIds = [pedido];
  render();
})();
