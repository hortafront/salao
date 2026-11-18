import test from 'node:test';
import assert from 'node:assert';
import { carregarStore } from './load.mjs';

const SEG = '2026-11-16T08:00:00';
const novo = (agora = SEG, storage = new Map()) => ({ storage, TWO: carregarStore({ agora: new Date(agora), storage }) });
const idServ = (TWO, nome) => TWO.store.list('servicos').find((s) => s.nome === nome).id;
const idProf = (TWO, nome) => TWO.store.list('equipe').find((s) => s.nome.startsWith(nome)).id;
const vazio = (storage) => storage.set('two:v1:agendamentos', '[]');
const min = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };

test('seed inicial', () => {
  const { TWO } = novo();
  const s = TWO.store;
  assert.strictEqual(s.list('servicos').length, 14);
  assert.strictEqual(s.list('categorias').length, 6);
  assert.strictEqual(s.list('equipe').length, 4);
  assert.strictEqual(s.list('agendamentos').filter((a) => !a.id.startsWith('ag-hist-')).length, 10);
  const h = s.getObj('horarios');
  assert.strictEqual(h.abre, '09:00');
  assert.strictEqual(h.fecha, '20:00');
  assert.deepEqual(h.diasSemana, [1, 2, 3, 4, 5, 6]);
});

test('seed: hero com o texto padrão da marca', () => {
  const { TWO } = novo();
  const hero = TWO.store.getObj('conteudo').hero;
  assert.strictEqual(hero.titulo, 'Conheça a experiência TWO.');
  assert.strictEqual(hero.subtitulo, 'Hair, color & design em Fortaleza.');
  assert.strictEqual(hero.cta, 'Agende seu momento');
});

test('CRUD persiste em two:v1:servicos', () => {
  const { TWO, storage } = novo();
  const s = TWO.store;
  const c = s.create('servicos', { nome: 'Novo serviço', categoria: 'cabelo', duracaoMin: 30, preco: 50, ativo: true });
  assert.ok(c.id);
  assert.ok(JSON.parse(storage.get('two:v1:servicos')).some((x) => x.nome === 'Novo serviço'));
  assert.strictEqual(s.update('servicos', c.id, { preco: 99 }).preco, 99);
  assert.strictEqual(s.get('servicos', c.id).preco, 99);
  assert.strictEqual(s.update('servicos', 'nao-existe', {}), null);
  assert.strictEqual(s.remove('servicos', c.id), true);
  assert.strictEqual(s.remove('servicos', c.id), false);
  assert.strictEqual(s.list('servicos').length, 14);
});

test('reset volta ao seed', () => {
  const { TWO } = novo();
  const s = TWO.store;
  s.remove('servicos', s.list('servicos')[0].id);
  s.setObj('horarios', { ...s.getObj('horarios'), abre: '10:00' });
  s.reset();
  assert.strictEqual(s.list('servicos').length, 14);
  assert.strictEqual(s.getObj('horarios').abre, '09:00');
});

test('JSON corrompido cai no seed', () => {
  const storage = new Map([['two:v1:servicos', '{oops']]);
  const { TWO } = novo(SEG, storage);
  assert.strictEqual(TWO.store.list('servicos').length, 14);
});

test('seed não tem sobreposição por profissional e respeita expediente', () => {
  const { TWO } = novo();
  const s = TWO.store;
  const h = s.getObj('horarios');
  const ags = s.list('agendamentos');
  for (const a of ags) {
    const dia = new Date(a.data + 'T12:00:00').getDay();
    assert.ok(h.diasSemana.includes(dia), 'dia útil ' + a.data);
    assert.ok(min(a.hora) >= min(h.abre) && min(a.hora) + a.duracaoMin <= min(h.fecha), 'expediente ' + a.hora);
    assert.strictEqual((min(a.hora) - min(h.abre)) % h.intervaloMin, 0);
    assert.ok(s.get('equipe', a.profissionalId));
  }
  for (const a of ags) for (const b of ags) {
    if (a.id >= b.id || a.profissionalId !== b.profissionalId || a.data !== b.data) continue;
    assert.ok(min(a.hora) + a.duracaoMin <= min(b.hora) || min(b.hora) + b.duracaoMin <= min(a.hora), `${a.id} x ${b.id}`);
  }
  const cont = {};
  ags.filter((a) => !a.id.startsWith('ag-hist-')).forEach((a) => { cont[a.status] = (cont[a.status] || 0) + 1; });
  assert.deepEqual(cont, { confirmado: 6, pendente: 2, concluido: 1, cancelado: 1 });
});

test('janela do dia', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const s = TWO.store;
  const corte = s.horariosLivres('2026-11-17', [idServ(TWO, 'Corte feminino')], null);
  assert.strictEqual(corte[0].hora, '09:00');
  assert.strictEqual(corte[corte.length - 1].hora, '19:00');
  const mech = s.horariosLivres('2026-11-17', [idServ(TWO, 'Mechas & loiros')], null);
  assert.strictEqual(mech[mech.length - 1].hora, '16:00');
});

test('domingo e bloqueio → []', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const s = TWO.store;
  const corte = [idServ(TWO, 'Corte feminino')];
  assert.deepEqual(s.horariosLivres('2026-11-22', corte, null), []);
  s.setObj('horarios', { ...s.getObj('horarios'), bloqueios: ['2026-11-18'] });
  assert.deepEqual(s.horariosLivres('2026-11-18', corte, null), []);
});

test('hoje descarta passado', () => {
  const { TWO, storage } = novo('2026-11-16T14:10:00');
  vazio(storage);
  const r = TWO.store.horariosLivres('2026-11-16', [idServ(TWO, 'Corte feminino')], null);
  assert.strictEqual(r[0].hora, '14:30');
});

test('conflito por profissional', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const s = TWO.store;
  const corte = idServ(TWO, 'Corte feminino');
  const ana = idProf(TWO, 'Ana'), bruna = idProf(TWO, 'Bruna');
  const ag = s.create('agendamentos', { servicoIds: [corte], profissionalId: ana, data: '2026-11-17', hora: '10:00', duracaoMin: 60, valor: 180, status: 'confirmado', cliente: { nome: 'X', whatsapp: '1' } });
  const por = () => Object.fromEntries(s.horariosLivres('2026-11-17', [corte], null).map((r) => [r.hora, r.profissionalIds]));
  let m = por();
  assert.ok(!m['10:00'].includes(ana));
  assert.ok(!m['09:30'].includes(ana));
  assert.ok(m['11:00'].includes(ana));
  assert.ok(m['10:00'].includes(bruna));
  assert.ok(m['09:00'].includes(ana));
  s.update('agendamentos', ag.id, { status: 'cancelado' });
  m = por();
  assert.ok(m['10:00'].includes(ana));
});

test('habilitados', () => {
  const { TWO } = novo();
  const s = TWO.store;
  const nomes = (ids) => s.profissionaisHabilitados(ids.map((n) => idServ(TWO, n))).map((p) => p.nome.split(' ')[0]);
  assert.deepEqual(nomes(['Corte feminino']), ['Ana', 'Bruna']);
  assert.deepEqual(nomes(['Corte feminino', 'Manicure']), []);
  assert.deepEqual(nomes(['Design de sobrancelhas']), ['Bruna', 'Daniela']);
});

const pedido = (TWO, servicos, hora = '10:00', prof = null) => ({
  servicoIds: servicos.map((n) => idServ(TWO, n)), profissionalId: prof, data: '2026-11-17', hora,
  cliente: { nome: 'Maria', whatsapp: '85999990000' },
});

test('criarAgendamento sem preferência atribui e esgota', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const a = TWO.store.criarAgendamento(pedido(TWO, ['Corte feminino']));
  const b = TWO.store.criarAgendamento(pedido(TWO, ['Corte feminino']));
  const c = TWO.store.criarAgendamento(pedido(TWO, ['Corte feminino']));
  assert.strictEqual(a.ok, true);
  assert.strictEqual(a.agendamento.profissionalId, idProf(TWO, 'Ana'));
  assert.strictEqual(a.agendamento.status, 'pendente');
  assert.strictEqual(a.agendamento.duracaoMin, 60);
  assert.strictEqual(a.agendamento.valor, 180);
  assert.strictEqual(b.agendamento.profissionalId, idProf(TWO, 'Bruna'));
  assert.deepEqual(c, { ok: false, erro: 'horario_indisponivel' });
});

test('criarAgendamento soma valor ignorando preço nulo e valida dados', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const r = TWO.store.criarAgendamento(pedido(TWO, ['Corte feminino', 'Mechas & loiros'], '09:00'));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.agendamento.valor, 180);
  assert.strictEqual(r.agendamento.duracaoMin, 300);
  const ruim = pedido(TWO, ['Corte feminino']);
  ruim.cliente.nome = '';
  assert.deepEqual(TWO.store.criarAgendamento(ruim), { ok: false, erro: 'dados_invalidos' });
});

test('criarAgendamento combinação sem profissional', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  assert.deepEqual(TWO.store.criarAgendamento(pedido(TWO, ['Corte feminino', 'Manicure'])), { ok: false, erro: 'sem_profissional' });
});

test('remarcar libera o horário antigo', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const s = TWO.store;
  const ana = idProf(TWO, 'Ana');
  const r = s.criarAgendamento(pedido(TWO, ['Corte feminino'], '10:00', ana));
  const horas = () => s.horariosLivres('2026-11-17', r.agendamento.servicoIds, ana).map((x) => x.hora);
  assert.ok(!horas().includes('10:00'));
  assert.ok(s.horariosLivres('2026-11-17', r.agendamento.servicoIds, ana, { ignorarId: r.agendamento.id }).some((x) => x.hora === '10:00'));
  const m = s.remarcar(r.agendamento.id, { data: '2026-11-17', hora: '15:00', profissionalId: ana });
  assert.strictEqual(m.ok, true);
  assert.strictEqual(s.get('agendamentos', r.agendamento.id).hora, '15:00');
  assert.ok(horas().includes('10:00'));
  assert.ok(!horas().includes('15:00'));
  assert.deepEqual(s.remarcar(r.agendamento.id, { data: '2026-11-22', hora: '10:00', profissionalId: null }), { ok: false, erro: 'horario_indisponivel' });
});

test('dia lotado → []', () => {
  const { TWO, storage } = novo();
  vazio(storage);
  const s = TWO.store;
  const spa = idServ(TWO, 'Massagem relaxante');
  // só Daniela atende spa; ocupa o dia inteiro
  s.create('agendamentos', { servicoIds: [spa], profissionalId: idProf(TWO, 'Daniela'), data: '2026-11-17', hora: '09:00', duracaoMin: 660, valor: 0, status: 'confirmado', cliente: { nome: 'X', whatsapp: '1' } });
  assert.deepEqual(s.horariosLivres('2026-11-17', [spa], null), []);
});

test('agendamentosComDetalhes marca removidos', () => {
  const { TWO } = novo();
  const s = TWO.store;
  const todos = s.agendamentosComDetalhes();
  assert.strictEqual(todos.filter((a) => !a.id.startsWith('ag-hist-')).length, 10);
  for (let i = 1; i < todos.length; i++) assert.ok((todos[i - 1].data + todos[i - 1].hora) <= (todos[i].data + todos[i].hora));
  const alvo = todos[0];
  assert.ok(alvo.servicos[0].nome !== 'Serviço removido');
  s.remove('servicos', alvo.servicoIds[0]);
  s.remove('equipe', alvo.profissionalId);
  const dep = s.agendamentosComDetalhes().find((a) => a.id === alvo.id);
  assert.strictEqual(dep.servicos[0].nome, 'Serviço removido');
  assert.strictEqual(dep.profissional.nome, 'Profissional removido');
  assert.strictEqual(s.agendamentosComDetalhes({ status: 'pendente' }).length, 2);
  assert.ok(s.agendamentosComDetalhes({ de: '2026-11-18', ate: '2026-11-18' }).every((a) => a.data === '2026-11-18'));
});

test('hoje depois do último horário → []', () => {
  for (const agora of ['2026-11-16T19:30:00', '2026-11-16T21:00:00']) {
    const { TWO, storage } = novo(agora);
    vazio(storage);
    assert.deepEqual(TWO.store.horariosLivres('2026-11-16', [idServ(TWO, 'Corte feminino')], null), []);
  }
});

test('data passada → [] e agendamento recusado', () => {
  const { TWO, storage } = novo('2026-11-17T08:00:00');
  vazio(storage);
  const corte = idServ(TWO, 'Corte feminino');
  assert.deepEqual(TWO.store.horariosLivres('2026-11-16', [corte], null), []);
  const r = TWO.store.criarAgendamento({ ...pedido(TWO, ['Corte feminino']), data: '2026-11-16' });
  assert.deepEqual(r, { ok: false, erro: 'horario_indisponivel' });
});

test('JSON válido de tipo errado cai no seed', () => {
  for (const ruim of ['null', '{}', '"x"', '5']) {
    const { TWO } = novo(SEG, new Map([['two:v1:servicos', ruim]]));
    assert.strictEqual(TWO.store.list('servicos').length, 14, ruim);
  }
  for (const ruim of ['[]', 'null', '"x"', '{oops']) {
    for (const col of ['horarios', 'conteudo']) {
      const { TWO } = novo(SEG, new Map([['two:v1:' + col, ruim]]));
      const o = TWO.store.getObj(col);
      assert.ok(o && !Array.isArray(o), col + ruim);
    }
  }
});

test('horarios corrompido não quebra horariosLivres', () => {
  const storage = new Map([['two:v1:horarios', '{oops'], ['two:v1:agendamentos', '[]']]);
  const { TWO } = novo(SEG, storage);
  const r = TWO.store.horariosLivres('2026-11-17', [idServ(TWO, 'Corte feminino')], null);
  assert.strictEqual(r[0].hora, '09:00');
  assert.strictEqual(r[r.length - 1].hora, '19:00');
});
