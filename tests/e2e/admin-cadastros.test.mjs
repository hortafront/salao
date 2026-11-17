// Admin: serviços, equipe e conteúdo (CRUD refletido no store e no site).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, url, loginAdmin, lerStore } from './helpers.mjs';

async function entrar(caminho, opcoes) {
  const s = await abrir('admin/login.html', opcoes);
  await loginAdmin(s.page);
  await s.page.goto(url(caminho));
  return s;
}

async function novoServico(page, d) {
  await page.click('button:has-text("Novo serviço")');
  const f = '#form-servico ';
  await page.fill(f + '[name=nome]', d.nome);
  await page.selectOption(f + '[name=categoria]', d.categoria);
  await page.fill(f + '[name=duracaoMin]', String(d.duracaoMin));
  if (d.sobConsulta) await page.check(f + '[name=sobConsulta]');
  else await page.fill(f + '[name=preco]', String(d.preco));
  await page.click(f + 'button[type=submit]');
}

test('criar serviço aparece no site', async () => {
  const s = await entrar('admin/servicos.html');
  await novoServico(s.page, { nome: 'Corte masculino', categoria: 'cabelo', duracaoMin: 30, preco: 90 });
  await s.page.waitForSelector('tr:has-text("Corte masculino")');
  await s.page.goto(url('servicos.html'));
  const txt = await s.page.locator('body').innerText();
  assert.ok(txt.includes('Corte masculino'));
  assert.ok(txt.includes('R$ 90,00'));
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('criar serviço grava no store', async () => {
  const s = await entrar('admin/servicos.html');
  await novoServico(s.page, { nome: 'Corte masculino', categoria: 'cabelo', duracaoMin: 30, preco: 90 });
  await s.page.waitForSelector('tr:has-text("Corte masculino")');
  const novo = (await lerStore(s.page, 'servicos')).find((x) => x.nome === 'Corte masculino');
  assert.equal(novo.categoria, 'cabelo');
  assert.equal(novo.duracaoMin, 30);
  assert.equal(novo.preco, 90);
  assert.equal(novo.ativo, true);
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('validação de serviço', async () => {
  const s = await entrar('admin/servicos.html');
  const antes = (await lerStore(s.page, 'servicos')).length;
  await novoServico(s.page, { nome: 'Teste', categoria: 'cabelo', duracaoMin: 50, preco: 0 });
  const modal = await s.page.locator('#form-servico').innerText();
  assert.ok(modal.includes('Use múltiplos de 15 minutos'));
  assert.ok(modal.includes('Informe um preço maior que zero'));
  await s.page.fill('#form-servico [name=nome]', '');
  await s.page.click('#form-servico button[type=submit]');
  assert.ok((await s.page.locator('#form-servico').innerText()).includes('Informe o nome'));
  assert.equal((await lerStore(s.page, 'servicos')).length, antes);
  await s.fechar();
});

test('sob consulta', async () => {
  const s = await entrar('admin/servicos.html');
  await novoServico(s.page, { nome: 'Noiva', categoria: 'beleza', duracaoMin: 120, sobConsulta: true });
  await s.page.waitForSelector('tr:has-text("Noiva")');
  const novo = (await lerStore(s.page, 'servicos')).find((x) => x.nome === 'Noiva');
  assert.equal(novo.preco, null);
  assert.ok((await s.page.locator('tr:has-text("Noiva")').innerText()).includes('Sob consulta'));
  await s.fechar();
});

test('inativar esconde no site', async () => {
  const s = await entrar('admin/servicos.html');
  await s.page.click('tr[data-id="corte"] [role=switch]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:servicos')).find((x) => x.id === 'corte').ativo === false);
  assert.equal((await lerStore(s.page, 'servicos')).find((x) => x.id === 'corte').ativo, false);
  await s.page.goto(url('servicos.html'));
  assert.equal(await s.page.locator('.svc-item', { hasText: 'Corte feminino' }).count(), 0);
  assert.ok(!(await s.page.locator('body').innerText()).includes('Corte feminino'));
  await s.fechar();
});

test('excluir serviço com agendamentos avisa', async () => {
  const s = await entrar('admin/servicos.html');
  await s.page.click('tr[data-id="mechas"] button[aria-label^="Excluir"]');
  const modal = s.page.locator('.modal');
  assert.ok((await modal.innerText()).includes('1 agendamento futuro'));
  await modal.locator('button:has-text("Excluir")').click();
  await s.page.waitForSelector('tr[data-id="mechas"]', { state: 'detached' });
  assert.ok(!(await lerStore(s.page, 'servicos')).some((x) => x.id === 'mechas'));
  await s.page.goto(url('admin/agendamentos.html'));
  assert.ok((await s.page.locator('body').innerText()).includes('Serviço removido'));
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('excluir serviço sem agendamentos não avisa', async () => {
  const s = await entrar('admin/servicos.html');
  await s.page.click('tr[data-id="massagem"] button[aria-label^="Excluir"]');
  assert.ok(!(await s.page.locator('.modal').innerText()).includes('agendamentos futuros'));
  await s.page.locator('.modal button:has-text("Cancelar")').click();
  assert.ok((await lerStore(s.page, 'servicos')).some((x) => x.id === 'massagem'));
  await s.fechar();
});

async function novaPessoa(page, d) {
  await page.click('button:has-text("Nova pessoa")');
  const f = '#form-equipe ';
  await page.fill(f + '[name=nome]', d.nome);
  await page.fill(f + '[name=especialidade]', 'Nail designer');
  await page.fill(f + '[name=foto]', d.foto ?? 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=600');
  await page.fill(f + '[name=instagram]', '@lia.two');
  for (const c of d.categorias) await page.check(f + `[name=categorias][value=${c}]`);
  await page.click(f + 'button[type=submit]');
}

test('equipe CRUD', async () => {
  const s = await entrar('admin/equipe.html');
  await novaPessoa(s.page, { nome: 'Lia Prado', categorias: ['unhas'] });
  await s.page.waitForSelector('.eq-card:has-text("Lia Prado")');
  const nova = (await lerStore(s.page, 'equipe')).find((x) => x.nome === 'Lia Prado');
  assert.deepEqual(nova.categorias, ['unhas']);
  assert.equal(nova.instagram, 'lia.two');
  // a nova profissional aparece no passo 2 do agendamento de manicure
  await s.page.goto(url('agendar.html?servico=manicure'));
  assert.equal(await s.page.locator('input[name="servico"][value="manicure"]').isChecked(), true);
  await s.page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await s.page.getByRole('radio', { name: /Lia Prado/ }).waitFor();
  assert.match(await s.page.locator('.ag-profs').innerText(), /Lia Prado[\s\S]*Nail designer/);
  await s.page.goto(url('admin/equipe.html'));
  // editar
  await s.page.click('.eq-card:has-text("Lia Prado") button:has-text("Editar")');
  await s.page.fill('#form-equipe [name=especialidade]', 'Manicure');
  await s.page.click('#form-equipe button[type=submit]');
  await s.page.waitForSelector('.eq-card:has-text("Manicure")');
  assert.equal((await lerStore(s.page, 'equipe')).find((x) => x.id === nova.id).especialidade, 'Manicure');
  // excluir
  await s.page.click('.eq-card:has-text("Lia Prado") button:has-text("Excluir")');
  await s.page.locator('.modal button:has-text("Excluir")').click();
  await s.page.waitForSelector('.eq-card:has-text("Lia Prado")', { state: 'detached' });
  assert.ok(!(await lerStore(s.page, 'equipe')).some((x) => x.id === nova.id));
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('equipe exige categoria', async () => {
  const s = await entrar('admin/equipe.html');
  const antes = (await lerStore(s.page, 'equipe')).length;
  await novaPessoa(s.page, { nome: 'Sem Categoria', categorias: [] });
  assert.ok((await s.page.locator('#form-equipe').innerText()).includes('Escolha ao menos uma categoria'));
  assert.equal((await lerStore(s.page, 'equipe')).length, antes);
  await s.fechar();
});

test('equipe: foto só aceita http(s)', async () => {
  const s = await entrar('admin/equipe.html');
  const antes = (await lerStore(s.page, 'equipe')).length;
  for (const ruim of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'fotos/lia.jpg']) {
    if (await s.page.locator('#form-equipe').count()) await s.page.locator('#form-equipe [data-fechar]').click();
    await novaPessoa(s.page, { nome: 'Lia Prado', categorias: ['unhas'], foto: ruim });
    assert.equal(await s.page.locator('#form-equipe [name=foto]').getAttribute('aria-invalid'), 'true', ruim);
    assert.ok((await s.page.locator('#form-equipe').innerText()).includes('http:// ou https://'), ruim);
    assert.equal((await lerStore(s.page, 'equipe')).length, antes, ruim);
  }
  // sem foto continua permitido
  await s.page.locator('#form-equipe [data-fechar]').click();
  await novaPessoa(s.page, { nome: 'Lia Prado', categorias: ['unhas'], foto: '' });
  await s.page.waitForSelector('.eq-card:has-text("Lia Prado")');
  assert.equal((await lerStore(s.page, 'equipe')).find((x) => x.nome === 'Lia Prado').foto, '');
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('equipe: uma só categoria marcada continua lista', async () => {
  const s = await entrar('admin/equipe.html');
  await s.page.click('.eq-card[data-id="ana"] button:has-text("Editar")');
  await s.page.uncheck('#form-equipe [name=categorias][value=tratamentos]');
  await s.page.click('#form-equipe button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:equipe')).find((x) => x.id === 'ana').categorias.length === 1);
  assert.deepEqual((await lerStore(s.page, 'equipe')).find((x) => x.id === 'ana').categorias, ['cabelo']);
  await s.fechar();
});

async function aba(page, nome) { await page.click(`[role=tab]:has-text("${nome}")`); }

test('conteúdo grava hero e dica, sem perder campos extras', async () => {
  const s = await entrar('admin/conteudo.html');
  await aba(s.page, 'Hero');
  await s.page.fill('form[data-secao=hero] [name=titulo]', 'Nova experiência');
  assert.ok((await s.page.locator('.previa-hero').innerText()).includes('Nova experiência'));
  await s.page.click('form[data-secao=hero] button[type=submit]');
  assert.ok((await s.page.locator('.toast').innerText()).includes('já está no site'));
  await aba(s.page, 'Dicas');
  await s.page.click('button:has-text("Adicionar dica")');
  const ultima = s.page.locator('form[data-secao=dicas] .lista-item').last();
  await ultima.locator('[name=titulo]').fill('Dica nova');
  await ultima.locator('[name=texto]').fill('Texto da dica nova.');
  await s.page.click('form[data-secao=dicas] button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).dicas.length === 4);
  const c = await lerStore(s.page, 'conteudo');
  assert.equal(c.hero.titulo, 'Nova experiência');
  assert.ok(c.hero.imagem && c.hero.cta);
  assert.equal(c.dicas[0].titulo, 'Hidratação semanal');
  assert.ok(c.dicas[0].imagem);
  assert.equal(c.dicas[3].titulo, 'Dica nova');
  await s.page.goto(url('index.html'));
  assert.match(await s.page.locator('.hero h1').innerText(), /Nova experiência/);
  assert.ok((await s.page.locator('#dicas').innerText()).includes('Dica nova'));
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('galeria adicionar/remover/reordenar', async () => {
  const s = await entrar('admin/conteudo.html');
  await aba(s.page, 'Galeria');
  const itens = s.page.locator('form[data-secao=galeria] .lista-item');
  assert.equal(await itens.count(), 9);
  await s.page.click('button:has-text("Adicionar foto")');
  assert.equal(await itens.count(), 10);
  await itens.last().locator('[name=imagem]').fill('https://example.com/nova.jpg');
  await itens.last().locator('button[aria-label^="Mover para cima"]').click();
  await s.page.click('form[data-secao=galeria] button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).galeria.length === 10);
  let g = (await lerStore(s.page, 'conteudo')).galeria;
  assert.equal(g[8].imagem, 'https://example.com/nova.jpg');
  assert.ok(g[0].legenda);
  await s.page.goto(url('index.html'));
  const fotos = s.page.locator('#galeria .gal__item');
  assert.equal(await fotos.count(), 10);
  // item novo, sem legenda: alt genérico e sem figcaption
  assert.equal(await fotos.nth(8).locator('img').getAttribute('src'), 'https://example.com/nova.jpg');
  assert.match(await fotos.nth(8).locator('img').getAttribute('alt'), /^Resultado TWO/);
  assert.equal(await fotos.nth(8).locator('figcaption').count(), 0);
  await s.page.goto(url('admin/conteudo.html'));
  await aba(s.page, 'Galeria');
  await s.page.locator('form[data-secao=galeria] .lista-item').nth(8).locator('button[aria-label^="Remover"]').click();
  await s.page.click('form[data-secao=galeria] button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).galeria.length === 9);
  await s.fechar();
});

test('contato valida WhatsApp', async () => {
  const s = await entrar('admin/conteudo.html');
  await aba(s.page, 'Contato');
  const f = 'form[data-secao=contato] ';
  await s.page.fill(f + '[name=whatsapp]', '123');
  await s.page.click(f + 'button[type=submit]');
  assert.ok((await s.page.locator(f).innerText()).includes('12 ou 13 dígitos'));
  assert.equal((await lerStore(s.page, 'conteudo')).contato.whatsapp, '5585981822504');
  await s.page.fill(f + '[name=whatsapp]', '5585999998888');
  await s.page.click(f + 'button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).contato.whatsapp === '5585999998888');
  await s.fechar();
});

test('contato: URL do mapa só aceita https', async () => {
  const s = await entrar('admin/conteudo.html');
  await aba(s.page, 'Contato');
  const f = 'form[data-secao=contato] ';
  const original = (await lerStore(s.page, 'conteudo')).contato.mapaUrl;
  for (const ruim of ['javascript:alert(1)', 'http://maps.google.com/?output=embed', 'maps.google.com']) {
    await s.page.fill(f + '[name=mapaUrl]', ruim);
    await s.page.click(f + 'button[type=submit]');
    assert.equal(await s.page.locator(f + '[name=mapaUrl]').getAttribute('aria-invalid'), 'true', ruim);
    assert.ok((await s.page.locator(f).innerText()).includes('comece com https://'), ruim);
    assert.equal((await lerStore(s.page, 'conteudo')).contato.mapaUrl, original, ruim);
  }
  const novo = 'https://www.google.com/maps?q=Fortaleza&output=embed';
  await s.page.fill(f + '[name=mapaUrl]', novo);
  await s.page.click(f + 'button[type=submit]');
  await s.page.waitForFunction((u) => JSON.parse(localStorage.getItem('two:v1:conteudo')).contato.mapaUrl === u, novo);
  // em branco também vale: o site mostra só o cartão do endereço
  await s.page.fill(f + '[name=mapaUrl]', '');
  await s.page.click(f + 'button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).contato.mapaUrl === '');
  await s.page.goto(url('index.html'));
  assert.equal(await s.page.locator('#contato iframe').count(), 0);
  assert.ok((await s.page.locator('#contato').innerText()).includes('Pátio Dom Luís'));
  assert.deepEqual(s.erros, []);
  await s.fechar();
});

test('conteúdo: ajuda do itálico e prévia do hero', async () => {
  const s = await entrar('admin/conteudo.html');
  await aba(s.page, 'Hero');
  const hero = s.page.locator('form[data-secao=hero]');
  assert.ok((await hero.innerText()).includes('entre asteriscos'));
  await s.page.fill('form[data-secao=hero] [name=titulo]', 'Seu *momento* TWO.');
  assert.equal(await s.page.locator('.previa-hero h3 em').innerText(), 'momento');
  // há edição não salva no Hero: a troca de aba pede confirmação
  await s.page.click('[role=tab]:has-text("Sobre")');
  await s.page.getByRole('dialog').getByRole('button', { name: 'Descartar' }).click();
  assert.ok((await s.page.locator('form[data-secao=sobre]').innerText()).includes('entre asteriscos'));
  await s.fechar();
});

test('conteúdo: faixa, sobre, números e depoimentos salvam', async () => {
  const s = await entrar('admin/conteudo.html');
  await aba(s.page, 'Faixa');
  await s.page.fill('form[data-secao=faixa] [name=faixa0]', 'CORTE');
  await s.page.click('form[data-secao=faixa] button[type=submit]');
  await aba(s.page, 'Números');
  await s.page.fill('form[data-secao=numeros] [name=valor1]', '40 mil');
  await s.page.click('form[data-secao=numeros] button[type=submit]');
  await aba(s.page, 'Depoimentos');
  await s.page.locator('form[data-secao=depoimentos] .lista-item').first().locator('[name=autor]').fill('Ana');
  await s.page.click('form[data-secao=depoimentos] button[type=submit]');
  await aba(s.page, 'Sobre');
  await s.page.fill('form[data-secao=sobre] [name=titulo]', '8 anos TWO');
  await s.page.click('form[data-secao=sobre] button[type=submit]');
  await s.page.waitForFunction(() => JSON.parse(localStorage.getItem('two:v1:conteudo')).sobre.titulo === '8 anos TWO');
  const c = await lerStore(s.page, 'conteudo');
  assert.deepEqual(c.faixa, ['CORTE', 'COLOR', 'DESIGN']);
  assert.equal(c.numeros[1].valor, '40 mil');
  assert.equal(c.numeros[1].rotulo, 'seguidores');
  assert.equal(c.depoimentos[0].autor, 'Ana');
  assert.equal(c.sobre.imagens.length, 3);
  assert.deepEqual(s.erros, []);
  await s.fechar();
});
