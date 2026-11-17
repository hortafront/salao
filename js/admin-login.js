// Login fictício do admin (admin / two2026). Sessão em sessionStorage['two:sessao'].
(function () {
  var USUARIO = 'admin', SENHA = 'two2026';

  function sessaoAberta() {
    try { return window.sessionStorage.getItem('two:sessao') === '1'; } catch (e) { return false; }
  }
  if (sessaoAberta()) { location.replace('index.html'); return; }

  var foto = document.querySelector('[data-login-foto]');
  if (foto) {
    try { foto.src = window.TWO.store.getObj('conteudo').hero.imagem; } catch (e) { /* sem foto: fica o fundo escuro */ }
    window.TWO.ui.imgFallback(foto);
  }

  var form = document.querySelector('.login__form');
  var erro = document.querySelector('[data-login-erro]');
  var usuario = form.elements.usuario, senha = form.elements.senha;

  var olho = document.querySelector('[data-login-olho]');
  olho.addEventListener('click', function () {
    var mostrar = senha.type === 'password';
    senha.type = mostrar ? 'text' : 'password';
    olho.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
    olho.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
  });

  function falhar(msg, campos) {
    erro.textContent = msg;
    [usuario, senha].forEach(function (c) {
      if (campos.indexOf(c) !== -1) c.setAttribute('aria-invalid', 'true');
      else c.removeAttribute('aria-invalid');
    });
    campos[0].focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var u = usuario.value.trim(), s = senha.value;
    if (!u || !s) {
      falhar('Preencha usuário e senha para entrar.', [!u ? usuario : null, !s ? senha : null].filter(Boolean));
      return;
    }
    if (u !== USUARIO || s !== SENHA) {
      falhar('Usuário ou senha inválidos. Confira os dados de demonstração abaixo.', [usuario, senha]);
      senha.select();
      return;
    }
    try { window.sessionStorage.setItem('two:sessao', '1'); } catch (err) { /* sem sessão disponível */ }
    location.href = 'index.html';
  });
})();
