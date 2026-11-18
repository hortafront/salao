# Relatórios no admin — design (curto)

**Data:** 2026-11-17 · **Tamanho:** mudança pequena (uma página nova + histórico no seed)

## Intenção

Página "Relatórios" na área do salão, no estilo do dashboard comercial que o Gustavo mostrou como referência: faturamento no período, evolução mês a mês, quantidade de atendimentos, serviços mais vendidos e movimento por dia. Serve para **mostrar ao dono do salão na apresentação** do modelo; por isso os gráficos precisam aparecer cheios e convincentes logo depois de "Restaurar dados de exemplo".

## Objetivos

- Item novo **Relatórios** no menu do admin, logo depois de Agendamentos (`admin/relatorios.html`).
- Filtros: período (de / até, padrão: últimos 12 meses até hoje) e profissional (Todas ou uma).
- Quatro números: faturamento, atendimentos concluídos, ticket médio, taxa de cancelamento.
- Gráficos: faturamento por mês (barras), atendimentos por mês (linha/área), serviços mais vendidos (barras horizontais), movimento por dia da semana (barras).
- Histórico de exemplo de ~12 meses no seed, gerado a partir de "hoje", para os gráficos ficarem cheios.

## Fora do escopo / anti-objetivos

- **Forma de pagamento:** o sistema não registra; exigiria mudar o fluxo do "Concluir". Fica fora.
- Nenhuma biblioteca de gráficos nem dependência de CDN no admin.
- Não pode quebrar o roteiro da apresentação (painel de hoje, pendentes, agenda da semana continuam iguais).

## Regras dos números

- **Faturamento** = soma de `valor` dos agendamentos `concluido` no período. Pendente/confirmado/cancelado não contam.
- Serviços "sob consulta" (`preco: null`) entram como R$ 0 no `valor`; a página mostra uma nota com quantos atendimentos concluídos tinham serviço sob consulta.
- **Ticket médio** = faturamento ÷ atendimentos concluídos.
- **Cancelamentos** = cancelados ÷ (concluídos + cancelados) no período.
- Serviços mais vendidos: contagem por serviço nos concluídos (um agendamento com 2 serviços conta para os dois).

## Abordagens consideradas

1. **Gráficos em SVG feitos à mão (escolhida).** Combina com o admin, que não depende de internet, e segue a paleta de 5 cores da marca.
2. Chart.js via CDN: mais rápido de montar, mas traz dependência de rede e visual genérico.
3. Histórico numa coleção separada só para relatórios: não conversa com a agenda. **Escolhido:** histórico dentro de `agendamentos`, assim concluir um atendimento na agenda aumenta o faturamento na hora (bom momento de demonstração).

## Decisões do Claude (corrigíveis)

- Histórico gerado com aleatório determinístico (mesmo resultado a cada restauração no mesmo dia), respeitando dias de funcionamento, categorias de cada profissional e sem conflito de horário.
- Os 10 agendamentos atuais do seed (hoje +6 dias) continuam iguais, com os mesmos ids.
- Visual: cores da marca (caramelo, areia, preto, off-white), não o roxo da referência.
- Testes que contam 10 agendamentos passam a filtrar os de hoje em diante.
- O "Todos" de Agendamentos passa a listar o histórico também (aceito).

## Deixado para quem construir

Layout exato dos cartões, rótulos dos eixos, comportamento responsivo (gráficos empilham no celular), volume exato do histórico (o plano fixou ~110–200 atendimentos/mês, com dezembro mais cheio).
