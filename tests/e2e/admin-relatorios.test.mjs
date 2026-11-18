// Admin: relatórios. Relógio fixo: terça 2026-11-17 08:00.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, loginAdmin, lerStore, semRolagemHorizontal, url } from './helpers.mjs';

async function entrar(caminho, opts = {}) {
  const s = await abrir('admin/login.html', opts);
  await loginAdmin(s.page);
  if (caminho !== 'admin/index.html') await s.page.goto(url(caminho));
  await s.page.waitForSelector('.admin-main h1');
  return s;
}
const faturamento = async (page) => Number(await page.locator('[data-card="faturamento"] strong').getAttribute('data-valor'));
const somaConcluidos = (ags, de, ate, prof) => ags
  .filter((a) => a.status === 'concluido' && a.data >= de && a.data <= ate && (!prof || a.profissionalId === prof))
  .reduce((t, a) => t + a.valor, 0);
async function periodo(page, de, ate) {
  await page.fill('#rel-de', de);
  await page.fill('#rel-ate', ate);
  await page.locator('#rel-ate').dispatchEvent('change');
}

test('relatórios: menu e filtros padrão', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    const links = s.page.locator('#admin-nav > a');
    assert.equal(await links.nth(2).innerText(), 'Relatórios');
    assert.equal(await links.nth(2).getAttribute('aria-current'), 'page');
    assert.equal(await s.page.inputValue('#rel-de'), '2025-12-01');
    assert.equal(await s.page.inputValue('#rel-ate'), '2026-11-17');
    assert.equal(await s.page.inputValue('#rel-prof'), '');
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('relatórios: números batem com o store', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    const ags = await lerStore(s.page, 'agendamentos');
    assert.equal(await faturamento(s.page), somaConcluidos(ags, '2025-12-01', '2026-11-17'));
    const conc = ags.filter((a) => a.status === 'concluido' && a.data >= '2025-12-01' && a.data <= '2026-11-17').length;
    assert.equal((await s.page.locator('[data-card="atendimentos"] strong').innerText()).replace(/\./g, ''), String(conc));
    assert.equal(await s.page.locator('[data-grafico="faturamento-mes"] rect[data-mes]').count(), 12);
    assert.equal(await s.page.locator('[data-grafico="atendimentos-mes"] circle[data-mes]').count(), 12);
    assert.ok(await s.page.locator('[data-grafico="servicos"] li').count() <= 6);
    assert.equal(await s.page.locator('[data-grafico="dias"] li').count(), 6);
    assert.doesNotMatch(await s.page.locator('main').innerText(), /NaN|undefined/);
  } finally { await s.fechar(); }
});

test('relatórios: filtro por profissional', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    await s.page.selectOption('#rel-prof', 'carla');
    const ags = await lerStore(s.page, 'agendamentos');
    assert.equal(await faturamento(s.page), somaConcluidos(ags, '2025-12-01', '2026-11-17', 'carla'));
    const nomes = await s.page.locator('[data-grafico="servicos"] li .g-nome').allInnerTexts();
    assert.ok(nomes.length > 0);
    for (const n of nomes) assert.ok(['Manicure', 'Pedicure', 'Alongamento em gel'].includes(n), n);
  } finally { await s.fechar(); }
});

test('relatórios: datas invertidas mostram aviso', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    await periodo(s.page, '2026-11-17', '2026-10-01');
    assert.equal(await s.page.locator('[data-erro]').isVisible(), true);
    assert.equal(await s.page.locator('[data-erro]').innerText(), 'A data inicial precisa ser antes da final.');
    assert.equal(await s.page.locator('#rel-nums').isVisible(), false);
    assert.doesNotMatch(await s.page.locator('main').innerText(), /NaN/);
  } finally { await s.fechar(); }
});

test('relatórios: período sem concluídos', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    await periodo(s.page, '2026-11-20', '2026-11-20');
    assert.equal(await s.page.locator('[data-card="faturamento"] strong').innerText(), 'R$ 0');
    assert.equal(await s.page.locator('[data-card="cancelamentos"] strong').innerText(), '0%');
    assert.equal(await s.page.getByText('Sem atendimentos concluídos neste período.').count(), 4);
  } finally { await s.fechar(); }
});

test('relatórios: concluir na agenda soma no faturamento', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    const antes = await faturamento(s.page);
    await s.page.goto(url('admin/agendamentos.html'));
    await s.page.locator('tr[data-id="ag-seed2"]').getByRole('button', { name: 'Concluir' }).click();
    await s.page.goto(url('admin/relatorios.html'));
    await s.page.waitForSelector('[data-card="faturamento"] strong[data-valor]');
    assert.equal(await faturamento(s.page), antes + 90);
  } finally { await s.fechar(); }
});

test('relatórios: período longo no celular', async () => {
  const s = await entrar('admin/relatorios.html', { largura: 360 });
  try {
    await periodo(s.page, '2022-01-01', '2026-11-17');
    assert.equal(await s.page.locator('[data-grafico="faturamento-mes"] rect[data-mes]').count(), 59);
    assert.ok(await s.page.locator('[data-grafico="faturamento-mes"] text.eixo').count() <= 12);
    assert.equal(await semRolagemHorizontal(s.page), true);
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('relatórios: período acima de 10 anos mostra aviso e não desenha', async () => {
  const s = await entrar('admin/relatorios.html');
  try {
    await periodo(s.page, '0202-01-01', '2026-11-17');
    assert.equal(await s.page.locator('[data-erro]').innerText(), 'Escolha um período de até 10 anos.');
    assert.equal(await s.page.locator('#rel-nums').isVisible(), false);
    assert.equal(await s.page.locator('rect[data-mes]').count(), 0);
    await periodo(s.page, '2016-12-01', '2026-11-17'); // exatamente 120 meses: vale
    assert.equal(await s.page.locator('[data-erro]').isVisible(), false);
    assert.equal(await s.page.locator('[data-grafico="faturamento-mes"] rect[data-mes]').count(), 120);
  } finally { await s.fechar(); }
});
