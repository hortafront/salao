# Backlog - Salão de Beleza (Agendamentos e Produtos)

Legenda: [ ] a fazer | [x] concluído
Ordem de prioridade: do Épico 1 ao Épico 6.
Cada item tem "Detalhes" (o que fazer) e "Pronto quando" (critérios de aceite).

---

## Épico 1 - Base do projeto

### 1.1 Estrutura de pastas e arquivos iniciais
- [ ] Concluído
- Detalhes: criar pastas css, js, img e páginas (index, servicos, agendar, produtos, admin); criar README com descrição e como rodar; criar .gitignore.
- Pronto quando: o projeto abre no navegador sem erros e está organizado em pastas.

### 1.2 Identidade visual (creme, dourado e preto)
- [ ] Concluído
- Detalhes: definir variáveis CSS de cores (creme #F5EFE0, dourado #C9A24B, preto #111111, e tons de apoio); escolher fonte de título elegante (serifada) e fonte de texto legível; padronizar botões (primário dourado, secundário contorno preto), cards, inputs, sombras suaves e bordas arredondadas.
- Pronto quando: existe um arquivo de estilos global e uma página de teste mostrando botões, cards e formulários no padrão premium.

### 1.3 Layout base mobile-first e responsivo
- [ ] Concluído
- Detalhes: começar o CSS pelo celular (320px a 480px) e expandir com media queries para tablet (768px) e PC (1024px+); conteúdo centralizado com largura máxima no PC; botões e áreas de toque com no mínimo 44px.
- Pronto quando: nenhuma página tem rolagem horizontal em 360px, 768px e 1366px.

### 1.4 Menu de navegação
- [ ] Concluído
- Detalhes: no celular, barra inferior fixa com ícones (Início, Serviços, Agendar, Produtos); no PC, menu no topo com logo; indicar a página atual com destaque dourado.
- Pronto quando: todos os links funcionam e o menu se adapta ao tamanho da tela.

### 1.5 Decisão de armazenamento dos dados
- [ ] Concluído
- Detalhes: decidir entre localStorage (só front-end) ou back-end com banco de dados; definir os modelos: Serviço, Agendamento, Produto, Admin; criar dados de exemplo (seed) para testar.
- Pronto quando: a decisão está registrada no README e os modelos de dados estão documentados.

---

## Épico 2 - Serviços (CRUD)

### 2.1 Cadastrar serviço
- [ ] Concluído
- Detalhes: formulário com nome (obrigatório), descrição, duração em minutos (obrigatório, múltiplos de 15), preço (obrigatório, maior que zero) e categoria (cabelo, unhas, estética etc.); botão Salvar e Cancelar.
- Pronto quando: ao salvar, o serviço aparece na lista; campos inválidos mostram mensagem clara.

### 2.2 Listar serviços
- [ ] Concluído
- Detalhes: cards com nome, duração, preço e botão "Agendar"; busca por nome e filtro por categoria; mensagem amigável quando não houver serviços.
- Pronto quando: a lista carrega, a busca e o filtro funcionam, e o botão Agendar leva ao agendamento com o serviço já selecionado.

### 2.3 Editar serviço
- [ ] Concluído
- Detalhes: abrir o formulário já preenchido; as mesmas validações do cadastro; atualizar o card na lista após salvar.
- Pronto quando: a alteração persiste ao recarregar a página.

### 2.4 Excluir serviço
- [ ] Concluído
- Detalhes: pedir confirmação antes de excluir; avisar se existirem agendamentos futuros usando o serviço e impedir ou alertar a exclusão.
- Pronto quando: o serviço some da lista após confirmar e nada quebra nos agendamentos antigos.

---

## Épico 3 - Agendamentos (CRUD)

### 3.1 Cliente escolhe serviço, data e horário
- [ ] Concluído
- Detalhes: fluxo em passos (1. serviço, 2. data, 3. horário, 4. dados do cliente: nome e WhatsApp, 5. confirmação); permitir escolher mais de um serviço somando duração e preço; resumo final com serviço, data, horário e valor.
- Pronto quando: o cliente conclui o agendamento em poucos toques no celular e vê a tela de confirmação.

### 3.2 Mostrar apenas horários disponíveis
- [ ] Concluído
- Detalhes: definir horário de funcionamento (ex.: seg a sáb, 09:00 às 19:00) e intervalo de almoço; gerar horários em blocos de 30 minutos; ocultar horários ocupados, passados e os que não comportam a duração do serviço; bloquear dias sem atendimento.
- Pronto quando: um serviço de 90 minutos nunca oferece um horário que ultrapasse o fechamento ou invada outro agendamento.

### 3.3 Listar agendamentos
- [ ] Concluído
- Detalhes: lista ordenada por data e hora com cliente, serviço, horário, valor e status (agendado, concluído, cancelado); filtros por dia, semana e status.
- Pronto quando: os agendamentos do dia aparecem primeiro e os filtros funcionam.

### 3.4 Editar e remarcar agendamento
- [ ] Concluído
- Detalhes: permitir trocar data, horário e serviço; reaproveitar a regra de horários disponíveis; manter o histórico do horário anterior livre após remarcar.
- Pronto quando: o horário antigo volta a ficar disponível e o novo fica ocupado.

### 3.5 Cancelar agendamento
- [ ] Concluído
- Detalhes: confirmação antes de cancelar; o status muda para cancelado em vez de apagar o registro (para manter o histórico e o dashboard corretos).
- Pronto quando: o horário é liberado e o cancelamento aparece no histórico.

### 3.6 Impedir conflito de horários
- [ ] Concluído
- Detalhes: validar no momento de salvar (não só na tela) se o horário ainda está livre; tratar duas pessoas escolhendo o mesmo horário.
- Pronto quando: é impossível salvar dois agendamentos sobrepostos.

---

## Épico 4 - Produtos (CRUD)

### 4.1 Cadastrar produto
- [ ] Concluído
- Detalhes: nome (obrigatório), descrição, preço (obrigatório), quantidade em estoque (obrigatório, inteiro, zero ou mais), categoria (shampoo, esmalte, finalizador etc.) e foto (upload com pré-visualização, tamanho máximo definido).
- Pronto quando: o produto aparece na lista com foto, e campos inválidos são bloqueados com mensagem.

### 4.2 Listar produtos
- [ ] Concluído
- Detalhes: grid de cards (2 colunas no celular, 4 no PC) com foto, nome e preço; busca por nome, filtro por categoria; selo "Esgotado" quando o estoque for zero.
- Pronto quando: a grade se adapta ao tamanho da tela e o selo aparece corretamente.

### 4.3 Editar produto
- [ ] Concluído
- Detalhes: formulário preenchido, trocar foto opcional, ajustar estoque.
- Pronto quando: as mudanças persistem ao recarregar.

### 4.4 Excluir produto
- [ ] Concluído
- Detalhes: confirmação antes de excluir; remover também a foto associada.
- Pronto quando: o produto some da lista e da vitrine.

### 4.5 Vitrine de produtos para o cliente
- [ ] Concluído
- Detalhes: página pública só de visualização, com detalhe do produto e botão "Reservar no WhatsApp" (ou registrar venda no balcão, a decidir); sem mostrar estoque exato, só disponível ou esgotado.
- Pronto quando: o cliente navega pelos produtos sem acessar nenhuma função de edição.

### 4.6 Registrar venda de produto
- [ ] Concluído
- Detalhes: registrar quantidade vendida, data e valor; baixar o estoque automaticamente; impedir venda acima do estoque.
- Pronto quando: o estoque diminui após a venda e a venda entra nos dados do dashboard.

---

## Épico 5 - Área administrativa

### 5.1 Botão discreto de admin
- [ ] Concluído
- Detalhes: ícone pequeno e sutil no canto do site (ex.: cadeado ou engrenagem) que leva ao login; não aparecer no menu principal.
- Pronto quando: o botão existe em todas as páginas sem chamar atenção do cliente.

### 5.2 Login do admin
- [ ] Concluído
- Detalhes: formulário de usuário e senha; bloquear o acesso a todas as telas de admin sem login; botão Sair; sessão expira após inatividade.
- Pronto quando: acessar a URL do admin sem estar logado redireciona para o login.

### 5.3 Dashboard de agendamentos e horários
- [ ] Concluído
- Detalhes: cards no topo com total de agendamentos de hoje, da semana e do mês; próximos atendimentos; quantidade de horários livres do dia; atalhos para criar, remarcar e cancelar.
- Pronto quando: os números batem com a lista de agendamentos.

### 5.4 Dashboard de lucro e vendas
- [ ] Concluído
- Detalhes: faturamento de serviços (agendamentos concluídos) e de produtos (vendas) separados e somados; alternar entre dia, semana e mês; gráfico simples de barras por período; serviços mais vendidos.
- Pronto quando: o total do período confere com a soma dos atendimentos concluídos e vendas registradas.

### 5.5 Marcar atendimento como concluído
- [ ] Concluído
- Detalhes: o admin muda o status para concluído, e só então o valor entra no lucro.
- Pronto quando: o lucro do dashboard só considera atendimentos concluídos.

---

## Épico 6 - Acabamento

### 6.1 Validação e mensagens
- [ ] Concluído
- Detalhes: mensagens de erro ao lado do campo, mensagens de sucesso (toast) após salvar, editar ou excluir; máscara de telefone; impedir envio duplo do formulário.
- Pronto quando: nenhum formulário aceita dados vazios ou inválidos.

### 6.2 Acessibilidade
- [ ] Concluído
- Detalhes: contraste mínimo entre texto e fundo (dourado sobre creme precisa ser testado), labels em todos os campos, foco visível ao navegar pelo teclado, textos alternativos nas imagens, fonte mínima de 16px no celular.
- Pronto quando: a navegação funciona só pelo teclado e o contraste passa na verificação.

### 6.3 Testes em celular e PC
- [ ] Concluído
- Detalhes: testar nos principais tamanhos (360px, 390px, 768px, 1366px, 1920px) e em pelo menos dois navegadores; testar o fluxo completo de agendamento do começo ao fim.
- Pronto quando: lista de testes preenchida e problemas encontrados corrigidos.

### 6.4 Publicação
- [ ] Concluído
- Detalhes: publicar (GitHub Pages ou outro serviço) e registrar o link no README.
- Pronto quando: o site abre pelo link público no celular.
