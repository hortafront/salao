// E2E da página de serviços e do fluxo de agendamento (relógio fixo: terça, 2026-11-17 08:00).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, semRolagemHorizontal, lerStore, gravarStore } from './helpers.mjs';

const QUARTA = '2026-11-18';
const DOMINGO = '2026-11-22';
// O seed traz ~12 meses de histórico (ag-hist-*); as contagens olham só os agendamentos atuais.
const atuais = (ags) => ags.filter((a) => !a.id.startsWith('ag-hist-'));

const continuar = (page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();
const passoAtual = (page) => page.locator('.ag-passo-mobile .rotulo').textContent();

// Marca os serviços (por id) e avança até o passo indicado (2 = profissional … 5 = dados).
async function irAte(page, alvo, { servicos = ['corte'], data = QUARTA } = {}) {
  for (const id of servicos) await page.locator(`input[name="servico"][value="${id}"]`).check();
  await continuar(page);
  if (alvo === 2) return;
  await page.getByRole('radio', { name: /Sem preferência/ }).check();
  await continuar(page);
  if (alvo === 3) return;
  await page.locator(`.ag-dia[data-data="${data}"]`).click();
  await continuar(page);
  if (alvo === 4) return;
  await page.locator('.ag-slot:not([disabled])').first().click();
  await continuar(page);
  if (alvo === 5) return;
  await page.getByLabel('Nome', { exact: true }).fill('Mariana Alves');
  await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo.com');
  await page.getByLabel('CPF', { exact: true }).fill('52998224725');
  await page.getByLabel('WhatsApp', { exact: true }).fill('85999998888');
  await continuar(page);
}

test('servicos.html lista ativos', async () => {
  const { page, fechar } = await abrir('servicos.html');
  assert.equal(await page.locator('.svc-item').count(), 14);
  const mechas = page.locator('.svc-item', { hasText: 'Mechas & loiros' });
  assert.match(await mechas.innerText(), /Sob consulta/);
  assert.equal(await mechas.locator('a', { hasText: 'Agendar' }).getAttribute('href'), 'agendar.html?servico=mechas');
  // uma seção por categoria, com o id da categoria (âncora dos chips)
  for (const id of ['cabelo', 'tratamentos', 'beleza', 'unhas', 'estetica', 'spa']) {
    assert.equal(await page.locator(`section#${id}`).count(), 1, id);
    assert.equal(await page.locator(`.svc-chips a[href="#${id}"]`).count(), 1, id);
  }
  assert.match(await page.locator('.svc-item', { hasText: 'Corte feminino' }).innerText(), /R\$ 180,00/);

  const servicos = await lerStore(page, 'servicos');
  await gravarStore(page, 'servicos', servicos.map((s) => (s.id === 'escova' ? { ...s, ativo: false } : s)));
  await page.reload();
  assert.equal(await page.locator('.svc-item').count(), 13);
  assert.equal(await page.locator('.svc-item', { hasText: 'Escova modelada' }).count(), 0);
  await fechar();
});

test('categoria sem serviço ativo some da página e dos chips', async () => {
  const { page, fechar } = await abrir('servicos.html');
  const servicos = await lerStore(page, 'servicos');
  await gravarStore(page, 'servicos', servicos.map((s) => (s.categoria === 'estetica' ? { ...s, ativo: false } : s)));
  await page.reload();
  assert.equal(await page.locator('section#estetica').count(), 0);
  assert.equal(await page.locator('.svc-chips a[href="#estetica"]').count(), 0);
  await fechar();
});

test('pré-seleção por query', async () => {
  const { page, fechar } = await abrir('agendar.html');
  const corte = (await lerStore(page, 'servicos')).find((s) => s.nome === 'Corte feminino');
  await fechar();
  const aberta = await abrir(`agendar.html?servico=${corte.id}`);
  assert.equal(await passoAtual(aberta.page), 'Passo 1 de 6');
  assert.equal(await aberta.page.locator(`input[name="servico"][value="${corte.id}"]`).isChecked(), true);
  assert.equal(await aberta.page.locator('input[name="servico"]:checked').count(), 1);
  assert.match(await aberta.page.locator('.ag-lateral').innerText(), /Corte feminino/);
  await aberta.fechar();
});

test('fluxo completo', async () => {
  const { page, erros, fechar } = await abrir('agendar.html');
  await irAte(page, 6);
  assert.equal(await passoAtual(page), 'Passo 6 de 6');
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
  await page.getByText('Agendamento recebido').waitFor();
  assert.match(await page.locator('h1').innerText(), /Até amanhã, Mariana\./);

  const ags = await lerStore(page, 'agendamentos');
  assert.equal(atuais(ags).length, 11);
  const ultimo = ags[ags.length - 1];
  assert.equal(ultimo.status, 'pendente');
  assert.ok(ultimo.profissionalId, 'profissionalId preenchido');
  assert.equal(ultimo.data, QUARTA);
  assert.equal(ultimo.hora, '09:00');
  assert.deepEqual(ultimo.servicoIds, ['corte']);
  assert.equal(ultimo.cliente.nome, 'Mariana Alves');
  assert.equal(ultimo.cliente.email, 'mariana@exemplo.com');
  assert.equal(ultimo.cliente.cpf, '52998224725');
  assert.deepEqual(erros, []);
  await fechar();
});

test('foco vai para o título do passo a cada troca', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 2);
  const foco = await page.evaluate(() => document.activeElement.className);
  assert.match(foco, /ag-titulo-passo/);
  await fechar();
});

test('duplo clique cria um só', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 6);
  await page.getByRole('button', { name: 'Confirmar agendamento' }).dblclick();
  await page.getByText('Agendamento recebido').waitFor();
  assert.equal(atuais(await lerStore(page, 'agendamentos')).length, 11);
  await fechar();
});

test('combinação sem profissional', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 2, { servicos: ['corte', 'manicure'] });
  assert.match(await page.locator('.ag-principal').innerText(), /Agende esses serviços separadamente/);
  assert.equal(await page.getByRole('button', { name: 'Continuar', exact: true }).isDisabled(), true);
  await fechar();
});

test('passo 2 mostra só profissionais habilitados', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 2, { servicos: ['corte'] });
  const nomes = await page.locator('input[name="profissional"]').evaluateAll((els) => els.map((e) => e.value));
  assert.deepEqual(nomes, ['', 'ana', 'bruna']);
  await fechar();
});

test('domingo desabilitado', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 3);
  assert.equal(await page.locator(`.ag-dia[data-data="${DOMINGO}"]`).isDisabled(), true);
  assert.equal(await page.locator('.ag-dia[data-data="2026-11-16"]').isDisabled(), true, 'passado');
  assert.equal(await page.locator(`.ag-dia[data-data="${QUARTA}"]`).isDisabled(), false);
  assert.equal(await page.locator('.ag-dia[data-data="2026-11-17"]').isDisabled(), false, 'hoje');
  await fechar();
});

test('calendário bloqueia dias do store e navega só até +2 meses', async () => {
  const { page, fechar } = await abrir('agendar.html');
  const h = await lerStore(page, 'horarios');
  await gravarStore(page, 'horarios', { ...h, bloqueios: ['2026-11-20'] });
  await page.reload();
  await irAte(page, 3);
  assert.equal(await page.locator('.ag-dia[data-data="2026-11-20"]').isDisabled(), true);
  const ant = page.getByRole('button', { name: 'Mês anterior' });
  const prox = page.getByRole('button', { name: 'Próximo mês' });
  assert.equal(await ant.isDisabled(), true);
  await prox.click();
  await prox.click();
  assert.match(await page.locator('.ag-cal__cab strong').innerText(), /Janeiro\s*2027/);
  assert.equal(await prox.isDisabled(), true);
  assert.equal(await ant.isDisabled(), false);
  await fechar();
});

test('horários agrupados por turno com contagem', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 4);
  const turnos = await page.locator('.ag-turno__cab h3').allInnerTexts();
  assert.deepEqual(turnos, ['Manhã', 'Tarde', 'Noite']);
  const livres = await page.evaluate(() => TWO.store.horariosLivres('2026-11-18', ['corte'], null).length);
  const contagens = await page.locator('.ag-turno__cab .rotulo').allInnerTexts();
  const soma = contagens.reduce((t, c) => t + parseInt(c, 10), 0);
  assert.equal(soma, livres);
  assert.equal(await page.locator('.ag-slot:not([disabled])').count(), livres);
  await fechar();
});

test('dia lotado', async () => {
  const { page, fechar } = await abrir('agendar.html');
  const base = { servicoIds: ['corte'], data: QUARTA, hora: '09:00', duracaoMin: 660, valor: 0, status: 'confirmado', cliente: { nome: 'X', whatsapp: '85900000000' }, criadoEm: 0 };
  await gravarStore(page, 'agendamentos', [
    { ...base, id: 'ag-1', profissionalId: 'ana' },
    { ...base, id: 'ag-2', profissionalId: 'bruna' },
  ]);
  await page.reload();
  await irAte(page, 4);
  assert.match(await page.locator('.ag-principal').innerText(), /Sem horários disponíveis neste dia/);
  await page.getByRole('button', { name: 'Escolher outra data' }).click();
  assert.equal(await passoAtual(page), 'Passo 3 de 6');
  await fechar();
});

test('horário reservado por outra pessoa volta ao passo 4 com aviso', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 6);
  const ags = await lerStore(page, 'agendamentos');
  const base = { servicoIds: ['corte'], data: QUARTA, hora: '09:00', duracaoMin: 60, valor: 180, status: 'confirmado', cliente: { nome: 'X', whatsapp: '85900000000' }, criadoEm: 0 };
  await gravarStore(page, 'agendamentos', [...ags, { ...base, id: 'ag-a', profissionalId: 'ana' }, { ...base, id: 'ag-b', profissionalId: 'bruna' }]);
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
  assert.equal(await passoAtual(page), 'Passo 4 de 6');
  assert.match(await page.locator('.ag-principal').innerText(), /Esse horário acabou de ser reservado/);
  assert.equal(atuais(await lerStore(page, 'agendamentos')).length, 12);
  await fechar();
});

test('link do WhatsApp', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 6);
  await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
  const href = await page.getByRole('link', { name: 'Confirmar pelo WhatsApp' }).getAttribute('href');
  assert.ok(href.startsWith('https://wa.me/5585981822504?text='), href);
  const texto = decodeURIComponent(href.split('?text=')[1]);
  assert.ok(texto.startsWith('Olá! Vim pelo site e quero agendar: '), texto);
  assert.match(texto, /Corte feminino em quarta, 18 de novembro às 09:00 com Ana Ribeiro\. Nome: Mariana Alves\./);
  await fechar();
});

test('validação dos dados', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await irAte(page, 5);
  await page.getByLabel('Nome', { exact: true }).fill('');
  await page.getByLabel('WhatsApp', { exact: true }).fill('859');
  assert.equal(await page.getByLabel('WhatsApp', { exact: true }).inputValue(), '(85) 9', 'máscara');
  await continuar(page);
  assert.equal(await passoAtual(page), 'Passo 5 de 6');
  assert.notEqual((await page.locator('#ag-erro-nome').innerText()).trim(), '');
  assert.notEqual((await page.locator('#ag-erro-whatsapp').innerText()).trim(), '');
  assert.equal(await page.getByLabel('Nome', { exact: true }).getAttribute('aria-invalid'), 'true');
  assert.equal(await page.getByLabel('WhatsApp', { exact: true }).getAttribute('aria-invalid'), 'true');
  for (const campo of ['email', 'cpf']) {
    assert.notEqual((await page.locator('#ag-erro-' + campo).innerText()).trim(), '', 'erro de ' + campo + ' vazio');
    assert.equal(await page.locator('#ag-' + campo).getAttribute('aria-invalid'), 'true');
  }

  await page.getByLabel('CPF', { exact: true }).fill('52998224725');
  assert.equal(await page.getByLabel('CPF', { exact: true }).inputValue(), '529.982.247-25', 'máscara do CPF');

  await page.getByLabel('Nome', { exact: true }).fill('A');
  await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo');
  await page.getByLabel('CPF', { exact: true }).fill('12345678900');
  await page.getByLabel('WhatsApp', { exact: true }).fill('8599999888');
  await continuar(page);
  assert.equal(await passoAtual(page), 'Passo 5 de 6', 'nome de 1 letra, e-mail sem domínio, CPF inválido e 10 dígitos não passam');
  assert.match(await page.locator('#ag-erro-email').innerText(), /Confira o e-mail/);
  assert.match(await page.locator('#ag-erro-cpf').innerText(), /não é válido/);

  await page.getByLabel('Nome', { exact: true }).fill('Mariana');
  await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo.com');
  await page.getByLabel('CPF', { exact: true }).fill('52998224725');
  await page.getByLabel('WhatsApp', { exact: true }).fill('85999998888');
  await continuar(page);
  assert.equal(await passoAtual(page), 'Passo 6 de 6');
  const dados = await page.locator('.ag-revisao__linha', { hasText: 'Seus dados' }).innerText();
  assert.match(dados, /mariana@exemplo\.com/);
  assert.match(dados, /CPF 529\.982\.247-25/);
  await fechar();
});

test('resumo soma duração e valor; preço null vira "+ sob consulta"', async () => {
  const { page, fechar } = await abrir('agendar.html');
  await page.locator('input[name="servico"][value="corte"]').check();
  await page.locator('input[name="servico"][value="mechas"]').check();
  const lateral = await page.locator('.ag-lateral').innerText();
  assert.match(lateral, /5h/);
  assert.match(lateral, /R\$ 180,00\s*\+ sob consulta/);
  await fechar();
});

test('celular: Continuar fica na barra fixa', async () => {
  const { page, fechar } = await abrir('agendar.html', { largura: 390, altura: 844 });
  await page.locator('input[name="servico"][value="corte"]').check();
  const botao = page.getByRole('button', { name: 'Continuar', exact: true });
  assert.equal(await botao.count(), 1);
  assert.equal(await botao.evaluate((b) => !!b.closest('.ag-barra')), true);
  assert.match(await page.locator('.ag-barra').innerText(), /R\$ 180,00/);
  await botao.click();
  assert.equal(await passoAtual(page), 'Passo 2 de 6');
  await fechar();
});

test('sem rolagem horizontal / sem erros', async () => {
  for (const largura of [360, 768, 1366]) {
    for (const caminho of ['servicos.html', 'agendar.html']) {
      const { page, erros, fechar } = await abrir(caminho, { largura });
      await page.waitForLoadState('networkidle');
      assert.equal(await semRolagemHorizontal(page), true, `${caminho} @${largura}`);
      assert.deepEqual(erros, [], `${caminho} @${largura}`);
      await fechar();
    }
    // passos com mais conteúdo: calendário, horários e confirmação
    const { page, erros, fechar } = await abrir('agendar.html', { largura });
    await irAte(page, 3);
    assert.equal(await semRolagemHorizontal(page), true, `calendário @${largura}`);
    await page.locator(`.ag-dia[data-data="${QUARTA}"]`).click();
    await continuar(page);
    assert.equal(await semRolagemHorizontal(page), true, `horários @${largura}`);
    await page.locator('.ag-slot:not([disabled])').first().click();
    await continuar(page);
    await page.getByLabel('Nome', { exact: true }).fill('Mariana Alves');
    await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo.com');
    await page.getByLabel('CPF', { exact: true }).fill('52998224725');
    await page.getByLabel('WhatsApp', { exact: true }).fill('85999998888');
    await continuar(page);
    await page.getByRole('button', { name: /Confirmar/ }).first().click();
    await page.getByText('Agendamento recebido').waitFor();
    assert.equal(await semRolagemHorizontal(page), true, `confirmação @${largura}`);
    assert.deepEqual(erros, [], `fluxo @${largura}`);
    await fechar();
  }
});

// Caramelo puro como cor de texto sobre fundo claro só em tamanho ≥ 24px (restrição global de contraste).
function caramelosPequenos(page) {
  return page.evaluate(() => {
    const CARAMELO = 'rgb(176, 138, 91)';
    const PRETO = 'rgb(20, 20, 20)';
    function fundo(el) {
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const bg = getComputedStyle(n).backgroundColor;
        if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) return bg;
      }
      return getComputedStyle(document.body).backgroundColor;
    }
    const ruins = [];
    document.querySelectorAll('body *').forEach((el) => {
      const temTexto = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
      // o logo ("HAIR DESIGN" em caramelo) é a marca definida na restrição global e fica de fora
      if (!temTexto || !el.getClientRects().length || el.closest('.logo')) return;
      const cs = getComputedStyle(el);
      if (cs.color !== CARAMELO || parseFloat(cs.fontSize) >= 24) return;
      if (fundo(el) === PRETO) return;
      ruins.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}" ${cs.fontSize}`);
    });
    return ruins;
  });
}

test('texto caramelo sobre fundo claro só com 24px ou mais', async () => {
  for (const largura of [390, 768, 1366]) {
    const s = await abrir('servicos.html', { largura, reducedMotion: 'reduce' });
    assert.deepEqual(await caramelosPequenos(s.page), [], `servicos @${largura}`);
    await s.fechar();

    const { page, fechar } = await abrir('agendar.html', { largura, reducedMotion: 'reduce' });
    await page.locator('input[name="servico"][value="corte"]').check();
    await page.locator('input[name="servico"][value="mechas"]').check();
    assert.deepEqual(await caramelosPequenos(page), [], `passo 1 @${largura}`);
    await continuar(page);
    await continuar(page);
    await page.locator(`.ag-dia[data-data="${QUARTA}"]`).click();
    assert.deepEqual(await caramelosPequenos(page), [], `passo 3 @${largura}`);
    await continuar(page);
    await page.locator('.ag-slot:not([disabled])').first().click();
    assert.deepEqual(await caramelosPequenos(page), [], `passo 4 @${largura}`);
    await continuar(page);
    await continuar(page);
    assert.deepEqual(await caramelosPequenos(page), [], `passo 5 com erros @${largura}`);
    await page.getByLabel('Nome', { exact: true }).fill('Mariana Alves');
    await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo.com');
    await page.getByLabel('CPF', { exact: true }).fill('52998224725');
    await page.getByLabel('WhatsApp', { exact: true }).fill('85999998888');
    await continuar(page);
    assert.deepEqual(await caramelosPequenos(page), [], `passo 6 @${largura}`);
    await page.getByRole('button', { name: /Confirmar agendamento/ }).first().click();
    await page.getByText('Agendamento recebido').waitFor();
    assert.deepEqual(await caramelosPequenos(page), [], `confirmação @${largura}`);
    await fechar();
  }
});
