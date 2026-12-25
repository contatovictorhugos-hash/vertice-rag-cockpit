import fs from 'node:fs';
import path from 'node:path';
import type {
  AssetAlert,
  BenchmarkRow,
  EtfPosition,
  FiiCategory,
  FiiPosition,
  FiiSubAllocationRow,
  FixedIncomeKind,
  FixedIncomePosition,
  HealthPillar,
  IdrRecord,
  MacroAllocationRow,
  MacroClassKey,
  MonthlyMatrixRow,
  PendingItem,
  PensionPosition,
  ProfileGuidelines,
  RagSnapshot,
  StockPosition,
  ThesisRecord,
  TransactionRecord,
  UpcomingDividend,
  WealthHistoryPoint,
} from '../types/rag.ts';
import {
  extractTables,
  findSection,
  parseBrNumber,
  splitMarkdownSections,
  stripMarkdown,
} from './markdownUtils.ts';

function readIfExists(filePath: string): string {
  if (!fs.existsSync(filePath)) return '';
  return fs.readFileSync(filePath, 'utf-8');
}

function classifyMacroKey(name: string): MacroClassKey {
  const lower = name.toLowerCase();
  if (lower.includes('renda fixa') || lower.includes('previd')) return 'rf';
  if (lower.includes('a') && lower.includes('b3')) return 'acoes';
  if (lower.includes('fii') || lower.includes('fiagro')) return 'fiis';
  return 'internacional';
}

function classifyFiiCategory(segment: string): FiiCategory {
  const lower = segment.toLowerCase();
  if (lower.includes('fiagro')) return 'fiagro';
  if (lower.includes('papel') || lower.includes('cri')) return 'papel';
  return 'tijolo';
}

function classifyFixedIncomeKind(name: string): FixedIncomeKind {
  const lower = name.toLowerCase();
  if (lower.includes('saldo dispon') || lower.includes('conta xp') || lower.includes('caixa')) {
    return 'caixa';
  }
  if (lower.includes('trend') || lower.includes('fic ') || lower.includes('fundo')) {
    return 'fundo';
  }
  return 'cdb';
}

function isTotalOrSubtotalRow(firstCell: string): boolean {
  const lower = firstCell.toLowerCase().trim();
  return (
    lower.startsWith('total') ||
    lower.startsWith('subtotal') ||
    lower === '—' ||
    lower === ''
  );
}

export function parseRagDirectory(ragDir: string): RagSnapshot {
  if (!fs.existsSync(ragDir)) {
    throw new Error(`Diretório RAG não encontrado: ${ragDir}`);
  }

  const carteiraMd = readIfExists(path.join(ragDir, 'context', 'carteira-atual.md'));
  const perfilMd = readIfExists(path.join(ragDir, 'context', 'perfil-diretrizes.md'));
  const tesesMd = readIfExists(path.join(ragDir, 'memory', 'teses-e-filtros.md'));
  const pendenciasMd = readIfExists(path.join(ragDir, 'memory', 'pendencias-e-acoes.md'));
  const learningsMd = readIfExists(path.join(ragDir, 'memory', 'aprendizados-e-reflexoes.md'));

  if (!carteiraMd) {
    throw new Error(`Arquivo principal ausente: ${path.join(ragDir, 'context', 'carteira-atual.md')}`);
  }

  const sections = splitMarkdownSections(carteiraMd);

  // Header metadata
  const refMatch = carteiraMd.match(/Data de Refer[êe]ncia:\*\*\s*([^\n(]+)/i);
  const referenceDate = refMatch ? stripMarkdown(refMatch[1]).replace(/\s*\*.*$/, '').trim() : 'Atual';
  const assetsMatch = carteiraMd.match(/Total de Ativos Reais Conciliados:\*\*\s*([^\n]+)/i);
  const assetCountSummary = assetsMatch ? stripMarkdown(assetsMatch[1]).split('—')[0].trim() : '';

  // 1.1 Resumo Executivo
  const sec11 = findSection(sections, /^1\.1\./);
  const t11 = sec11 ? extractTables(sec11.body)[0] : undefined;
  let reconciledTotal = 0;
  let projectedWithContribution = 0;
  let i10Total = 0;
  let i10Applied = 0;
  let xpCustody = 0;
  if (t11) {
    for (const row of t11.rows) {
      const label = row[0]?.text.toLowerCase() ?? '';
      if (label.includes('patrimônio conciliado') || label.includes('patrimonio conciliado')) {
        reconciledTotal = parseBrNumber(row[1]?.text) ?? 0;
      } else if (label.includes('projeção pós-aporte') || label.includes('projecao pos-aporte')) {
        projectedWithContribution = parseBrNumber(row[1]?.text) ?? 0;
      } else if (label.includes('patrimônio bruto investidor10') || label.includes('patrimonio bruto investidor10')) {
        i10Total = parseBrNumber(row[1]?.text) ?? 0;
        i10Applied = parseBrNumber(row[2]?.text) ?? 0;
      } else if (label.includes('custódia direta xp') || label.includes('custodia direta xp')) {
        xpCustody = parseBrNumber(row[1]?.text) ?? 0;
      }
    }
  }

  // 1.2 Indicadores I10
  const sec12 = findSection(sections, /^1\.2\./);
  const t12 = sec12 ? extractTables(sec12.body)[0] : undefined;
  let totalProfit = 0;
  let capitalGain = 0;
  let accumulatedDividends = 0;
  let dividends12m = 0;
  let monthlyAvg12m = 0;
  let monthlyAvg2026 = 0;
  let lastMonthDividend = 0;
  let return12m = 0;
  let returnTotalTwr = 0;
  let return2026 = 0;
  let lastMonthReturn = 0;
  let healthScore = 0;
  let healthLabel = 'Bom';
  let bestAsset = '';
  let worstAsset = '';
  if (t12) {
    for (const row of t12.rows) {
      const label = row[0]?.text.toLowerCase() ?? '';
      const val = row[1]?.text ?? '';
      if (label.includes('lucro total')) {
        totalProfit = parseBrNumber(val) ?? 0;
        const capM = val.match(/Ganho de Capital:\s*R\$\s*([\d.,]+)/i);
        const divM = val.match(/Dividendos(?:\s+Acumulados)?:\s*R\$\s*([\d.,]+)/i);
        capitalGain = capM ? (parseBrNumber(capM[1]) ?? 0) : 0;
        accumulatedDividends = divM ? (parseBrNumber(divM[1]) ?? 0) : 0;
      } else if (label.includes('proventos recebidos (12')) {
        dividends12m = parseBrNumber(val) ?? 0;
        const m12 = val.match(/M[ée]dia 12M:\s*R\$\s*([\d.,]+)/i);
        const m26 = val.match(/M[ée]dia 2026[^:]*:\s*R\$\s*([\d.,]+)/i);
        const lastM = val.match(/Nov\/26:\s*R\$\s*([\d.,]+)/i) ?? val.match(/Dez\/26:\s*R\$\s*([\d.,]+)/i);
        monthlyAvg12m = m12 ? (parseBrNumber(m12[1]) ?? 0) : dividends12m / 12;
        monthlyAvg2026 = m26 ? (parseBrNumber(m26[1]) ?? 0) : monthlyAvg12m;
        lastMonthDividend = lastM ? (parseBrNumber(lastM[1]) ?? 0) : 0;
      } else if (label.includes('rentabilidade (últimos 12') || label.includes('rentabilidade (ultimos 12')) {
        return12m = parseBrNumber(val) ?? 0;
      } else if (label.includes('rentabilidade total histórica') || label.includes('rentabilidade total historica')) {
        returnTotalTwr = parseBrNumber(val) ?? 0;
        const r26 = val.match(/Retorno 2026:\s*([+-]?[\d.,]+%)/i);
        const rLast = val.match(/(?:Novembro|Dezembro)\/26:\s*([+-]?[\d.,]+%)/i);
        return2026 = r26 ? (parseBrNumber(r26[1]) ?? 0) : 0;
        lastMonthReturn = rLast ? (parseBrNumber(rLast[1]) ?? 0) : 0;
      } else if (label.includes('saúde financeira') || label.includes('saude financeira')) {
        healthScore = parseBrNumber(val) ?? 0;
        const lblM = val.match(/\(([^)]+)\)/);
        if (lblM) healthLabel = lblM[1].trim();
      } else if (label.includes('destaques')) {
        const bM = val.match(/Melhor:\s*([^|]+)/i);
        const wM = val.match(/Pior:\s*([^|]+)/i);
        bestAsset = bM ? bM[1].trim() : '';
        worstAsset = wM ? wM[1].trim() : '';
      }
    }
  }

  // 2.1 Macro Allocation
  const sec21 = findSection(sections, /^2\.1\./);
  const t21 = sec21 ? extractTables(sec21.body)[0] : undefined;
  const macroAllocation: MacroAllocationRow[] = [];
  if (t21) {
    for (const row of t21.rows) {
      const name = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(name)) continue;
      macroAllocation.push({
        name,
        key: classifyMacroKey(name),
        value: parseBrNumber(row[1]?.text) ?? 0,
        currentPct: parseBrNumber(row[2]?.text) ?? 0,
        targetPct: parseBrNumber(row[3]?.text) ?? 0,
        driftPp: parseBrNumber(row[4]?.text) ?? 0,
        driftValue: parseBrNumber(row[5]?.text) ?? 0,
        composition: row[6]?.text ?? '',
      });
    }
  }

  // 2.2 FII Sub-Allocation
  const sec22 = findSection(sections, /^2\.2\./);
  const t22 = sec22 ? extractTables(sec22.body)[0] : undefined;
  const fiiSubAllocation: FiiSubAllocationRow[] = [];
  if (t22) {
    for (const row of t22.rows) {
      const segment = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(segment)) continue;
      const tickersText = row[6]?.text ?? '';
      fiiSubAllocation.push({
        segment,
        category: classifyFiiCategory(segment),
        count: parseBrNumber(row[1]?.text) ?? 0,
        value: parseBrNumber(row[2]?.text) ?? 0,
        currentPct: parseBrNumber(row[3]?.text) ?? 0,
        targetPct: parseBrNumber(row[4]?.text) ?? 0,
        driftPp: parseBrNumber(row[5]?.text) ?? 0,
        tickers: tickersText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
    }
  }

  // 3.1 Ações B3
  const sec31 = findSection(sections, /^3\.1\./);
  const t31 = sec31 ? extractTables(sec31.body)[0] : undefined;
  const stocks: StockPosition[] = [];
  if (t31) {
    for (const row of t31.rows) {
      const ticker = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(ticker)) continue;
      const rawQty = row[1]?.raw ?? '';
      stocks.push({
        ticker,
        url: row[0]?.url ?? null,
        qty: parseBrNumber(row[1]?.text) ?? 0,
        pmI10: parseBrNumber(row[2]?.text) ?? 0,
        pmXp: parseBrNumber(row[3]?.text) ?? 0,
        priceXp: parseBrNumber(row[4]?.text) ?? 0,
        balanceXp: parseBrNumber(row[5]?.text) ?? 0,
        priceI10: parseBrNumber(row[6]?.text) ?? 0,
        balanceI10: parseBrNumber(row[7]?.text) ?? 0,
        variationPct: parseBrNumber(row[8]?.text) ?? 0,
        totalReturnPct: parseBrNumber(row[9]?.text) ?? 0,
        dividends: parseBrNumber(row[10]?.text) ?? 0,
        pl: parseBrNumber(row[11]?.text),
        dy: parseBrNumber(row[12]?.text) ?? 0,
        yoc: parseBrNumber(row[13]?.text) ?? 0,
        graham: parseBrNumber(row[14]?.text),
        bazin: parseBrNumber(row[15]?.text),
        updatedRecently: rawQty.includes('**'),
      });
    }
  }

  // 3.2 FIIs & Fiagros
  const sec32 = findSection(sections, /^3\.2\./);
  const t32 = sec32 ? extractTables(sec32.body)[0] : undefined;
  const fiis: FiiPosition[] = [];
  if (t32) {
    for (const row of t32.rows) {
      const ticker = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(ticker)) continue;
      const segment = row[1]?.text ?? '';
      fiis.push({
        ticker,
        url: row[0]?.url ?? null,
        segment,
        category: classifyFiiCategory(segment),
        qty: parseBrNumber(row[2]?.text) ?? 0,
        pm: parseBrNumber(row[3]?.text) ?? 0,
        priceXp: parseBrNumber(row[4]?.text) ?? 0,
        balanceXp: parseBrNumber(row[5]?.text) ?? 0,
        variationPct: parseBrNumber(row[8]?.text) ?? 0,
        totalReturnPct: parseBrNumber(row[9]?.text) ?? 0,
        dividends: parseBrNumber(row[10]?.text) ?? 0,
        pvp: parseBrNumber(row[11]?.text) ?? 0,
        dy: parseBrNumber(row[12]?.text) ?? 0,
        yoc: parseBrNumber(row[13]?.text) ?? 0,
        dy5y: parseBrNumber(row[14]?.text),
      });
    }
  }

  // 3.3 Renda Fixa XP (Table A)
  const sec33a = findSection(sections, /^A\)\s*Custódia/i) ?? findSection(sections, /^3\.3\./);
  const t33a = sec33a ? extractTables(sec33a.body)[0] : undefined;
  const fixedIncome: FixedIncomePosition[] = [];
  if (t33a) {
    for (const row of t33a.rows) {
      const name = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(name)) continue;
      const rate = row[1]?.text ?? '';
      const maturityDate = row[3]?.text ?? '';
      fixedIncome.push({
        name,
        rate,
        appliedDate: row[2]?.text ?? '',
        maturityDate,
        appliedValue: parseBrNumber(row[4]?.text),
        grossValue: parseBrNumber(row[5]?.text) ?? 0,
        estimatedIr: parseBrNumber(row[6]?.text),
        netValue: parseBrNumber(row[7]?.text),
        xpPct: parseBrNumber(row[8]?.text),
        kind: classifyFixedIncomeKind(name),
        isLiquidityDaily:
          rate.toLowerCase().includes('liq. di') ||
          maturityDate.toLowerCase().includes('liq. di') ||
          maturityDate.toLowerCase().includes('d+0'),
      });
    }
  }

  // 3.4 ETFs Internacionais
  const sec34 = findSection(sections, /^3\.4\./);
  const t34 = sec34 ? extractTables(sec34.body)[0] : undefined;
  const etfs: EtfPosition[] = [];
  if (t34) {
    for (const row of t34.rows) {
      const ticker = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(ticker)) continue;
      etfs.push({
        ticker,
        url: row[0]?.url ?? null,
        qty: parseBrNumber(row[1]?.text) ?? 0,
        pmUsd: parseBrNumber(row[2]?.text) ?? 0,
        priceUsd: parseBrNumber(row[3]?.text) ?? 0,
        balanceUsd: parseBrNumber(row[4]?.text) ?? 0,
        balanceBrl: parseBrNumber(row[5]?.text) ?? 0,
        classPct: parseBrNumber(row[6]?.text) ?? 0,
        variationUsdPct: parseBrNumber(row[7]?.text) ?? 0,
        totalReturnPct: parseBrNumber(row[8]?.text) ?? 0,
        portfolioPct: parseBrNumber(row[9]?.text) ?? 0,
        idealPct: parseBrNumber(row[10]?.text) ?? 2.5,
        shouldBuy: (row[11]?.text ?? '').toLowerCase().includes('sim'),
      });
    }
  }

  // 3.5 Previdência
  const sec35 = findSection(sections, /^3\.5\./);
  const t35 = sec35 ? extractTables(sec35.body)[0] : undefined;
  const pensions: PensionPosition[] = [];
  if (t35) {
    for (const row of t35.rows) {
      const name = row[0]?.text ?? '';
      if (isTotalOrSubtotalRow(name)) continue;
      pensions.push({
        name,
        custody: row[1]?.text ?? '',
        regime: row[2]?.text ?? '',
        appliedValue: parseBrNumber(row[3]?.text),
        balance: parseBrNumber(row[4]?.text) ?? 0,
        i10Note: row[5]?.text ?? '',
        status: row[6]?.text ?? '',
      });
    }
  }

  // 4. Histórico Mensal de Evolução
  const sec4 = findSection(sections, /^4\.\s*Histórico/i);
  const t4 = sec4 ? extractTables(sec4.body)[0] : undefined;
  const wealthHistory: WealthHistoryPoint[] = [];
  if (t4) {
    for (const row of t4.rows) {
      const period = row[0]?.text ?? '';
      if (!period) continue;
      wealthHistory.push({
        period: period.replace(/\s*\(pós-sync.*\)/i, '').trim(),
        applied: parseBrNumber(row[1]?.text) ?? 0,
        gain: parseBrNumber(row[2]?.text) ?? 0,
        total: parseBrNumber(row[3]?.text) ?? 0,
        variationPct: parseBrNumber(row[4]?.text) ?? 0,
      });
    }
  }
  if (
    reconciledTotal > 0 &&
    wealthHistory.length > 0 &&
    !wealthHistory[wealthHistory.length - 1].period.startsWith('12/2026')
  ) {
    const prev = wealthHistory[wealthHistory.length - 1];
    const estimatedApplied = prev.applied + Math.max(0, reconciledTotal - prev.total);
    wealthHistory.push({
      period: '12/2026 (conc.)',
      applied: Number(estimatedApplied.toFixed(2)),
      gain: prev.gain,
      total: reconciledTotal,
      variationPct: prev.variationPct,
      isCurrentEstimate: true,
    });
  }

  // 5. Histórico de Lançamentos Recentes
  const sec5 = findSection(sections, /^5\.\s*Histórico/i);
  const t5 = sec5 ? extractTables(sec5.body)[0] : undefined;
  const transactions: TransactionRecord[] = [];
  if (t5) {
    for (const row of t5.rows) {
      if (!row[0]?.text) continue;
      transactions.push({
        date: row[0]?.text ?? '',
        asset: row[1]?.text ?? '',
        url: row[1]?.url ?? null,
        assetClass: row[2]?.text ?? '',
        order: row[3]?.text ?? '',
        qty: row[4]?.text ?? '',
        unitPrice: row[5]?.text ?? '',
        total: row[6]?.text ?? '',
        postQty: row[7]?.text ?? '',
        source: row[8]?.text ?? '',
      });
    }
  }

  // 6.1 Benchmarks
  const sec61 = findSection(sections, /^6\.1\./);
  const t61 = sec61 ? extractTables(sec61.body)[0] : undefined;
  const benchmarks: BenchmarkRow[] = [];
  if (t61) {
    for (const row of t61.rows) {
      if (!row[0]?.text) continue;
      benchmarks.push({
        horizon: row[0]?.text ?? '',
        portfolio: parseBrNumber(row[1]?.text) ?? 0,
        cdi: parseBrNumber(row[2]?.text) ?? 0,
        ibov: parseBrNumber(row[3]?.text) ?? 0,
        ipca: parseBrNumber(row[4]?.text) ?? 0,
        ivvb11: parseBrNumber(row[5]?.text) ?? 0,
        vsCdi: row[6]?.text ?? '',
        vsIpca: row[7]?.text ?? '',
      });
    }
  }

  // 6.2 Matriz de Rentabilidade Mensal
  const sec62 = findSection(sections, /^6\.2\./);
  const t62 = sec62 ? extractTables(sec62.body)[0] : undefined;
  const monthlyReturns: MonthlyMatrixRow[] = [];
  if (t62) {
    for (const row of t62.rows) {
      const year = parseBrNumber(row[0]?.text);
      if (!year) continue;
      monthlyReturns.push({
        year,
        months: Array.from({ length: 12 }, (_, idx) => parseBrNumber(row[idx + 1]?.text)),
        annualReturn: parseBrNumber(row[13]?.text),
        cumulative: parseBrNumber(row[14]?.text),
      });
    }
  }

  // 7.2 Matriz Mensal de Proventos
  const sec72 = findSection(sections, /^7\.2\./);
  const t72 = sec72 ? extractTables(sec72.body)[0] : undefined;
  const monthlyDividends: MonthlyMatrixRow[] = [];
  if (t72) {
    for (const row of t72.rows) {
      const year = parseBrNumber(row[0]?.text);
      if (!year) continue;
      monthlyDividends.push({
        year,
        months: Array.from({ length: 12 }, (_, idx) => parseBrNumber(row[idx + 1]?.text)),
        monthlyAvg: parseBrNumber(row[13]?.text),
        annualTotal: parseBrNumber(row[14]?.text),
      });
    }
  }

  // 7.3 Cronograma de Proventos Futuros
  const sec73 = findSection(sections, /^7\.3\./);
  const t73 = sec73 ? extractTables(sec73.body)[0] : undefined;
  const upcomingDividends: UpcomingDividend[] = [];
  if (t73) {
    for (const row of t73.rows) {
      const asset = row[0]?.text ?? '';
      if (!asset) continue;
      upcomingDividends.push({
        asset,
        event: row[1]?.text ?? '',
        exDate: row[2]?.text ?? '',
        payDate: row[3]?.text ?? '',
        qty: row[4]?.text ?? '',
        netI10: parseBrNumber(row[5]?.text) ?? 0,
        netXp: row[6]?.text ?? '',
      });
    }
  }

  // 8. Diagnóstico & Alertas
  const sec81 = findSection(sections, /^8\.1\./);
  const sec82 = findSection(sections, /^8\.2\./);
  const sec83 = findSection(sections, /^8\.3\./);

  const pillars: HealthPillar[] = [];
  let volatilityAnnualized = 0;
  let riskProfile = 'Moderado';
  if (sec81) {
    const volM = sec81.body.match(/Volatilidade anualizada:\*\*\s*([\d.,]+%)/i);
    if (volM) volatilityAnnualized = parseBrNumber(volM[1]) ?? 0;
    const riskM = sec81.body.match(/Perfil de Risco\s*\*\*([^*]+)\*\*/i);
    if (riskM) riskProfile = riskM[1].trim();
    const pillarRegex = /-\s*\*\*([^(]+)\((\d+)\/100\):\*\*\s*(.+)/g;
    let m: RegExpExecArray | null;
    while ((m = pillarRegex.exec(sec81.body)) !== null) {
      pillars.push({
        name: m[1].trim(),
        score: Number.parseInt(m[2], 10),
        detail: stripMarkdown(m[3]),
      });
    }
  }

  let best12m = '';
  let worst12m = '';
  if (sec82) {
    const bM = sec82.body.match(/Melhores 12M:\*\*\s*(.+)/i);
    const wM = sec82.body.match(/Piores 12M:\*\*\s*(.+)/i);
    if (bM) best12m = stripMarkdown(bM[1]);
    if (wM) worst12m = stripMarkdown(wM[1]);
  }

  const alerts: AssetAlert[] = [];
  if (sec83) {
    const alertRegex = /^\d+\.\s*\*\*([^*:]+):?\*\*:?\s*(.+)$/gm;
    let m: RegExpExecArray | null;
    let idx = 1;
    while ((m = alertRegex.exec(sec83.body)) !== null) {
      const ticker = stripMarkdown(m[1]).replace(/:$/, '').trim();
      const description = stripMarkdown(m[2]);
      const severe =
        description.toLowerCase().includes('roe abaixo') ||
        description.toLowerCase().includes('queda de -') ||
        description.toLowerCase().includes('dívida bruta');
      alerts.push({
        id: `alert-${idx++}`,
        ticker,
        description,
        severity: severe ? 'alta' : 'media',
      });
    }
  }

  // Perfil & Diretrizes
  const profile = parseProfile(perfilMd, fixedIncome);

  // Teses & Regras
  const theses = parseTheses(tesesMd);

  // Pendências
  const pendencias = parsePendencias(pendenciasMd);

  // IDRs
  const idrs = parseIdrs(path.join(ragDir, 'memory', 'decisoes'));

  // 7.1 & 7.2 Fallback for accumulated dividends / 2026 return if regex missed
  if (accumulatedDividends === 0 && monthlyDividends.length > 0) {
    accumulatedDividends = Number(
      monthlyDividends.reduce((acc, r) => acc + (r.annualTotal ?? 0), 0).toFixed(2)
    );
  }
  if (return2026 === 0 && monthlyReturns.length > 0) {
    const row2026 = monthlyReturns.find((r) => r.year === 2026);
    if (row2026?.annualReturn) {
      return2026 = row2026.annualReturn;
    }
  }

  // Upcoming dividends totals (from 7.1 or summed)
  const upcomingDividendsTotal = Number(
    upcomingDividends.reduce((acc, item) => acc + item.netI10, 0).toFixed(2)
  );

  // If fixedIncome sum differs from macro rf reserve, keep profile.rfReserveCurrent synced with live CDB+Investback+Caixa
  const liveRfLiquidity = fixedIncome.reduce((acc, item) => acc + item.grossValue, 0);
  if (liveRfLiquidity > 0) {
    profile.rfReserveCurrent = Number(liveRfLiquidity.toFixed(2));
  }

  return {
    available: true,
    source: 'live',
    ragPath: ragDir,
    referenceDate,
    loadedAt: new Date().toISOString(),
    assetCountSummary,
    summary: {
      reconciledTotal,
      projectedWithContribution,
      i10Total,
      i10Applied,
      xpCustody,
      totalProfit,
      capitalGain,
      accumulatedDividends,
      dividends12m,
      monthlyAvg12m,
      monthlyAvg2026,
      lastMonthDividend,
      return12m,
      returnTotalTwr,
      return2026,
      lastMonthReturn,
      healthScore,
      healthLabel,
      volatilityAnnualized,
      bestAsset,
      worstAsset,
      upcomingDividendsTotal,
      upcomingDividendsCount: upcomingDividends.length,
    },
    macroAllocation,
    fiiSubAllocation,
    stocks,
    fiis,
    fixedIncome,
    etfs,
    pensions,
    wealthHistory,
    transactions,
    benchmarks,
    monthlyReturns,
    monthlyDividends,
    upcomingDividends,
    health: {
      score: healthScore,
      label: healthLabel,
      volatilityAnnualized,
      riskProfile,
      pillars,
      alerts,
      best12m,
      worst12m,
    },
    profile,
    theses,
    pendencias,
    idrs,
    learningsMarkdown: learningsMd,
  };
}

function parseProfile(md: string, fixedIncome: FixedIncomePosition[]): ProfileGuidelines {
  const holderM = md.match(/Titular:\*\*\s*([^\n]+)/i);
  const ageM = md.match(/Idade:\*\*\s*(\d+)/i);
  const occM = md.match(/Profiss[ãa]o:\*\*\s*([^\n]+)/i);
  const fixAporteM = md.match(/Aporte Fixo na Carteira\*\*\s*\|\s*R\$\s*([\d.,]+)/i);
  const pensionRowM = md.match(/Previd[êe]ncia[^|]*\|\s*R\$\s*([\d.,]+)/i);
  const goalM = md.match(/meta expl[íi]cita de\s*\*\*R\$\s*([\d.,]+)/i);
  const freedM = md.match(/\+\s*R\$\s*([\d.,]+)\s*liberados/i);
  const fallbackRf = fixedIncome.reduce((acc, item) => acc + item.grossValue, 0);

  return {
    holderName: holderM ? stripMarkdown(holderM[1]) : 'Investidor',
    age: ageM ? Number.parseInt(ageM[1], 10) : null,
    occupation: occM ? stripMarkdown(occM[1]) : '',
    monthlyFixedAporte: fixAporteM ? (parseBrNumber(fixAporteM[1]) ?? 2000) : 2000,
    pensionMonthlyTotal: pensionRowM ? (parseBrNumber(pensionRowM[1]) ?? 0) : 0,
    pensionEmployeePart: 0,
    pensionCompanyPart: 0,
    freedCashflow: freedM ? (parseBrNumber(freedM[1]) ?? 0) : 0,
    imovelGoal: goalM ? (parseBrNumber(goalM[1]) ?? 100000) : 100000,
    imovelTargetYear: 2028,
    rfReserveCurrent: Number(fallbackRf.toFixed(2)),
  };
}

function parseTheses(md: string): RagSnapshot['theses'] {
  if (!md) return { buyRules: [], sellRules: [], active: [] };
  const secs = splitMarkdownSections(md);
  const buyRules: { group: string; rules: string[] }[] = [];
  for (const s of secs) {
    if (s.level === 3) {
      const rules = s.body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^\d+\.\s+/.test(l))
        .map((l) => stripMarkdown(l.replace(/^\d+\.\s+/, '')));
      if (rules.length > 0) {
        buyRules.push({ group: s.heading.replace(/:$/, ''), rules });
      }
    }
  }

  const sellSec = findSection(secs, /Regras Rígidas de Saída/i);
  const sellRules = sellSec
    ? sellSec.body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^\d+\.\s+/.test(l))
        .map((l) => stripMarkdown(l.replace(/^\d+\.\s+/, '')))
    : [];

  const activeSec = findSection(secs, /Teses Ativas/i);
  const tActive = activeSec ? extractTables(activeSec.body)[0] : undefined;
  const active: ThesisRecord[] = [];
  if (tActive) {
    for (const row of tActive.rows) {
      if (!row[0]?.text) continue;
      active.push({
        asset: row[0].text,
        assetClass: row[1]?.text ?? '',
        thesis: row[2]?.text ?? '',
        trigger: row[3]?.text ?? '',
      });
    }
  }

  return { buyRules, sellRules, active };
}

function parsePendencias(md: string): RagSnapshot['pendencias'] {
  if (!md) return { open: [], resolved: [] };
  const secs = splitMarkdownSections(md);
  const openSec = findSection(secs, /Pendências Operacionais em Aberto/i);
  const resSec = findSection(secs, /Itens Resolvidos/i);

  const mapTable = (body: string | undefined): PendingItem[] => {
    if (!body) return [];
    const table = extractTables(body)[0];
    if (!table) return [];
    return table.rows
      .filter((r) => Boolean(r[0]?.text))
      .map((r) => ({
        item: r[0]?.text ?? '',
        status: r[1]?.text ?? '',
        dateOrDue: r[2]?.text ?? '',
        detail: r[3]?.text ?? '',
        resolutionRule: r[4]?.text ?? '',
      }));
  };

  return {
    open: mapTable(openSec?.body),
    resolved: mapTable(resSec?.body),
  };
}

function parseIdrs(dirPath: string): IdrRecord[] {
  if (!fs.existsSync(dirPath)) return [];
  const files = fs
    .readdirSync(dirPath)
    .filter((f) => f.endsWith('.md') && !f.toLowerCase().includes('template'))
    .sort()
    .reverse();

  return files.map((filename) => {
    const rawMarkdown = fs.readFileSync(path.join(dirPath, filename), 'utf-8');
    const titleM = rawMarkdown.match(/^#\s+(.+)$/m);
    const idM = rawMarkdown.match(/\*\*(IDR-[A-Z0-9-]+)\*\*/i);
    const dateM = rawMarkdown.match(/Data da Decisão:\*\*\s*(\d{4}-\d{2}-\d{2})/i) ?? filename.match(/^(\d{4}-\d{2}-\d{2})/);
    const typeM = rawMarkdown.match(/Tipo:\*\*\s*([^\n]+)/i);
    const excerptM = rawMarkdown.match(/Principal Objetivo:\*\*\s*([^\n]+)/i) ?? rawMarkdown.match(/-\s+\*\*([^*]+):\*\*\s*([^\n]+)/);

    const rawTitle = titleM ? stripMarkdown(titleM[1]).replace(/^[^\wÀ-ÿ]+/, '').trim() : filename;
    const excerpt = excerptM
      ? stripMarkdown(excerptM[excerptM.length - 1]).slice(0, 180)
      : '';

    return {
      filename,
      id: idM ? idM[1] : filename.replace(/\.md$/, ''),
      date: dateM ? dateM[1] : '2026-01-01',
      title: rawTitle,
      types: typeM ? stripMarkdown(typeM[1]) : 'Registro',
      excerpt,
      rawMarkdown,
    };
  });
}
