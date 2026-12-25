import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { extractTables, parseBrNumber, stripMarkdown } from '../src/server/markdownUtils.ts';
import { parseRagDirectory } from '../src/server/ragParser.ts';

describe('markdownUtils', () => {
  it('parses Brazilian currency, percentages, USD and dashes accurately', () => {
    expect(parseBrNumber('R$ 12.345,67')).toBeCloseTo(12345.67, 2);
    expect(parseBrNumber('-5,40%')).toBeCloseTo(-5.4, 2);
    expect(parseBrNumber('US$ 1.250,00')).toBeCloseTo(1250, 2);
    expect(parseBrNumber('1,03802000')).toBeCloseTo(1.03802, 5);
    expect(parseBrNumber('0,67')).toBeCloseTo(0.67, 2);
    expect(parseBrNumber('—')).toBeNull();
    expect(parseBrNumber('')).toBeNull();
  });

  it('strips inline markdown, latex math and parses tables cleanly', () => {
    expect(stripMarkdown('**[ALFA4](https://example.com)**<br>*extra*')).toBe('ALFA4 extra');
    expect(stripMarkdown('($\\text{DPA}_{12M} / 0{,}06$)')).toBe('(DPA12M / 0,06)');
    expect(stripMarkdown('$\\sqrt{22{,}5 \\times \\text{LPA} \\times \\text{VPA}}$')).toBe(
      '√(22,5 × LPA × VPA)'
    );

    const md = [
      '| Ticker | Preço |',
      '| :--- | :---: |',
      '| **[BETA3](https://example.com/beta3)** | R$ 24,50 |',
    ].join('\n');
    const tables = extractTables(md);
    expect(tables).toHaveLength(1);
    expect(tables[0].rows[0][0].text).toBe('BETA3');
    expect(tables[0].rows[0][0].url).toBe('https://example.com/beta3');
    expect(parseBrNumber(tables[0].rows[0][1].text)).toBeCloseTo(24.5, 2);
  });
});

describe('parseRagDirectory (fixture sintética)', () => {
  let tmpDir = '';

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vertice-rag-fixture-'));
    fs.mkdirSync(path.join(tmpDir, 'context'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'memory', 'decisoes'), { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'context', 'carteira-atual.md'),
      `# Base de Conhecimento (RAG) - Snapshot Consolidado

- **Data de Referência:** 15 de junho de 2026
- **Total de Ativos Reais Conciliados:** 6 ativos sintéticos

## 1.1. Resumo Executivo Consolidado

| Visão / Fonte | Patrimônio Total | Valor Aplicado / Base | Observação |
| :--- | :---: | :---: | :--- |
| **Patrimônio Conciliado Real** | **R$ 50.000,00** | — | Base sintética |
| **Projeção Pós-Aporte** | **R$ 50.400,00** | — | Projeção |
| **Patrimônio Bruto Investidor10** | **R$ 49.900,00** | **R$ 46.000,00** | Portal |
| **Custódia Direta XP** | **R$ 45.000,00** | — | Corretora |

## 1.2. Indicadores do Investidor10

| Indicador | Valor |
| :--- | :--- |
| **Lucro Total Estimado** | R$ 4.500,00 (Ganho de Capital: R$ 3.900,00 e Dividendos: R$ 600,00) |
| **Proventos Recebidos (12 Meses)** | R$ 1.200,00 (Média 12M: R$ 100,00/mês, Média 2026: R$ 105,00/mês) |
| **Rentabilidade (Últimos 12 Meses)** | **12,50%** |
| **Rentabilidade Total Histórica (TWR)** | **32,40%** — **Retorno 2026: +6,80%** |
| **Saúde Financeira** | **82/100 (Ótimo)** |

## 2.1. Alocação Real Conciliada vs. Meta Target

| Classe | Valor (R$) | % Atual | % Meta | Desvio (p.p.) | Desvio (R$) | Composição |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Renda Fixa & Previdência** | **R$ 26.000,00** | **52,00%** | **50,00%** | **+2,00 p.p.** | +R$ 1.000,00 | CDBs |
| **Ações B3** | **R$ 9.500,00** | **19,00%** | **20,00%** | **-1,00 p.p.** | -R$ 500,00 | Ações |
| **FIIs & Fiagros** | **R$ 9.500,00** | **19,00%** | **20,00%** | **-1,00 p.p.** | -R$ 500,00 | FIIs |
| **Internacional (EUA)** | **R$ 5.000,00** | **10,00%** | **10,00%** | **0,00 p.p.** | R$ 0,00 | ETFs |

## 2.2. Sub-Alocação Interna de FIIs & Fiagros

| Segmento | Qtd. | Valor (R$) | % Atual | % Meta | Desvio (p.p.) | Ativos |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **FIIs de Tijolo** | 1 | R$ 6.000,00 | **63,16%** | **60,00%** | +3,16 p.p. | TIJL11 |
| **FIIs de Papel (CRIs)** | 1 | R$ 3.500,00 | **36,84%** | **30,00%** | +6,84 p.p. | PAPL11 |

## 3.1. Ações B3

| Ticker | Quant. | PM (I10) | PM (XP) | Preço (XP) | Saldo (XP) | Preço (I10) | Saldo (I10) | Variação | Rentab. | Proventos | P/L | DY | YoC | Graham | Bazin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **[ALFA4](https://example.com/alfa4)** | **100** | R$ 20,00 | R$ 20,00 | R$ 22,00 | R$ 2.200,00 | R$ 22,00 | R$ 2.200,00 | +10,00% | +15,00% | R$ 150,00 | 7,50 | 8,50% | 9,20% | R$ 30,00 | R$ 28,00 |

## 3.2. Fundos Imobiliários & Fiagros

| Ticker | Segmento | Quant. | PM | Preço (XP) | Saldo (XP) | Preço (I10) | Saldo (I10) | Variação | Rentab. | Proventos | P/VP | DY | YoC | DY 5A |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **[TIJL11](https://example.com/tijl11)** | Tijolo | 50 | R$ 100,00 | R$ 98,00 | R$ 4.900,00 | R$ 98,00 | R$ 4.900,00 | -2,00% | +8,00% | R$ 320,00 | 0,88 | 9,60% | 9,40% | 9,00% |

## A) Custódia Detalhada na XP

| Ativo | Rentabilidade | Data Aplic. | Data Venc. | Valor Aplicado | Saldo Bruto | IR | Saldo Líquido | % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| CDB MODELO JUN/2027 | 100,00% CDI | 01/06/2025 | 01/06/2027 | R$ 10.000,00 | **R$ 11.400,00** | R$ 210,00 | R$ 11.190,00 | 100% |

## 3.4. ETFs Internacionais

| Ativo | Qtd. | PM (USD) | Preço (USD) | Saldo (USD) | Saldo (R$) | % Classe | Var. USD | Rentab. | % Cart. | % Ideal | Comprar? |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **[GLOB](https://example.com/glob)** | 10 | US$ 90,00 | US$ 95,00 | US$ 950,00 | R$ 5.000,00 | 100,00% | +5,56% | +9,00% | 10,00% | 10,00% | Sim |

## 3.5. Previdência Privada

| Plano | Custódia | Regime | Aplicado | Saldo | I10 | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Plano Modelo RF** | Seguradora | VGBL | R$ 4.000,00 | **R$ 4.500,00** | R$ 4.500,00 | Ativo |

## 4. Histórico Mensal de Evolução

| Mês/Ano | Aplicado | Ganho | Total | Var. |
| :--- | :---: | :---: | :---: | :---: |
| **05/2026** | R$ 44.000,00 | R$ 3.500,00 | R$ 47.500,00 | +7,95% |

## 5. Histórico de Lançamentos Recentes

| Data | Ativo | Classe | Ordem | Qtd. | Preço Unit. | Total | Pós | Fonte |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 10/06/2026 | ALFA4 | Ações | Compra | 10 | R$ 22,00 | R$ 220,00 | 100 | B3 |

## 6.1. Resumo de Performance

| Horizonte | Carteira | CDI | IBOV | IPCA | IVVB11 | vs CDI | vs IPCA |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Total | 32,40% | 30,00% | 28,00% | 12,00% | 40,00% | +8% | +170% |

## 6.2. Matriz Mensal de Rentabilidade

| Ano | Jan | Fev | Mar | Abr | Mai | Jun | Jul | Ago | Set | Out | Nov | Dez | Anual | Acum. |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 2026 | +1,2% | +0,9% | -0,4% | +1,5% | +0,8% | — | — | — | — | — | — | — | +4,0% | +32,4% |

## 7.2. Matriz Mensal de Proventos

| Ano | Jan | Fev | Mar | Abr | Mai | Jun | Jul | Ago | Set | Out | Nov | Dez | Média | Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 2026 | 90,00 | 95,00 | 100,00 | 105,00 | 110,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | 0,00 | R$ 100,00 | R$ 500,00 |

## 7.3. Proventos Futuros

| Ativo | Evento | Data Com | Pagamento | Qtd. | Líq. I10 | Líq. XP |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| ALFA4 | JSCP | 01/06/2026 | 25/06/2026 | 100 | R$ 45,00 | R$ 45,00 |

## 8.1. Painel de Saúde Financeira

- **Saúde Financeira Geral:** **82/100 (Ótimo)** — Perfil de Risco **Moderado** | Volatilidade anualizada: **6,50%**.
  - **Diversificação (85/100):** 4 classes.

## 8.3. Alertas por Ativo

1. **ALFA4:** Margem abaixo de 10%.
`
    );

    fs.writeFileSync(
      path.join(tmpDir, 'context', 'perfil-diretrizes.md'),
      `# Perfil\n- **Titular:** Investidor Modelo\n- **Idade:** 30\n- **Profissão:** Engenharia\n| **Aporte Fixo na Carteira** | R$ 2.000,00 |\nmeta explícita de **R$ 100.000,00**\n`
    );

    fs.writeFileSync(
      path.join(tmpDir, 'memory', 'teses-e-filtros.md'),
      `### Ações B3:\n1. Preço < Bazin ($\\text{DPA}_{12M} / 0{,}06$)\n## Regras Rígidas de Saída\n1. FII de papel com P/VP > 1,10\n## Teses Ativas\n| Ativo | Classe | Tese | Gatilho |\n| :--- | :--- | :--- | :--- |\n| ALFA4 | Ações | Dividendos | Alavancagem |\n`
    );

    fs.writeFileSync(
      path.join(tmpDir, 'memory', 'pendencias-e-acoes.md'),
      `## 1. Itens Resolvidos\n| Item | Status | Data | Detalhe | Regra |\n| :--- | :---: | :---: | :--- | :--- |\n| Tarefa Antiga | RESOLVIDO | 2026-05-01 | Feito | N/A |\n## 2. Pendências Operacionais em Aberto\n| Item | Status | Prazo | Detalhe | Regra |\n| :--- | :---: | :---: | :--- | :--- |\n| Revisar CDB | EM ABERTO | 2026-07-01 | Comparar taxas | Fechar após aplicação |\n`
    );

    fs.writeFileSync(
      path.join(tmpDir, 'memory', 'decisoes', '2026-06-15-aporte-modelo.md'),
      `# 📝 IDR-2026-06-15: Aporte Modelo\n\n> **IDR-2026-06-15-MODELO**\n> - **Data da Decisão:** 2026-06-15\n> - **Tipo:** Aporte Mensal\n`
    );
  });

  afterAll(() => {
    if (tmpDir) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('parses a synthetic RAG directory without accessing personal files', () => {
    const snap = parseRagDirectory(tmpDir);
    expect(snap.source).toBe('live');
    expect(snap.summary.reconciledTotal).toBeCloseTo(50000, 2);
    expect(snap.summary.projectedWithContribution).toBeCloseTo(50400, 2);
    expect(snap.summary.accumulatedDividends).toBeCloseTo(600, 2);
    expect(snap.macroAllocation).toHaveLength(4);
    expect(snap.fiiSubAllocation).toHaveLength(2);
    expect(snap.stocks).toHaveLength(1);
    expect(snap.fiis).toHaveLength(1);
    expect(snap.fixedIncome).toHaveLength(1);
    expect(snap.etfs).toHaveLength(1);
    expect(snap.pensions).toHaveLength(1);
    expect(snap.upcomingDividends).toHaveLength(1);
    expect(snap.health.alerts).toHaveLength(1);
    expect(snap.idrs).toHaveLength(1);
    expect(snap.pendencias.open).toHaveLength(1);
    expect(snap.profile.imovelGoal).toBe(100000);
    expect(snap.theses.buyRules[0].rules[0]).toBe('Preço < Bazin (DPA12M / 0,06)');
  });
});
