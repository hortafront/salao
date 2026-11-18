import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarStore } from './load.mjs';

const TWO = carregarStore({ agora: new Date('2026-11-16T08:00:00') });
const f = TWO.format;

test('moeda', () => {
  assert.equal(f.moeda(180), 'R$ 180,00');
  assert.equal(f.moeda(null), 'Sob consulta');
});
test('duracao', () => {
  assert.equal(f.duracao(90), '1h30');
  assert.equal(f.duracao(45), '45 min');
  assert.equal(f.duracao(60), '1h');
});
test('mascaraWhats', () => {
  assert.equal(f.mascaraWhats('85981822504'), '(85) 98182-2504');
  assert.equal(f.mascaraWhats('(85) 9'), '(85) 9');
  assert.equal(f.mascaraWhats('8'), '(8');
});
test('mascaraCPF', () => {
  assert.equal(f.mascaraCPF('52998224725'), '529.982.247-25');
  assert.equal(f.mascaraCPF('529.98'), '529.98');
  assert.equal(f.mascaraCPF('5299822'), '529.982.2');
  assert.equal(f.mascaraCPF('529982247251234'), '529.982.247-25', 'corta em 11 dígitos');
  assert.equal(f.mascaraCPF(''), '');
});
test('cpfValido', () => {
  assert.equal(f.cpfValido('529.982.247-25'), true);
  assert.equal(f.cpfValido('52998224725'), true);
  assert.equal(f.cpfValido('12345678900'), false, 'dígito verificador errado');
  assert.equal(f.cpfValido('111.111.111-11'), false, 'sequência repetida');
  assert.equal(f.cpfValido('5299822472'), false, '10 dígitos');
});
test('emailValido', () => {
  assert.equal(f.emailValido('mariana@exemplo.com'), true);
  assert.equal(f.emailValido('  ana.b@two.com.br '), true);
  assert.equal(f.emailValido('mariana@exemplo'), false);
  assert.equal(f.emailValido('mariana exemplo.com'), false);
  assert.equal(f.emailValido(''), false);
});
test('waLink com número de destino', () => {
  assert.equal(f.waLink('Oi', '5585999990000'), 'https://wa.me/5585999990000?text=Oi');
});

test('waLink', () => {
  assert.equal(f.waLink('Olá'), 'https://wa.me/5585981822504?text=Ol%C3%A1');
});
test('datas', () => {
  assert.equal(f.dataLonga('2026-11-17'), 'terça, 17 de novembro');
  assert.equal(f.dataCurta('2026-11-17'), '17/11');
});
test('moedaCurta', () => {
  assert.equal(f.moedaCurta(0), 'R$ 0');
  assert.equal(f.moedaCurta(182.4), 'R$ 182');
  assert.equal(f.moedaCurta(850), 'R$ 850');
  assert.equal(f.moedaCurta(21400), 'R$ 21,4 mil');
  assert.equal(f.moedaCurta(21000), 'R$ 21 mil');
  assert.equal(f.moedaCurta(1250000), 'R$ 1,3 mi');
});
