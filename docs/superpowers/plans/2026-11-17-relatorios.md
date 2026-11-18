# Relatórios no admin — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Página `admin/relatorios.html` com faturamento, atendimentos, ticket médio, cancelamentos e quatro gráficos, alimentada por ~12 meses de histórico de exemplo no seed.

**Architecture:** O seed ganha agendamentos passados (`ag-hist-N`) gerados de forma determinística a partir de "hoje". Um módulo puro `js/relatorios.js` calcula tudo a partir das listas do store (testável em Node). A página desenha os gráficos em SVG/HTML à mão (`js/admin-graficos.js`) e é ligada em `js/admin-relatorios.js`.

**Tech Stack:** HTML + JS ES5 em IIFE (padrão do projeto, `window.TWO.*`), CSS com tokens de `css/tokens.css`, `node:test` (unit, via `vm`) e Playwright (E2E, `file://`).

**Spec:** `docs/superpowers/specs/2026-11-17-relatorios-design.md`

## Global Constraints

- Sem biblioteca de gráficos e sem CDN novo no admin.
- Só as cores de `css/tokens.css` (`--preto`, `--offwhite`, `--caramelo`, `--areia`, `--cinza`, `--caramelo-texto`) e transparências delas.
- Faturamento = soma de `valor` dos agendamentos `concluido` no período; pendente/confirmado/cancelado não contam.
- Ticket médio = faturamento ÷ concluídos (0 se não houver). Cancelamentos = cancelados ÷ (concluídos + cancelados), em % inteiro (0 se não houver).
- Os 10 agendamentos atuais do seed (`ag-seed1`…`ag-seed10`) continuam idênticos e vêm primeiro na lista.
- Todo texto visível em português do Brasil; datas `YYYY-MM-DD` como no resto do store.
- Página sem rolagem horizontal em 360, 768 e 1366 px, sem erros de console.

## Review Focus

1. **Data inicial depois da final, ou campo de data vazio** → aviso "A data inicial precisa ser antes da final." (ou "Escolha as duas datas."), sem NaN nem gráfico quebrado. Teste no Task 3.
2. **Período ou profissional sem nenhum concluído** → cartões mostram `R$ 0`, `0`, `R$ 0`, `0%` e cada gráfico mostra "Sem atendimentos concluídos neste período." Testes nos Tasks 2 e 3.
3. **Período longo (ex.: desde 2022)** → gráficos mensais continuam dentro da largura (sem rolagem horizontal em 360 px) e os rótulos do eixo são espaçados (no máximo 12 visíveis). Teste no Task 3.
4. **Histórico vazando para o dia a dia** → painel, contador de pendentes e "Próximos 7 dias" não podem mudar: histórico só tem datas < hoje e status concluído/cancelado. Teste no Task 1.
5. **Concluir na agenda reflete nos relatórios** (o momento da demonstração) → concluir `ag-seed2` (hoje, escova R$ 90) aumenta o faturamento em exatamente 90. Teste no Task 3.

---

### Task 1: Histórico de exemplo no seed

**Files:**
- Modify: `js/seed.js` (depois do bloco `agendamentos`, ~linha 89)
- Modify: `tests/unit/store.test.mjs:18`, `:209`
- Modify: `tests/e2e/agendar.test.mjs:83`, `:108`, `:193`
- Test: `tests/unit/seed.test.mjs`

**Interfaces:**
- Produces: itens extras em `seed().agendamentos`, depois dos 10 atuais, com o mesmo formato (`id, servicoIds, profissionalId, data, hora, duracaoMin, valor, status, cliente:{nome, whatsapp}, criadoEm`), `id = 'ag-hist-' + n` (n a partir de 1), `status ∈ {'concluido','cancelado'}`.

**Regras de geração (decididas aqui):**
- Período: do dia 1 do mês **11 meses antes** do mês de hoje até **ontem** (agora 2026-11-16 → 2025-12-01 … 2026-11-15). Só dias em `horarios.diasSemana`.
- Aleatório determinístico: mulberry32 com semente = hash da string `ymd(hoje)`. Mesmo dia → mesmos dados; sem `Math.random`.
- Atendimentos por dia: `round((4 + rand*3) * pesoMes[mes] * (sábado ? 1.3 : 1))`, com `pesoMes` (jan…dez) = `[0.8, 0.85, 0.95, 0.9, 1.0, 0.95, 1.0, 0.85, 0.9, 1.0, 1.1, 1.35]`.
- Serviço: sorteio ponderado; pesos corte 5, escova 4, manicure 4, sobrancelha 4, hidratacao 3, raiz 2, pedicure 2, limpeza 2, gel 2, cpr 1, maquiagem 1, spa-capilar 1, massagem 1, mechas 1. Quando sai `manicure`, 40% das vezes vira `['manicure','pedicure']`.
- Profissional: sorteado entre os da equipe cujas `categorias` cobrem todos os serviços. Encaixe: cada profissional tem um cursor por dia começando em 09:00 + (0–2 × 30 min) sorteado; o atendimento começa no cursor, o cursor anda `duracaoMin` arredondado para cima em múltiplos de 30 + (0–1 × 30 min). Se `inicio + duracaoMin > 20:00`, descarta.
- Status: 7% `cancelado`, resto `concluido`.
- Cliente: nome sorteado de uma lista fixa de ~20 nomes femininos; whatsapp `'859' + 8 dígitos` determinístico. `criadoEm` = meia-noite do dia do atendimento menos 3 dias, em ms.
- `valor` e `duracaoMin` calculados como nos atuais (preço `null` soma 0).

- [ ] **Step 1: Write the failing tests** in `tests/unit/seed.test.mjs`, todos com `agora = 2026-11-16T08:00:00`:

```js
const hist = (s) => s.list('agendamentos').filter((a) => a.id.startsWith('ag-hist-'));
test('histórico: só passado, concluído ou cancelado, em dia de funcionamento', () => {
  const s = carregarStore({ agora: new Date('2026-11-16T08:00:00') }).store;
  const h = hist(s);
  assert.ok(h.length > 1000);
  for (const a of h) {
    assert.ok(a.data >= '2025-12-01' && a.data < '2026-11-16', a.data);
    assert.ok(['concluido', 'cancelado'].includes(a.status));
    assert.ok([1, 2, 3, 4, 5, 6].includes(new Date(a.data + 'T12:00:00').getDay()));
    assert.ok(a.hora >= '09:00' && min(a.hora) % 30 === 0 && min(a.hora) + a.duracaoMin <= 20 * 60);
  }
  const canc = h.filter((a) => a.status === 'cancelado').length / h.length;
  assert.ok(canc > 0.03 && canc < 0.12);
});
test('histórico: sem conflito por profissional, categorias e valores certos', () => { /* agrupa por profissionalId+data e confere sobreposição zero; confere p.categorias ⊇ categorias dos serviços; valor = soma dos preços não nulos; duracaoMin = soma */ });
test('histórico: todo mês cheio e dezembro acima de janeiro', () => {
  // concluídos por mês 2025-12 … 2026-10: cada um entre 80 e 220; 2026-11 > 0
  // faturamento concluído de 2025-12 > de 2026-01
  // pelo menos 1 concluído com 'mechas' (sob consulta)
});
test('histórico: determinístico e não mexe nos atuais', () => {
  const a = carregarStore({ agora: new Date('2026-11-16T08:00:00') }).store.list('agendamentos');
  const b = carregarStore({ agora: new Date('2026-11-16T08:00:00') }).store.list('agendamentos');
  assert.deepEqual(a, b);
  assert.deepEqual(a.slice(0, 10).map((x) => x.id), Array.from({ length: 10 }, (_, i) => 'ag-seed' + (i + 1)));
  assert.ok(a.slice(0, 10).every((x) => x.data >= '2026-11-16'));
});
```
(`min` = mesmo helper de `store.test.mjs`.)

- [ ] **Step 2:** `npm run test:unit` → os 4 testes novos FALHAM (não há `ag-hist-`).
- [ ] **Step 3:** Implementar `historico(hoje, servicos, equipe, horarios)` dentro de `js/seed.js` seguindo as regras acima e concatenar o resultado depois dos 10 atuais.
- [ ] **Step 4:** Ajustar contagens que assumiam 10/11/12 agendamentos: em `store.test.mjs:18` e `:209` contar só os que não começam com `ag-hist-` (o laço de ordenação em `:210` continua sobre `todos`); em `agendar.test.mjs:83`, `:108`, `:193` idem (o `ultimo` de `:84` continua sendo o último da lista completa).
- [ ] **Step 5:** `npm test` → tudo PASSA (unit + E2E; o E2E confere que painel, pendentes e agenda da semana não mudaram).
- [ ] **Step 6: Commit** — `feat: histórico de 12 meses no seed para os relatórios`

---

### Task 2: Cálculo dos relatórios e moeda curta

**Files:**
- Create: `js/relatorios.js`
- Modify: `js/format.js` (nova função + export na linha 49)
- Modify: `tests/unit/load.mjs:16` (carregar também `relatorios.js`, depois de `store.js`)
- Test: `tests/unit/relatorios.test.mjs`, `tests/unit/format.test.mjs`

**Interfaces:**
- Produces: `TWO.format.moedaCurta(valor: number) -> string`
- Produces: `TWO.relatorios.calcular(agendamentos: Array, servicos: Array, filtro: {de: string, ate: string, profissionalId: string}) -> Resultado | null` (null quando falta data ou `de > ate`). `profissionalId: ''` = todas.
- `Resultado = { faturamento, concluidos, cancelados, ticketMedio, taxaCancelamento, sobConsulta, porMes: [{chave:'2026-10', rotulo:'out', titulo:'outubro de 2026', valor, atendimentos}], porServico: [{id, nome, qtd}], porDiaSemana: [{dia, rotulo, qtd}] }`
  - `porMes`: todo mês de `de` a `ate`, inclusive, com zeros. Se o primeiro e o último ano diferem, `rotulo = 'dez/25'`.
  - `porServico`: conta cada serviço de cada concluído; ordena por `qtd` desc e depois `nome`; no máximo 6; serviço fora do catálogo → `nome: 'Serviço removido'`.
  - `porDiaSemana`: sempre seg…sáb (`dia` 1–6, rótulos `seg ter qua qui sex sáb`), mais `dom` (dia 0) no fim só se tiver qtd > 0.
  - `sobConsulta`: concluídos com algum serviço de `preco === null` no catálogo.
  - `taxaCancelamento`: inteiro arredondado.

- [ ] **Step 1: Write the failing tests.**

`format.test.mjs`: `moedaCurta(0) === 'R$ 0'`, `(182.4) === 'R$ 182'`, `(850) === 'R$ 850'`, `(21400) === 'R$ 21,4 mil'`, `(21000) === 'R$ 21 mil'`, `(1250000) === 'R$ 1,3 mi'`.

`relatorios.test.mjs` com o fixture:
```js
const servicos = [{ id: 'corte', nome: 'Corte feminino', preco: 180 }, { id: 'mechas', nome: 'Mechas & loiros', preco: null }, { id: 'manicure', nome: 'Manicure', preco: 45 }];
const ag = (id, data, prof, status, servicoIds, valor) => ({ id, data, hora: '10:00', profissionalId: prof, status, servicoIds, valor });
const ags = [
  ag('a1', '2026-10-05', 'ana', 'concluido', ['corte'], 180),               // seg
  ag('a2', '2026-10-10', 'bruna', 'concluido', ['manicure'], 45),           // sáb
  ag('a3', '2026-11-03', 'ana', 'concluido', ['mechas', 'manicure'], 45),   // ter
  ag('a4', '2026-11-04', 'ana', 'cancelado', ['corte'], 180),
  ag('a5', '2026-11-20', 'ana', 'confirmado', ['corte'], 180),             // fora (futuro)
  ag('a6', '2026-09-30', 'ana', 'concluido', ['corte'], 180),               // fora (antes)
  ag('a7', '2026-11-05', 'ana', 'concluido', ['sumiu'], 0),                 // serviço removido
];
const F = { de: '2026-10-01', ate: '2026-11-17', profissionalId: '' };
```
Assertions (`a7` incluso): `faturamento 270`, `concluidos 4`, `cancelados 1`, `ticketMedio 67.5`, `taxaCancelamento 20`, `sobConsulta 1`; `porMes` = `[{chave:'2026-10', rotulo:'out', titulo:'outubro de 2026', valor:225, atendimentos:2}, {chave:'2026-11', rotulo:'nov', titulo:'novembro de 2026', valor:45, atendimentos:2}]`; `porServico` nomes na ordem `['Manicure', 'Corte feminino', 'Mechas & loiros', 'Serviço removido']`, qtd `[2,1,1,1]`; `porDiaSemana.map(d => d.qtd)` = `[1,1,0,1,0,1]` (seg ter qua qui sex sáb; a7 é quinta), sem `dom`.
Mais quatro testes: `profissionalId:'bruna'` → `faturamento 45, concluidos 1, taxaCancelamento 0`; período `2027-01-01…2027-01-31` → `faturamento 0, ticketMedio 0, taxaCancelamento 0, porMes.length 1`; `2025-12-01…2026-01-31` → rótulos `['dez/25','jan/26']`; `de > ate` e `de: ''` → `null`.

- [ ] **Step 2:** `npm run test:unit` → FALHAM (`moedaCurta`/`relatorios` indefinidos).
- [ ] **Step 3:** Implementar `moedaCurta` em `js/format.js` (abaixo de 1000: inteiro arredondado; até 1 milhão: `mil` com 1 casa e sem `,0`; acima: `mi` com 1 casa) e `js/relatorios.js` no padrão IIFE (`window.TWO.relatorios = { calcular: calcular }`), sem acesso ao DOM nem ao store.
- [ ] **Step 4:** `npm run test:unit` → PASSA.
- [ ] **Step 5: Commit** — `feat: cálculo dos relatórios`

---

### Task 3: Página Relatórios

**Files:**
- Create: `admin/relatorios.html` (molde: `admin/agendamentos.html`; scripts `format, seed, store, admin-common, relatorios, admin-graficos, admin-relatorios`)
- Create: `js/admin-graficos.js`, `js/admin-relatorios.js`
- Modify: `js/admin-common.js:85-104` (ícone `relatorios` e item `{ texto: 'Relatórios', href: 'relatorios.html', icone: 'relatorios' }` logo depois de Agendamentos)
- Modify: `css/admin.css` (mover para cá as regras `.nums`/`.num` de `admin/index.html:15-28`, sem mudar o visual do painel; estilos dos gráficos)
- Modify: `tests/e2e/jornada.test.mjs:123-127` (incluir `admin/relatorios.html`; total 11)
- Modify: `README.md` (roteiro: passo novo depois do 3: "Relatórios", mostrando o filtro de profissional e que concluir na agenda soma no faturamento; estrutura de pastas)
- Test: `tests/e2e/admin-relatorios.test.mjs`

**Interfaces:**
- Consumes: `TWO.relatorios.calcular`, `TWO.format.moedaCurta`, `TWO.format.moeda`, `TWO.store.list`, `TWO.store.agora`.
- Produces (`js/admin-graficos.js`, `window.TWO.graficos`), cada um devolve um elemento com `role="img"` e `aria-label` listando rótulo + valor:
  - `colunas(itens: [{rotulo, titulo, valor}], formato: fn) -> SVGElement` — barras verticais caramelo, valor formatado acima de cada barra, `rect[data-mes]` por item.
  - `area(itens, formato) -> SVGElement` — linha caramelo-texto + área areia, `circle[data-mes]` por ponto com o valor ao lado.
  - `barras(itens: [{rotulo, valor}], formato) -> HTMLElement` — lista `<ul>` de barras horizontais (como `.ocup .barra` do painel), `li` por item.
  - Os três: `viewBox` fixo + `width:100%`; com mais de 12 itens, mostram só um rótulo a cada `ceil(n/12)`; com todos os valores 0 devolvem `<p class="vazio-grafico">Sem atendimentos concluídos neste período.</p>`.

**Página:**
- Topo: `h1` "Relatórios", sub "Faturamento e movimento do salão no período."
- Filtros: `input[type=date]#rel-de` (padrão: dia 1 do mês 11 meses atrás), `#rel-ate` (padrão: hoje), `select#rel-prof` ("Todas as profissionais" + equipe). Qualquer mudança redesenha.
- Aviso `[data-erro]` (oculto quando ok): "Escolha as duas datas." ou "A data inicial precisa ser antes da final."; com aviso, cartões e gráficos somem.
- Cartões `.nums` com `[data-card]`: `faturamento` (strong `moedaCurta`, span com `moeda` completo, strong com `data-valor` = número cru), `atendimentos` (concluídos), `ticket` (`moedaCurta`), `cancelamentos` (`N%`, span "N cancelados").
- Nota `#rel-nota` quando `sobConsulta > 0`: "N atendimentos com serviço sob consulta entram como R$ 0."
- Seções com `[data-grafico]`: `faturamento-mes` (colunas), `atendimentos-mes` (área), `servicos` (barras, "Serviços mais feitos"), `dias` (barras, "Movimento por dia da semana"). Em ≥1024 px, grade 2×2; abaixo, empilhado.

- [ ] **Step 1: Write the failing tests** in `tests/e2e/admin-relatorios.test.mjs` (relógio padrão 2026-11-17 08:00, `entrar()` igual ao de `admin-agenda.test.mjs`):
  - `menu e padrões`: link "Relatórios" é o 3º item do `nav` com `aria-current="page"`; `#rel-de` = `2025-12-01`, `#rel-ate` = `2026-11-17`, `#rel-prof` = `''`.
  - `números batem com o store`: soma independente (no teste, a partir de `lerStore`) dos `valor` concluídos entre 2025-12-01 e 2026-11-17 === `data-valor` do cartão faturamento; `rect[data-mes]` = 12; `circle[data-mes]` = 12; `[data-grafico="servicos"] li` ≤ 6; `[data-grafico="dias"] li` = 6.
  - `filtro por profissional`: `carla` → `data-valor` = soma só da Carla; nomes em `servicos` ⊆ {Manicure, Pedicure, Alongamento em gel}.
  - `datas inválidas`: `de = 2026-11-17`, `ate = 2026-10-01` → `[data-erro]` visível com "A data inicial precisa ser antes da final."; página sem "NaN".
  - `sem concluídos`: `de = ate = 2026-11-20` → faturamento "R$ 0", cancelamentos "0%", 4 avisos "Sem atendimentos concluídos neste período.".
  - `concluir na agenda soma`: lê `data-valor`, conclui `ag-seed2` em `agendamentos.html` (botão Concluir, como em `admin-agenda.test.mjs:56`), volta → `data-valor` aumentou exatamente 90.
  - `período longo no celular`: largura 360, `de = 2022-01-01` → `semRolagemHorizontal` true, ≤ 12 rótulos de mês visíveis no gráfico `faturamento-mes`, sem erros de console.
- [ ] **Step 2:** `node --test tests/e2e/admin-relatorios.test.mjs` → FALHA (página não existe).
- [ ] **Step 3:** Implementar `admin-graficos.js`, `admin-relatorios.js`, `admin/relatorios.html`, o item de menu, o CSS e o README conforme acima.
- [ ] **Step 4:** `npm test` → tudo PASSA (inclui a varredura de layout com a página nova e o painel com o CSS movido).
- [ ] **Step 5:** Abrir `admin/relatorios.html` (via `/run` ou Playwright) em 1366 e 390 px, tirar print e conferir com a referência: gráficos legíveis, paleta da marca, nada cortado.
- [ ] **Step 6: Commit** — `feat: página de relatórios no admin`
