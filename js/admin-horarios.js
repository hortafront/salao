// Horários de funcionamento: dias, expediente, intervalo e datas bloqueadas.
(function () {
  var el = window.TWO.ui.el;
  var ST = window.TWO.store;
  var A = window.TWO.admin;
  var F = window.TWO.format;
  var DIAS = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];

  var form = document.getElementById('form-horarios');
  var h = ST.getObj('horarios');
  var bloqueios = (h.bloqueios || []).slice();

  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function hojeStr() { var d = ST.agora(); return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }

  // ----- dias da semana (lidos explicitamente, sempre como array de números) -----
  var gDias = document.getElementById('h-dias');
  DIAS.forEach(function (d) {
    var id = 'dia-' + d[0];
    gDias.appendChild(el('label', { class: 'chip-dia', for: id },
      el('input', { type: 'checkbox', id: id, name: 'diasSemana', value: String(d[0]), checked: h.diasSemana.indexOf(d[0]) !== -1 }),
      el('span', null, d[1])));
  });
  function diasMarcados() {
    return Array.prototype.filter.call(form.querySelectorAll('input[name="diasSemana"]'), function (c) { return c.checked; })
      .map(function (c) { return Number(c.value); }).sort();
  }

  form.elements.abre.value = h.abre;
  form.elements.fecha.value = h.fecha;
  form.elements.intervaloMin.value = String(h.intervaloMin);
  var novo = form.elements.novoBloqueio;
  novo.min = hojeStr();

  // ----- bloqueios -----
  var ul = document.getElementById('h-bloqueios');
  function desenharBloqueios() {
    ul.textContent = '';
    if (!bloqueios.length) { ul.appendChild(el('li', { class: 'vazio-linha' }, 'Nenhuma data bloqueada.')); return; }
    bloqueios.slice().sort().forEach(function (d) {
      ul.appendChild(el('li', null,
        el('span', null, F.dataLonga(d) + ' · ' + F.dataCurta(d)),
        el('button', { type: 'button', class: 'btn btn--contorno', 'aria-label': 'Remover ' + F.dataCurta(d), onClick: function () {
          bloqueios = bloqueios.filter(function (x) { return x !== d; });
          desenharBloqueios();
        } }, 'Remover')));
    });
  }
  function adicionar() {
    var v = novo.value;
    var erro = !/^\d{4}-\d{2}-\d{2}$/.test(v) ? 'Escolha uma data.' : v < hojeStr() ? 'Escolha uma data a partir de hoje.' : bloqueios.indexOf(v) !== -1 ? 'Essa data já está bloqueada.' : '';
    if (A.mostrarErros(form, erro ? { novoBloqueio: erro } : {})) return;
    bloqueios.push(v);
    novo.value = '';
    desenharBloqueios();
  }
  document.getElementById('h-adicionar').addEventListener('click', adicionar);
  novo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } });

  // ----- salvar -----
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = A.formParaObjeto(form);
    var erros = {};
    if (!v.abre) erros.abre = 'Informe a abertura.';
    if (!v.fecha) erros.fecha = 'Informe o fechamento.';
    else if (v.abre && v.fecha <= v.abre) erros.fecha = 'O fechamento precisa ser depois da abertura.';
    if (A.mostrarErros(form, erros)) return;
    ST.setObj('horarios', Object.assign({}, ST.getObj('horarios'), {
      diasSemana: diasMarcados(), abre: v.abre, fecha: v.fecha, intervaloMin: Number(v.intervaloMin), bloqueios: bloqueios.slice().sort()
    }));
    A.toast('Horários salvos');
  });
  desenharBloqueios();
})();
