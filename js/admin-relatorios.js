// Relatórios: filtros de período e profissional, números do período e gráficos.
(function () {
  var el = window.TWO.ui.el;
  var ST = window.TWO.store;
  var F = window.TWO.format;
  var G = window.TWO.graficos;
  var R = window.TWO.relatorios;

  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }
  // Quantos meses o período cobre (inclusive). Limita o desenho: um ano digitado pela metade (ex.: 0202) não vira milhares de barras.
  function meses(de, ate) {
    return (Number(ate.slice(0, 4)) - Number(de.slice(0, 4))) * 12 + Number(ate.slice(5, 7)) - Number(de.slice(5, 7)) + 1;
  }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  var campoDe = document.getElementById('rel-de');
  var campoAte = document.getElementById('rel-ate');
  var campoProf = document.getElementById('rel-prof');
  var erro = document.querySelector('[data-erro]');
  var nums = document.getElementById('rel-nums');
  var nota = document.getElementById('rel-nota');
  var graficos = document.getElementById('rel-graficos');

  // Padrão: os últimos 12 meses (do dia 1 de 11 meses atrás até hoje).
  var agora = ST.agora();
  campoAte.value = ymd(agora);
  campoDe.value = ymd(new Date(agora.getFullYear(), agora.getMonth() - 11, 1));
  ST.list('equipe').forEach(function (p) { campoProf.appendChild(el('option', { value: p.id }, p.nome)); });

  function card(chave, rotulo, valor, detalhe, cru) {
    return el('div', { class: 'num', dataset: { card: chave } },
      el('p', null, rotulo),
      el('strong', cru === undefined ? null : { 'data-valor': cru }, valor),
      el('span', null, detalhe));
  }
  function corpo(nomeGrafico) { return graficos.querySelector('[data-grafico="' + nomeGrafico + '"] .g-corpo'); }
  function largura(no) { return Math.max(240, Math.floor(no.clientWidth)); }

  var ultimo = null;
  function desenharGraficos() {
    if (!ultimo) return;
    var r = ultimo;
    var c1 = corpo('faturamento-mes'), c2 = corpo('atendimentos-mes'), c3 = corpo('servicos'), c4 = corpo('dias');
    c1.replaceChildren(G.colunas(r.porMes, F.moedaCurta, largura(c1), 'Faturamento por mês'));
    c2.replaceChildren(G.area(r.porMes.map(function (m) {
      return { chave: m.chave, rotulo: m.rotulo, titulo: m.titulo, valor: m.atendimentos };
    }), String, largura(c2), 'Atendimentos por mês'));
    c3.replaceChildren(G.barras(r.porServico.map(function (x) { return { rotulo: x.nome, valor: x.qtd }; }), String, 'Serviços mais feitos'));
    c4.replaceChildren(G.barras(r.porDiaSemana.map(function (x) { return { rotulo: x.rotulo, valor: x.qtd }; }), String, 'Movimento por dia da semana'));
  }

  function desenhar() {
    var de = campoDe.value, ate = campoAte.value;
    var msg = !de || !ate ? 'Escolha as duas datas.' : de > ate ? 'A data inicial precisa ser antes da final.'
      : meses(de, ate) > 120 ? 'Escolha um período de até 10 anos.' : '';
    ultimo = msg ? null : R.calcular(ST.list('agendamentos'), ST.list('servicos'), { de: de, ate: ate, profissionalId: campoProf.value });
    erro.textContent = msg;
    erro.hidden = !msg;
    nums.hidden = graficos.hidden = !!msg;
    campoDe.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) {
      nota.hidden = true;
      nums.replaceChildren();
      graficos.querySelectorAll('.g-corpo').forEach(function (c) { c.replaceChildren(); });
      return;
    }

    var r = ultimo;
    nums.replaceChildren(
      card('faturamento', 'Faturamento', F.moedaCurta(r.faturamento), F.moeda(r.faturamento), r.faturamento),
      card('atendimentos', 'Atendimentos concluídos', num(r.concluidos), 'no período escolhido'),
      card('ticket', 'Ticket médio', F.moedaCurta(r.ticketMedio), 'por atendimento concluído'),
      card('cancelamentos', 'Cancelamentos', r.taxaCancelamento + '%', r.cancelados + (r.cancelados === 1 ? ' cancelado' : ' cancelados')));
    nota.hidden = !r.sobConsulta;
    nota.textContent = r.sobConsulta + (r.sobConsulta === 1 ? ' atendimento com serviço sob consulta entra' : ' atendimentos com serviço sob consulta entram') + ' como R$ 0.';
    desenharGraficos();
  }

  [campoDe, campoAte, campoProf].forEach(function (c) { c.addEventListener('change', desenhar); });
  // os SVGs são desenhados na largura real: redesenha quando a largura muda
  var larguraAntes = window.innerWidth, pendente = false;
  window.addEventListener('resize', function () {
    if (pendente || window.innerWidth === larguraAntes) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; larguraAntes = window.innerWidth; desenharGraficos(); });
  });
  desenhar();
})();
