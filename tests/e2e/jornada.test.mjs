// Jornada da apresentação: o roteiro que será mostrado à dona do salão, de ponta a ponta,
// mais a varredura de layout, teclado e o localStorage compartilhado entre site e admin (file://).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, url, loginAdmin, lerStore, semRolagemHorizontal } from './helpers.mjs';

const QUARTA = '2026-11-18';
const CLIENTE = 'Joana Lima';

const continuar = (page) => page.getByRole('button', { name: 'Continuar', exact: true }).click();
const slot = (page, hora) => page.locator('.ag-slot', { hasText: new RegExp(`^${hora}$`) });

// Do passo 1 (com o Corte já marcado pela query ou à mão) até a grade de horários de Ana em 18/11.
async function ateHorariosDaAna(page) {
  const corte = page.locator('input[name="servico"][value="corte"]');
  if (!(await corte.isChecked())) await corte.check();
  await continuar(page);
  await page.getByRole('radio', { name: /Ana Ribeiro/ }).check();
  await continuar(page);
  await page.locator(`.ag-dia[data-data="${QUARTA}"]`).click();
  await continuar(page);
  await page.locator('.ag-slots').first().waitFor();
}

test('jornada da apresentação', async () => {
  const { page, erros, fechar } = await abrir('index.html');
  try {
    // home → CTA do hero
    await page.locator('.hero__ctas a', { hasText: 'Agende seu momento' }).click();
    await page.waitForURL(/agendar\.html$/);

    // durante o fluxo o WhatsApp flutuante não cobre preços nem o resumo (volta na confirmação)
    assert.equal(await page.locator('a.wa-flutuante').isVisible(), false);

    // Corte, Ana, 18/11 10:00
    await ateHorariosDaAna(page);
    await slot(page, '10:00').click();
    await continuar(page);
    await page.getByLabel('Nome', { exact: true }).fill(CLIENTE);
    await page.getByLabel('E-mail', { exact: true }).fill('mariana@exemplo.com');
    await page.getByLabel('CPF', { exact: true }).fill('52998224725');
    await page.getByLabel('WhatsApp', { exact: true }).fill('85988887777');
    await continuar(page);
    const revisao = await page.locator('.ag-principal').innerText();
    assert.match(revisao, /Corte feminino/);
    assert.match(revisao, /Ana/);
    assert.match(revisao, /10:00/);
    await page.getByRole('button', { name: 'Confirmar agendamento' }).click();
    await page.getByText('Agendamento recebido').waitFor();
    assert.equal(await page.locator('a.wa-flutuante').isVisible(), true);

    const novo = (await lerStore(page, 'agendamentos')).find((a) => a.cliente.nome === CLIENTE);
    assert.equal(novo.status, 'pendente');
    assert.equal(novo.profissionalId, 'ana');
    assert.equal(novo.data, QUARTA);
    assert.equal(novo.hora, '10:00');

    // login no admin: o painel conta o pedido novo entre os pendentes
    await loginAdmin(page);
    assert.equal(await page.locator('[data-card="pendentes"] strong').innerText(), '3');
    assert.match(await page.locator('[data-proximos]').innerText(), new RegExp(CLIENTE));

    // agenda: aparece como pendente → Confirmar
    await page.goto(url('admin/agendamentos.html'));
    const linha = page.locator(`tr[data-id="${novo.id}"]`);
    assert.match(await linha.innerText(), new RegExp(`${CLIENTE}[\\s\\S]*Corte feminino[\\s\\S]*Ana`));
    assert.equal(await linha.locator('.badge').innerText(), 'Pendente');
    await linha.getByRole('button', { name: `Confirmar ${CLIENTE}` }).click();
    assert.equal(await linha.locator('.badge').innerText(), 'Confirmado');
    assert.equal((await lerStore(page, 'agendamentos')).find((a) => a.id === novo.id).status, 'confirmado');

    // enquanto confirmado, 10:00 de Ana está ocupado no site
    await page.goto(url('agendar.html?servico=corte'));
    await ateHorariosDaAna(page);
    assert.equal(await slot(page, '10:00').isDisabled(), true);

    // Cancelar → o horário volta a ficar livre
    await page.goto(url('admin/agendamentos.html'));
    await linha.getByRole('button', { name: `Cancelar ${CLIENTE}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar agendamento' }).click();
    assert.equal(await linha.locator('.badge').innerText(), 'Cancelado');
    assert.equal((await lerStore(page, 'agendamentos')).find((a) => a.id === novo.id).status, 'cancelado');

    await page.goto(url('agendar.html?servico=corte'));
    await ateHorariosDaAna(page);
    assert.equal(await slot(page, '10:00').isDisabled(), false);

    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test('admin edita, cliente vê', async () => {
  const { page, erros, fechar } = await abrir('admin/login.html');
  try {
    await loginAdmin(page);

    await page.goto(url('admin/servicos.html'));
    await page.getByRole('button', { name: 'Editar Corte feminino' }).click();
    await page.fill('#form-servico [name=preco]', '200');
    await page.click('#form-servico button[type=submit]');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:servicos')).find((s) => s.id === 'corte').preco === 200);

    await page.goto(url('admin/conteudo.html'));
    await page.click('[role=tab]:has-text("Hero")');
    await page.fill('form[data-secao=hero] [name=titulo]', 'Seu *momento* começa aqui.');
    await page.click('form[data-secao=hero] button[type=submit]');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).hero.titulo === 'Seu *momento* começa aqui.');

    await page.goto(url('servicos.html'));
    assert.match(await page.locator('.svc-item', { hasText: 'Corte feminino' }).innerText(), /R\$ 200,00/);

    await page.goto(url('agendar.html?servico=corte'));
    assert.match(await page.locator('.ag-lateral').innerText(), /R\$ 200,00/);

    await page.goto(url('index.html'));
    const titulo = page.locator('.hero h1');
    assert.equal((await titulo.innerText()).replace(/\s+/g, ' ').trim(), 'Seu momento começa aqui.');
    assert.equal(await titulo.locator('em').innerText(), 'momento');

    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

const SITE = ['index.html', 'servicos.html', 'agendar.html'];
const ADMIN = ['admin/login.html', 'admin/index.html', 'admin/agendamentos.html', 'admin/relatorios.html', 'admin/horarios.html',
  'admin/servicos.html', 'admin/equipe.html', 'admin/conteudo.html'];

test('varredura de layout', async () => {
  assert.equal(SITE.length + ADMIN.length, 11);
  for (const largura of [360, 768, 1366]) {
    // uma aba só: a sessão do admin vive no sessionStorage da aba
    const { page, erros, fechar } = await abrir('index.html', { largura });
    try {
      for (const caminho of [...SITE, ...ADMIN]) {
        if (caminho === 'admin/index.html') await loginAdmin(page);
        else await page.goto(url(caminho));
        await page.waitForLoadState('load');
        assert.ok(page.url().endsWith(caminho), `${caminho} @${largura}: foi para ${page.url()}`);
        assert.equal(await semRolagemHorizontal(page), true, `rolagem horizontal em ${caminho} @${largura}`);
      }
      assert.deepEqual(erros, [], `erros de console @${largura}`);
    } finally { await fechar(); }
  }
});

// Foco visível: o elemento focado precisa ter contorno (outline) ou anel (box-shadow) desenhado.
function estiloDoFoco(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName, texto: (el.textContent || '').trim().slice(0, 40), classe: String(el.className || ''),
      dentroDe: el.closest('header, .hero, main') ? el.closest('header, .hero, main').className || el.closest('header, .hero, main').tagName : '',
      outline: cs.outlineStyle, largura: parseFloat(cs.outlineWidth), sombra: cs.boxShadow,
    };
  });
}

test('teclado', async () => {
  for (const largura of [1366, 390]) {
    const { page, fechar } = await abrir('index.html', { largura });
    try {
      await page.locator('body').focus();
      const vistos = [];
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        const f = await estiloDoFoco(page);
        vistos.push(f);
        assert.ok((f.outline !== 'none' && f.largura > 0) || f.sombra !== 'none', `foco sem indicação visível @${largura}: ${JSON.stringify(f)}`);
        if (/hero/.test(f.dentroDe) && f.texto === 'Agende seu momento') break;
      }
      const textos = vistos.map((f) => f.texto);
      assert.equal(vistos[0].texto, 'Pular para o conteúdo', `primeiro Tab @${largura}`);
      if (largura >= 1024) {
        for (const item of ['Serviços', 'Equipe', 'Galeria', 'Contato']) assert.ok(textos.includes(item), `menu "${item}" @${largura}: ${textos}`);
      } else {
        assert.ok(vistos.some((f) => /header__menu/.test(f.classe)), `botão do menu @${largura}: ${textos}`);
      }
      const ultimo = vistos[vistos.length - 1];
      assert.equal(ultimo.texto, 'Agende seu momento', `CTA do hero alcançado @${largura}: ${textos}`);
      assert.match(ultimo.dentroDe, /hero/);
    } finally { await fechar(); }
  }
});

test('localStorage compartilhado file://', async () => {
  const site = await abrir('index.html');
  try {
    await site.page.evaluate(() => {
      const c = TWO.store.getObj('conteudo');
      c.hero.subtitulo = 'Escrito pelo site.';
      TWO.store.setObj('conteudo', c);
      localStorage.setItem('two:v1:teste', 'mesmo valor');
    });
    // outra aba, mesma janela do navegador, outra pasta (admin/)
    const admin = await abrir('admin/login.html', { contexto: site.contexto });
    try {
      assert.equal(await admin.page.evaluate(() => localStorage.getItem('two:v1:teste')), 'mesmo valor');
      await loginAdmin(admin.page);
      assert.equal((await lerStore(admin.page, 'conteudo')).hero.subtitulo, 'Escrito pelo site.');
      // e o caminho de volta: o admin grava, o site lê
      await admin.page.evaluate(() => localStorage.setItem('two:v1:teste', 'gravado no admin'));
      await site.page.reload();
      assert.equal(await site.page.evaluate(() => localStorage.getItem('two:v1:teste')), 'gravado no admin');
      assert.match(await site.page.locator('.hero').innerText(), /Escrito pelo site\./);
    } finally { await admin.fechar(); }
  } finally { await site.fechar(); }
});
