// Admin: painel, agendamentos e horários. Relógio fixo: terça 2026-11-17 08:00.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, loginAdmin, lerStore, gravarStore, semRolagemHorizontal, url } from './helpers.mjs';

async function entrar(caminho, opts = {}) {
  const s = await abrir('admin/login.html', opts);
  await loginAdmin(s.page);
  if (caminho !== 'admin/index.html') await s.page.goto(url(caminho));
  await s.page.waitForSelector('.admin-main h1');
  return s;
}
const livres = (page, data, servicos, prof) =>
  page.evaluate(([d, s, p]) => TWO.store.horariosLivres(d, s, p).map((x) => x.hora), [data, servicos, prof]);

test('painel bate com o store', async () => {
  const s = await entrar('admin/index.html');
  try {
    // pendente em data passada não conta (mesma regra do contador da sidebar)
    const base = await lerStore(s.page, 'agendamentos');
    await gravarStore(s.page, 'agendamentos', base.concat([{ ...base[0], id: 'ag-passado', data: '2026-11-10', status: 'pendente' }]));
    await s.page.reload();
    await s.page.waitForSelector('[data-card="pendentes"]');
    const ags = await lerStore(s.page, 'agendamentos');
    const hoje = ags.filter((a) => a.data === '2026-11-17' && a.status !== 'cancelado').length;
    const semana = ags.filter((a) => a.data >= '2026-11-17' && a.data <= '2026-11-23' && a.status !== 'cancelado').length;
    const pend = ags.filter((a) => a.status === 'pendente' && a.data >= '2026-11-17').length;
    assert.equal(await s.page.locator('[data-card="hoje"] strong').innerText(), String(hoje));
    assert.equal(await s.page.locator('[data-card="semana"] strong').innerText(), String(semana));
    assert.equal(await s.page.locator('[data-card="pendentes"] strong').innerText(), String(pend));
    const livresHoje = await s.page.evaluate(() => {
      const st = TWO.store;
      return st.list('equipe').reduce((t, p) => {
        const ids = st.list('servicos').filter((x) => x.ativo && p.categorias.includes(x.categoria)).sort((a, b) => a.duracaoMin - b.duracaoMin);
        return t + (ids.length ? st.horariosLivres('2026-11-17', [ids[0].id], p.id).length : 0);
      }, 0);
    });
    assert.equal(await s.page.locator('[data-card="livres"] strong').innerText(), String(livresHoje));
    assert.ok(await s.page.locator('[data-proximos] tbody tr').count() <= 5);
    assert.equal(await s.page.locator('[data-ocupacao] li').count(), 4);
    assert.ok((await lerStore(s.page, 'agendamentos')).some((a) => a.id === 'ag-passado' && a.status === 'pendente'));
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('confirmar e concluir', async () => {
  const s = await entrar('admin/agendamentos.html');
  try {
    const linha = s.page.locator('tr[data-id="ag-seed6"]');
    assert.match(await linha.locator('.badge').innerText(), /pendente/i);
    await linha.getByRole('button', { name: 'Confirmar' }).click();
    assert.match(await linha.locator('.badge').innerText(), /confirmado/i);
    assert.equal((await lerStore(s.page, 'agendamentos')).find((a) => a.id === 'ag-seed6').status, 'confirmado');
    // atendimento futuro ainda não pode ser concluído; o de hoje (ag-seed2) pode
    assert.equal(await linha.getByRole('button', { name: 'Concluir' }).count(), 0);
    const hoje = s.page.locator('tr[data-id="ag-seed2"]');
    await hoje.getByRole('button', { name: 'Concluir' }).click();
    assert.match(await hoje.locator('.badge').innerText(), /conclu[ií]do/i);
    assert.equal((await lerStore(s.page, 'agendamentos')).find((a) => a.id === 'ag-seed2').status, 'concluido');
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('cancelar libera horário', async () => {
  const s = await entrar('admin/agendamentos.html');
  try {
    assert.ok(!(await livres(s.page, '2026-11-17', ['escova'], 'bruna')).includes('15:00'));
    await s.page.locator('tr[data-id="ag-seed2"]').getByRole('button', { name: 'Cancelar' }).click();
    await s.page.getByRole('dialog').getByRole('button', { name: 'Cancelar agendamento' }).click();
    assert.equal((await lerStore(s.page, 'agendamentos')).find((a) => a.id === 'ag-seed2').status, 'cancelado');
    assert.ok((await livres(s.page, '2026-11-17', ['escova'], 'bruna')).includes('15:00'));
    assert.match(await s.page.locator('tr[data-id="ag-seed2"] .badge').innerText(), /cancelado/i);
  } finally { await s.fechar(); }
});

test('remarcar', async () => {
  const s = await entrar('admin/agendamentos.html');
  try {
    assert.ok(!(await livres(s.page, '2026-11-19', ['sobrancelha'], 'bruna')).includes('16:00'));
    await s.page.locator('tr[data-id="ag-seed6"]').getByRole('button', { name: 'Remarcar' }).click();
    const dlg = s.page.getByRole('dialog');
    await dlg.locator('input[type="date"]').fill('2026-11-20');
    await dlg.locator('select[name="hora"]').selectOption('10:00');
    await dlg.getByRole('button', { name: 'Remarcar' }).click();
    const ag = (await lerStore(s.page, 'agendamentos')).find((a) => a.id === 'ag-seed6');
    assert.equal(ag.data, '2026-11-20');
    assert.equal(ag.hora, '10:00');
    assert.ok((await livres(s.page, '2026-11-19', ['sobrancelha'], 'bruna')).includes('16:00'));
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('serviço removido não quebra', async () => {
  const s = await entrar('admin/agendamentos.html');
  try {
    const servs = (await lerStore(s.page, 'servicos')).filter((x) => x.id !== 'corte');
    await gravarStore(s.page, 'servicos', servs);
    await s.page.reload();
    await s.page.waitForSelector('tr[data-id="ag-seed1"]');
    assert.match(await s.page.locator('tr[data-id="ag-seed1"]').innerText(), /Serviço removido/);
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('horários refletem no agendar', async () => {
  const s = await entrar('admin/horarios.html');
  try {
    const sabado = '.ag-dia[data-data="2026-11-21"]';
    const dataDoCorte = async () => {
      await s.page.goto(url('agendar.html?servico=corte'));
      await s.page.getByRole('button', { name: 'Continuar', exact: true }).click();
      await s.page.getByRole('radio', { name: /Sem preferência/ }).check();
      await s.page.getByRole('button', { name: 'Continuar', exact: true }).click();
      await s.page.waitForSelector('.ag-cal');
    };
    await dataDoCorte();
    assert.equal(await s.page.locator(sabado).isDisabled(), false);
    await s.page.goto(url('admin/horarios.html'));
    await s.page.locator('input[name="diasSemana"][value="6"]').uncheck();
    await s.page.getByRole('button', { name: 'Salvar' }).click();
    await s.page.waitForFunction(() => !JSON.parse(localStorage.getItem('two:v1:horarios')).diasSemana.includes(6));
    await dataDoCorte();
    assert.equal(await s.page.locator(sabado).isDisabled(), true);
    assert.match(await s.page.locator(sabado).getAttribute('aria-label'), /fechado/);
    assert.match(await s.page.locator('.ag-data__info').innerText(), /Domingos e sábados o salão descansa\. Atendemos seg a sex/);
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('bloquear data', async () => {
  const s = await entrar('admin/horarios.html');
  try {
    assert.ok((await livres(s.page, '2026-11-18', ['corte'], null)).length > 0);
    await s.page.locator('input[name="novoBloqueio"]').fill('2026-11-18');
    await s.page.getByRole('button', { name: 'Adicionar' }).click();
    await s.page.getByRole('button', { name: 'Salvar' }).click();
    assert.ok((await lerStore(s.page, 'horarios')).bloqueios.includes('2026-11-18'));
    assert.deepEqual(await livres(s.page, '2026-11-18', ['corte'], null), []);
    await s.page.getByRole('button', { name: /Remover 18\/11/ }).click();
    await s.page.getByRole('button', { name: 'Salvar' }).click();
    assert.deepEqual((await lerStore(s.page, 'horarios')).bloqueios, []);
  } finally { await s.fechar(); }
});

test('validação de horário', async () => {
  const s = await entrar('admin/horarios.html');
  try {
    const antes = await lerStore(s.page, 'horarios');
    await s.page.locator('input[name="fecha"]').fill('08:00');
    await s.page.getByRole('button', { name: 'Salvar' }).click();
    assert.equal(await s.page.locator('input[name="fecha"]').getAttribute('aria-invalid'), 'true');
    assert.match(await s.page.locator('.campo__erro').first().innerText(), /depois/i);
    assert.deepEqual(await lerStore(s.page, 'horarios'), antes);
  } finally { await s.fechar(); }
});

test('removidos: profissional removido não quebra painel, agenda e remarcar', async () => {
  const s = await entrar('admin/index.html');
  try {
    await gravarStore(s.page, 'equipe', (await lerStore(s.page, 'equipe')).filter((p) => p.id !== 'bruna'));
    await s.page.reload();
    await s.page.waitForSelector('[data-proximos] tbody tr');
    assert.match(await s.page.locator('[data-proximos]').innerText(), /Profissional removido/);
    assert.equal(await s.page.locator('[data-ocupacao] li').count(), 3);
    await s.page.locator('[data-proximos] tr[data-id="ag-seed2"]').getByRole('button', { name: 'Remarcar' }).click();
    const dlg = s.page.getByRole('dialog');
    assert.match(await dlg.innerText(), /Profissional removido/);
    await dlg.getByRole('button', { name: 'Voltar' }).click();
    await s.page.goto(url('admin/agendamentos.html'));
    await s.page.waitForSelector('tr[data-id="ag-seed6"]');
    assert.match(await s.page.locator('tr[data-id="ag-seed6"]').innerText(), /Profissional removido/);
    await s.page.locator('tr[data-id="ag-seed6"]').getByRole('button', { name: 'Remarcar' }).click();
    await s.page.getByRole('dialog').locator('input[type="date"]').fill('2026-11-20');
    assert.equal(await s.page.getByRole('dialog').locator('select[name="hora"] option').count(), 1);
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('removidos: serviço removido não quebra painel e remarcar', async () => {
  const s = await entrar('admin/index.html');
  try {
    await gravarStore(s.page, 'servicos', (await lerStore(s.page, 'servicos')).filter((x) => x.id !== 'escova'));
    await s.page.reload();
    await s.page.waitForSelector('[data-proximos] tbody tr');
    assert.match(await s.page.locator('[data-proximos] tr[data-id="ag-seed2"]').innerText(), /Serviço removido/);
    assert.equal(await s.page.locator('[data-ocupacao] li').count(), 4);
    await s.page.locator('[data-proximos] tr[data-id="ag-seed2"]').getByRole('button', { name: 'Remarcar' }).click();
    const dlg = s.page.getByRole('dialog');
    await dlg.locator('input[type="date"]').fill('2026-11-20');
    assert.equal(await dlg.locator('select[name="hora"] option').count(), 1);
    assert.match(await dlg.innerText(), /Nenhum horário livre/);
    await dlg.getByRole('button', { name: 'Remarcar' }).click();
    assert.equal(await s.page.locator('.campo__erro', { hasText: /horário/ }).count() > 0, true);
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

for (const largura of [360, 768, 1024, 1366]) {
  for (const vazio of [false, true]) {
    test(`sem rolagem horizontal a ${largura}px${vazio ? ' sem agendamentos' : ''}`, async () => {
      const s = await abrir('admin/login.html', { largura, altura: 800 });
      try {
        await loginAdmin(s.page);
        for (const p of ['index', 'agendamentos', 'horarios']) {
          await s.page.goto(url(`admin/${p}.html`));
          if (vazio) { await gravarStore(s.page, 'agendamentos', []); await s.page.reload(); }
          await s.page.waitForSelector('.admin-main h1');
          assert.equal(await semRolagemHorizontal(s.page), true, `${p} @${largura}`);
        }
        assert.deepEqual(s.erros, []);
      } finally { await s.fechar(); }
    });
  }
}

test('tabelas da agenda: estilos no admin.css, ações visíveis sem rolar a tabela', async () => {
  const s = await abrir('admin/login.html', { largura: 1366 });
  try {
    await loginAdmin(s.page);
    // nada de <style> injetado pelo JS; classes com prefixo próprio
    assert.equal(await s.page.locator('#estilo-agenda').count(), 0);
    assert.ok(await s.page.locator('[data-proximos].ag-tab td.ag-tab__acts').count() > 0);
    for (const largura of [900, 1024, 1200, 1280, 1366, 1440, 1920]) {
      await s.page.setViewportSize({ width: largura, height: 900 });
      const [total, visivel] = await s.page.locator('#painel-proximos .tabela-rolagem').evaluate((e) => [e.scrollWidth, e.clientWidth]);
      assert.ok(total <= visivel, `painel @${largura}: ${total} > ${visivel}`);
    }
    // painel: a data fica embaixo da hora, sem coluna "Data"
    await s.page.setViewportSize({ width: 1366, height: 900 });
    assert.equal(await s.page.locator('[data-proximos] th', { hasText: /^Data$/ }).count(), 0);
    assert.equal(await s.page.locator('[data-proximos] tr[data-id="ag-seed2"] .ag-tab__hora small').isVisible(), true);
    // agendamentos: no desktop a data aparece só na coluna (a cópia sob a hora é do celular)
    await s.page.goto(url('admin/agendamentos.html'));
    for (const largura of [900, 1024, 1280, 1366, 1440, 1920]) {
      await s.page.setViewportSize({ width: largura, height: 900 });
      const [total, visivel] = await s.page.locator('#ag-lista .tabela-rolagem').evaluate((e) => [e.scrollWidth, e.clientWidth]);
      assert.ok(total <= visivel, `agendamentos @${largura}: ${total} > ${visivel}`);
    }
    await s.page.setViewportSize({ width: 1366, height: 900 });
    const linha = s.page.locator('tr[data-id="ag-seed2"]');
    assert.equal(await linha.locator('.ag-tab__so-mobile').isVisible(), false);
    assert.equal(await linha.locator('.ag-tab__data').isVisible(), true);
    await s.page.setViewportSize({ width: 390, height: 800 });
    assert.equal(await linha.locator('.ag-tab__so-mobile').isVisible(), true);
    assert.equal(await linha.locator('.ag-tab__data').isVisible(), false);
    const alvo = await linha.getByRole('button', { name: /^Remarcar/ }).boundingBox();
    assert.ok(alvo.height >= 44, 'alvo de toque das ações no celular');
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});

test('Todos: próximos primeiro, depois o histórico do mais recente ao mais antigo', async () => {
  const s = await entrar('admin/agendamentos.html');
  try {
    await s.page.locator('[data-periodo="todos"]').click();
    const ids = await s.page.locator('#ag-lista tbody tr[data-id]').evaluateAll((trs) => trs.map((t) => t.dataset.id));
    const ags = Object.fromEntries((await lerStore(s.page, 'agendamentos')).map((a) => [a.id, a]));
    const chave = (id) => ags[id].data + ' ' + ags[id].hora;
    assert.equal(ids[0], 'ag-seed1');
    const primeiroPassado = ids.findIndex((id) => ags[id].data < '2026-11-17');
    assert.ok(primeiroPassado > 0);
    assert.ok(ids.slice(0, primeiroPassado).every((id) => ags[id].data >= '2026-11-17'));
    const futuros = ids.slice(0, primeiroPassado), passados = ids.slice(primeiroPassado);
    for (let i = 1; i < futuros.length; i++) assert.ok(chave(futuros[i - 1]) <= chave(futuros[i]));
    assert.ok(passados.every((id) => ags[id].data < '2026-11-17'));
    for (let i = 1; i < passados.length; i++) assert.ok(chave(passados[i - 1]) >= chave(passados[i]), passados[i]);
    assert.deepEqual(s.erros, []);
  } finally { await s.fechar(); }
});
