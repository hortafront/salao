// Agenda do admin: linhas de agendamento + ações (confirmar, concluir, remarcar, cancelar).
// Também usado pelo painel (admin/index.html), que carrega este arquivo antes de admin-painel.js.
(function () {
  window.TWO = window.TWO || {};
  var el = window.TWO.ui.el;
  var ST = window.TWO.store;
  var ROTULO = { pendente: 'Pendente', confirmado: 'Confirmado', concluido: 'Concluído', cancelado: 'Cancelado' };

  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }
  function hoje() { return ymd(ST.agora()); }
  // Semana de seg a sáb que contém hoje (domingo pertence à semana que acabou).
  function semana() {
    var h = ST.agora();
    var seg = new Date(h.getFullYear(), h.getMonth(), h.getDate() - ((h.getDay() + 6) % 7));
    var sab = new Date(seg.getFullYear(), seg.getMonth(), seg.getDate() + 5);
    return { de: ymd(seg), ate: ymd(sab) };
  }

  var CSS = [
    '.hora{font-family:var(--fonte-titulo);font-size:21px;font-weight:400;white-space:nowrap}',
    '.hora small{display:block;font:300 12.5px var(--fonte-texto);color:var(--cinza)}',
    '.cli{font-weight:400;white-space:nowrap}',
    '.cli a{text-decoration:none;border-bottom:1px solid transparent}',
    '.cli a:hover{border-color:var(--caramelo)}',
    '.cli small{display:block;font-weight:300;font-size:12.5px;color:var(--cinza)}',
    '.serv{color:var(--cinza);min-width:110px}',
    '.pw{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}',
    '.av{width:24px;height:24px;border-radius:50%;background:var(--areia);color:var(--preto);display:grid;place-items:center;font-size:11px;font-weight:400;flex:none}',
    '.valor{white-space:nowrap;font-weight:400;font-variant-numeric:tabular-nums}',
    '.acts{white-space:nowrap;font-size:13px;text-align:right}',
    '.acts .acao{color:var(--preto);border-bottom:1px solid transparent;padding:0}',
    '.acts .acao:hover{border-color:var(--caramelo)}',
    '.acts .acao.forte{color:var(--caramelo-texto);font-weight:400}',
    '.acts .sep{color:var(--areia);margin:0 5px}',
    'tr.feito td:not(.status){color:var(--cinza)}',
    'tr.cancel .hora, tr.cancel .cli{color:var(--cinza)}',
    '.so-mobile{display:none}',
    '@media (min-width:900px){.cli small{display:none}}',
    '@media (max-width:899px){',
    '.acts{text-align:left}',
    '.acts .acao{min-height:44px;padding:0 8px}',
    '.acts .sep{display:none}',
    '.so-mobile{display:block}',
    '.tabela td.data{display:none}',
    '.tabela, .tabela tbody{display:block;background:none;border:0}',
    '.tabela thead{display:none}',
    '.tabela tr{display:grid;grid-template-columns:62px 1fr auto;gap:4px 14px;padding:16px;margin-bottom:10px;background:rgba(255,255,255,.55);border:1px solid var(--areia)}',
    '.tabela td, .tabela td:first-child, .tabela td:last-child{padding:0;border:0}',
    '.tabela td.hora{grid-row:1/3;align-self:start;font-size:24px;line-height:1}',
    '.tabela td.cli{grid-column:2}',
    '.tabela td.status{grid-column:3;grid-row:1;justify-self:end}',
    '.tabela td.serv{grid-column:2/4;grid-row:2}',
    '.tabela td.prof{grid-column:2;grid-row:3;margin-top:8px}',
    '.tabela td.valor{grid-column:3;grid-row:3;margin-top:8px;justify-self:end;align-self:center}',
    '.tabela td.acts{grid-column:1/4;grid-row:4;margin-top:8px;padding-top:4px;border-top:1px solid rgba(221,212,199,.8)}',
    '}'
  ].join('\n');
  function estilos() {
    if (document.getElementById('estilo-agenda')) return;
    var s = el('style', { id: 'estilo-agenda' });
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function aoMudar(cb) {
    if (window.TWO.admin.atualizarPendentes) window.TWO.admin.atualizarPendentes();
    if (cb) cb();
  }
  function mudarStatus(ag, status, msg, cb) {
    ST.update('agendamentos', ag.id, { status: status });
    window.TWO.admin.toast(msg);
    aoMudar(cb);
  }

  // ---------- remarcar (modal) ----------
  function remarcar(ag, cb) {
    var antes = document.activeElement;
    var id = 'remarcar-' + Date.now().toString(36);
    var data = el('input', { type: 'date', id: id + '-data', name: 'data', min: hoje(), value: ag.data >= hoje() ? ag.data : hoje(), required: true });
    var hora = el('select', { id: id + '-hora', name: 'hora' });
    var info = el('p', { class: 'campo__ajuda', role: 'status' });
    var ok = el('button', { class: 'btn btn--primario', type: 'submit' }, 'Remarcar');
    var nao = el('button', { class: 'btn btn--contorno', type: 'button' }, 'Voltar');
    var form = el('form', { novalidate: true },
      el('div', { class: 'campo', style: { marginTop: '20px' } }, el('label', { for: id + '-data' }, 'Nova data'), data),
      el('div', { class: 'campo', style: { marginTop: '16px' } }, el('label', { for: id + '-hora' }, 'Horário'), hora, info, el('p', { class: 'campo__erro' })),
      el('div', { class: 'modal__acoes' }, nao, ok));
    var caixa = el('div', { class: 'modal__caixa', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id + '-t' },
      el('h2', { class: 'modal__titulo', id: id + '-t' }, 'Remarcar atendimento'),
      el('p', { class: 'modal__texto' }, ag.cliente.nome + ' · ' + ag.servicos.map(function (s) { return s.nome; }).join(' + ') + ' · ' + ag.profissional.nome), form);
    var modal = el('div', { class: 'modal' }, caixa);

    function opcoes() {
      var livres = data.value ? ST.horariosLivres(data.value, ag.servicoIds, ag.profissionalId, { ignorarId: ag.id }) : [];
      hora.textContent = '';
      hora.appendChild(el('option', { value: '' }, livres.length ? 'Escolha um horário' : 'Sem horários'));
      livres.forEach(function (l) { hora.appendChild(el('option', { value: l.hora }, l.hora)); });
      info.textContent = data.value && !livres.length ? 'Nenhum horário livre neste dia para ' + ag.profissional.nome + '.' : '';
      window.TWO.admin.mostrarErros(form, {});
    }
    function fechar() {
      document.removeEventListener('keydown', teclas, true);
      modal.remove();
      if (antes && antes.focus && document.contains(antes)) antes.focus();
    }
    function teclas(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); }
      else if (e.key === 'Tab') {
        var f = Array.prototype.slice.call(caixa.querySelectorAll('input,select,button')).filter(function (x) { return !x.disabled; });
        var i = f.indexOf(document.activeElement);
        var prox = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
        e.preventDefault();
        f[prox].focus();
      }
    }
    data.addEventListener('input', opcoes);
    data.addEventListener('change', opcoes);
    nao.addEventListener('click', fechar);
    modal.addEventListener('click', function (e) { if (e.target === modal) fechar(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!data.value || !hora.value) {
        window.TWO.admin.mostrarErros(form, hora.value ? { data: 'Escolha a nova data.' } : { hora: 'Escolha um horário disponível.' });
        return;
      }
      var r = ST.remarcar(ag.id, { data: data.value, hora: hora.value, profissionalId: ag.profissionalId });
      if (!r.ok) { opcoes(); window.TWO.admin.toast('Esse horário acabou de ficar indisponível. Escolha outro.', 'erro'); return; }
      fechar();
      window.TWO.admin.toast('Atendimento remarcado.');
      aoMudar(cb);
    });
    document.addEventListener('keydown', teclas, true);
    opcoes();
    document.body.appendChild(modal);
    data.focus();
  }

  function cancelar(ag, cb) {
    window.TWO.admin.confirmar('O horário de ' + ag.cliente.nome + ' (' + window.TWO.format.dataCurta(ag.data) + ', ' + ag.hora + ') volta a ficar livre na agenda.', {
      titulo: 'Cancelar agendamento?', botao: 'Cancelar agendamento', cancelar: 'Voltar'
    }).then(function (sim) {
      if (sim) mudarStatus(ag, 'cancelado', 'Agendamento cancelado.', cb);
    });
  }

  // ---------- linha da tabela ----------
  function botao(texto, nome, forte, fn) {
    return el('button', { type: 'button', class: 'acao' + (forte ? ' forte' : ''), 'aria-label': texto + ' ' + nome, onClick: fn }, texto);
  }
  function acoes(ag, cb) {
    var n = ag.cliente.nome, lista = [];
    if (ag.status === 'pendente') lista.push(botao('Confirmar', n, true, function () { mudarStatus(ag, 'confirmado', 'Agendamento confirmado.', cb); }));
    if (ag.status === 'confirmado') lista.push(botao('Concluir', n, true, function () { mudarStatus(ag, 'concluido', 'Atendimento concluído.', cb); }));
    if (ag.status === 'pendente' || ag.status === 'confirmado') {
      lista.push(botao('Remarcar', n, false, function () { remarcar(ag, cb); }));
      lista.push(botao('Cancelar', n, false, function () { cancelar(ag, cb); }));
    }
    if (!lista.length) return '—';
    var saida = [];
    lista.forEach(function (b, i) { if (i) saida.push(el('span', { class: 'sep', 'aria-hidden': 'true' }, '·')); saida.push(b); });
    return saida;
  }
  function linha(ag, o) {
    o = o || {};
    var f = window.TWO.format;
    var tel = String(ag.cliente.whatsapp || '').replace(/\D/g, '');
    var nome = tel.length >= 10
      ? el('a', { href: 'https://wa.me/55' + tel, target: '_blank', rel: 'noopener', 'aria-label': 'Conversar com ' + ag.cliente.nome + ' no WhatsApp' }, ag.cliente.nome)
      : ag.cliente.nome;
    var removido = ag.profissional.nome === 'Profissional removido';
    var cls = ag.status === 'concluido' ? 'feito' : ag.status === 'cancelado' ? 'cancel' : '';
    return el('tr', { dataset: { id: ag.id, status: ag.status }, class: cls },
      el('td', { class: 'hora' }, ag.hora, o.comData ? el('small', { class: 'so-mobile' }, f.dataCurta(ag.data)) : null),
      o.comData ? el('td', { class: 'data' }, f.dataCurta(ag.data)) : null,
      el('td', { class: 'cli' }, nome, el('small', null, f.mascaraWhats(ag.cliente.whatsapp))),
      el('td', { class: 'serv' }, ag.servicos.map(function (s) { return s.nome; }).join(' + ')),
      el('td', { class: 'prof' }, el('span', { class: 'pw' }, el('span', { class: 'av', 'aria-hidden': 'true' }, ag.profissional.nome.charAt(0)), removido ? ag.profissional.nome : ag.profissional.nome.split(' ')[0])),
      el('td', { class: 'valor' }, ag.valor ? f.moeda(ag.valor) : 'Sob consulta'),
      el('td', { class: 'status' }, el('span', { class: 'badge badge--' + ag.status }, ROTULO[ag.status] || ag.status)),
      el('td', { class: 'acts' }, acoes(ag, o.aoMudar)));
  }
  function cabecalho(comData) {
    return el('thead', null, el('tr', null,
      el('th', { scope: 'col' }, 'Hora'), comData ? el('th', { scope: 'col' }, 'Data') : null,
      el('th', { scope: 'col' }, 'Cliente'), el('th', { scope: 'col' }, 'Serviços'), el('th', { scope: 'col' }, 'Profissional'),
      el('th', { scope: 'col' }, 'Valor'), el('th', { scope: 'col' }, 'Status'), el('th', { scope: 'col', style: { textAlign: 'right' } }, 'Ações')));
  }

  window.TWO.agenda = { estilos: estilos, linha: linha, cabecalho: cabecalho, hoje: hoje, semana: semana, ymd: ymd };
  estilos();

  // ---------- página admin/agendamentos.html ----------
  var raiz = document.getElementById('ag-lista');
  if (!raiz) return;
  var periodo = 'semana', status = '';
  var chips = document.querySelectorAll('[data-periodo]');
  var seletor = document.getElementById('ag-status');

  function desenhar() {
    var filtro = {};
    if (periodo === 'hoje') { filtro.de = hoje(); filtro.ate = hoje(); }
    if (periodo === 'semana') { var s = semana(); filtro.de = s.de; filtro.ate = s.ate; }
    if (status) filtro.status = status;
    var lista = ST.agendamentosComDetalhes(filtro);
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.periodo === periodo)); });
    raiz.textContent = '';
    if (!lista.length) {
      raiz.appendChild(el('div', { class: 'vazio' }, el('strong', null, 'Nenhum agendamento por aqui.'), 'Mude o período ou o status para ver outros atendimentos.'));
      return;
    }
    raiz.appendChild(el('div', { class: 'tabela-rolagem' }, el('table', { class: 'tabela' },
      el('caption', { class: 'sr-only' }, 'Agendamentos'),
      cabecalho(true),
      el('tbody', null, lista.map(function (a) { return linha(a, { comData: true, aoMudar: desenhar }); })))));
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { periodo = c.dataset.periodo; desenhar(); }); });
  seletor.addEventListener('change', function () { status = seletor.value; desenhar(); });
  desenhar();
})();
