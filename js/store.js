(function () {
  window.TWO = window.TWO || {};
  var PREFIXO = 'two:v1:';
  var LISTAS = { servicos: 'srv', categorias: 'cat', equipe: 'eq', agendamentos: 'ag' };
  var OBJETOS = ['horarios', 'conteudo'];
  var relogio = function () { return new Date(); };

  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }
  function min(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function hhmm(m) { return dois(Math.floor(m / 60)) + ':' + dois(m % 60); }

  function gravar(col, val) {
    try { window.localStorage.setItem(PREFIXO + col, JSON.stringify(val)); } catch (e) { /* sem persistência */ }
  }
  // Lê a coleção; se ausente ou corrompida, aplica o seed daquela coleção.
  function ler(col, tipo) {
    var bruto = null;
    try { bruto = window.localStorage.getItem(PREFIXO + col); } catch (e) { bruto = null; }
    if (bruto !== null) {
      try {
        var v = JSON.parse(bruto);
        if (tipo === 'lista' ? Array.isArray(v) : (v && typeof v === 'object' && !Array.isArray(v))) return v;
      } catch (e) { /* cai no seed */ }
    }
    var inicial = window.TWO.seed()[col];
    gravar(col, inicial);
    return inicial;
  }

  function list(col) { return ler(col, 'lista'); }
  function get(col, id) { return list(col).filter(function (o) { return o.id === id; })[0] || null; }
  function novoId(col) {
    return LISTAS[col] + '-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  }
  function create(col, obj) {
    var itens = list(col);
    var novo = Object.assign({}, obj, { id: novoId(col) });
    itens.push(novo);
    gravar(col, itens);
    return novo;
  }
  function update(col, id, patch) {
    var itens = list(col);
    for (var i = 0; i < itens.length; i++) {
      if (itens[i].id === id) {
        itens[i] = Object.assign({}, itens[i], patch, { id: id });
        gravar(col, itens);
        return itens[i];
      }
    }
    return null;
  }
  function remove(col, id) {
    var itens = list(col);
    var rest = itens.filter(function (o) { return o.id !== id; });
    if (rest.length === itens.length) return false;
    gravar(col, rest);
    return true;
  }
  function getObj(key) { return ler(key, 'objeto'); }
  function setObj(key, val) { gravar(key, val); }
  function reset() {
    var s = window.TWO.seed();
    Object.keys(LISTAS).concat(OBJETOS).forEach(function (c) { gravar(c, s[c]); });
  }
  function agora() { return relogio(); }
  function setAgora(fn) { relogio = fn; }

  function servicosDe(ids) {
    var todos = list('servicos');
    return ids.map(function (id) { return todos.filter(function (s) { return s.id === id; })[0]; });
  }
  function profissionaisHabilitados(servicoIds) {
    var servs = servicosDe(servicoIds);
    if (!servs.length || servs.some(function (s) { return !s; })) return [];
    return list('equipe').filter(function (p) {
      return servs.every(function (s) { return p.categorias.indexOf(s.categoria) !== -1; });
    });
  }

  function horariosLivres(data, servicoIds, profissionalId, opts) {
    var ignorarId = opts && opts.ignorarId;
    var h = getObj('horarios');
    var dia = new Date(data + 'T12:00:00').getDay();
    if (h.diasSemana.indexOf(dia) === -1 || h.bloqueios.indexOf(data) !== -1) return [];
    var servs = servicosDe(servicoIds);
    if (!servs.length || servs.some(function (s) { return !s; })) return [];
    var dur = servs.reduce(function (t, s) { return t + s.duracaoMin; }, 0);
    var habilitados = profissionaisHabilitados(servicoIds);
    if (profissionalId) habilitados = habilitados.filter(function (p) { return p.id === profissionalId; });
    var ocupados = list('agendamentos').filter(function (a) {
      return a.data === data && a.status !== 'cancelado' && a.id !== ignorarId;
    });
    var agora_ = agora();
    var hojeStr = ymd(agora_);
    if (data < hojeStr) return [];
    var minAgora = hojeStr === data ? agora_.getHours() * 60 + agora_.getMinutes() : -1;
    var resultado = [];
    for (var ini = min(h.abre); ini + dur <= min(h.fecha); ini += h.intervaloMin) {
      if (ini <= minAgora) continue;
      var fim = ini + dur;
      var livres = habilitados.filter(function (p) {
        return !ocupados.some(function (a) {
          var aIni = min(a.hora);
          return a.profissionalId === p.id && ini < aIni + a.duracaoMin && fim > aIni;
        });
      }).map(function (p) { return p.id; });
      if (livres.length) resultado.push({ hora: hhmm(ini), profissionalIds: livres });
    }
    return resultado;
  }

  function slot(data, hora, servicoIds, profissionalId, opts) {
    var s = horariosLivres(data, servicoIds, profissionalId, opts).filter(function (r) { return r.hora === hora; })[0];
    return s ? s.profissionalIds[0] : null;
  }
  function somar(servicoIds) {
    var servs = servicosDe(servicoIds);
    return {
      duracaoMin: servs.reduce(function (t, s) { return t + s.duracaoMin; }, 0),
      valor: servs.reduce(function (t, s) { return t + (s.preco === null ? 0 : s.preco); }, 0)
    };
  }

  function criarAgendamento(p) {
    var c = p && p.cliente;
    var ids = p && p.servicoIds;
    if (!c || !String(c.nome || '').trim() || String(c.whatsapp || '').replace(/\D/g, '').length < 10 ||
        !Array.isArray(ids) || !ids.length || !p.data || !p.hora || servicosDe(ids).some(function (s) { return !s; })) {
      return { ok: false, erro: 'dados_invalidos' };
    }
    if (!profissionaisHabilitados(ids).length) return { ok: false, erro: 'sem_profissional' };
    var prof = slot(p.data, p.hora, ids, p.profissionalId || null);
    if (!prof) return { ok: false, erro: 'horario_indisponivel' };
    var t = somar(ids);
    var ag = create('agendamentos', {
      servicoIds: ids.slice(), profissionalId: prof, data: p.data, hora: p.hora,
      duracaoMin: t.duracaoMin, valor: t.valor, status: 'pendente',
      cliente: {
        nome: String(c.nome).trim(),
        email: String(c.email || '').trim(),
        cpf: String(c.cpf || '').replace(/\D/g, ''),
        whatsapp: c.whatsapp
      }, criadoEm: agora().getTime()
    });
    return { ok: true, agendamento: ag };
  }

  function remarcar(id, p) {
    var ag = get('agendamentos', id);
    if (!ag) return { ok: false, erro: 'dados_invalidos' };
    var prof = slot(p.data, p.hora, ag.servicoIds, p.profissionalId || null, { ignorarId: id });
    if (!prof) return { ok: false, erro: 'horario_indisponivel' };
    return { ok: true, agendamento: update('agendamentos', id, { data: p.data, hora: p.hora, profissionalId: prof }) };
  }

  function agendamentosComDetalhes(filtro) {
    filtro = filtro || {};
    var servs = list('servicos'), equipe = list('equipe');
    return list('agendamentos').filter(function (a) {
      return (!filtro.de || a.data >= filtro.de) && (!filtro.ate || a.data <= filtro.ate) && (!filtro.status || a.status === filtro.status);
    }).sort(function (a, b) {
      return (a.data + a.hora) < (b.data + b.hora) ? -1 : (a.data + a.hora) > (b.data + b.hora) ? 1 : 0;
    }).map(function (a) {
      var prof = equipe.filter(function (e) { return e.id === a.profissionalId; })[0];
      return Object.assign({}, a, {
        servicos: a.servicoIds.map(function (sid) {
          var s = servs.filter(function (x) { return x.id === sid; })[0];
          return { id: sid, nome: s ? s.nome : 'Serviço removido', preco: s ? s.preco : undefined };
        }),
        profissional: { id: a.profissionalId, nome: prof ? prof.nome : 'Profissional removido' }
      });
    });
  }

  window.TWO.store = {
    list: list, get: get, create: create, update: update, remove: remove, getObj: getObj, setObj: setObj, reset: reset,
    agora: agora, setAgora: setAgora, profissionaisHabilitados: profissionaisHabilitados, horariosLivres: horariosLivres,
    criarAgendamento: criarAgendamento, remarcar: remarcar, agendamentosComDetalhes: agendamentosComDetalhes
  };
})();
