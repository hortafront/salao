import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarStore } from './load.mjs';

const R = carregarStore({ agora: new Date('2026-11-17T08:00:00') }).relatorios;
const servicos = [{ id: 'corte', nome: 'Corte feminino', preco: 180 }, { id: 'mechas', nome: 'Mechas & loiros', preco: null }, { id: 'manicure', nome: 'Manicure', preco: 45 }];
const ag = (id, data, prof, status, servicoIds, valor) => ({ id, data, hora: '10:00', profissionalId: prof, status, servicoIds, valor });
const ags = [
  ag('a1', '2026-10-05', 'ana', 'concluido', ['corte'], 180), // seg
  ag('a2', '2026-10-10', 'bruna', 'concluido', ['manicure'], 45), // sáb
  ag('a3', '2026-11-03', 'ana', 'concluido', ['mechas', 'manicure'], 45), // ter
  ag('a4', '2026-11-04', 'ana', 'cancelado', ['corte'], 180),
  ag('a5', '2026-11-20', 'ana', 'confirmado', ['corte'], 180), // fora (futuro)
  ag('a6', '2026-09-30', 'ana', 'concluido', ['corte'], 180), // fora (antes)
  ag('a7', '2026-11-05', 'ana', 'concluido', ['sumiu'], 0), // qui, serviço removido
];
// os objetos vêm do contexto vm: compara a estrutura, não o protótipo
const plano = (x) => JSON.parse(JSON.stringify(x));
const F = { de: '2026-10-01', ate: '2026-11-17', profissionalId: '' };

test('relatórios: números do período', () => {
  const r = R.calcular(ags, servicos, F);
  assert.equal(r.faturamento, 270);
  assert.equal(r.concluidos, 4);
  assert.equal(r.cancelados, 1);
  assert.equal(r.ticketMedio, 67.5);
  assert.equal(r.taxaCancelamento, 20);
  assert.equal(r.sobConsulta, 1);
});

test('relatórios: por mês, por serviço e por dia da semana', () => {
  const r = R.calcular(ags, servicos, F);
  assert.deepEqual(plano(r.porMes), [
    { chave: '2026-10', rotulo: 'out', titulo: 'outubro de 2026', valor: 225, atendimentos: 2 },
    { chave: '2026-11', rotulo: 'nov', titulo: 'novembro de 2026', valor: 45, atendimentos: 2 },
  ]);
  assert.deepEqual(plano(r.porServico.map((s) => s.nome)), ['Manicure', 'Corte feminino', 'Mechas & loiros', 'Serviço removido']);
  assert.deepEqual(plano(r.porServico.map((s) => s.qtd)), [2, 1, 1, 1]);
  assert.deepEqual(plano(r.porDiaSemana.map((d) => d.rotulo)), ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb']);
  assert.deepEqual(plano(r.porDiaSemana.map((d) => d.qtd)), [1, 1, 0, 1, 0, 1]);
});

test('relatórios: filtro por profissional', () => {
  const r = R.calcular(ags, servicos, { ...F, profissionalId: 'bruna' });
  assert.equal(r.faturamento, 45);
  assert.equal(r.concluidos, 1);
  assert.equal(r.taxaCancelamento, 0);
});

test('relatórios: período sem atendimentos não gera NaN', () => {
  const r = R.calcular(ags, servicos, { de: '2027-01-01', ate: '2027-01-31', profissionalId: '' });
  assert.equal(r.faturamento, 0);
  assert.equal(r.ticketMedio, 0);
  assert.equal(r.taxaCancelamento, 0);
  assert.equal(r.porMes.length, 1);
  assert.equal(r.porServico.length, 0);
});

test('relatórios: rótulo com ano quando o período vira o ano', () => {
  const r = R.calcular(ags, servicos, { de: '2025-12-01', ate: '2026-01-31', profissionalId: '' });
  assert.deepEqual(plano(r.porMes.map((m) => m.rotulo)), ['dez/25', 'jan/26']);
});

test('relatórios: domingo só aparece se tiver atendimento', () => {
  const r = R.calcular([ag('d', '2026-11-08', 'ana', 'concluido', ['corte'], 180)], servicos, F);
  assert.deepEqual(plano(r.porDiaSemana.map((d) => d.rotulo)), ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']);
  assert.equal(r.porDiaSemana[6].qtd, 1);
});

test('relatórios: no máximo 6 serviços', () => {
  const muitos = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((x) => ({ id: x, nome: x.toUpperCase(), preco: 10 }));
  const r = R.calcular(muitos.map((s, i) => ag('m' + i, '2026-10-0' + (i + 1), 'ana', 'concluido', [s.id], 10)), muitos, F);
  assert.equal(r.porServico.length, 6);
});

test('relatórios: datas inválidas → null', () => {
  assert.equal(R.calcular(ags, servicos, { de: '2026-11-17', ate: '2026-10-01', profissionalId: '' }), null);
  assert.equal(R.calcular(ags, servicos, { de: '', ate: '2026-10-01', profissionalId: '' }), null);
});
