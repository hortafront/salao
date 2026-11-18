// Gráficos do admin desenhados à mão: colunas e área em SVG, barras horizontais em HTML.
// O SVG é desenhado na largura real do contêiner (1 unidade = 1 px) para o texto não encolher no celular.
(function () {
  window.TWO = window.TWO || {};
  var NS = 'http://www.w3.org/2000/svg';
  var VAZIO = 'Sem atendimentos concluídos neste período.';
  var ALTURA = 240, TOPO = 26, BASE = 30;

  function s(tag, attrs, texto) {
    var no = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { no.setAttribute(k, String(attrs[k])); });
    if (texto !== undefined) no.textContent = texto;
    return no;
  }
  function vazio() {
    var p = document.createElement('p');
    p.className = 'vazio-grafico';
    p.textContent = VAZIO;
    return p;
  }
  function semDados(itens) { return !itens.length || itens.every(function (i) { return !i.valor; }); }
  function resumo(nome, itens, formato) {
    return nome + ': ' + itens.map(function (i) { return (i.titulo || i.rotulo) + ' ' + formato(i.valor); }).join('; ');
  }
  // Rótulos do eixo: no máximo 12 e com pelo menos 40 px entre eles.
  function passoRotulo(n, faixa) { return Math.max(1, Math.ceil(n / 12), Math.ceil(40 / faixa)); }

  function base(largura, nome, itens, formato) {
    var svg = s('svg', { viewBox: '0 0 ' + largura + ' ' + ALTURA, width: largura, height: ALTURA, role: 'img', class: 'grafico' });
    svg.setAttribute('aria-label', resumo(nome, itens, formato));
    svg.appendChild(s('line', { x1: 0, x2: largura, y1: ALTURA - BASE + 0.5, y2: ALTURA - BASE + 0.5, class: 'g-base' }));
    return svg;
  }
  function geometria(itens, largura) {
    var max = Math.max.apply(null, itens.map(function (i) { return i.valor; }));
    var util = ALTURA - TOPO - BASE;
    var faixa = largura / itens.length;
    return {
      faixa: faixa,
      cx: function (k) { return faixa * k + faixa / 2; },
      y: function (v) { return ALTURA - BASE - (max ? v / max * util : 0); },
      passo: passoRotulo(itens.length, faixa)
    };
  }
  function eixo(svg, g, itens) {
    itens.forEach(function (it, k) {
      if (k % g.passo) return;
      svg.appendChild(s('text', { x: g.cx(k), y: ALTURA - 9, 'text-anchor': 'middle', class: 'eixo' }, it.rotulo));
    });
  }

  // colunas(itens [{rotulo, titulo, valor}], formato, largura, nome) → <svg> com rect[data-mes]
  function colunas(itens, formato, largura, nome) {
    if (semDados(itens)) return vazio();
    var svg = base(largura, nome, itens, formato);
    var g = geometria(itens, largura);
    var w = Math.max(2, Math.min(g.faixa * 0.56, 56));
    var comValor = g.faixa >= 64;
    itens.forEach(function (it, k) {
      var y = g.y(it.valor);
      var r = s('rect', { x: g.cx(k) - w / 2, y: y, width: w, height: ALTURA - BASE - y, class: 'g-coluna', 'data-mes': it.chave || it.rotulo });
      r.appendChild(s('title', null, (it.titulo || it.rotulo) + ': ' + formato(it.valor)));
      svg.appendChild(r);
      if (comValor && it.valor) svg.appendChild(s('text', { x: g.cx(k), y: y - 8, 'text-anchor': 'middle', class: 'g-valor' }, formato(it.valor)));
    });
    eixo(svg, g, itens);
    return svg;
  }

  // area(itens, formato, largura, nome) → <svg> com linha, área e circle[data-mes]
  function area(itens, formato, largura, nome) {
    if (semDados(itens)) return vazio();
    var svg = base(largura, nome, itens, formato);
    var g = geometria(itens, largura);
    var pts = itens.map(function (it, k) { return [g.cx(k), g.y(it.valor)]; });
    var linha = pts.map(function (p, k) { return (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var chao = ALTURA - BASE;
    svg.appendChild(s('path', { d: linha + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + chao + ' L' + pts[0][0].toFixed(1) + ' ' + chao + ' Z', class: 'g-area' }));
    svg.appendChild(s('path', { d: linha, class: 'g-linha' }));
    var comValor = g.faixa >= 30;
    itens.forEach(function (it, k) {
      var c = s('circle', { cx: pts[k][0], cy: pts[k][1], r: itens.length > 24 ? 2 : 3.5, class: 'g-ponto', 'data-mes': it.chave || it.rotulo });
      c.appendChild(s('title', null, (it.titulo || it.rotulo) + ': ' + formato(it.valor)));
      svg.appendChild(c);
      if (comValor) svg.appendChild(s('text', { x: pts[k][0], y: pts[k][1] - 10, 'text-anchor': 'middle', class: 'g-valor' }, formato(it.valor)));
    });
    eixo(svg, g, itens);
    return svg;
  }

  // barras(itens [{rotulo, valor}], formato, nome) → <ul> de barras horizontais
  function barras(itens, formato, nome) {
    if (semDados(itens)) return vazio();
    var max = Math.max.apply(null, itens.map(function (i) { return i.valor; }));
    var ul = document.createElement('ul');
    ul.className = 'g-barras';
    ul.setAttribute('role', 'img');
    ul.setAttribute('aria-label', resumo(nome, itens, formato));
    itens.forEach(function (it) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="g-nome"></span><span class="valor"></span><span class="barra"><i></i></span>';
      li.querySelector('.g-nome').textContent = it.rotulo;
      li.querySelector('.valor').textContent = formato(it.valor);
      li.querySelector('i').style.width = (max ? it.valor / max * 100 : 0) + '%';
      ul.appendChild(li);
    });
    return ul;
  }

  window.TWO.graficos = { colunas: colunas, area: area, barras: barras };
})();
