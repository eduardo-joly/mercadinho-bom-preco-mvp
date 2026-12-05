# Especificação Resumida do MVP — Mercadinho Bom Preço

## Telas Implementadas

1. **Tela 1 — Acesso ao Sistema e Menu Principal**
   - Solicita `Usuário` e `Senha` com opção de exibir/ocultar senha.
   - Bloqueia o acesso às funcionalidades do Menu Principal enquanto o operador não estiver autenticado.
   - Apresenta as ações principais: **Cadastrar Produtos**, **Consultar Estoque** e **Registrar Venda**.

2. **Tela 2 — Cadastrar Produtos**
   - Campos obrigatórios (`*`): `Nome do Produto`, `Categoria`, `Unidade de Medida`, `Preço de Venda (R$)` e `Quantidade Inicial`.
   - Campos opcionais: `Código de Barras` (gera código interno caso vazio), `Preço de Custo (R$)`, `Estoque Mínimo`, `Data de Validade` e `Fornecedor / Observações`.
   - Validações: preço de venda `> 0`, alerta preventivo se venda `<=` custo, quantidade não negativa (decimais apenas para `kg` ou `L`), prevenção de código de barras duplicado e confirmação antes de descartar alterações ao cancelar.

3. **Tela 3 — Consultar Estoque e Alertas**
   - Banner de confirmação após inclusão ou atualização de mercadoria.
   - Indicadores resumidos por prioridade: **Críticos**, **Em Atenção** e **Disponíveis**.
   - Busca textual, filtros por estado e tabela com ações diretas (`Repor`, `Verificar`, `Editar`).
   - Independência de cor: todos os estados combinam cor, símbolo/ícone e rótulo textual explícito.

## Critérios de Aceitação (Validação Prática)

- **Usabilidade:** 100% de conclusão (3 de 3 tarefas do roteiro sem ajuda direta passo a passo).
- **Eficiência:** até 180 segundos no fluxo central (Tela 2 — Cadastro de Produto) sem erro final.
- **Satisfação:** nota mínima 4 na escala neutra de 1 (muito difícil) a 5 (muito fácil).
