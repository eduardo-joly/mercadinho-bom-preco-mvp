# Mercadinho Bom Preço — Sistema de Gerenciamento Comercial (MVP)

MVP desenvolvido para apoiar pequenos comércios varejistas na organização do catálogo de mercadorias, padronização de preços, controle inicial de estoque e visualização rápida de alertas de reposição e validade.

## Funcionalidades Principais

- **Tela 1 — Acesso ao Sistema e Menu Principal:** autenticação do operador e direcionamento seguro para as rotinas do sistema.
- **Tela 2 — Cadastrar Produtos:** formulário guiado para inclusão de mercadorias com campos obrigatórios (`*`), código de barras (com geração automática opcional), categorias, unidades de medida, preços, estoque inicial/mínimo, validade e proteção contra valores inválidos ou duplicados.
- **Tela 3 — Consultar Estoque e Alertas:** confirmação imediata após o cadastro, cartões de resumo por prioridade (*Críticos*, *Em Atenção* e *Disponíveis*), busca por nome ou código, filtros rápidos e ações diretas (*Repor*, *Verificar* e *Editar*).
- **Acessibilidade Integrada:** barra persistente com suporte a navegação por teclado (`Tab` / `Enter` / `Esc`), ampliação de texto, modo de alto contraste e indicadores de estado independentes de cor (cor + ícone + texto).

## Impacto Social e ODS

O projeto está alinhado ao **ODS 8 (Trabalho Decente e Crescimento Econômico)**, contribuindo no contexto do pequeno comércio local para reduzir erros operacionais, agilizar o atendimento e tornar a ferramenta digital acessível a operadores com diferentes níveis de familiaridade tecnológica.

## Estrutura do Repositório

```text
mercadinho-bom-preco-mvp/
├── README.md                    # Visão geral e instruções de execução
├── .gitignore                   # Exclusões de arquivos temporários
├── docs/
│   └── especificacao-mvp.md     # Resumo funcional das Telas 1, 2 e 3 e validação
├── src/
│   ├── index.html               # Estrutura das telas do protótipo funcional
│   ├── styles.css               # Identidade visual, responsividade e alto contraste
│   ├── domain.js                # Regras puras de validação, margem e alertas
│   └── app.js                   # Fluxo de telas, eventos, modais e acessibilidade
└── tests/
    └── validacao-mvp.test.js    # Testes unitários das regras de negócio e alertas
```

## Como Executar Localmente

1. Baixe ou clone este repositório.
2. Abra o arquivo `src/index.html` diretamente em qualquer navegador moderno (Chrome, Edge, Firefox).
3. Utilize as credenciais fictícias de demonstração exibidas na Tela 1:
   - **Usuário:** `operador.teste`
   - **Senha:** `Teste@123`
4. Na Tela 3, você pode pressionar `/` no teclado para focar diretamente no campo de busca.

## Testes Automatizados

Com o Node.js instalado, execute na raiz do projeto:

```bash
node --test tests/validacao-mvp.test.js
```

> **Aviso de Privacidade:** Todos os produtos, códigos, fornecedores e credenciais presentes neste repositório são exclusivamente fictícios para fins acadêmicos e de validação de protótipo.
