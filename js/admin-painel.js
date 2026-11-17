// Painel: números do dia, próximos atendimentos e ocupação por profissional.
(function () {
  var el = window.TWO.ui.el;
  var ST = window.TWO.store;
  var A = window.TWO.agenda;
  var F = window.TWO.format;

  function min(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function horasTexto(m) { var h = Math.floor(m / 60), r = m % 60; return h + 'h' + (r ? (r < 10 ? '0' : '') + r : ''); }
  function saudacao(d) { var h = d.getHours(); return h < 12 ? 'Bom dia, TWO.' : h < 18 ? 'Boa tarde, TWO.' : 'Boa noite, TWO.'; }

  function card(chave, rotulo, valor, nota, alerta) {
    return el('div', { class: 'num' + (alerta ? ' alerta' : ''), dataset: { card: chave } }, el('p', null, rotulo), el('strong', null, String(valor)), el('span', null, nota));
  }

  function desenhar() {
    var agora = ST.agora();
    var hoje = A.hoje(), sem = A.proximos7();
    var todos = ST.agendamentosComDetalhes();
    var ativos = todos.filter(function (a) { return a.status !== 'cancelado'; });
    var deHoje = ativos.filter(function (a) { return a.data === hoje; });
    var daSemana = ativos.filter(function (a) { return a.data >= sem.de && a.data <= sem.ate; });
    var pendentes = todos.filter(function (a) { return a.status === 'pendente' && a.data >= hoje; });
    var equipe = ST.list('equipe');
    var servicos = ST.list('servicos');
    var h = ST.getObj('horarios');

    // Horários livres hoje: serviço ativo mais curto das categorias de cada profissional.
    var livres = 0;
    equipe.forEach(function (p) {
      var cand = servicos.filter(function (s) { return s.ativo && p.categorias.indexOf(s.categoria) !== -1; })
        .sort(function (a, b) { return a.duracaoMin - b.duracaoMin; });
      if (cand.length) livres += ST.horariosLivres(hoje, [cand[0].id], p.id).length;
    });

    var concluidosHoje = deHoje.filter(function (a) { return a.status === 'concluido'; }).length;
    document.getElementById('painel-saudacao').textContent = saudacao(agora);
    document.getElementById('painel-data').textContent = F.dataLonga(hoje);

    var nums = document.getElementById('painel-nums');
    nums.textContent = '';
    nums.append(
      card('hoje', 'Hoje', deHoje.length, concluidosHoje + (concluidosHoje === 1 ? ' já concluído' : ' já concluídos')),
      card('semana', 'Próximos 7 dias', daSemana.length, 'de hoje até ' + F.dataCurta(sem.ate)),
      card('pendentes', 'Pendentes', pendentes.length, 'esperando confirmação', pendentes.length > 0),
      card('livres', 'Horários livres hoje', livres, 'entre ' + equipe.length + ' profissionais'));

    // Próximos atendimentos: 5 ainda abertos a partir de agora, pendentes primeiro.
    var agoraHHMM = (agora.getHours() < 10 ? '0' : '') + agora.getHours() + ':' + (agora.getMinutes() < 10 ? '0' : '') + agora.getMinutes();
    var proximos = todos.filter(function (a) {
      return (a.status === 'pendente' || a.status === 'confirmado') && (a.data > hoje || (a.data === hoje && a.hora >= agoraHHMM));
    });
    // pedidos pendentes primeiro (o pedido novo nunca fica escondido); dentro de cada grupo, por data e hora
    proximos = proximos.filter(function (a) { return a.status === 'pendente'; })
      .concat(proximos.filter(function (a) { return a.status !== 'pendente'; })).slice(0, 5);
    var lista = document.getElementById('painel-proximos');
    lista.textContent = '';
    if (!proximos.length) {
      lista.appendChild(el('div', { class: 'vazio' }, el('strong', null, 'Nenhum atendimento à frente.'), 'Quando houver novos pedidos, eles aparecem aqui.'));
    } else {
      lista.appendChild(el('div', { class: 'tabela-rolagem' }, el('table', { class: 'tabela ag-tab', 'data-proximos': '' },
        el('caption', { class: 'sr-only' }, 'Próximos atendimentos'),
        A.cabecalho(false),
        el('tbody', null, proximos.map(function (a) { return A.linha(a, { dataNaHora: true, aoMudar: desenhar }); })))));
    }

    // Ocupação de hoje por profissional.
    var expediente = h.diasSemana.indexOf(new Date(hoje + 'T12:00:00').getDay()) !== -1 && !(h.bloqueios || []).includes(hoje)
      ? Math.max(0, min(h.fecha) - min(h.abre)) : 0;
    var totalOcup = 0, totalExp = 0;
    var itens = equipe.map(function (p) {
      var ocup = deHoje.filter(function (a) { return a.profissionalId === p.id; }).reduce(function (t, a) { return t + a.duracaoMin; }, 0);
      ocup = Math.min(ocup, expediente);
      totalOcup += ocup; totalExp += expediente;
      var pct = expediente ? Math.round(ocup / expediente * 100) : 0;
      return el('li', null,
        el('span', { class: 'ag-av ocup__av', 'aria-hidden': 'true' }, p.nome.charAt(0)),
        el('span', { class: 'nome' }, p.nome.split(' ')[0]),
        el('span', { class: 'qt' }, horasTexto(ocup) + ' de ' + horasTexto(expediente)),
        el('span', { class: 'barra', role: 'img', 'aria-label': pct + '% ocupado' }, el('i', { style: { width: pct + '%' } })));
    });
    var ul = document.getElementById('painel-ocupacao');
    ul.textContent = '';
    ul.append.apply(ul, itens);
    document.getElementById('painel-nota').textContent = expediente ? 'Horas ocupadas de ' + h.abre.replace(':00', 'h').replace(':', 'h') + ' às ' + h.fecha.replace(':00', 'h').replace(':', 'h') : 'O salão não abre hoje.';
    document.getElementById('painel-total').textContent = (totalExp ? Math.round(totalOcup / totalExp * 100) : 0) + '% ocupado';

    var aviso = document.getElementById('painel-aviso');
    aviso.hidden = !pendentes.length;
    document.getElementById('painel-aviso-txt').textContent = pendentes.length + (pendentes.length === 1 ? ' pedido espera' : ' pedidos esperam') + ' resposta. Ao confirmar, você pode avisar a cliente pelo WhatsApp. ';
  }
  desenhar();
})();
