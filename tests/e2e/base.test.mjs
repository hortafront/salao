import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, url, semRolagemHorizontal, loginAdmin, lerStore, gravarStore } from './helpers.mjs';

const SITE = ['index.html', 'servicos.html', 'agendar.html'];
const ADMIN = ['admin/index.html', 'admin/agendamentos.html', 'admin/horarios.html', 'admin/servicos.html', 'admin/equipe.html', 'admin/conteudo.html'];

test('todas as 10 páginas abrem sem erros de console', async () => {
  for (const caminho of [...SITE, 'admin/login.html']) {
    const { page, erros, fechar } = await abrir(caminho);
    await page.waitForLoadState('networkidle');
    assert.deepEqual(erros, [], caminho);
    await fechar();
  }
  for (const caminho of ADMIN) {
    const { page, erros, fechar } = await abrir('admin/login.html');
    await loginAdmin(page);
    await page.goto(url(caminho));
    await page.waitForLoadState('networkidle');
    assert.ok(page.url().endsWith(caminho), `${caminho} não deveria redirecionar com sessão`);
    assert.equal(await page.locator('[data-admin-sidebar] nav a').count() >= 6, true, caminho);
    assert.deepEqual(erros, [], caminho);
    await fechar();
  }
});

test('header e footer renderizados', async () => {
  const { page, fechar } = await abrir('index.html');
  assert.equal(await page.locator('[data-two-header] a[href="agendar.html"]').count() >= 1, true);
  for (const href of ['index.html#experiencia', 'servicos.html', 'index.html#equipe', 'index.html#galeria', 'index.html#contato']) {
    assert.equal(await page.locator(`[data-two-header] a[href="${href}"]`).count() >= 1, true, href);
  }
  const rodape = await page.locator('[data-two-footer]').innerText();
  assert.match(rodape, /Pátio Dom Luís/);
  assert.match(rodape, /Seg a sáb · 09h às 20h/);
  assert.equal(await page.locator('[data-two-footer] a[href="admin/login.html"]').innerText(), 'Área do salão');

  // o texto do horário acompanha o store
  await gravarStore(page, 'horarios', { diasSemana: [1, 2, 3, 5], abre: '10:30', fecha: '19:00', intervaloMin: 30, bloqueios: [] });
  assert.equal(await page.evaluate(() => TWO.site.horarioTexto()), 'Seg a qua, sex · 10h30 às 19h');
  await fechar();
});

test('header fica sólido ao rolar', async () => {
  const { page, fechar } = await abrir('index.html', { reducedMotion: 'reduce' });
  await page.evaluate(() => { document.querySelector('main').style.minHeight = '3000px'; });
  const header = page.locator('.header');
  assert.equal(await header.evaluate((h) => h.classList.contains('header--solido')), false);
  await page.mouse.wheel(0, 400);
  await page.waitForFunction(() => document.querySelector('.header').classList.contains('header--solido'));
  await fechar();
});

test('WhatsApp flutuante', async () => {
  for (const caminho of SITE) {
    const { page, fechar } = await abrir(caminho);
    const href = await page.locator('a.wa-flutuante').getAttribute('href');
    assert.ok(href.startsWith('https://wa.me/5585981822504?text=Ol%C3%A1!%20Vim%20pelo%20site'), href);
    await fechar();
  }
});

test('menu mobile abre e fecha', async () => {
  const { page, fechar } = await abrir('index.html', { largura: 360, altura: 740 });
  const botao = page.locator('[data-two-header] button[aria-expanded]');
  const link = page.locator('#menu-mobile a[href="servicos.html"]');
  assert.equal(await botao.getAttribute('aria-expanded'), 'false');
  assert.equal(await link.isVisible(), false);
  await botao.click();
  assert.equal(await botao.getAttribute('aria-expanded'), 'true');
  await link.waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  assert.equal(await botao.getAttribute('aria-expanded'), 'false');
  await link.waitFor({ state: 'hidden' });
  await botao.click();
  await page.locator('#menu-mobile button[aria-label="Fechar menu"]').click();
  assert.equal(await botao.getAttribute('aria-expanded'), 'false');
  await fechar();
});

test('guarda do admin', async () => {
  const { page, fechar } = await abrir('admin/index.html');
  await page.waitForURL(/admin\/login\.html$/);
  assert.ok(page.url().endsWith('admin/login.html'));
  await fechar();
});

test('login', async () => {
  const { page, erros, fechar } = await abrir('admin/login.html');
  await page.fill('input[name="usuario"]', 'admin');
  await page.fill('input[name="senha"]', 'errada');
  await page.click('button[type="submit"]');
  await page.getByText('Usuário ou senha inválidos').waitFor();
  assert.ok(page.url().endsWith('admin/login.html'));
  assert.equal(await page.locator('input[name="senha"]').getAttribute('aria-invalid'), 'true');

  await page.fill('input[name="senha"]', 'two2026');
  await Promise.all([page.waitForURL(/admin\/index\.html$/), page.click('button[type="submit"]')]);
  await page.locator('[data-admin-sidebar] a[href="agendamentos.html"]').waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('two:sessao')), '1');

  // com sessão, o login leva direto ao painel; "Sair" encerra a sessão
  await page.goto(url('admin/login.html'));
  await page.waitForURL(/admin\/index\.html$/);
  await Promise.all([page.waitForURL(/admin\/login\.html$/), page.getByRole('button', { name: 'Sair' }).click()]);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('two:sessao')), null);
  assert.deepEqual(erros, []);
  await fechar();
});

test('restaurar dados de exemplo', async () => {
  const { page, fechar } = await abrir('admin/login.html');
  await loginAdmin(page);
  await gravarStore(page, 'servicos', []);
  const restaurar = page.getByRole('button', { name: 'Restaurar dados de exemplo' });

  // Esc cancela e devolve o foco
  await restaurar.click();
  const dialogo = page.getByRole('dialog');
  await dialogo.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Restaurar');
  await page.keyboard.press('Escape');
  await dialogo.waitFor({ state: 'detached' });
  assert.equal((await lerStore(page, 'servicos')).length, 0);

  await restaurar.click();
  await Promise.all([page.waitForEvent('load'), dialogo.getByRole('button', { name: 'Restaurar' }).click()]);
  assert.equal((await lerStore(page, 'servicos')).length, 14);
  await page.locator('.toast').getByText('Dados de exemplo restaurados').waitFor();
  await fechar();
});

test('sem CDN o conteúdo fica visível (sem html.has-anim)', async () => {
  const { page, erros, fechar } = await abrir('index.html', { bloquearCdn: true });
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-anim')), false);
  assert.equal(await page.evaluate(() => TWO.anim.ativo), false);
  assert.deepEqual(erros.filter((e) => !e.includes('net::ERR')), []);
  await fechar();

  const comCdn = await abrir('index.html');
  await comCdn.page.waitForFunction(() => document.documentElement.classList.contains('has-anim'));
  await comCdn.fechar();

  const reduzido = await abrir('index.html', { reducedMotion: 'reduce' });
  await reduzido.page.waitForLoadState('networkidle');
  assert.equal(await reduzido.page.evaluate(() => document.documentElement.classList.contains('has-anim')), false);
  await reduzido.fechar();
});

test('alvos de toque ≥ 44px no rodapé e no login (360px)', async () => {
  const baixos = (page, seletor) => page.$$eval(seletor, (els) => els
    .map((e) => ({ alvo: e.textContent.trim() || e.getAttribute('aria-label') || e.tagName, altura: e.getBoundingClientRect().height }))
    .filter((r) => r.altura < 44));
  for (const caminho of SITE) {
    const { page, fechar } = await abrir(caminho, { largura: 360 });
    assert.ok(await page.locator('[data-two-footer] a').count() > 0, caminho);
    assert.deepEqual(await baixos(page, '[data-two-footer] a, [data-two-footer] button'), [], caminho);
    await fechar();
  }
  const { page, fechar } = await abrir('admin/login.html', { largura: 360 });
  assert.deepEqual(await baixos(page, '.login__voltar'), []);
  await fechar();
});

test('sem rolagem horizontal nos shells', async () => {
  for (const largura of [360, 768, 1366]) {
    for (const caminho of SITE) {
      const { page, fechar } = await abrir(caminho, { largura });
      assert.ok(await semRolagemHorizontal(page), `${caminho} @ ${largura}`);
      await fechar();
    }
    const { page, fechar } = await abrir('admin/login.html', { largura });
    assert.ok(await semRolagemHorizontal(page), `admin/login.html @ ${largura}`);
    await loginAdmin(page);
    assert.ok(await semRolagemHorizontal(page), `admin/index.html @ ${largura}`);
    await fechar();
  }
});
