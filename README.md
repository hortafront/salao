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

## Estrutura de pastas

```
index.html            home
servicos.html         serviços e preços
agendar.html          agendamento passo a passo
admin/                área do salão (login, painel, agendamentos, horários, serviços, equipe, conteúdo)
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
docs/maquetes/        maquetes visuais aprovadas
tests/                testes unitários (dados) e E2E (navegador)
```

## Onde trocar as fotos

- **Pelo admin:** em *Conteúdo* (fotos da home e da galeria) e em *Equipe* (retratos). A troca vale para este navegador.
- **No código:** todas as URLs de imagem moram em `js/seed.js`. Para usar fotos do salão, coloque os arquivos numa pasta `img/` e troque as URLs no seed (ex.: `img/salao.jpg`). Depois use "Restaurar dados de exemplo" para carregar o novo seed.

## Testes

Requer Node 24+.

```bash
npm install
npx playwright install chromium   # só na primeira vez
npm test                          # unitários + E2E
npm run test:unit                 # só a camada de dados
npm run test:e2e                  # só o navegador (Chromium headless, abre as páginas por file://)
```
