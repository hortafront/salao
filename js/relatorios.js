// Relatórios: números e séries do período a partir das listas do store. Puro (sem DOM, sem store).
(function () {
  window.TWO = window.TWO || {};
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var DATA = /^\d{4}-\d{2}-\d{2}$/;

  function dois(n) { return (n < 10 ? '0' : '') + n; }

  // Todos os meses de `de` a `ate`, inclusive, zerados.
  function mesesDoPeriodo(de, ate) {
    var a = Number(de.slice(0, 4)), m = Number(de.slice(5, 7));
    var fimA = Number(ate.slice(0, 4)), fimM = Number(ate.slice(5, 7));
    var comAno = a !== fimA;
    var lista = [];
    while (a < fimA || (a === fimA && m <= fimM)) {
      var curto = MESES[m - 1].slice(0, 3);
      lista.push({
        chave: a + '-' + dois(m),
        rotulo: comAno ? curto + '/' + String(a).slice(2) : curto,
        titulo: MESES[m - 1] + ' de ' + a,
        valor: 0, atendimentos: 0
      });
      if (++m > 12) { m = 1; a++; }
    }
    return lista;
  }

  function calcular(agendamentos, servicos, filtro) {
    var de = filtro && filtro.de, ate = filtro && filtro.ate;
    if (!DATA.test(de || '') || !DATA.test(ate || '') || de > ate) return null;
    var prof = filtro.profissionalId || '';
    var catalogo = {};
    servicos.forEach(function (s) { catalogo[s.id] = s; });

    var noPeriodo = agendamentos.filter(function (a) {
      return a.data >= de && a.data <= ate && (!prof || a.profissionalId === prof);
    });
    var concluidos = noPeriodo.filter(function (a) { return a.status === 'concluido'; });
    var cancelados = noPeriodo.filter(function (a) { return a.status === 'cancelado'; }).length;

    var porMes = mesesDoPeriodo(de, ate);
    var indiceMes = {};
    porMes.forEach(function (m, i) { indiceMes[m.chave] = i; });
    var contaServ = {}, ordemServ = [];
    var contaDia = [0, 0, 0, 0, 0, 0, 0];
    var faturamento = 0, sobConsulta = 0;

    concluidos.forEach(function (a) {
      var valor = Number(a.valor) || 0;
      faturamento += valor;
      var m = porMes[indiceMes[a.data.slice(0, 7)]];
      m.valor += valor;
      m.atendimentos++;
      contaDia[new Date(a.data + 'T12:00:00').getDay()]++;
      var temConsulta = false;
      a.servicoIds.forEach(function (id) {
        var s = catalogo[id];
        if (s && s.preco === null) temConsulta = true;
        if (!(id in contaServ)) { contaServ[id] = 0; ordemServ.push(id); }
        contaServ[id]++;
      });
      if (temConsulta) sobConsulta++;
    });

    var porServico = ordemServ.map(function (id) {
      return { id: id, nome: catalogo[id] ? catalogo[id].nome : 'Serviço removido', qtd: contaServ[id] };
    }).sort(function (x, y) { return y.qtd - x.qtd || (x.nome < y.nome ? -1 : x.nome > y.nome ? 1 : 0); }).slice(0, 6);

    var porDiaSemana = [1, 2, 3, 4, 5, 6].concat(contaDia[0] ? [0] : []).map(function (d) {
      return { dia: d, rotulo: DIAS[d], qtd: contaDia[d] };
    });

    var n = concluidos.length, fechados = n + cancelados;
    return {
      faturamento: faturamento,
      concluidos: n,
      cancelados: cancelados,
      ticketMedio: n ? faturamento / n : 0,
      taxaCancelamento: fechados ? Math.round(cancelados / fechados * 100) : 0,
      sobConsulta: sobConsulta,
      porMes: porMes,
      porServico: porServico,
      porDiaSemana: porDiaSemana
    };
  }

  window.TWO.relatorios = { calcular: calcular };
})();
