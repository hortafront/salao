# TWO Hair Design — site + área do salão (modelo de apresentação)

Modelo navegável do site do salão **TWO Hair Design** (Pátio Dom Luís, Fortaleza) com agendamento online e uma área administrativa onde o salão altera o que aparece no site.

É um **modelo para apresentação**: tudo roda no navegador, sem servidor. Os dados ficam no `localStorage` do próprio navegador.

> Os dados de equipe, preços, depoimentos e agendamentos são **exemplos**. Endereço, WhatsApp e Instagram são os reais do salão.

## Como abrir

1. Dê **duplo clique em `index.html`** (Chrome recomendado). Funciona direto do arquivo (`file://`), sem instalar nada.
2. Para a área do salão, use o link discreto **"Área do salão"** no rodapé do site, ou abra `admin/login.html`.

Precisa de internet para as fontes (Google Fonts), as fotos (Unsplash) e as animações (GSAP e Lenis via CDN). Sem internet o site continua funcionando, só sem animações e com fontes do sistema.

### Login da área do salão

| Usuário | Senha |
|---|---|
| `admin` | `two2026` |

A sessão dura enquanto a aba estiver aberta.

### Restaurar dados de exemplo

Na barra lateral do admin, **"Restaurar dados de exemplo"** devolve serviços, equipe, textos do site, horários e agendamentos ao estado inicial. Use antes de cada apresentação.

## Roteiro da apresentação

Cerca de 10 minutos, no Chrome do notebook, com internet. Deixe duas abas prontas: o site (`index.html`) e a área do salão (`admin/login.html`, já logada).

**Antes de começar (no dia):** na área do salão, clique em **"Restaurar dados de exemplo"**. Os agendamentos de exemplo são gerados a partir da data de hoje, então restaurar no próprio dia deixa o painel com atendimentos de hoje e da semana.

1. **Home.** Role devagar: hero ("Conheça a experiência TWO."), faixa Hair | Color | Design, a experiência e os números, os serviços por categoria, a equipe nos arcos, a galeria (o trilho anda com a rolagem), depoimentos, dicas e o contato com mapa. Mostre o botão de WhatsApp: a mensagem já sai pronta com "Olá! Vim pelo site e quero agendar".
2. **Agendar como cliente.** Clique em **"Agende seu momento"**: Corte feminino → Ana → um dia da semana → um horário → nome e WhatsApp → **Confirmar agendamento**. Destaque que o horário escolhido fica ocupado para a próxima cliente e que domingos e dias bloqueados ficam indisponíveis no calendário.
3. **Área do salão: confirmar.** Vá para a aba do admin e atualize. O painel mostra o pedido novo em **Pendentes** e no topo de "Próximos atendimentos" (pendentes vêm primeiro, em qualquer dia da semana). Clique em **Ver pendentes** (ou abra **Agendamentos**, que mostra hoje e os 6 dias seguintes; pedidos mais distantes aparecem em "Todos", que mostra primeiro os próximos e depois o histórico) e em **Confirmar**: aparece o link **Avisar pelo WhatsApp** com a mensagem pronta para a cliente. Dá para Remarcar ou Cancelar ali mesmo (cancelar devolve o horário para o site). **Concluir** só aparece para atendimentos de hoje ou de dias passados.
4. **Área do salão: relatórios.** Abra **Relatórios**: faturamento, atendimentos, ticket médio e cancelamentos dos últimos 12 meses, com gráficos de faturamento e atendimentos por mês, serviços mais feitos e movimento por dia da semana. Troque a **Profissional** (ex.: Carla) para ver os números só dela. Destaque que o atendimento concluído no passo anterior já entrou no faturamento. O histórico é de exemplo e também é gerado a partir da data de hoje.
5. **Área do salão: editar a home.** Em **Conteúdo → Hero**, troque o título (a prévia muda enquanto digita; `*palavra*` fica em itálico caramelo) e clique em **Salvar hero**.
6. **Home atualizada.** Volte à aba do site e atualize: o título novo já está lá. Se quiser, mostre também um preço alterado em **Serviços** aparecendo em `servicos.html`.

Dicas: o site e o admin precisam estar no **mesmo navegador** (os dados ficam nele). A sessão do admin vale por aba; uma aba nova pede login de novo. Para voltar ao estado inicial depois, use "Restaurar dados de exemplo".

## Para trocar por dados reais

Este modelo guarda tudo no navegador. Para virar o site de verdade:

- **Conteúdo, serviços, equipe e horários:** cadastre pela área do salão para testar, mas o lugar definitivo é o `js/seed.js` (textos da home, serviços com preço e duração, equipe com categorias e Instagram, horário de funcionamento). Depois de editar o seed, "Restaurar dados de exemplo" carrega a versão nova.
- **Fotos:** troque as URLs em `js/seed.js` por fotos do salão. Pela área do salão, os campos de imagem (e o mapa) só aceitam endereços que começam com `https://` (ou `http://`, para fotos), então hospede as fotos num endereço público (site, CDN ou Google Drive com link direto).
- **Agendamentos e login de verdade:** `js/store.js` é a única porta de entrada para os dados (`list`, `get`, `create`, `update`, `horariosLivres`, `criarAgendamento`, `remarcar`). O `localStorage` fica todo atrás desse arquivo, mas a interface é síncrona e é chamada dentro de laços de desenho (`home.js`, `agendar.js`, `TWO.format.waLink`, `seed.js` → `store.agora`). Trocar por uma API (Supabase, Firebase ou um backend próprio) exige uma destas saídas: pré-carregar os dados e manter um cache síncrono por trás da mesma interface, ou refatorar os scripts das páginas para `async/await`. Em qualquer caso, as regras de agenda (horário livre, expediente, bloqueios, conflito de profissional) precisam ser reaplicadas no servidor, porque hoje só o navegador as garante. O login `admin`/`two2026` é só de demonstração e precisa virar autenticação no servidor.
- **E-mail e CPF da cliente:** o passo "Seus dados" pede os dois (o CPF é conferido pelos dígitos verificadores) e o admin mostra ao passar o mouse sobre o nome da cliente. No modelo eles ficam no `localStorage` do navegador; no site de verdade, guarde no servidor e trate como dado pessoal (LGPD): diga para que serve e não exponha o CPF inteiro em telas e mensagens.
- **Avisos à cliente:** hoje o salão confirma e conversa pelo link do WhatsApp. Mensagem automática exige a API do WhatsApp Business no backend.
- **O que já é real:** endereço, WhatsApp (`5585981822504`), Instagram (`@twohdesign`) e horário seg–sáb 09h–20h. Depoimentos, equipe, preços e números são exemplos e devem ser trocados antes de publicar.

## Estrutura de pastas

```
index.html            home
servicos.html         serviços e preços
agendar.html          agendamento passo a passo
admin/                área do salão (login, painel, agendamentos, relatórios, horários, serviços, equipe, conteúdo)
css/tokens.css        cores, fontes e espaçamentos (a paleta da marca)
css/base.css          tipografia, botões, campos, chips, estados vazios
css/site.css          header, menu mobile, rodapé e botão de WhatsApp do site
css/admin.css         barra lateral, tabelas, status, modal, avisos e login do admin
js/format.js          moeda, datas, durações, máscara e link de WhatsApp
js/seed.js            dados de exemplo (inclui todas as URLs de fotos)
js/store.js           camada de dados sobre o localStorage (pronta para virar API)
js/animations.js      GSAP + ScrollTrigger + Lenis (desliga sozinho sem CDN ou com movimento reduzido)
js/site-common.js     partes comuns do site
js/admin-common.js    partes comuns do admin (sessão, barra lateral, avisos, confirmação)
js/relatorios.js      cálculo dos relatórios (faturamento, séries por mês, serviços, dias da semana)
js/admin-graficos.js  gráficos do admin desenhados à mão (SVG e barras em HTML, sem biblioteca)
docs/maquetes/        maquetes visuais aprovadas
tests/                testes unitários (dados) e E2E (navegador)
```

## Onde trocar as fotos

- **Pelo admin:** em *Conteúdo* (fotos da home e da galeria) e em *Equipe* (retratos). A troca vale para este navegador.
- **No código:** todas as URLs de imagem moram em `js/seed.js`. Dá para apontar o seed para arquivos locais (ex.: `img/salao.jpg`), mas os formulários do admin só aceitam `http(s)://`: uma foto local não poderá ser regravada por lá. Depois de mudar o seed, use "Restaurar dados de exemplo" para carregá-lo.

## Testes

Requer Node 24+.

```bash
npm install
npx playwright install chromium   # só na primeira vez
npm test                          # unitários + E2E
npm run test:unit                 # só a camada de dados
npm run test:e2e                  # só o navegador (Chromium headless, abre as páginas por file://)
```
