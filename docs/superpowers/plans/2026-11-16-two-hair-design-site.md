# TWO Hair Design — Site + Admin — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Modelo navegável do site do TWO Hair Design (cliente chique com ScrollTrigger + admin simples) em HTML/CSS/JS puros, dados em localStorage, para apresentar ao dono.

**Architecture:** Várias páginas HTML estáticas que compartilham CSS (tokens da marca) e JS clássico sob o namespace global `window.TWO`. Toda leitura/escrita de dados passa por `TWO.store` (localStorage + seed), que concentra também a regra de agenda por profissional. Páginas do cliente e do admin só renderizam a partir do store.

**Tech Stack:** HTML5, CSS3 (custom properties), JavaScript ES2020 em scripts clássicos; GSAP 3.13.0 + ScrollTrigger (cdnjs), Lenis 1.3.4 (unpkg); Google Fonts (EB Garamond, Jost). Testes (só dev): `node --test` (Node 24) para o store, Playwright + Chromium para páginas.

**Spec:** `docs/superpowers/specs/2026-11-16-two-hair-design-site-design.md`

## Ondas de execução
- **Onda 0 (sequencial):** Task 1 → Task 2.
- **Onda 1 (paralelo, 4 agentes, cada um em worktree próprio a partir do commit da onda 0):** Task 3 ∥ Task 4 ∥ Task 5 ∥ Task 6. Arquivos são disjuntos (listados em cada task); nenhuma task da onda 1 edita arquivo de outra ou da onda 0. Se precisar de algo na base, registra no relatório e o controlador decide.
- **Onda 2:** Task 7 (integração, varredura e correções) após o merge das quatro.

## Global Constraints
- **Referência visual aprovada pelo usuário:** `docs/maquetes/` (`BRIEF.md` + `home.html`, `servicos.html`, `agendar-horario.html`, `agendar-confirmado.html`, `admin-login.html`, `admin-painel.html`, `admin-conteudo.html`; PDF em `../documentacao/TWO-proposta-visual.pdf`). Cada página reproduz fielmente a maquete correspondente (composição, tipografia, espaçamentos, molduras em arco, ritmo escuro/claro); o que a maquete mostra com dados fixos vem do store.
- Sem `type="module"`, sem framework, sem build. Cada arquivo JS é um IIFE que pendura API em `window.TWO`. O site abre por duplo clique (`file://`).
- Ordem de scripts nas páginas do cliente: `gsap.min.js`, `ScrollTrigger.min.js`, `lenis.min.js` (CDN), `js/format.js`, `js/seed.js`, `js/store.js`, `js/animations.js`, `js/site-common.js`, script da página. No admin: `../js/format.js`, `../js/seed.js`, `../js/store.js`, `../js/admin-common.js`, script da página (sem GSAP/Lenis).
- CDN exatos: `https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/gsap.min.js`, `https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/ScrollTrigger.min.js`, `https://unpkg.com/lenis@1.3.4/dist/lenis.min.js`, `https://unpkg.com/lenis@1.3.4/dist/lenis.css`.
- Paleta (só estas, via tokens): `--preto #141414`, `--offwhite #F5F0E8`, `--caramelo #B08A5B`, `--areia #DDD4C7`, `--cinza #6B6560`. Texto caramelo sobre off-white só em tamanho ≥ 24px; botão caramelo leva texto `--preto`.
- Fontes: títulos `EB Garamond` (400/500, itálico 400 — não usar Cormorant); texto `Jost` (300/400/500). Rótulos em caixa alta com `letter-spacing: .3em`.
- Logo em texto: "TWO" com `letter-spacing` amplo e peso 300 + "HAIR DESIGN" em caramelo, caixa alta espaçada.
- Hero padrão: título "Conheça a experiência TWO." subtítulo "Hair, color & design em Fortaleza." CTA "Agende seu momento".
- Dados reais do salão: WhatsApp `5585981822504`; Instagram `@twohdesign`; endereço "Pátio Dom Luís, Térreo, Fortaleza (CE)"; seg–sáb 09:00–20:00. Mensagem WhatsApp sempre começa com "Olá! Vim pelo site e quero agendar".
- localStorage: chave `two:v1:<colecao>`. Sessão admin: `sessionStorage['two:sessao'] = '1'`. Credenciais `admin` / `two2026`.
- Idioma pt-BR, tom caloroso e frases curtas. Moeda `R$ 180,00`; preço `null` → "Sob consulta".
- Mobile-first; breakpoints `min-width: 768px` e `1024px`; alvos de toque ≥ 44px; fonte base 16px; sem rolagem horizontal em 360, 768 e 1366px.
- Conteúdo **visível sem animação**: o estado inicial escondido só é aplicado quando `html.has-anim` existe, classe adicionada por `animations.js` apenas se `window.gsap` carregou e não há `prefers-reduced-motion: reduce`.
- Imagens: toda URL de imagem mora no seed (Unsplash, tons quentes; cada URL verificada com HTTP 200). `<img>` com `alt`, `loading="lazy"` (exceto hero) e fundo `--areia`; `TWO.ui.imgFallback(img)` esconde a imagem quebrada sem quebrar o layout.
- Commits pequenos, mensagens em pt-BR com prefixo `feat:`/`test:`/`chore:`/`fix:`.

## Review Focus
1. **localStorage corrompido ou de versão velha** (JSON inválido numa chave) → store cai para o seed daquela coleção sem erro. Teste em Task 1.
2. **Bibliotecas de CDN indisponíveis na hora da apresentação** (sem internet / bloqueio) → página inteira continua legível, só sem animação. Teste em Task 3.
3. **Serviço ou profissional excluído que ainda tem agendamentos** → admin e site mostram "Serviço removido"/"Profissional removido" em vez de quebrar. Teste em Task 6 (exclusão) e Task 5 (listagem).
4. **Duplo clique em "Confirmar agendamento"** → só um agendamento criado. Teste em Task 4.
5. **Dia sem horário livre** (lotado, bloqueado, ou hoje depois do último horário) → mensagem "Sem horários disponíveis neste dia" e não um passo vazio. Testes em Task 1 (store) e Task 4 (tela).

---

### Task 1: Camada de dados (`format`, `seed`, `store`) + testes unitários

**Files:**
- Create: `js/format.js`, `js/seed.js`, `js/store.js`
- Create: `tests/unit/load.mjs`, `tests/unit/store.test.mjs`, `tests/unit/format.test.mjs`
- Create: `package.json` (`"private": true`, script `"test:unit": "node --test tests/unit/"`), `.gitignore` (`node_modules/`, `test-results/`)

**Interfaces:**
- Produces `TWO.format`:
  - `moeda(valor: number|null) -> string` (`"R$ 180,00"`; `null` → `"Sob consulta"`; usar `Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})` e trocar NBSP por espaço comum)
  - `dataLonga("2026-11-17") -> "terça, 17 de novembro"`; `dataCurta("2026-11-17") -> "17/11"`
  - `duracao(90) -> "1h30"`, `duracao(45) -> "45 min"`, `duracao(60) -> "1h"`
  - `mascaraWhats("85981822504") -> "(85) 98182-2504"` (aceita parcial, ignora não-dígitos)
  - `waLink(texto: string) -> "https://wa.me/5585981822504?text=" + encodeURIComponent(texto)` (número lido de `TWO.store.getObj('conteudo').contato.whatsapp` se houver store, senão o fixo)
- Produces `TWO.seed() -> { servicos, categorias, equipe, agendamentos, horarios, conteudo }` (objeto novo a cada chamada; agendamentos relativos a `TWO.store.agora()`)
- Produces `TWO.store`:
  - coleções-lista: `servicos`, `categorias`, `equipe`, `agendamentos`; objetos: `horarios`, `conteudo`
  - `list(col) -> obj[]`, `get(col, id) -> obj|null`, `create(col, obj) -> obj` (gera `id` = prefixo da coleção + `-` + base36), `update(col, id, patch) -> obj|null`, `remove(col, id) -> boolean`
  - `getObj(key) -> obj`, `setObj(key, val) -> void`
  - `reset() -> void` (regrava todas as coleções a partir de `TWO.seed()`)
  - `agora() -> Date` e `setAgora(fn: () => Date) -> void` (testes fixam o relógio)
  - `profissionaisHabilitados(servicoIds: string[]) -> equipe[]` (profissional cujo `categorias` contém a categoria de **todos** os serviços)
  - `horariosLivres(data: "YYYY-MM-DD", servicoIds: string[], profissionalId: string|null, opts?: {ignorarId?: string}) -> {hora: "HH:MM", profissionalIds: string[]}[]`
  - `criarAgendamento({servicoIds, profissionalId|null, data, hora, cliente:{nome, whatsapp}}) -> {ok: true, agendamento} | {ok: false, erro: 'sem_profissional'|'horario_indisponivel'|'dados_invalidos'}` (status inicial `pendente`, `duracaoMin` e `valor` somados — `valor` soma só preços não nulos; atribui o primeiro id de `profissionalIds` quando `profissionalId` é null)
  - `remarcar(id, {data, hora, profissionalId|null}) -> mesmo formato de retorno` (usa `ignorarId: id`)
  - `agendamentosComDetalhes(filtro?: {de?: data, ate?: data, status?: string}) -> obj[]` ordenados por data+hora, cada um com `servicos: [{id, nome}]` (nome `"Serviço removido"` se não existir) e `profissional: {id, nome}` (`"Profissional removido"`)

Regras de `horariosLivres` (algoritmo que o teste não determina sozinho):
```
dia da semana (getDay local) ∉ horarios.diasSemana ou data ∈ bloqueios → []
dur = soma de duracaoMin dos serviços; candidatos = abre, abre+intervaloMin, … enquanto inicio+dur ≤ fecha
se data == hoje: descarta inicio ≤ agora
para cada candidato: profissionais = habilitados (filtrados por profissionalId se dado)
  livre se nenhum agendamento dele (status ≠ cancelado, id ≠ ignorarId) satisfaz inicio < fimExistente && fim > inicioExistente
retorna só candidatos com profissionalIds não vazio
```

Seed (valores exatos):
- `categorias` (id, nome): `cabelo` Cabelo & Coloração · `tratamentos` Tratamentos capilares · `beleza` Beleza & Design · `unhas` Unhas · `estetica` Estética facial · `spa` Spa & Wellness — cada uma com `descricao` curta e `imagem`.
- `servicos` (categoria, nome, duracaoMin, preco): cabelo: Corte feminino 60/180 · Mechas & loiros 240/null · Coloração de raiz 120/220 · Escova modelada 45/90; tratamentos: Reconstrução CPR Senscience 60/250 · Hidratação profunda 45/150; beleza: Design de sobrancelhas 30/70 · Maquiagem social 60/250; unhas: Manicure 45/45 · Pedicure 45/55 · Alongamento em gel 120/200; estetica: Limpeza de pele 75/220; spa: Spa capilar 90/280 · Massagem relaxante 60/200. Todos `ativo: true`.
- `equipe` (nome fictício, especialidade, categorias): Ana Ribeiro, Hair expert & colorista, [cabelo, tratamentos] · Bruna Matos, Cabelo & beleza, [cabelo, tratamentos, beleza] · Carla Nunes, Nail designer, [unhas] · Daniela Costa, Estética & spa, [estetica, spa, beleza]. Instagram fictício `@` + primeiro nome + `.two`.
- `agendamentos`: 10, entre hoje e +6 dias, só em dias de funcionamento, horários válidos pelas regras acima, mistura de status (maioria `confirmado`, 2 `pendente`, 1 `concluido` no passado do dia, 1 `cancelado`); nomes de cliente fictícios.
- `horarios`: `{diasSemana:[1,2,3,4,5,6], abre:"09:00", fecha:"20:00", intervaloMin:30, bloqueios:[]}`.
- `conteudo`: hero (textos dos Global Constraints, `imagem`), `faixa: ["HAIR","COLOR","DESIGN"]`, `sobre` (título "7 anos de experiência TWO", texto sobre acolhimento/"segunda casa"/"feito de pessoas e para pessoas", 3 imagens), `numeros: [{valor:"7",rotulo:"anos"},{valor:"36,5 mil",rotulo:"seguidores"},{valor:"2.639",rotulo:"publicações"}]`, `galeria` (9 itens em cabelo/unhas/estetica), `depoimentos` (3, inspirados em "minha segunda casinha", "melhor salão", "me sinto segura na cadeira", autoria "Cliente TWO (exemplo)"), `dicas` (3 TwoTips), `contato` `{endereco, whatsapp:"5585981822504", instagram:"twohdesign", mapaUrl}` (mapaUrl = embed do Google Maps para "Pátio Dom Luís Fortaleza").

- [ ] **Step 1: Escrever `tests/unit/load.mjs`** — `carregarStore({agora: Date, storage?: Map}) -> TWO`: cria contexto `vm` com `window`, `localStorage` falso (getItem/setItem/removeItem sobre um `Map`), `Intl`, `Date`; executa `js/format.js`, `js/seed.js`, `js/store.js` em ordem; chama `TWO.store.setAgora(() => new Date(agora))` antes do primeiro acesso (o store só aplica o seed sob demanda, no primeiro `list/getObj`).

- [ ] **Step 2: Escrever os testes que falham** (`tests/unit/store.test.mjs`, `format.test.mjs`), relógio fixo em `2026-11-16T08:00:00` (segunda) salvo indicação:
```js
test('seed inicial', ...)            // servicos 14, categorias 6, equipe 4, agendamentos 10; horarios.abre '09:00', fecha '20:00', diasSemana [1..6]
test('CRUD persiste em two:v1:servicos', ...) // create → id; JSON.parse(storage.get('two:v1:servicos')) contém o nome; update muda preco; remove → list 14
test('reset volta ao seed', ...)
test('JSON corrompido cai no seed', ...)  // storage.set('two:v1:servicos','{oops') → list('servicos').length === 14, sem throw
test('seed não tem sobreposição por profissional e respeita expediente', ...)
test('janela do dia', ...)           // corte (60) em 2026-11-17, com storage.set('two:v1:agendamentos','[]'): primeira '09:00', última '19:00'; Mechas (240): última '16:00'
test('domingo e bloqueio → []', ...) // '2026-11-22' → []; após setObj horarios com bloqueios ['2026-11-18'] → []
test('hoje descarta passado', ...)   // agora 2026-11-16T14:10 → primeira hora '14:30'
test('conflito por profissional', ...) // agendamento Ana 10:00 60min em 2026-11-17: 10:00 e 09:30 sem Ana; 11:00 com Ana; Bruna livre às 10:00; cancelado não bloqueia
test('habilitados', ...)             // [corte] → Ana, Bruna; [corte, manicure] → []; [sobrancelha] → Bruna, Daniela
test('criarAgendamento sem preferência atribui e esgota', ...) // corte 2026-11-17 10:00 duas vezes → Ana depois Bruna; terceira → {ok:false, erro:'horario_indisponivel'}
test('criarAgendamento combinação sem profissional', ...) // → erro 'sem_profissional'
test('remarcar libera o horário antigo', ...)
test('dia lotado → []', ...)
test('agendamentosComDetalhes marca removidos', ...) // remove o serviço → nome 'Serviço removido'
// format.test.mjs
moeda(180) === 'R$ 180,00'; moeda(null) === 'Sob consulta'; duracao(90) === '1h30'; duracao(45) === '45 min'
mascaraWhats('85981822504') === '(85) 98182-2504'; waLink('Olá') === 'https://wa.me/5585981822504?text=Ol%C3%A1'
dataLonga('2026-11-17') === 'terça, 17 de novembro'
```

- [ ] **Step 3: Rodar e ver falhar** — `npm run test:unit` → FAIL (arquivos inexistentes / `TWO` indefinido).

- [ ] **Step 4: Implementar `js/format.js`, `js/seed.js`, `js/store.js`** conforme Interfaces e Seed. Datas sempre em hora local; nunca `toISOString()` para gerar `YYYY-MM-DD`.

- [ ] **Step 5: Rodar e ver passar** — `npm run test:unit` → todos PASS.

- [ ] **Step 6: Commit** — `git add js/ tests/unit package.json .gitignore && git commit -m "feat: camada de dados com seed e regra de agenda por profissional"`

---

### Task 2: Base visual, shells das páginas, comuns do site/admin, login e infraestrutura E2E

**Files:**
- Create: `css/tokens.css`, `css/base.css`, `css/site.css`, `css/admin.css`
- Create: `js/animations.js`, `js/site-common.js`, `js/admin-common.js`, `js/admin-login.js`
- Create (shells — `<head>`, header/footer slots, scripts na ordem dos Global Constraints, `<main>` vazio com comentário "preenchido pela Task N"): `index.html`, `servicos.html`, `agendar.html`, `admin/login.html` (completo), `admin/index.html`, `admin/agendamentos.html`, `admin/horarios.html`, `admin/servicos.html`, `admin/equipe.html`, `admin/conteudo.html`
- Create: `tests/e2e/helpers.mjs`, `tests/e2e/base.test.mjs`, `README.md`
- Modify: `package.json` (devDependency `playwright`, script `"test:e2e": "node --test --test-concurrency=1 tests/e2e/"`, `"test": "npm run test:unit && npm run test:e2e"`)

**Interfaces:**
- Consumes: `TWO.store`, `TWO.format` (Task 1).
- Produces CSS: tokens (`--preto`, `--offwhite`, `--caramelo`, `--areia`, `--cinza`, `--fonte-titulo`, `--fonte-texto`, escala `--esp-1..8`, `--raio`, `--sombra`, `--transicao`); classes base `.container`, `.rotulo` (caixa alta espaçada), `.titulo-xl/.titulo-l/.titulo-m`, `.btn`, `.btn--primario` (caramelo/texto preto), `.btn--contorno`, `.btn--claro`, `.campo` (label + input + `.campo__erro`), `.card`, `.secao`, `.secao--escura`, `.chip` (filtro), `.vazio` (estado vazio). Admin: `.admin-layout`, `.admin-sidebar`, `.admin-main`, `.tabela`, `.badge--pendente|confirmado|concluido|cancelado`, `.modal`, `.toast`.
- Produces `TWO.ui.imgFallback(img)` e `TWO.ui.el(tag, attrs, ...filhos) -> HTMLElement` (helper de criação de DOM; textos sempre via `textContent`) em `site-common.js` **e** `admin-common.js` (mesma implementação, definida só se ausente).
- Produces `TWO.anim`: `init()` (chamado por site-common no `DOMContentLoaded`; aplica `html.has-anim` nas condições dos Global Constraints, registra ScrollTrigger, liga Lenis ao ticker do GSAP, anima `[data-reveal]` = fade-up, `[data-reveal="stagger"]` = filhos em sequência, `[data-parallax="0.2"]`), `refresh()` (para conteúdo renderizado depois), `ativo -> boolean`. Sem GSAP: no-op total.
- Produces `TWO.site`: renderiza header (logo, links Início/Experiência/Serviços/Equipe/Galeria/Contato apontando para `index.html#secao` e `servicos.html`, CTA "Agendar" → `agendar.html`) em `[data-two-header]`, header transparente → sólido após 40px de scroll (`.header--solido`), menu mobile em tela cheia (botão com `aria-expanded`), footer em `[data-two-footer]` (contato do store, horário formatado de `horarios` ex.: "Seg a sáb · 09h às 20h", link discreto "Área do salão" → `admin/login.html`), botão WhatsApp fixo `.wa-flutuante` com `TWO.format.waLink('Olá! Vim pelo site e quero agendar.')`, fade de saída entre páginas internas (≤ 300ms; desligado em reduced motion). `TWO.site.horarioTexto() -> string`.
- Produces `TWO.admin`: `guard()` (sem sessão → `location.replace('login.html')`; chamado automaticamente em toda página admin exceto login), `sair()`, renderiza sidebar em `[data-admin-sidebar]` com links Painel/Agendamentos/Horários/Serviços/Equipe/Conteúdo, "Ver site" (`../index.html`, nova aba), "Restaurar dados de exemplo" (confirm → `TWO.store.reset()` → toast → reload) e "Sair"; `toast(msg, tipo='ok'|'erro')`; `confirmar(msg) -> Promise<boolean>` (modal acessível, foco no botão, Esc cancela); `formParaObjeto(form) -> obj`; `mostrarErros(form, {campo: msg})` (preenche `.campo__erro` e `aria-invalid`).
- Produces `tests/e2e/helpers.mjs`: `existe(caminhoRelativo) -> boolean`; `abrir(caminho: string, {largura=1366, altura=900, agora='2026-11-17T08:00:00', reducedMotion, bloquearCdn, contexto}) -> {page, contexto, erros: string[], fechar()}` — abre `file://<raiz>/<caminho>`, instala `page.clock.install({time: agora})` antes da navegação, coleta `pageerror` e `console.error` em `erros`; `bloquearCdn` aborta requisições a cdnjs/unpkg; `semRolagemHorizontal(page) -> boolean`; `loginAdmin(page)`; `lerStore(page, col)`; `gravarStore(page, col, valor)`.

- [ ] **Step 1: Instalar Playwright** — `npm i -D playwright && npx playwright install chromium` → sai sem erro.
- [ ] **Step 2: Escrever `tests/e2e/base.test.mjs` (falha)**:
```js
test('todas as 10 páginas abrem sem erros de console', ...)   // admin com sessão gravada antes
test('header e footer renderizados', ...)  // index: [data-two-header] a[href="agendar.html"]; footer contém 'Pátio Dom Luís' e 'Seg a sáb · 09h às 20h'
test('WhatsApp flutuante', ...)            // href começa com 'https://wa.me/5585981822504?text=Ol%C3%A1!%20Vim%20pelo%20site'
test('menu mobile abre e fecha', ...)      // largura 360: botão aria-expanded false→true, links visíveis
test('guarda do admin', ...)               // admin/index.html sem sessão → URL termina em admin/login.html
test('login', ...)                         // senha errada → mensagem 'Usuário ou senha inválidos'; admin/two2026 → admin/index.html com sidebar
test('restaurar dados de exemplo', ...)    // gravarStore servicos [] → clicar Restaurar → confirmar → lerStore servicos length 14
test('sem rolagem horizontal nos shells', ...) // 360/768/1366 em index, servicos, agendar, admin/index
```
- [ ] **Step 3: Rodar e ver falhar** — `npm run test:e2e` → FAIL.
- [ ] **Step 4: Implementar CSS, comuns, login e shells** conforme Interfaces e Global Constraints (frontend-design: editorial, muito respiro, sem cara de template; admin limpo e funcional com os mesmos tokens).
- [ ] **Step 5: Rodar e ver passar** — `npm test` → todos PASS.
- [ ] **Step 6: README** — o que é o projeto (modelo de apresentação), como abrir (duplo clique em `index.html`), login `admin`/`two2026`, "Restaurar dados de exemplo", estrutura de pastas, como rodar testes, onde trocar fotos (seed e Admin › Conteúdo), aviso de que dados de equipe/preços/depoimentos são exemplos.
- [ ] **Step 7: Commit** — `git add -A css js admin *.html tests/e2e README.md package.json package-lock.json && git commit -m "feat: base visual, shells, comuns do site/admin e login"`

---

### Task 3: Home editorial com ScrollTrigger (onda 1)

**Files:**
- Modify: `index.html` (só o `<main>` e o `<link>` de `css/home.css`)
- Create: `css/home.css`, `js/home.js`, `tests/e2e/home.test.mjs`

**Interfaces:**
- Consumes: `TWO.store` (`conteudo`, `categorias`, `servicos`, `equipe`, `horarios`), `TWO.format`, `TWO.anim` (`init` já roda; chamar `TWO.anim.refresh()` depois de renderizar), `TWO.site.horarioTexto()`, `TWO.ui.el`, `TWO.ui.imgFallback`.
- Produces: seções com ids `inicio`, `faixa`, `experiencia`, `servicos`, `equipe`, `galeria`, `depoimentos`, `dicas`, `contato` (o header da Task 2 aponta para elas).

Seções e efeitos (ordem da spec; tudo lido do store, nada hard-coded):
1. `#inicio` hero 100svh, foto `conteudo.hero.imagem` com overlay preto, título revelado por linha (máscara + translateY), CTA → `agendar.html`, indicador "role". **Barra de agendamento rápido** (maquete): select de serviço (serviços ativos agrupados por categoria) + botão "Agendar" → `agendar.html?servico=<id>`; os campos Data/Profissional da maquete viram atalhos visuais que levam ao mesmo link.
2. `#faixa` letreiro com `conteudo.faixa` separados por "|", deslocamento horizontal ligado ao scroll (scrub).
3. `#experiencia` texto `sobre` + 3 fotos com `data-parallax`; `numeros` com contagem animada (texto final idêntico ao store).
4. `#servicos` 6 cards de `categorias` (imagem, nome, "a partir de" menor preço não nulo ou "Sob consulta", nº de serviços) com stagger → `servicos.html#<categoriaId>`.
5. `#equipe` cards de `equipe`.
6. `#galeria` chips de filtro (Todos + categorias presentes) e grade; no ≥1024px trilho horizontal pinado (ScrollTrigger `pin` + `scrub`); no mobile grade simples.
7. `#depoimentos` carrossel com botões anterior/próximo acessíveis.
8. `#dicas` 3 cards TwoTips.
9. `#contato` endereço, `TWO.site.horarioTexto()`, WhatsApp, Instagram, `<iframe>` de `contato.mapaUrl` (`loading="lazy"`, `title`).

- [ ] **Step 1: Testes que falham** (`home.test.mjs`):
```js
test('renderiza do store', ...)  // h1 contém 'Conheça a experiência TWO.'; #servicos 6 cards; #equipe 4 cards; #galeria 9 itens; #dicas 3; #contato contém 'Seg a sáb · 09h às 20h'
test('admin muda → home muda', ...) // gravarStore conteudo com hero.titulo 'Teste TWO' → reload → h1 'Teste TWO'
test('filtro da galeria', ...)    // clicar chip 'Unhas' → só itens categoria unhas visíveis
test('sem CDN o conteúdo aparece', ...) // bloquearCdn: html sem .has-anim; h2 de #experiencia com opacity '1'; erros só de rede (filtrar 'net::ERR')
test('reduced motion', ...)       // reducedMotion 'reduce': todos [data-reveal] opacity '1'
test('imagem quebrada não quebra', ...) // hero.imagem 'nao-existe.jpg' → h1 visível, sem rolagem horizontal
test('sem rolagem horizontal', ...)     // 360, 768, 1366, rolando até o fim
test('sem erros de console', ...)
```
- [ ] **Step 2: Rodar e ver falhar** — `node --test tests/e2e/home.test.mjs` → FAIL.
- [ ] **Step 3: Implementar `css/home.css` e `js/home.js`** (frontend-design; composição editorial assimétrica, serifada grande, muito respiro, inspirada no mapadesaloes com a paleta TWO; `ScrollTrigger.matchMedia`/`gsap.matchMedia` para separar desktop/mobile).
- [ ] **Step 4: Rodar e ver passar** — `node --test tests/e2e/home.test.mjs` → PASS; `npm test` sem regressão.
- [ ] **Step 5: Commit** — `git commit -m "feat: home editorial com ScrollTrigger"` (só os arquivos da task).

---

### Task 4: Serviços e fluxo de agendamento (onda 1)

**Files:**
- Modify: `servicos.html`, `agendar.html` (só `<main>` e `<link>` de CSS da página)
- Create: `css/servicos.css`, `css/agendar.css`, `js/servicos.js`, `js/agendar.js`, `tests/e2e/agendar.test.mjs`

**Interfaces:**
- Consumes: `TWO.store` (`list`, `profissionaisHabilitados`, `horariosLivres`, `criarAgendamento`, `getObj('horarios')`), `TWO.format`, `TWO.anim.refresh()`, `TWO.ui.el`.
- Produces: `servicos.html` com seção por categoria `id="<categoriaId>"`; `agendar.html?servico=<id>` pré-seleciona.

`servicos.html` (maquete `servicos.html`): hero curto com foto em arco, chips âncora por categoria (sticky), bloco editorial por categoria (foto alternando lados), cada serviço ativo no estilo menu (nome · pontilhado · duração · preço), descrição, link "Agendar →" → `agendar.html?servico=<id>`. Inativos não aparecem. Faixa "Marcas parceiras" (Senscience) e CTA final "Não sabe por onde começar?" com Agendar online + WhatsApp.

`agendar.html` — 6 passos, barra de progresso ("Passo 2 de 6"), botões Voltar/Continuar, resumo lateral (desktop) / rodapé fixo (mobile) com serviços, duração total e valor (`moeda`; se algum preço null soma os conhecidos + " + sob consulta"):
1. Serviços agrupados por categoria, seleção múltipla.
2. Profissional: "Sem preferência" + `profissionaisHabilitados`; lista vazia → aviso "Esses serviços são feitos por profissionais diferentes. Agende esses serviços separadamente." e Continuar desabilitado.
3. Calendário do mês (navega até +2 meses, não volta antes do atual): desabilita passado, dias fora de `diasSemana`, bloqueios.
4. Horários: botões de `horariosLivres` agrupados em Manhã (< 12h) / Tarde (12h–17h59) / Noite (≥ 18h) com contagem "N livres" (maquete `agendar-horario.html`); lista vazia → "Sem horários disponíveis neste dia" + botão "Escolher outra data".
5. Nome (obrigatório, ≥ 2 letras) e WhatsApp (máscara, 11 dígitos) com erros ao lado do campo.
6. Revisão → "Confirmar agendamento": desabilita o botão ao clicar, chama `criarAgendamento`; erro `horario_indisponivel` → volta ao passo 4 com aviso "Esse horário acabou de ser reservado"; sucesso → tela de confirmação com resumo e botão "Confirmar pelo WhatsApp" (`waLink` com "Olá! Vim pelo site e quero agendar: <serviços> em <dataLonga> às <hora> com <profissional>. Nome: <nome>.").

- [ ] **Step 1: Testes que falham** (`agendar.test.mjs`, agora fixo `2026-11-17T08:00:00`):
```js
test('servicos.html lista ativos', ...)   // 14 itens; marcar um inativo via gravarStore → 13; 'Sob consulta' em Mechas & loiros; link 'agendar.html?servico=<id>'
test('pré-seleção por query', ...)        // agendar.html?servico=<id do Corte> → passo 1 com Corte marcado
test('fluxo completo', ...)               // Corte → Sem preferência → dia 18 → 1º horário → nome/whats → confirmar → lerStore agendamentos length 11, último status 'pendente', profissionalId preenchido
test('duplo clique cria um só', ...)      // dblclick em Confirmar → length 11
test('combinação sem profissional', ...)  // Corte + Manicure → aviso 'Agende esses serviços separadamente' e Continuar desabilitado
test('domingo desabilitado', ...)         // dia 22 com disabled
test('dia lotado', ...)                   // gravarStore agendamentos ocupando Ana e Bruna o dia 18 inteiro → 'Sem horários disponíveis neste dia'
test('link do WhatsApp', ...)             // href começa 'https://wa.me/5585981822504?text=' e decodificado contém 'Corte feminino'
test('validação dos dados', ...)          // nome vazio e whats '859' → mensagens de erro e não avança
test('sem rolagem horizontal / sem erros', ...) // 360 e 1366 em ambas as páginas
```
- [ ] **Step 2: Rodar e ver falhar** — `node --test tests/e2e/agendar.test.mjs` → FAIL.
- [ ] **Step 3: Implementar CSS e JS das duas páginas** (estado do passo a passo num objeto único em `agendar.js`; foco vai para o título do passo a cada troca).
- [ ] **Step 4: Rodar e ver passar** — PASS; `npm test` sem regressão.
- [ ] **Step 5: Commit** — `git commit -m "feat: página de serviços e fluxo de agendamento"`.

---

### Task 5: Admin — painel, agendamentos e horários (onda 1)

**Files:**
- Modify: `admin/index.html`, `admin/agendamentos.html`, `admin/horarios.html` (só `<main>`)
- Create: `js/admin-painel.js`, `js/admin-agendamentos.js`, `js/admin-horarios.js`, `tests/e2e/admin-agenda.test.mjs`
- (CSS: só classes de `css/admin.css`; se faltar algo, `<style>` curto na própria página.)

**Interfaces:**
- Consumes: `TWO.store` (`agendamentosComDetalhes`, `update`, `remarcar`, `horariosLivres`, `getObj/setObj('horarios')`), `TWO.admin` (`toast`, `confirmar`, `formParaObjeto`, `mostrarErros`), `TWO.format`, `TWO.ui.el`.

- **Painel:** cards "Hoje" (não cancelados de hoje), "Esta semana" (seg–sáb da semana atual, não cancelados), "Pendentes", "Horários livres hoje" (para cada profissional: `horariosLivres(hoje, [id do serviço ativo de menor duração dentre as categorias dele], profId).length`; card mostra a soma); lista "Próximos atendimentos" (5 próximos, a partir de agora) com ações; card "Agenda de hoje por profissional" (minutos ocupados ÷ minutos de expediente, barra caramelo, e % do salão); botões "Bloquear horário" → `horarios.html` e "+ Novo agendamento" → `../agendar.html` (nova aba). Layout da maquete `admin-painel.html`.
- **Agendamentos:** filtros Hoje / Semana / Todos + status; tabela (data, hora, cliente com link WhatsApp, serviços, profissional, valor, badge de status); ações por linha conforme status: Confirmar (pendente→confirmado), Concluir (confirmado→concluido), Remarcar (modal com data + horários de `horariosLivres(..., {ignorarId})` → `remarcar`), Cancelar (`confirmar` → status cancelado). Linhas com serviço/profissional removido mostram o texto de `agendamentosComDetalhes`.
- **Horários:** checkboxes seg–dom, abertura/fechamento (`<input type="time">`, fecha > abre), intervalo (15/30/60), lista de datas bloqueadas com adicionar/remover; Salvar → `setObj('horarios')` + toast "Horários salvos".

- [ ] **Step 1: Testes que falham** (`admin-agenda.test.mjs`, agora `2026-11-17T08:00:00`, com login):
```js
test('painel bate com o store', ...)        // card Hoje == contagem calculada via lerStore agendamentos (data hoje, status != cancelado)
test('confirmar e concluir', ...)           // linha pendente → Confirmar → badge 'confirmado' e store atualizado
test('cancelar libera horário', ...)        // cancelar um confirmado → store status 'cancelado'; horariosLivres daquele dia/prof (via page.evaluate) inclui a hora
test('remarcar', ...)                       // remarcar para outro dia → data/hora no store mudam; horário antigo volta a ficar livre
test('serviço removido não quebra', ...)    // gravarStore servicos sem o serviço de um agendamento → linha mostra 'Serviço removido', sem erros de console
test('horários refletem no agendar', ...)   // desmarcar sábado, salvar → abrir agendar.html → dia 21 disabled
test('bloquear data', ...)                  // bloquear 2026-11-18 → horariosLivres('2026-11-18', [corte], null) vazio
test('validação de horário', ...)           // fecha 08:00 com abre 09:00 → erro, store intacto
```
- [ ] **Step 2: Rodar e ver falhar** → FAIL.
- [ ] **Step 3: Implementar os três JS** e o `<main>` das três páginas.
- [ ] **Step 4: Rodar e ver passar** → PASS; `npm test` sem regressão. ('horários refletem no agendar' depende da Task 4: no worktree isolado use `{ skip: !existe('js/agendar.js') }`; volta a rodar na Task 7.)
- [ ] **Step 5: Commit** — `git commit -m "feat: admin de painel, agendamentos e horários"`.

---

### Task 6: Admin — serviços, equipe e conteúdo (onda 1)

**Files:**
- Modify: `admin/servicos.html`, `admin/equipe.html`, `admin/conteudo.html` (só `<main>`)
- Create: `js/admin-servicos.js`, `js/admin-equipe.js`, `js/admin-conteudo.js`, `tests/e2e/admin-cadastros.test.mjs`

**Interfaces:**
- Consumes: `TWO.store` (`list/create/update/remove`, `getObj/setObj('conteudo')`, `list('agendamentos')`), `TWO.admin.*`, `TWO.format`, `TWO.ui.el`.

- **Serviços:** tabela agrupada por categoria (nome, duração, preço, ativo com toggle) + botão "Novo serviço"; formulário em modal: nome (obrigatório), categoria (select de `categorias`), descrição, duração (min, múltiplo de 15, ≥ 15 → erro "Use múltiplos de 15 minutos"), preço (> 0, ou checkbox "Sob consulta" → `null`; erro "Informe um preço maior que zero"), ativo. Excluir: conta agendamentos futuros não cancelados que usam o serviço; se > 0 a mensagem do `confirmar` diz "Há N agendamentos futuros com este serviço. Excluir mesmo assim?".
- **Equipe:** cards com foto; CRUD com nome, especialidade, foto (URL com pré-visualização), Instagram (sem @), categorias (checkboxes, ≥ 1). Excluir com aviso análogo ao de serviços.
- **Conteúdo** (maquete `admin-conteudo.html`: abas por seção, prévia ao vivo do hero ao lado do formulário, toast "… já está no site."): formulário por seção, cada uma com seu botão Salvar: Hero (título, subtítulo, CTA, imagem URL + prévia), Faixa (3 palavras), Sobre (título, texto, 3 URLs), Números (3 pares valor/rótulo), Galeria (lista: URL + categoria, adicionar/remover/reordenar com ↑↓), Depoimentos (lista texto/autoria), Dicas (lista título/texto), Contato (endereço, WhatsApp só dígitos com 12–13 dígitos, Instagram, URL do mapa). Link "Ver no site" para a âncora correspondente.

- [ ] **Step 1: Testes que falham** (`admin-cadastros.test.mjs`, com login):
```js
test('criar serviço aparece no site', ...)   // criar 'Corte masculino' cabelo 30min R$ 90 → servicos.html contém 'Corte masculino' e 'R$ 90,00'
test('validação de serviço', ...)            // duração 50 → 'Use múltiplos de 15 minutos'; preço 0 → 'Informe um preço maior que zero'; store com 14
test('sob consulta', ...)                    // marcar Sob consulta → preco null no store
test('inativar esconde no site', ...)
test('excluir serviço com agendamentos avisa', ...) // serviço do seed com agendamento futuro → modal contém 'agendamentos futuros'; confirmar → removido; admin/agendamentos.html mostra 'Serviço removido' sem erros
test('equipe CRUD', ...)                     // criar com categoria unhas → agendar.html com Manicure lista o novo nome no passo 2
test('equipe exige categoria', ...)
test('conteúdo reflete na home', ...)        // hero título 'Nova experiência' + nova dica → index.html mostra ambos
test('galeria adicionar/remover', ...)       // +1 item → home #galeria 10 itens
test('contato valida WhatsApp', ...)         // '123' → erro, store intacto
```
- [ ] **Step 2: Rodar e ver falhar** → FAIL.
- [ ] **Step 3: Implementar os três JS** e o `<main>` das três páginas.
- [ ] **Step 4: Rodar e ver passar** → PASS (os testes que abrem `index.html`, `servicos.html` ou `agendar.html` dependem das Tasks 3/4; no worktree isolado, marcar esses com `{ skip: !existe('js/home.js') }` / `js/servicos.js` / `js/agendar.js` e eles passam a rodar na Task 7).
- [ ] **Step 5: Commit** — `git commit -m "feat: admin de serviços, equipe e conteúdo"`.

---

### Task 7: Integração, jornada completa e acabamento (onda 2)

**Files:**
- Create: `tests/e2e/jornada.test.mjs`
- Modify: qualquer arquivo, apenas para corrigir falhas encontradas (registrar cada correção no commit)
- Modify: `README.md` (seção "Roteiro da apresentação")

- [ ] **Step 1: Merge** das branches das Tasks 3–6 na `feat/site-two-modelo`; resolver conflitos (esperado: nenhum).
- [ ] **Step 2: Remover os `skip` condicionais da Task 6 e rodar** `npm test` → anotar falhas.
- [ ] **Step 3: Escrever `jornada.test.mjs`**:
```js
test('jornada da apresentação', ...) // home → Agendar → Corte, Ana, 18/11 10:00 → confirmar → login admin → agendamento visível como pendente → Confirmar → Cancelar → agendar.html: 18/11 10:00 com Ana livre de novo
test('admin edita, cliente vê', ...)  // muda preço do Corte para 200 e título do hero → servicos.html 'R$ 200,00' e home com novo título
test('varredura de layout', ...)      // as 10 páginas × 360/768/1366: sem rolagem horizontal, sem erros de console
test('teclado', ...)                  // Tab a partir do topo da home alcança o CTA do hero e o menu; foco visível (outline != 'none')
test('localStorage compartilhado file://', ...) // gravar via index.html, ler via admin/index.html na mesma context → mesmo valor
```
- [ ] **Step 4: Corrigir** tudo o que falhar até `npm test` → PASS completo.
- [ ] **Step 5: Revisão visual** — screenshots (`page.screenshot`) de home, serviços, agendar e painel em 390 e 1366 em `test-results/`; checar paleta, hierarquia tipográfica, respiro e que nada parece template; corrigir.
- [ ] **Step 6: README** — "Roteiro da apresentação" (restaurar dados → home → agendar → admin confirma → admin edita hero → home atualizada) e "Para trocar por dados reais".
- [ ] **Step 7: Commit** — `git commit -m "test: jornada completa e acabamento"`.
