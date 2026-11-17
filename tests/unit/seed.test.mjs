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
