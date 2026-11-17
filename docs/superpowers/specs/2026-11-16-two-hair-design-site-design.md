# TWO Hair Design — Site do cliente + Admin (modelo de apresentação)

## Context
Gustavo quer apresentar ao dono do TWO Hair Design (salão em Fortaleza, @twohdesign) um **modelo navegável** de um sistema 2 em 1:
- **Site do cliente** chique/editorial: sobre a empresa, serviços, equipe, marcar atendimento.
- **Admin** (visual mais simples) onde o dono altera o que aparece no site do cliente.

Base de conteúdo e marca: `relatorio-two-hair-design.pdf` (paleta, tipografia, serviços, tom de voz, dados do salão). Inspiração de layout: mapadesaloes.com.br (hero com foto full-width, frase curta, cards limpos, muito respiro, CTAs claros) — **com as cores do PDF, não as do site**.
Repositório está vazio (só um `BACKLOG.md` antigo, já apagado pelo usuário, com outra paleta e loja de produtos — **substituído** por este design).

## Decisões tomadas com o usuário
- Só **HTML + CSS + JavaScript puros**. Sem backend agora; ele vem depois.
- É um **modelo para apresentação** → dados em `localStorage`, com dados de exemplo pré-carregados.
- Agendamento: fluxo completo salvo localmente, aparece no admin; no final, botão opcional "Confirmar pelo WhatsApp" (wa.me/5585981822504, mensagem pré-preenchida).
- Fotos: **Unsplash agora**, centralizadas para trocar fácil depois (pasta `img/` + campos de URL no admin).
- Estrutura: **várias páginas HTML** (abordagem A). Rejeitadas: SPA (atrapalha paralelização e ScrollTrigger) e Vite (tooling que o usuário não pediu).
- Animação: **GSAP + ScrollTrigger** (CDN) + **Lenis** para scroll suave.
- Execução: Claude só delega; **agentes em paralelo** constroem.

## Metas / Não-metas / Anti-metas
- **Metas:** impressionar o dono na apresentação; site mobile-first (cliente vem do Instagram); admin que muda o site do cliente ao vivo; camada de dados isolada para virar API depois.
- **Não-metas:** loja de produtos, dashboard de lucro, blog TwoTips completo (só seção na home), autenticação real, SEO completo, feed real do Instagram.
- **Anti-metas:** parecer template genérico; cores fora da paleta; quebrar ao abrir com duplo clique (file://); admin vazio na demonstração.

## Identidade (do PDF)
- Cores (tokens em `:root`): `--preto #141414`, `--offwhite #F5F0E8`, `--caramelo #B08A5B`, `--areia #DDD4C7`, `--cinza #6B6560`.
- Fontes (Google Fonts): títulos **EB Garamond** (trocada da Cormorant Garamond após as maquetes: o circunflexo da Cormorant fica solto em "você", "três"); texto/menus **Jost** leve, caixa alta com letter-spacing nos rótulos (eco do "HAIR DESIGN").
- Logo em texto: "T W O" fino + "HAIR DESIGN" espaçado em caramelo (até receber o SVG).
- Contraste: seções escuras (#141414) alternando com off-white; caramelo só em detalhes/CTAs (testar contraste de texto caramelo sobre off-white — usar para títulos grandes ou fundo de botão com texto preto).
- Tom: caloroso, frases curtas. Hero: "Conheça a experiência TWO. Hair, color & design em Fortaleza."

## Estrutura de arquivos
```
index.html            home editorial longa
servicos.html         cardápio completo por categoria
agendar.html          passo a passo de agendamento
admin/login.html      login fictício
admin/index.html      painel (resumo do dia)
admin/agendamentos.html
admin/servicos.html
admin/equipe.html
admin/conteudo.html   textos do hero/sobre, galeria, depoimentos
admin/horarios.html   funcionamento e dias bloqueados
css/tokens.css        cores, fontes, espaçamentos (fonte única de verdade)
css/site.css          estilos do site do cliente
css/admin.css         estilos do admin (simples, reaproveita tokens)
js/store.js           camada de dados (localStorage) + seed
js/site-common.js     header, menu mobile, Lenis, fade entre páginas, botão WhatsApp fixo
js/animations.js      ScrollTrigger (reveals, parallax, textos)
js/home.js, js/servicos.js, js/agendar.js
js/admin-common.js    guarda de login, sidebar, toasts
js/admin-*.js         um por página do admin
img/                  imagens locais (opcional; seed usa URLs Unsplash)
README.md
```
Todos os scripts são **clássicos** (sem `type="module"`), expostos via namespace global `window.TWO` → abre por duplo clique.

## Camada de dados — `js/store.js` (contrato que todos os agentes seguem)
`TWO.store` com chave `two:v1:<colecao>` no localStorage. Na primeira carga, aplica o **seed**.
Coleções e campos:
- `servicos`: `{id, categoria, nome, descricao, duracaoMin, preco|null ("sob consulta"), ativo, imagem}`
- `categorias`: Cabelo & Coloração, Tratamentos capilares, Beleza & Design, Unhas, Estética facial, Spa & Wellness (do PDF)
- `equipe`: `{id, nome, especialidade, foto, instagram, categorias[]}`
- `agendamentos`: `{id, servicoIds[], profissionalId|null, data "YYYY-MM-DD", hora "HH:MM", duracaoMin, valor, cliente:{nome, email, cpf (só dígitos), whatsapp}, status: pendente|confirmado|concluido|cancelado, criadoEm}`
- `horarios`: `{diasSemana:[1..6], abre:"09:00", fecha:"20:00", intervaloMin:30, bloqueios:["YYYY-MM-DD"]}` (seg–sáb 9h–20h, do PDF)
- `conteudo`: `{hero:{titulo, subtitulo, imagem, cta}, faixa:["HAIR","COLOR","DESIGN"], sobre:{titulo, texto, imagens[]}, numeros:[{valor, rotulo}], galeria:[{imagem, categoria}], depoimentos:[{texto, autora}], dicas:[{titulo, texto}], contato:{endereco, whatsapp, instagram, mapaUrl}}` — **toda seção da home lê daqui** (nada hard-coded); o horário exibido no contato vem de `horarios` (decisão do Claude).

**Regra de agenda (decidida com o usuário): agenda por profissional.**
- Cada profissional tem agenda própria; dois atendimentos simultâneos com profissionais diferentes são válidos.
- Profissional é habilitado se `categorias[]` cobre **todas** as categorias dos serviços escolhidos. Um agendamento = um profissional (`profissionalId` sempre preenchido ao salvar).
- Passo 2 mostra só profissionais habilitados; se nenhum cobre a combinação, avisa "Agende esses serviços separadamente".
- "Sem preferência": horário aparece se **algum** profissional habilitado estiver livre; ao salvar, o sistema atribui o primeiro livre.
- `horariosLivres(data, servicoIds, profissionalId|null)` → retorna `[{hora, profissionalIds[]}]`; reutilizado pelo remarcar do admin.
Credenciais do admin (não é coleção): fictícias `admin` / `two2026` (mostradas no README).
API: `list(col)`, `get(col,id)`, `create(col,obj)`, `update(col,id,patch)`, `remove(col,id)`, `getObj(key)`, `setObj(key,val)`, `reset()` (volta ao seed — útil antes da apresentação), e `horariosLivres(data, servicoIds, profissionalId|null)` (ver regra de agenda acima; exclui passados, ocupados, fora do expediente, os que ultrapassam o fechamento e dias bloqueados).
Seed: ~14 serviços nas 6 categorias, 4 profissionais, ~10 agendamentos espalhados na semana atual, 3 depoimentos baseados nos comentários do PDF ("minha segunda casinha" etc., marcados como exemplo).

## Site do cliente
**Home (`index.html`)** — seções em ordem, cada uma com ScrollTrigger próprio:
1. Hero tela cheia (foto + overlay escuro), logo, título serifado revelado por linha, CTA "Agende seu momento".
2. Faixa "HAIR | COLOR | DESIGN" em letreiro que anda com o scroll.
3. A experiência TWO / 7 anos: texto + fotos com parallax; contador "7 anos · 36,5 mil seguidores".
4. Serviços: cards por categoria (do store) com reveal escalonado → link para `servicos.html`.
5. Equipe: cards com foto, especialidade, @instagram.
6. Galeria: grade editorial com filtro por categoria; seção horizontal "pinada" no desktop.
7. Depoimentos (carrossel simples).
8. TwoTips: 3 dicas curtas.
9. Contato: Pátio Dom Luís, horário, mapa (iframe do Google Maps), WhatsApp, Instagram.
- Global: header transparente que fica sólido ao rolar, menu mobile em tela cheia, botão WhatsApp fixo, transição de fade entre páginas, `prefers-reduced-motion` desliga animações.

**Serviços (`servicos.html`)**: abas/âncoras por categoria, cada serviço com duração, preço ou "sob consulta", botão "Agendar" → `agendar.html?servico=<id>`.

**Agendar (`agendar.html`)** — passos com barra de progresso:
1. Serviço(s) (pode somar vários; soma duração e valor) · 2. Profissional (ou "sem preferência") · 3. Data (calendário do mês; dias bloqueados/domingo desabilitados) · 4. Horário (só `horariosLivres`) · 5. Nome + E-mail + CPF (máscara e dígitos verificadores) + WhatsApp (máscara) · 6. Confirmação com resumo + "Confirmar pelo WhatsApp". Salva com status `pendente`. Revalida o horário ao salvar.

## Admin (visual simples: sidebar + tabelas/forms, tokens da marca, sem ScrollTrigger)
- Login fictício; todas as páginas redirecionam para o login sem sessão (`sessionStorage`). Link discreto no rodapé do site.
- **Painel:** agendamentos de hoje, próximos, horários livres hoje, atalhos.
- **Agendamentos:** lista filtrável (dia/semana/status), confirmar, concluir, remarcar (usa `horariosLivres`), cancelar (muda status, não apaga).
- **Serviços:** CRUD com validação (nome, duração múltiplo de 15, preço > 0 ou "sob consulta", categoria, ativo).
- **Equipe:** CRUD com URL de foto.
- **Conteúdo:** editar todas as seções da home (hero, faixa, sobre, números, galeria, depoimentos, dicas, contato), imagens por URL.
- **Horários:** dias de funcionamento, abertura/fechamento, bloquear datas.
- Botão "Restaurar dados de exemplo" (`store.reset()`).
Toda alteração reflete no site do cliente ao recarregar (mesmo navegador).

## Execução em paralelo (agentes)
- **Onda 0 (1 agente, sequencial, bloqueia o resto):** `css/tokens.css`, `js/store.js` + seed, esqueleto de `site-common.js`/`admin-common.js`, README. Define o contrato.
- **Onda 1 (paralelo, 4 agentes):**
  1. Home + `animations.js` (usa skill frontend-design)
  2. `servicos.html` + `agendar.html`
  3. Admin: login, painel, agendamentos, horários
  4. Admin: serviços, equipe, conteúdo
- **Onda 2 (1 agente de revisão):** verificação cruzada, responsividade (360/768/1366), acessibilidade básica, consistência visual; correções.
- Plano detalhado por tarefa sai na skill `superpowers:writing-plans` após aprovação deste design.

## Fica a critério de quem constrói
Fotos exatas do Unsplash (tons quentes, loiros/ondas/ambiente com madeira e luz), microinterações, composição exata de cada seção, textos de apoio no tom do PDF, ícones (SVG inline).

## Pendências com o salão (não bloqueiam o modelo)
Logo vetorial, preços reais, equipe real, fotos autorizadas, marcas parceiras, endereço completo.

## Verificação
Alvo da apresentação (decidido com o usuário): **notebook do Gustavo, Chrome desktop**, site e admin no mesmo navegador; celular testado pela emulação do DevTools. Sem hospedagem nesta fase.
- Abrir `index.html` por duplo clique (file://) no Chrome e via Live Server: sem erros no console; localStorage compartilhado entre `/` e `/admin/` nos dois modos.
- Fluxo completo: agendar no site → ver em `admin/agendamentos.html` → confirmar/cancelar → horário volta a ficar livre.
- Alterar serviço/texto no admin → recarregar site → mudança aparece.
- Rodar Playwright (ou checagem manual) em 360px, 768px, 1366px: sem scroll horizontal.
- `prefers-reduced-motion` desliga animações; navegação por teclado funciona.
- `store.reset()` restaura o seed.

## Próximos passos após aprovação
1. Salvar este design em `docs/superpowers/specs/2026-11-16-two-hair-design-site-design.md` e commitar (branch nova).
2. Invocar `superpowers:writing-plans` para o plano por tarefas.
3. Executar as ondas com agentes em paralelo.
