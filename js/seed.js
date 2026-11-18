(function () {
  window.TWO = window.TWO || {};

  function img(id, w) { return 'https://images.unsplash.com/photo-' + id + '?w=' + (w || 1200) + '&q=80&auto=format&fit=crop'; }
  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }

  var IMG = {
    cabelo: '1524504388940-b1c1722653e1', cabelo2: '1562322140-8baeececf3df', cabelo3: '1522337360788-8b13dee7a37e',
    cabelo4: '1595476108010-b4d1f102b1b1', trat: '1582095133179-bfd08e2fc6b3', beleza: '1487412947147-5cebf100ffc2',
    unhas: '1604654894610-df63bc536371', unhas2: '1610992015732-2449b76344bc', estetica: '1570172619644-dfd03ed5d881',
    spa: '1600334089648-b0d9d3028eb2', salao: '1600948836101-f9ffda59d250', salao2: '1634449571010-02389ed0f9b0',
    retrato: '1544005313-94ddf0286df2',
    // um retrato por profissional, os mesmos da maquete aprovada (docs/maquetes/home.html)
    ana: '1508214751196-bcfd4ca60f91', bruna: '1567532939604-b6b5b0db2604',
    carla: '1519699047748-de8e457a634e', daniela: '1580489944761-15a19d654956'
  };

  // ---------- histórico de exemplo (alimenta os relatórios) ----------
  // Aleatório determinístico: mesmo dia → mesmos dados (mulberry32 com semente na data).
  function aleatorio(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    var a = h >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var PESO_MES = [0.8, 0.85, 0.95, 0.9, 1.0, 0.95, 1.0, 0.85, 0.9, 1.0, 1.1, 1.35];
  var PESO_SERVICO = { corte: 5, escova: 4, manicure: 4, sobrancelha: 4, hidratacao: 3, raiz: 2, pedicure: 2, limpeza: 2, gel: 2,
    cpr: 1, maquiagem: 1, 'spa-capilar': 1, massagem: 1, mechas: 1 };
  var CLIENTES = ['Ana Clara Moura', 'Beatriz Lopes', 'Carolina Pires', 'Daniela Freire', 'Eduarda Sales', 'Flávia Andrade',
    'Gabriela Cunha', 'Helena Vieira', 'Isadora Melo', 'Joana Bezerra', 'Karina Holanda', 'Letícia Brito', 'Mariana Castro',
    'Natália Rego', 'Olívia Farias', 'Paula Siqueira', 'Raquel Tavares', 'Sofia Maia', 'Tainá Correia', 'Vanessa Arruda'];

  function historico(hoje, servicos, equipe, horarios) {
    var rand = aleatorio(ymd(hoje));
    var porId = {};
    servicos.forEach(function (s) { porId[s.id] = s; });
    var sacola = [];
    Object.keys(PESO_SERVICO).forEach(function (id) { for (var i = 0; i < PESO_SERVICO[id]; i++) sacola.push(id); });
    function m(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
    function hm(x) { return dois(Math.floor(x / 60)) + ':' + dois(x % 60); }
    var abre = m(horarios.abre), fecha = m(horarios.fecha);
    var lista = [], n = 0;
    var d = new Date(hoje.getFullYear(), hoje.getMonth() - 11, 1);
    var fim = ymd(hoje);
    for (; ymd(d) < fim; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      if (horarios.diasSemana.indexOf(d.getDay()) === -1) continue;
      var data = ymd(d);
      var cursor = {};
      equipe.forEach(function (p) { cursor[p.id] = abre + Math.floor(rand() * 3) * 30; });
      var qtd = Math.round((4 + rand() * 3) * PESO_MES[d.getMonth()] * (d.getDay() === 6 ? 1.3 : 1));
      for (var k = 0; k < qtd; k++) {
        var ids = [sacola[Math.floor(rand() * sacola.length)]];
        if (ids[0] === 'manicure' && rand() < 0.4) ids.push('pedicure');
        var servs = ids.map(function (id) { return porId[id]; });
        if (servs.some(function (s) { return !s; })) continue;
        var aptos = equipe.filter(function (p) {
          return servs.every(function (s) { return p.categorias.indexOf(s.categoria) !== -1; });
        });
        if (!aptos.length) continue;
        var prof = aptos[Math.floor(rand() * aptos.length)];
        var dur = servs.reduce(function (t, s) { return t + s.duracaoMin; }, 0);
        var ini = cursor[prof.id];
        cursor[prof.id] = ini + Math.ceil(dur / 30) * 30 + Math.floor(rand() * 2) * 30;
        if (ini + dur > fecha) continue;
        n++;
        lista.push({
          id: 'ag-hist-' + n, servicoIds: ids, profissionalId: prof.id, data: data, hora: hm(ini), duracaoMin: dur,
          valor: servs.reduce(function (t, s) { return t + (s.preco === null ? 0 : s.preco); }, 0),
          status: rand() < 0.07 ? 'cancelado' : 'concluido',
          cliente: { nome: CLIENTES[Math.floor(rand() * CLIENTES.length)], whatsapp: '859' + (10000000 + Math.floor(rand() * 89999999)) },
          criadoEm: new Date(d.getFullYear(), d.getMonth(), d.getDate() - 3).getTime()
        });
      }
    }
    return lista;
  }

  function seed() {
    var categorias = [
      { id: 'cabelo', nome: 'Cabelo & Coloração', descricao: 'Cortes, mechas e colorações com acabamento de salão.', imagem: img(IMG.cabelo3, 900) },
      { id: 'tratamentos', nome: 'Tratamentos capilares', descricao: 'Reconstrução e hidratação para fios com brilho e força.', imagem: img(IMG.cabelo4, 900) },
      { id: 'beleza', nome: 'Beleza & Design', descricao: 'Sobrancelhas e maquiagem para realçar o seu olhar.', imagem: img(IMG.beleza, 900) },
      { id: 'unhas', nome: 'Unhas', descricao: 'Manicure, pedicure e alongamento em gel.', imagem: img(IMG.unhas2, 900) },
      { id: 'estetica', nome: 'Estética facial', descricao: 'Cuidados para uma pele limpa e luminosa.', imagem: img(IMG.estetica, 900) },
      { id: 'spa', nome: 'Spa & Wellness', descricao: 'Momentos de pausa com spa capilar e massagem.', imagem: img(IMG.spa, 900) }
    ];

    var S = [
      ['corte', 'cabelo', 'Corte feminino', 60, 180, 'Corte pensado para o seu rosto e a sua rotina.', IMG.cabelo2],
      ['mechas', 'cabelo', 'Mechas & loiros', 240, null, 'Técnica personalizada, valor após avaliação.', IMG.cabelo],
      ['raiz', 'cabelo', 'Coloração de raiz', 120, 220, 'Cobertura e tom uniforme com cuidado com a fibra.', IMG.cabelo4],
      ['escova', 'cabelo', 'Escova modelada', 45, 90, 'Fios alinhados e com movimento.', IMG.cabelo3],
      ['cpr', 'tratamentos', 'Reconstrução CPR Senscience', 60, 250, 'Reconstrução profunda da fibra capilar.', IMG.trat],
      ['hidratacao', 'tratamentos', 'Hidratação profunda', 45, 150, 'Maciez e brilho para cabelos ressecados.', IMG.cabelo3],
      ['sobrancelha', 'beleza', 'Design de sobrancelhas', 30, 70, 'Desenho que valoriza a sua expressão.', IMG.beleza],
      ['maquiagem', 'beleza', 'Maquiagem social', 60, 250, 'Make leve e elegante para o seu evento.', IMG.retrato],
      ['manicure', 'unhas', 'Manicure', 45, 45, 'Cutilagem delicada e esmaltação impecável.', IMG.unhas],
      ['pedicure', 'unhas', 'Pedicure', 45, 55, 'Cuidado completo para os pés.', IMG.unhas2],
      ['gel', 'unhas', 'Alongamento em gel', 120, 200, 'Unhas resistentes e naturais.', IMG.unhas],
      ['limpeza', 'estetica', 'Limpeza de pele', 75, 220, 'Limpeza profunda com hidratação.', IMG.estetica],
      ['spa-capilar', 'spa', 'Spa capilar', 90, 280, 'Ritual de limpeza, massagem e nutrição do couro cabeludo.', IMG.spa],
      ['massagem', 'spa', 'Massagem relaxante', 60, 200, 'Alívio da tensão com toque suave.', IMG.spa]
    ].map(function (s) {
      return { id: s[0], categoria: s[1], nome: s[2], duracaoMin: s[3], preco: s[4], descricao: s[5], imagem: img(s[6], 800), ativo: true };
    });

    var equipe = [
      ['ana', 'Ana Ribeiro', 'Hair expert & colorista', ['cabelo', 'tratamentos'], IMG.ana],
      ['bruna', 'Bruna Matos', 'Cabelo & beleza', ['cabelo', 'tratamentos', 'beleza'], IMG.bruna],
      ['carla', 'Carla Nunes', 'Nail designer', ['unhas'], IMG.carla],
      ['daniela', 'Daniela Costa', 'Estética & spa', ['estetica', 'spa', 'beleza'], IMG.daniela]
    ].map(function (e) {
      return { id: e[0], nome: e[1], especialidade: e[2], categorias: e[3], foto: img(e[4], 600), instagram: '@' + e[1].split(' ')[0].toLowerCase() + '.two' };
    });

    var horarios = { diasSemana: [1, 2, 3, 4, 5, 6], abre: '09:00', fecha: '20:00', intervaloMin: 30, bloqueios: [] };

    // Agendamentos: dias úteis a partir de hoje (até +6 dias).
    var hoje = new Date(window.TWO.store.agora());
    var dias = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i);
      if (horarios.diasSemana.indexOf(d.getDay()) !== -1) dias.push(ymd(d));
    }
    var porId = {};
    S.forEach(function (s) { porId[s.id] = s; });
    // [profissional, servicos, índice do dia útil, hora, status, cliente]
    var A = [
      ['ana', ['corte'], 0, '09:00', 'concluido', 'Marina Albuquerque'],
      ['bruna', ['escova'], 0, '15:00', 'confirmado', 'Camila Teixeira'],
      ['carla', ['manicure', 'pedicure'], 1, '14:00', 'confirmado', 'Renata Souza'],
      ['ana', ['mechas'], 1, '13:00', 'confirmado', 'Juliana Prado'],
      ['daniela', ['limpeza'], 2, '11:00', 'confirmado', 'Patrícia Lima'],
      ['bruna', ['sobrancelha'], 2, '16:00', 'pendente', 'Larissa Gomes'],
      ['ana', ['raiz'], 3, '09:30', 'confirmado', 'Beatriz Medeiros'],
      ['carla', ['gel'], 4, '10:00', 'confirmado', 'Fernanda Rocha'],
      ['daniela', ['spa-capilar'], 4, '15:00', 'pendente', 'Isabela Freitas'],
      ['bruna', ['corte'], 5, '13:00', 'cancelado', 'Tatiana Barros']
    ];
    var agendamentos = A.map(function (a, n) {
      var dur = 0, valor = 0;
      a[1].forEach(function (id) { dur += porId[id].duracaoMin; if (porId[id].preco !== null) valor += porId[id].preco; });
      return {
        id: 'ag-seed' + (n + 1), servicoIds: a[1], profissionalId: a[0], data: dias[a[2]], hora: a[3],
        duracaoMin: dur, valor: valor, status: a[4],
        cliente: { nome: a[5], whatsapp: '859' + (80000000 + n * 1111111) }, criadoEm: hoje.getTime()
      };
    }).concat(historico(hoje, S, equipe, horarios));

    var conteudo = {
      hero: {
        titulo: 'Conheça a experiência TWO.',
        subtitulo: 'Hair, color & design em Fortaleza.',
        cta: 'Agende seu momento',
        imagem: img(IMG.cabelo, 1600)
      },
      faixa: ['HAIR', 'COLOR', 'DESIGN'],
      sobre: {
        titulo: '7 anos de experiência TWO',
        texto: 'A TWO nasceu para ser a sua segunda casa. Aqui o acolhimento vem primeiro: cada atendimento é feito de pessoas e para pessoas, com tempo para ouvir, cuidar e entregar o resultado que você imaginou.',
        imagens: [img(IMG.salao, 1200), img(IMG.salao2, 900), img(IMG.cabelo2, 900)]
      },
      numeros: [{ valor: '7', rotulo: 'anos' }, { valor: '36,5 mil', rotulo: 'seguidores' }, { valor: '2.639', rotulo: 'publicações' }],
      galeria: [
        { imagem: img(IMG.cabelo, 800), categoria: 'cabelo', legenda: 'Loiro luminoso' },
        { imagem: img(IMG.cabelo2, 800), categoria: 'cabelo', legenda: 'Ondas naturais' },
        { imagem: img(IMG.cabelo3, 800), categoria: 'cabelo', legenda: 'Brilho e movimento' },
        { imagem: img(IMG.cabelo4, 800), categoria: 'cabelo', legenda: 'Coloração de raiz' },
        { imagem: img(IMG.unhas, 800), categoria: 'unhas', legenda: 'Nude delicado' },
        { imagem: img(IMG.unhas2, 800), categoria: 'unhas', legenda: 'Alongamento em gel' },
        { imagem: img(IMG.estetica, 800), categoria: 'estetica', legenda: 'Pele iluminada' },
        { imagem: img(IMG.spa, 800), categoria: 'estetica', legenda: 'Ritual de cuidado' },
        { imagem: img(IMG.beleza, 800), categoria: 'estetica', legenda: 'Olhar marcante' }
      ],
      depoimentos: [
        { texto: 'Aqui é a minha segunda casinha. Sempre saio de lá me sentindo linda e muito bem cuidada.', autor: 'Cliente TWO (exemplo)' },
        { texto: 'O melhor salão que já frequentei: atendimento impecável e resultado do jeito que eu queria.', autor: 'Cliente TWO (exemplo)' },
        { texto: 'Me sinto segura na cadeira. Dá para confiar em cada detalhe do trabalho da equipe.', autor: 'Cliente TWO (exemplo)' }
      ],
      dicas: [
        { titulo: 'Hidratação semanal', texto: 'Uma máscara por semana mantém os fios macios e protege a cor.', imagem: img(IMG.trat, 800) },
        { titulo: 'Proteja o loiro', texto: 'Use shampoo matizador uma vez por semana para manter o tom.', imagem: img(IMG.cabelo, 800) },
        { titulo: 'Unhas fortes', texto: 'Hidrate as cutículas todos os dias com óleo próprio.', imagem: img(IMG.unhas, 800) }
      ],
      contato: {
        endereco: 'Pátio Dom Luís, Térreo, Fortaleza (CE)',
        whatsapp: '5585981822504',
        instagram: 'twohdesign',
        mapaUrl: 'https://www.google.com/maps?q=P%C3%A1tio+Dom+Lu%C3%ADs+Fortaleza&output=embed'
      }
    };

    return { servicos: S, categorias: categorias, equipe: equipe, agendamentos: agendamentos, horarios: horarios, conteudo: conteudo };
  }

  window.TWO.seed = seed;
})();
