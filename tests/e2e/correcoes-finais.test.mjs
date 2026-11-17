// Correções da revisão final: visibilidade do pedido novo em qualquer dia da semana,
// aviso por WhatsApp após confirmar, total misto, Concluir só até hoje, plural e abas não salvas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, url, loginAdmin, lerStore, gravarStore } from './helpers.mjs';

const QUINTA = '2026-11-19T15:00:00';
const SEGUNDA = '2026-11-23';
const CLIENTE = 'Joana Lima';

const continuar = (page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();

async function agendarCorteNaSegunda(page) {
  await page.goto(url('agendar.html?servico=corte'));
  await continuar(page);
  await page.getByRole('radio', { name: /Ana Ribeiro/ }).check();
  await continuar(page);
  await page.locator(`.ag-dia[data-data="${SEGUNDA}"]`).click();
  await continuar(page);
  await page.locator('.ag-slot', { hasText: /^14:00$/ }).click();
  await continuar(page);
  await page.getByLabel('Nome', { exact: true }).fill(CLIENTE);
  await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo.com');
  await page.getByLabel('CPF', { exact: true }).fill('52998224725');
  await page.getByLabel('WhatsApp', { exact: true }).fill('85988887777');
  await continuar(page);
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
  await page.getByText('Agendamento recebido').waitFor();
}

test('quinta-feira: pedido para a segunda seguinte aparece no painel, na agenda e em Ver pendentes', async () => {
  const { page, erros, fechar } = await abrir('index.html', { agora: QUINTA });
  try {
    await agendarCorteNaSegunda(page);
    const novo = (await lerStore(page, 'agendamentos')).find((a) => a.cliente.nome === CLIENTE);
    assert.equal(novo.data, SEGUNDA);

    await loginAdmin(page);
    assert.equal(await page.locator('[data-card="pendentes"] strong').innerText(), '3');
    assert.match(await page.locator('[data-proximos]').innerText(), new RegExp(CLIENTE));
    // pendentes vêm primeiro na lista de próximos
    assert.equal(await page.locator('[data-proximos] tbody tr').first().getAttribute('data-status'), 'pendente');

    await page.goto(url('admin/agendamentos.html'));
    assert.equal(await page.locator(`tr[data-id="${novo.id}"]`).count(), 1, 'visível na lista padrão');

    await page.goto(url('admin/index.html'));
    await page.getByRole('link', { name: 'Ver pendentes' }).click();
    await page.waitForURL(/agendamentos\.html\?status=pendente$/);
    assert.equal(await page.locator('#ag-status').inputValue(), 'pendente');
    assert.equal(await page.locator('[data-periodo="todos"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator(`tr[data-id="${novo.id}"]`).count(), 1);
    assert.equal(await page.locator('tbody tr[data-status]:not([data-status="pendente"])').count(), 0);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

async function esperado(page, id) {
  return page.evaluate((i) => {
    const a = TWO.store.agendamentosComDetalhes().find((x) => x.id === i);
    const msg = `Olá, ${a.cliente.nome}! Seu horário no TWO está confirmado: ${a.servicos.map((s) => s.nome).join(' + ')} em ${TWO.format.dataLonga(a.data)} às ${a.hora} com ${a.profissional.nome}.`;
    return 'https://wa.me/55' + a.cliente.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(msg);
  }, id);
}

for (const [pagina, nome] of [['admin/agendamentos.html', 'agendamentos'], ['admin/index.html', 'painel']]) {
  test(`Confirmar (${nome}) oferece o link Avisar pelo WhatsApp`, async () => {
    const { page, erros, fechar } = await abrir('admin/login.html');
    try {
      await loginAdmin(page);
      if (!pagina.endsWith('index.html')) await page.goto(url(pagina));
      const linha = page.locator('tr[data-id="ag-seed6"]');
      await linha.getByRole('button', { name: /^Confirmar/ }).click();
      const link = page.getByRole('link', { name: 'Avisar pelo WhatsApp' });
      assert.equal(await link.getAttribute('href'), await esperado(page, 'ag-seed6'));
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.doesNotMatch(await page.locator('body').innerText(), /recebem a mensagem no WhatsApp/);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}

test('total misto com serviço sob consulta', async () => {
  const { page, erros, fechar } = await abrir('admin/login.html');
  try {
    await loginAdmin(page);
    const base = await lerStore(page, 'agendamentos');
    const corte = (await lerStore(page, 'servicos')).find((s) => s.id === 'corte');
    await gravarStore(page, 'agendamentos', base.concat([{
      ...base[0], id: 'ag-misto', servicoIds: ['corte', 'mechas'], valor: corte.preco, data: '2026-11-17', hora: '19:00', status: 'pendente',
    }]));
    await page.goto(url('admin/agendamentos.html'));
    const moeda = await page.evaluate((v) => TWO.format.moeda(v), corte.preco);
    assert.equal(await page.locator('tr[data-id="ag-misto"] .ag-tab__valor').innerText(), moeda + ' + sob consulta');
    assert.equal(await page.locator('tr[data-id="ag-seed4"] .ag-tab__valor').innerText(), 'Sob consulta');
    assert.equal(await page.locator('tr[data-id="ag-seed1"] .ag-tab__valor').innerText(), await page.evaluate(() => TWO.format.moeda(TWO.store.get('agendamentos', 'ag-seed1').valor)));
    await page.goto(url('admin/index.html'));
    assert.equal(await page.locator('[data-proximos] tr[data-id="ag-misto"] .ag-tab__valor').innerText(), moeda + ' + sob consulta');
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test('Concluir só aparece para atendimentos de hoje ou do passado', async () => {
  const { page, erros, fechar } = await abrir('admin/login.html');
  try {
    await loginAdmin(page);
    await page.goto(url('admin/agendamentos.html'));
    const ags = await lerStore(page, 'agendamentos');
    const futuro = ags.find((a) => a.status === 'confirmado' && a.data > '2026-11-17');
    const hoje = ags.find((a) => a.status === 'confirmado' && a.data === '2026-11-17');
    assert.ok(futuro && hoje);
    assert.equal(await page.locator(`tr[data-id="${futuro.id}"]`).getByRole('button', { name: /^Concluir/ }).count(), 0);
    assert.equal(await page.locator(`tr[data-id="${hoje.id}"]`).getByRole('button', { name: /^Concluir/ }).count(), 1);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test('aviso de exclusão concorda no singular e no plural', async () => {
  const { page, erros, fechar } = await abrir('admin/login.html');
  try {
    await loginAdmin(page);
    await page.goto(url('admin/servicos.html'));
    await page.click('tr[data-id="mechas"] button[aria-label^="Excluir"]');
    const texto = await page.locator('.modal').innerText();
    assert.match(texto, /Há 1 agendamento futuro com este serviço/);
    await page.locator('.modal button:has-text("Cancelar")').click();
    const base = await lerStore(page, 'agendamentos');
    await gravarStore(page, 'agendamentos', base.concat([{ ...base[0], id: 'ag-m2', servicoIds: ['mechas'], data: '2026-11-18', hora: '17:00', status: 'confirmado' }]));
    await page.reload();
    await page.click('tr[data-id="mechas"] button[aria-label^="Excluir"]');
    assert.match(await page.locator('.modal').innerText(), /Há 2 agendamentos futuros com este serviço/);
    await page.locator('.modal button:has-text("Cancelar")').click();

    await page.goto(url('admin/equipe.html'));
    await page.click('.eq-card:has-text("Daniela") button:has-text("Excluir")');
    assert.match(await page.locator('.modal').innerText(), /Há \d+ agendamentos? futuros? com esta profissional/);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test('Conteúdo avisa antes de descartar alterações não salvas', async () => {
  const { page, erros, fechar } = await abrir('admin/login.html');
  try {
    await loginAdmin(page);
    await page.goto(url('admin/conteudo.html'));
    // sem alterações: troca direto
    await page.click('[role=tab]:has-text("Faixa")');
    assert.equal(await page.locator('.modal').count(), 0);
    await page.click('[role=tab]:has-text("Hero")');
    await page.fill('form[data-secao=hero] [name=titulo]', 'Rascunho *novo*');
    await page.click('[role=tab]:has-text("Faixa")');
    const dlg = page.getByRole('dialog');
    assert.match(await dlg.innerText(), /Você tem alterações não salvas em Hero\. Descartar\?/);
    await dlg.getByRole('button', { name: 'Voltar' }).click();
    assert.equal(await page.locator('form[data-secao=hero] [name=titulo]').inputValue(), 'Rascunho *novo*');
    await page.click('[role=tab]:has-text("Faixa")');
    await page.getByRole('dialog').getByRole('button', { name: 'Descartar' }).click();
    assert.equal(await page.locator('form[data-secao=faixa]').count(), 1);
    // salvar zera o aviso
    await page.click('[role=tab]:has-text("Hero")');
    await page.fill('form[data-secao=hero] [name=titulo]', 'Outro *título*');
    await page.click('form[data-secao=hero] button[type=submit]');
    await page.click('[role=tab]:has-text("Faixa")');
    assert.equal(await page.locator('.modal').count(), 0);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
