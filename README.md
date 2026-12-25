# Vértice — Cockpit Local do RAG Patrimonial

Interface local-first, rápida e **estritamente somente-leitura** para visualizar, simular e planejar decisões sobre uma base de conhecimento patrimonial em Markdown.

> **Sem dados pessoais no repositório:** o código-fonte não armazena saldos, nomes ou carteiras reais. Ao clonar e rodar sem uma pasta RAG local, o aplicativo abre automaticamente no **Modo Demonstração** com dados inteiramente fictícios.

## O que o Vértice faz

1. **Visão Geral** — Patrimônio conciliado, desvio contra a meta macro (`50/20/20/10`) e sub-alocação de FIIs (`60/30/10`), evolução patrimonial, mapa de calor mensal, comparativo contra CDI/IBOV/IPCA e alertas acionáveis (CDBs vencidos e pendências).
2. **Carteira & Valuation** — Tabelas pesquisáveis para **Ações B3**, **FIIs & Fiagros**, **Renda Fixa & CDBs** (com escada visual de vencimentos), **ETFs EUA** e **Previdência**, além de painel **Raio-X do Ativo** com tese, gatilhos, múltiplos e lançamentos recentes.
3. **Simulador de Aporte Inteligente** — Três estratégias (`Equilíbrio 50/20/20/10`, `Foco Imóvel 2028` e `Renda Passiva`), exclusões táticas por ticker, opção de concentrar dólar em 1 ETF EUA (diluindo o peso da taxa fixa em aportes menores), quantidades inteiras na B3 e **gerador de rascunho de IDR (`.md`)** com copiar/baixar.
4. **Proventos & Bola de Neve** — Crescimento anual, cronograma de proventos provisionados, matriz mensal histórica e simulador de renda passiva mensal.
5. **Meta Imóvel** — Projeção em 3 cenários (Conservador, Base e Otimista) com comparativo tributário líquido entre CDB 100% CDI (com IR) e LCI/LCA isenta.
6. **Diário & Teses** — Leitor completo de `memory/decisoes/*.md`, regras de entrada/saída (`teses-e-filtros.md`), alertas ativos e pendências operacionais (`pendencias-e-acoes.md`).

## Estrutura esperada da pasta RAG (opcional)

Por padrão o servidor local lê `~/Documents/rag-investimentos` (configurável via variável `RAG_DIR`) com a estrutura:

```text
rag-investimentos/
├── context/
│   ├── carteira-atual.md
│   └── perfil-diretrizes.md
└── memory/
    ├── teses-e-filtros.md
    ├── pendencias-e-acoes.md
    ├── aprendizados-e-reflexoes.md
    └── decisoes/
        └── YYYY-MM-DD-decisao.md
```

## Privacidade & Segurança

- **Zero escrita no RAG:** o servidor local apenas lê os arquivos `.md` de `RAG_DIR`.
- **100% local (`127.0.0.1`):** nenhum dado sai da sua máquina.
- **Modo Privacidade (atalho `P`):** mascara todos os valores monetários mantendo percentuais, índices e gráficos legíveis.
- **Modo Demonstração:** dados fictícios para testar ou apresentar o cockpit sem expor números reais.

## Como executar

```bash
# Instalar dependências
npm install

# Modo desenvolvimento (Vite + API /api/rag integrada)
npm run dev

# Build de produção e servidor local (porta 4173)
npm run build && npm run start

# Apontar para outra pasta RAG
RAG_DIR=/caminho/para/seu-rag npm run dev

# Rodar testes e verificação de tipos
npm run typecheck && npm test
```
