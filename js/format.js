(function () {
  window.TWO = window.TWO || {};
  var NUMERO_FIXO = '5585981822504';
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var nf = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function partes(data) {
    var p = String(data).split('-').map(Number);
    return { a: p[0], m: p[1], d: p[2], dow: new Date(p[0], p[1] - 1, p[2]).getDay() };
  }
  function dois(n) { return (n < 10 ? '0' : '') + n; }

  function moeda(valor) {
    if (valor === null || valor === undefined) return 'Sob consulta';
    return nf.format(valor).replace(/[  ]/g, ' ');
  }
  // Valor curto para cartões e gráficos: R$ 850 · R$ 21,4 mil · R$ 1,3 mi.
  var nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  function moedaCurta(valor) {
    var v = Number(valor) || 0;
    if (Math.abs(v) < 1000) return 'R$ ' + Math.round(v);
    if (Math.abs(v) < 1000000) return 'R$ ' + nf1.format(v / 1000) + ' mil';
    return 'R$ ' + nf1.format(v / 1000000) + ' mi';
  }
  function dataLonga(data) {
    var p = partes(data);
    return DIAS[p.dow] + ', ' + p.d + ' de ' + MESES[p.m - 1];
  }
  function dataCurta(data) {
    var p = partes(data);
    return dois(p.d) + '/' + dois(p.m);
  }
  function duracao(min) {
    var h = Math.floor(min / 60), m = min % 60;
    if (h === 0) return m + ' min';
    return m === 0 ? h + 'h' : h + 'h' + dois(m);
  }
  function mascaraWhats(txt) {
    var d = String(txt || '').replace(/\D/g, '').slice(0, 11);
    if (d.length === 0) return '';
    if (d.length <= 2) return '(' + d;
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function mascaraCPF(txt) {
    var d = String(txt || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return d.slice(0, 3) + '.' + d.slice(3);
    if (d.length <= 9) return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6);
    return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9);
  }
  // Confere os dois dígitos verificadores; recusa sequências repetidas (111.111.111-11).
  function cpfValido(txt) {
    var d = String(txt || '').replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    function dv(n) {
      var soma = 0;
      for (var i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
      var r = (soma * 10) % 11;
      return r === 10 ? 0 : r;
    }
    return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
  }
  function emailValido(txt) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(txt || '').trim());
  }
  // waLink(texto) fala com o salão; waLink(texto, numero) fala com outro número (ex.: a cliente).
  function waLink(texto, numeroDestino) {
    var numero = numeroDestino || NUMERO_FIXO;
    if (!numeroDestino) try {
      var c = window.TWO.store && window.TWO.store.getObj('conteudo');
      if (c && c.contato && c.contato.whatsapp) numero = c.contato.whatsapp;
    } catch (e) { /* usa o número fixo */ }
    return 'https://wa.me/' + numero + '?text=' + encodeURIComponent(texto);
  }

  window.TWO.format = { moeda: moeda, moedaCurta: moedaCurta, dataLonga: dataLonga, dataCurta: dataCurta, duracao: duracao, mascaraWhats: mascaraWhats, mascaraCPF: mascaraCPF, cpfValido: cpfValido, emailValido: emailValido, waLink: waLink };
})();
