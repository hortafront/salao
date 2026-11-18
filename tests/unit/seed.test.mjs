import test from 'node:test';
import assert from 'node:assert';
import { carregarStore } from './load.mjs';

const semQuery = (u) => u.split('?')[0];

test('seed: cada profissional tem um retrato próprio', () => {
  const fotos = carregarStore({ agora: new Date('2026-11-16T08:00:00') }).store.list('equipe').map((p) => semQuery(p.foto));
  assert.strictEqual(new Set(fotos).size, fotos.length);
});

test('seed: tratamentos não reusa a foto de unhas', () => {
  const s = carregarStore({ agora: new Date('2026-11-16T08:00:00') }).store;
  const cat = (id) => semQuery(s.list('categorias').find((c) => c.id === id).imagem);
  const unhas = s.list('servicos').filter((x) => x.categoria === 'unhas').map((x) => semQuery(x.imagem));
  assert.ok(!unhas.includes(cat('tratamentos')));
  assert.ok(!s.list('servicos').filter((x) => x.categoria === 'tratamentos').some((x) => unhas.includes(semQuery(x.imagem))));
  const galeriaUnhas = s.getObj('conteudo').galeria.filter((g) => g.categoria === 'unhas').map((g) => semQuery(g.imagem));
  assert.ok(!galeriaUnhas.includes(cat('tratamentos')));
});

test('seed: toda imagem é https do Unsplash', () => {
  const s = carregarStore({ agora: new Date('2026-11-16T08:00:00') }).store;
  const c = s.getObj('conteudo');
  const todas = [
    ...s.list('categorias').map((x) => x.imagem), ...s.list('servicos').map((x) => x.imagem), ...s.list('equipe').map((x) => x.foto),
    c.hero.imagem, ...c.sobre.imagens, ...c.galeria.map((g) => g.imagem), ...c.dicas.map((d) => d.imagem),
  ];
  for (const u of todas) assert.match(u, /^https:\/\/images\.unsplash\.com\/photo-[\w-]+\?/);
});

// ---------- histórico de exemplo (relatórios) ----------
const AGORA_H = new Date('2026-11-16T08:00:00');
const min = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const hist = (s) => s.list('agendamentos').filter((a) => a.id.startsWith('ag-hist-'));

test('histórico: só passado, concluído ou cancelado, em dia de funcionamento', () => {
  const s = carregarStore({ agora: AGORA_H }).store;
  const h = hist(s);
  assert.ok(h.length > 1000, 'tamanho ' + h.length);
  for (const a of h) {
    assert.ok(a.data >= '2025-12-01' && a.data < '2026-11-16', a.data);
    assert.ok(['concluido', 'cancelado'].includes(a.status), a.status);
    assert.ok([1, 2, 3, 4, 5, 6].includes(new Date(a.data + 'T12:00:00').getDay()), a.data);
    assert.ok(a.hora >= '09:00' && min(a.hora) % 30 === 0 && min(a.hora) + a.duracaoMin <= 20 * 60, a.data + ' ' + a.hora);
  }
  const canc = h.filter((a) => a.status === 'cancelado').length / h.length;
  assert.ok(canc > 0.03 && canc < 0.12, 'cancelados ' + canc);
});

test('histórico: sem conflito por profissional, categorias e valores certos', () => {
  const s = carregarStore({ agora: AGORA_H }).store;
  const servs = Object.fromEntries(s.list('servicos').map((x) => [x.id, x]));
  const equipe = Object.fromEntries(s.list('equipe').map((x) => [x.id, x]));
  const grupos = new Map();
  for (const a of hist(s)) {
    const p = equipe[a.profissionalId];
    assert.ok(p, a.profissionalId);
    for (const id of a.servicoIds) assert.ok(p.categorias.includes(servs[id].categoria), a.id + ' ' + id + ' com ' + p.id);
    assert.strictEqual(a.valor, a.servicoIds.reduce((t, id) => t + (servs[id].preco === null ? 0 : servs[id].preco), 0));
    assert.strictEqual(a.duracaoMin, a.servicoIds.reduce((t, id) => t + servs[id].duracaoMin, 0));
    assert.ok(a.cliente.nome && a.cliente.whatsapp.replace(/\D/g, '').length >= 10);
    const k = a.profissionalId + a.data;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push([min(a.hora), min(a.hora) + a.duracaoMin]);
  }
  for (const [k, ints] of grupos) {
    ints.sort((x, y) => x[0] - y[0]);
    for (let i = 1; i < ints.length; i++) assert.ok(ints[i][0] >= ints[i - 1][1], 'conflito em ' + k);
  }
});

test('histórico: todo mês cheio e dezembro acima de janeiro', () => {
  const s = carregarStore({ agora: AGORA_H }).store;
  const conc = hist(s).filter((a) => a.status === 'concluido');
  const porMes = {}, fat = {};
  for (const a of conc) {
    const m = a.data.slice(0, 7);
    porMes[m] = (porMes[m] || 0) + 1;
    fat[m] = (fat[m] || 0) + a.valor;
  }
  const meses = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'];
  for (const m of meses) assert.ok(porMes[m] >= 80 && porMes[m] <= 220, m + ': ' + porMes[m]);
  assert.ok(porMes['2026-11'] > 0);
  assert.ok(fat['2025-12'] > fat['2026-01'], 'dez ' + fat['2025-12'] + ' jan ' + fat['2026-01']);
  assert.ok(conc.some((a) => a.servicoIds.includes('mechas')));
});

test('histórico: determinístico e não mexe nos atuais', () => {
  const a = carregarStore({ agora: AGORA_H }).store.list('agendamentos');
  const b = carregarStore({ agora: AGORA_H }).store.list('agendamentos');
  assert.deepEqual(a, b);
  assert.deepEqual(a.slice(0, 10).map((x) => x.id), Array.from({ length: 10 }, (_, i) => 'ag-seed' + (i + 1)));
  assert.ok(a.slice(0, 10).every((x) => x.data >= '2026-11-16'));
});
