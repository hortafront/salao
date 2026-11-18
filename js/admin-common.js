// Partes comuns do admin: guarda de sessão, sidebar, toasts, modal de confirmação e helpers de formulário.
(function () {
  window.TWO = window.TWO || {};

  // ---------- TWO.ui (mesma implementação em site-common.js; definida só se ausente) ----------
  if (!window.TWO.ui) {
    var el = function (tag, attrs) {
      var no = document.createElement(tag);
      Object.keys(attrs || {}).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') no.className = v;
        else if (k === 'text') no.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(no.style, v);
        else if (k === 'dataset' && typeof v === 'object') Object.assign(no.dataset, v);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') no.addEventListener(k.slice(2).toLowerCase(), v);
        else no.setAttribute(k, v === true ? '' : String(v));
      });
      (function anexar(filhos) {
        filhos.forEach(function (f) {
          if (f === null || f === undefined || f === false) return;
          if (Array.isArray(f)) anexar(f);
          else if (typeof f === 'object' && f.nodeType) no.appendChild(f);
          else no.appendChild(document.createTextNode(String(f)));
        });
      })(Array.prototype.slice.call(arguments, 2));
      return no;
    };
    var marcarQuebrada = function (img) { img.classList.add('img--quebrada'); };
    var imgFallback = function (img) {
      if (!img || img.tagName !== 'IMG') return;
      if (img.complete && img.getAttribute('src') && img.naturalWidth === 0) marcarQuebrada(img);
      else img.addEventListener('error', function () { marcarQuebrada(img); }, { once: true });
    };
    // Rede de segurança: qualquer <img> que falhar fica oculta mantendo o espaço (fundo --areia).
    document.addEventListener('error', function (e) {
      if (e.target && e.target.tagName === 'IMG') marcarQuebrada(e.target);
    }, true);
    window.TWO.ui = { el: el, imgFallback: imgFallback };
  }

  var h = window.TWO.ui.el;
  var SESSAO = 'two:sessao';
  var AVISO = 'two:aviso'; // toast que sobrevive a um reload

  function ss(acao, chave, valor) {
    try {
      if (acao === 'get') return window.sessionStorage.getItem(chave);
      if (acao === 'set') window.sessionStorage.setItem(chave, valor);
      if (acao === 'del') window.sessionStorage.removeItem(chave);
    } catch (e) { /* sessionStorage indisponível */ }
    return null;
  }

  // ---------- sessão ----------
  function guard() {
    if (ss('get', SESSAO) === '1') return true;
    document.documentElement.style.visibility = 'hidden'; // nada do painel aparece antes do redirecionamento
    location.replace('login.html');
    return false;
  }
  function sair() {
    ss('del', SESSAO);
    location.replace('login.html');
  }

  // ---------- ícones ----------
  var NS = 'http://www.w3.org/2000/svg';
  function icone(formas, tam) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'ico');
    svg.setAttribute('width', tam || 18);
    svg.setAttribute('height', tam || 18);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    formas.forEach(function (f) {
      var no = document.createElementNS(NS, f[0]);
      Object.keys(f[1]).forEach(function (k) { no.setAttribute(k, f[1][k]); });
      svg.appendChild(no);
    });
    return svg;
  }
  function p(d) { return ['path', { d: d }]; }
  var ICONES = {
    painel: [['rect', { x: 3.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 3.5, width: 7, height: 7 }], ['rect', { x: 3.5, y: 13.5, width: 7, height: 7 }], ['rect', { x: 13.5, y: 13.5, width: 7, height: 7 }]],
    agenda: [['rect', { x: 3.5, y: 5, width: 17, height: 15.5 }], p('M3.5 9.5h17M8 3v4M16 3v4')],
    horarios: [['circle', { cx: 12, cy: 12, r: 8.5 }], p('M12 7.5V12l3 2')],
    servicos: [['circle', { cx: 6.5, cy: 6.5, r: 2.75 }], ['circle', { cx: 6.5, cy: 17.5, r: 2.75 }], p('M8.5 8.5 20 19M8.5 15.5 20 5')],
    equipe: [['circle', { cx: 9, cy: 8, r: 3.5 }], p('M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5'), p('M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.1 2.4 3.5 5.2')],
    conteudo: [p('M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16v4z'), p('M13.5 6.5l4 4')],
    relatorios: [p('M3.5 20.5h17'), ['rect', { x: 5.5, y: 12, width: 3, height: 6 }], ['rect', { x: 10.5, y: 6, width: 3, height: 12 }], ['rect', { x: 15.5, y: 9, width: 3, height: 9 }]],
    externo: [p('M14 4h6v6M20 4l-9 9M18 14v6H4V6h6')],
    restaurar: [p('M4 12a8 8 0 1 0 2.4-5.7L4 8.5'), p('M4 4v4.5h4.5')],
    sair: [p('M10 4H4v16h6M15 8l4 4-4 4M19 12H9')],
    menu: [p('M4 7h16M4 12h16M4 17h16')]
  };
  var PAGINAS = [
    { texto: 'Painel', href: 'index.html', icone: 'painel' },
    { texto: 'Agendamentos', href: 'agendamentos.html', icone: 'agenda', pendentes: true },
    { texto: 'Relatórios', href: 'relatorios.html', icone: 'relatorios' },
    { texto: 'Horários', href: 'horarios.html', icone: 'horarios' },
    { texto: 'Serviços', href: 'servicos.html', icone: 'servicos' },
    { texto: 'Equipe', href: 'equipe.html', icone: 'equipe' },
    { texto: 'Conteúdo', href: 'conteudo.html', icone: 'conteudo' }
  ];

  function dois(n) { return (n < 10 ? '0' : '') + n; }
  function hoje() {
    var d = window.TWO.store.agora();
    return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
  }
  // Recalcula o contador de pendentes (de hoje em diante) ao lado de "Agendamentos".
  function atualizarPendentes() {
    var badge = document.querySelector('[data-admin-sidebar] .admin-nav__contador');
    if (!badge) return;
    var d = hoje();
    var n = window.TWO.store.list('agendamentos').filter(function (a) { return a.status === 'pendente' && a.data >= d; }).length;
    badge.textContent = n ? String(n) : '';
    badge.hidden = !n;
    badge.setAttribute('aria-label', n + (n === 1 ? ' pendente' : ' pendentes'));
  }

  function renderSidebar(slot) {
    slot.classList.add('admin-sidebar');
    var atual = location.pathname.split('/').pop() || 'index.html';
    var botao = h('button', { class: 'admin-sidebar__menu', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'admin-nav', 'aria-label': 'Abrir menu' }, icone(ICONES.menu, 24));
    var nav = h('nav', { class: 'admin-nav', id: 'admin-nav', 'aria-label': 'Administração' },
      PAGINAS.map(function (pg) {
        return h('a', { href: pg.href, 'aria-current': pg.href === atual ? 'page' : null },
          icone(ICONES[pg.icone]), pg.texto,
          pg.pendentes ? h('span', { class: 'admin-nav__contador', hidden: true }) : null);
      }),
      h('div', { class: 'admin-nav__rodape' },
        h('a', { href: '../index.html', target: '_blank', rel: 'noopener' }, icone(ICONES.externo, 16), 'Ver site', h('span', { class: 'sr-only' }, ' (abre em nova aba)')),
        h('button', { type: 'button', 'data-acao': 'restaurar' }, icone(ICONES.restaurar, 16), 'Restaurar dados de exemplo'),
        h('button', { type: 'button', 'data-acao': 'sair' }, icone(ICONES.sair, 16), 'Sair'))
    );
    slot.replaceChildren(
      h('div', { class: 'admin-sidebar__topo' },
        h('a', { class: 'logo', href: 'index.html', 'aria-label': 'TWO Hair Design, painel' }, h('b', null, 'TWO'), h('small', null, 'HAIR DESIGN')),
        botao),
      nav
    );
    botao.addEventListener('click', function () {
      var abrir = botao.getAttribute('aria-expanded') !== 'true';
      botao.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
      slot.classList.toggle('aberta', abrir);
    });
    nav.querySelector('[data-acao="sair"]').addEventListener('click', sair);
    nav.querySelector('[data-acao="restaurar"]').addEventListener('click', function () {
      confirmar('Os serviços, a equipe, os textos do site e os agendamentos voltam ao exemplo inicial. O que foi alterado aqui será perdido.', {
        titulo: 'Restaurar dados de exemplo?', botao: 'Restaurar'
      }).then(function (ok) {
        if (!ok) return;
        window.TWO.store.reset();
        ss('set', AVISO, 'Dados de exemplo restaurados.'); // o toast aparece depois do reload
        location.reload();
      });
    });
    atualizarPendentes();
  }

  // ---------- toast ----------
  function regiaoToasts() {
    var r = document.querySelector('.toasts');
    if (!r) {
      r = h('div', { class: 'toasts', 'aria-live': 'polite' });
      document.body.appendChild(r);
    }
    return r;
  }
  // toast(msg, tipo, {link: {texto, href}}): com link, fica mais tempo na tela.
  function toast(msg, tipo, opts) {
    tipo = tipo === 'erro' ? 'erro' : 'ok';
    var link = opts && opts.link;
    var t = h('div', { class: 'toast toast--' + tipo, role: tipo === 'erro' ? 'alert' : 'status' }, h('span', null, msg),
      link ? h('a', { href: link.href, target: '_blank', rel: 'noopener' }, link.texto) : null);
    regiaoToasts().appendChild(t);
    setTimeout(function () {
      t.classList.add('toast--saindo');
      setTimeout(function () { t.remove(); }, 300);
    }, link ? 10000 : tipo === 'erro' ? 5000 : 3200);
    return t;
  }

  // ---------- confirmação (modal acessível) ----------
  // confirmar(msg, {titulo, botao='Confirmar', cancelar='Cancelar'}) → Promise<boolean>
  function confirmar(msg, opts) {
    opts = opts || {};
    return new Promise(function (resolver) {
      var antes = document.activeElement;
      var id = 'modal-' + Date.now().toString(36);
      var ok = h('button', { class: 'btn btn--primario', type: 'button' }, opts.botao || 'Confirmar');
      var nao = h('button', { class: 'btn btn--contorno', type: 'button' }, opts.cancelar || 'Cancelar');
      var caixa = h('div', { class: 'modal__caixa', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id + '-t', 'aria-describedby': id + '-m' },
        h('h2', { class: 'modal__titulo', id: id + '-t' }, opts.titulo || 'Tem certeza?'),
        h('p', { class: 'modal__texto', id: id + '-m' }, msg),
        h('div', { class: 'modal__acoes' }, nao, ok));
      var modal = h('div', { class: 'modal' }, caixa);

      function fechar(valor) {
        document.removeEventListener('keydown', teclas, true);
        modal.remove();
        if (antes && antes.focus) antes.focus();
        resolver(valor);
      }
      function teclas(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(false); }
        else if (e.key === 'Tab') {
          e.preventDefault();
          (document.activeElement === ok ? nao : ok).focus();
        }
      }
      ok.addEventListener('click', function () { fechar(true); });
      nao.addEventListener('click', function () { fechar(false); });
      modal.addEventListener('click', function (e) { if (e.target === modal) fechar(false); });
      document.addEventListener('keydown', teclas, true);
      document.body.appendChild(modal);
      ok.focus();
    });
  }

  // ---------- formulários ----------
  // Campos com name → objeto. Checkbox único → boolean; grupo de checkboxes / select múltiplo → array; demais → string.
  function formParaObjeto(form) {
    var obj = {};
    var porNome = {};
    Array.prototype.forEach.call(form.elements, function (c) {
      if (!c.name || c.disabled || c.type === 'submit' || c.type === 'button') return;
      (porNome[c.name] = porNome[c.name] || []).push(c);
    });
    Object.keys(porNome).forEach(function (nome) {
      var cs = porNome[nome], c = cs[0];
      if (c.type === 'checkbox') {
        obj[nome] = cs.length === 1 ? c.checked : cs.filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      } else if (c.type === 'radio') {
        var marcado = cs.filter(function (x) { return x.checked; })[0];
        obj[nome] = marcado ? marcado.value : '';
      } else if (c.tagName === 'SELECT' && c.multiple) {
        obj[nome] = Array.prototype.filter.call(c.options, function (o) { return o.selected; }).map(function (o) { return o.value; });
      } else {
        obj[nome] = c.value;
      }
    });
    return obj;
  }

  // mostrarErros(form, {campo: msg}) → nº de erros. Limpa os anteriores; foca o primeiro campo inválido.
  function mostrarErros(form, erros) {
    erros = erros || {};
    form.querySelectorAll('[aria-invalid]').forEach(function (c) { c.removeAttribute('aria-invalid'); });
    form.querySelectorAll('.campo__erro').forEach(function (e) { e.textContent = ''; });
    var primeiro = null, n = 0;
    Object.keys(erros).forEach(function (nome) {
      var campos = form.querySelectorAll('[name="' + nome.replace(/"/g, '\\"') + '"]');
      if (!campos.length || !erros[nome]) return;
      n++;
      var c = campos[0];
      campos.forEach(function (x) { x.setAttribute('aria-invalid', 'true'); });
      var bloco = c.closest('.campo') || c.parentElement;
      var msg = bloco.querySelector('.campo__erro');
      if (!msg) { msg = h('p', { class: 'campo__erro' }); bloco.appendChild(msg); }
      if (!msg.id) msg.id = (c.id || 'campo-' + nome) + '-erro';
      msg.textContent = erros[nome];
      campos.forEach(function (x) {
        var desc = (x.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
        if (desc.indexOf(msg.id) === -1) desc.push(msg.id);
        x.setAttribute('aria-describedby', desc.join(' '));
      });
      if (!primeiro) primeiro = c;
    });
    if (primeiro) primeiro.focus();
    return n;
  }

  window.TWO.admin = {
    guard: guard, sair: sair, toast: toast, confirmar: confirmar,
    formParaObjeto: formParaObjeto, mostrarErros: mostrarErros, atualizarPendentes: atualizarPendentes
  };

  // Toda página do admin, exceto o login, exige sessão (antes de desenhar qualquer coisa).
  var ehLogin = /(^|\/)login\.html$/.test(location.pathname);
  var liberado = ehLogin || guard();

  function iniciar() {
    if (!liberado) return;
    var slot = document.querySelector('[data-admin-sidebar]');
    if (slot) renderSidebar(slot);
    var aviso = ss('get', AVISO);
    if (aviso) { ss('del', AVISO); toast(aviso); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
