import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir, semRolagemHorizontal, lerStore, gravarStore } from './helpers.mjs';

// itens visíveis da galeria (o filtro usa o atributo hidden)
function galeriaVisivel(page) {
  return page.$$eval('#galeria figure', (fs) => fs.filter((f) => f.checkVisibility()).map((f) => f.dataset.categoria));
}

// tudo que pode começar escondido (reveal, stagger e entradas do hero) precisa estar visível e no lugar
const ESCONDIVEIS = [
  '[data-reveal]:not([data-reveal="stagger"])', '[data-reveal="stagger"] > *',
  '.hero__rotulo', '.hero__sub', '.hero__ctas', '.agenda-rapida', '.hero__titulo .mascara > span',
];
function escondidos(page) {
  return page.evaluate((sels) => {
    const ruins = [];
    for (const sel of sels) {
      for (const el of document.querySelectorAll(sel)) {
        const cs = getComputedStyle(el);
        const t = cs.transform;
        const parado = t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)';
        if (cs.opacity !== '1' || !parado) ruins.push(`${sel} → ${(el.textContent || '').trim().slice(0, 30)} (opacity ${cs.opacity}, ${t})`);
      }
    }
    return { total: sels.reduce((n, s) => n + document.querySelectorAll(s).length, 0), ruins };
  }, ESCONDIVEIS);
}

test('renderiza do store', async () => {
  const { page, fechar } = await abrir('index.html');
  assert.match(await page.locator('#inicio h1').innerText(), /Conheça a experiência TWO\./);
  for (const id of ['inicio', 'faixa', 'experiencia', 'servicos', 'equipe', 'galeria', 'depoimentos', 'dicas', 'contato']) {
    assert.equal(await page.locator(`main #${id}`).count(), 1, id);
  }
  assert.equal(await page.locator('#servicos .cat').count(), 6);
  assert.equal(await page.locator('#equipe .pro').count(), 4);
  assert.equal(await page.locator('#galeria figure').count(), 9);
  assert.equal(await page.locator('#dicas .dica').count(), 3);
  assert.match(await page.locator('#contato').innerText(), /Seg a sáb · 09h às 20h/);

  // categorias: link para o cardápio, menor preço não nulo ou "Sob consulta", nº de serviços
  const unhas = page.locator('#servicos a.cat[href="servicos.html#unhas"]');
  assert.match(await unhas.innerText(), /R\$ 45,00/);
  assert.match(await unhas.innerText(), /3 serviços/i);
  // mechas (preço nulo) não entra no "a partir de" de cabelo
  assert.match(await page.locator('#servicos a.cat[href="servicos.html#cabelo"]').innerText(), /R\$ 90,00/);

  // faixa e rótulos dos números vêm do store (o valor final é conferido nos testes de contagem e reduced motion)
  assert.match(await page.locator('#faixa').getAttribute('aria-label'), /HAIR \| COLOR \| DESIGN/);
  const rotulos = await page.$$eval('#experiencia .numero__rotulo', (els) => els.map((e) => e.textContent));
  assert.deepEqual(rotulos, ['anos', 'seguidores', 'publicações']);

  // contato: mapa e links reais
  const mapa = page.locator('#contato iframe');
  assert.equal(await mapa.getAttribute('loading'), 'lazy');
  assert.ok((await mapa.getAttribute('title')).length > 0);
  assert.match(await mapa.getAttribute('src'), /google\.com\/maps/);
  // sem filter no iframe de outra origem (o Chromium pinta só um canto) e com aviso por baixo enquanto carrega
  assert.equal(await mapa.evaluate((e) => getComputedStyle(e).filter), 'none');
  assert.match(await page.locator('#contato .contato__mapa-espera').textContent(), /Pátio Dom Luís/);
  const abrirMapa = page.locator('#contato .contato__cartao a');
  assert.match(await abrirMapa.getAttribute('href'), /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  assert.ok((await abrirMapa.boundingBox()).height >= 44);
  assert.equal(await page.locator('#contato a[href^="https://wa.me/5585981822504"]').count() >= 1, true);
  assert.equal(await page.locator('#contato a[href="https://instagram.com/twohdesign"]').count() >= 1, true);
  await fechar();
});

test('admin muda → home muda', async () => {
  const { page, fechar } = await abrir('index.html');
  const conteudo = await lerStore(page, 'conteudo');
  conteudo.hero.titulo = 'Teste TWO';
  conteudo.sobre.titulo = 'Outro título sobre';
  conteudo.depoimentos = [{ texto: 'Só um depoimento.', autor: 'Fulana' }];
  conteudo.galeria.push({ imagem: conteudo.galeria[0].imagem, categoria: 'unhas', legenda: '' });
  await gravarStore(page, 'conteudo', conteudo);
  await page.reload();
  assert.equal((await page.locator('#inicio h1').innerText()).trim(), 'Teste TWO');
  assert.match(await page.locator('#experiencia h2').innerText(), /Outro título sobre/);
  assert.match(await page.locator('#depoimentos').innerText(), /Só um depoimento\./);
  assert.equal(await page.locator('#depoimentos blockquote footer').textContent(), 'Fulana');
  // item sem legenda: alt genérico com a categoria e sem figcaption vazia
  const ultimo = page.locator('#galeria figure').last();
  assert.equal(await ultimo.locator('img').getAttribute('alt'), 'Resultado TWO — Unhas');
  assert.equal(await ultimo.locator('figcaption').count(), 0);
  await fechar();
});

test('agendamento rápido leva ao agendar com o serviço', async () => {
  const { page, fechar } = await abrir('index.html');
  const sel = page.locator('#inicio select');
  assert.equal(await sel.locator('optgroup').count(), 6);
  assert.equal(await sel.locator('optgroup[label="Unhas"] option').count(), 3);
  await sel.selectOption('mechas');
  assert.match(await page.locator('#inicio .agenda-rapida a').first().getAttribute('href'), /agendar\.html\?servico=mechas$/);
  await Promise.all([page.waitForURL(/agendar\.html\?servico=mechas$/), page.locator('#inicio .agenda-rapida button[type="submit"]').click()]);
  await fechar();
});

test('filtro da galeria', async () => {
  for (const largura of [390, 1366]) {
    const { page, fechar } = await abrir('index.html', { largura });
    const unhas = page.locator('#galeria button', { hasText: 'Unhas' });
    await unhas.click();
    assert.equal(await unhas.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await galeriaVisivel(page), ['unhas', 'unhas'], String(largura));
    await page.locator('#galeria button', { hasText: 'Todos' }).click();
    assert.equal((await galeriaVisivel(page)).length, 9);
    await fechar();
  }
});

test('galeria pinada só no desktop', async () => {
  const pinadas = async (largura) => {
    const { page, fechar } = await abrir('index.html', { largura });
    await page.waitForFunction(() => document.documentElement.classList.contains('has-anim'));
    const n = await page.evaluate(() => ScrollTrigger.getAll().filter((t) => t.pin).length);
    await fechar();
    return n;
  };
  assert.equal(await pinadas(1366), 1);
  assert.equal(await pinadas(390), 0);
});

test('depoimentos: anterior/próximo acessíveis', async () => {
  const { page, fechar } = await abrir('index.html', { reducedMotion: 'reduce' });
  const sec = page.locator('#depoimentos');
  const ant = sec.getByRole('button', { name: 'Depoimento anterior' });
  const prox = sec.getByRole('button', { name: 'Próximo depoimento' });
  assert.equal(await ant.getAttribute('aria-disabled'), 'true');
  const t1 = await sec.locator('blockquote').innerText();
  assert.match(await sec.innerText(), /1\s*\/\s*3/);
  await prox.click();
  assert.match(await sec.innerText(), /2\s*\/\s*3/);
  assert.notEqual(await sec.locator('blockquote').innerText(), t1);
  await prox.click();
  assert.equal(await prox.getAttribute('aria-disabled'), 'true');
  await ant.click();
  assert.match(await sec.innerText(), /2\s*\/\s*3/);
  assert.equal(await sec.locator('[aria-live="polite"]').count(), 1);
  await fechar();
});

test('contagem animada termina no texto do store', async () => {
  const { page, fechar } = await abrir('index.html');
  await page.waitForFunction(() => document.documentElement.classList.contains('has-anim'));
  await page.locator('#experiencia .numeros').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const t = [...document.querySelectorAll('#experiencia .numero strong')].map((e) => e.textContent);
    return t.join('|') === '7|36,5 mil|2.639';
  }, null, { timeout: 8000 });
  await fechar();
});

test('sem CDN o conteúdo aparece', async () => {
  const { page, erros, fechar } = await abrir('index.html', { bloquearCdn: true });
  await page.waitForLoadState('load');
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-anim')), false);
  assert.equal(await page.locator('#experiencia h2').evaluate((e) => getComputedStyle(e).opacity), '1');
  assert.equal(await page.locator('#inicio h1').isVisible(), true);
  const { total, ruins } = await escondidos(page);
  assert.ok(total >= 30, `só ${total} elementos conferidos`);
  assert.deepEqual(ruins, []);
  assert.deepEqual(erros.filter((e) => !e.includes('net::ERR')), []);
  await fechar();
});

test('GSAP carrega mas uma animação falha: tudo visível', async () => {
  const { page, erros, fechar } = await abrir('index.html');
  // gsap.timeline passa a lançar erro (usado na entrada do hero)
  await page.addInitScript(() => {
    let real;
    Object.defineProperty(window, 'gsap', {
      configurable: true,
      get() { return real; },
      set(v) { real = v; v.timeline = () => { throw new Error('falha simulada de animação'); }; },
    });
  });
  await page.reload();
  await page.waitForLoadState('load');
  assert.equal(await page.evaluate(() => /falha simulada/.test(String(window.gsap.timeline))), true, 'injeção não pegou');
  await page.waitForFunction(() => !document.documentElement.classList.contains('has-anim'), null, { timeout: 5000 });
  let r = await escondidos(page);
  assert.ok(r.total >= 30);
  assert.deepEqual(r.ruins, []);
  // rolar até o fim não volta a esconder nada
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  r = await escondidos(page);
  assert.deepEqual(r.ruins, []);
  assert.equal(await semRolagemHorizontal(page), true);
  assert.deepEqual(erros, []);
  await fechar();
});

test('reveals depois da galeria pinada calculam com o espaço do pin (1366)', async () => {
  const { page, fechar } = await abrir('index.html', { largura: 1366 });
  await page.waitForFunction(() => document.documentElement.classList.contains('has-anim'));
  await page.waitForTimeout(1500); // entrada do hero + refresh depois das fontes
  const desvios = await page.evaluate(() => {
    const vh = window.innerHeight;
    return ScrollTrigger.getAll()
      .filter((st) => st.trigger && st.trigger.closest && st.trigger.closest('#depoimentos, #dicas, #contato') && st.trigger.hasAttribute('data-reveal'))
      .map((st) => {
        const topo = st.trigger.getBoundingClientRect().top + window.scrollY;
        return { id: st.trigger.closest('section').id, desvio: Math.round(st.start - (topo - vh * 0.88)) };
      });
  });
  assert.ok(desvios.length >= 5, JSON.stringify(desvios));
  assert.deepEqual(desvios.filter((d) => Math.abs(d.desvio) > 2), []);
  // e, rolando de verdade até o contato, os reveals de lá disparam
  const alvo = await page.evaluate(() => document.getElementById('contato').getBoundingClientRect().top + window.scrollY);
  for (let y = 0; y <= alvo; y += 600) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(40);
  }
  await page.evaluate((v) => window.scrollTo(0, v), alvo);
  await page.waitForFunction(() => [...document.querySelectorAll('#contato [data-reveal]')]
    .every((e) => getComputedStyle(e).opacity === '1'), null, { timeout: 5000 });
  await fechar();
});

test('reduced motion', async () => {
  const { page, fechar } = await abrir('index.html', { reducedMotion: 'reduce' });
  const opacidades = await page.$$eval('[data-reveal]', (els) => els.map((e) => getComputedStyle(e).opacity));
  assert.ok(opacidades.length >= 6);
  assert.ok(opacidades.every((o) => o === '1'), opacidades.join(','));
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-anim')), false);
  const { total, ruins } = await escondidos(page);
  assert.ok(total >= 30, `só ${total} elementos conferidos`);
  assert.deepEqual(ruins, []);
  // sem animação os números já aparecem com o texto do store
  const numeros = await page.$$eval('#experiencia .numero strong', (els) => els.map((e) => e.textContent));
  assert.deepEqual(numeros, ['7', '36,5 mil', '2.639']);
  await fechar();
});

test('imagem quebrada não quebra', async () => {
  const { page, fechar } = await abrir('index.html');
  const conteudo = await lerStore(page, 'conteudo');
  conteudo.hero.imagem = 'nao-existe.jpg';
  await gravarStore(page, 'conteudo', conteudo);
  await page.reload();
  await page.waitForLoadState('load');
  await page.waitForFunction(() => document.querySelector('#inicio img').classList.contains('img--quebrada'));
  assert.equal(await page.locator('#inicio h1').isVisible(), true);
  assert.equal(await semRolagemHorizontal(page), true);
  await fechar();
});

test('sem rolagem horizontal', async () => {
  for (const largura of [360, 768, 1366]) {
    const { page, fechar } = await abrir('index.html', { largura });
    await page.waitForLoadState('load');
    const altura = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= altura; y += 900) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForTimeout(60);
      assert.equal(await semRolagemHorizontal(page), true, `${largura}px em y=${y}`);
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(200);
    assert.equal(await semRolagemHorizontal(page), true, `${largura}px no fim`);
    await fechar();
  }
});

test('sem erros de console', async () => {
  for (const largura of [390, 1366]) {
    const { page, erros, fechar } = await abrir('index.html', { largura });
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    assert.deepEqual(erros, [], String(largura));
    await fechar();
  }
});
