import type {
  AssetAlert,
  FiiCategory,
  FiiPosition,
  FixedIncomePosition,
  MacroClassKey,
  RagSnapshot,
  StockPosition,
} from '../types/rag.ts';

export type ValuationBadgeTone = 'emerald' | 'amber' | 'crimson' | 'neutral';

export interface StockValuationResult {
  currentPrice: number;
  bazinMarginPct: number | null;
  grahamMarginPct: number | null;
  passesBazin: boolean;
  passesGraham: boolean;
  activeAlerts: AssetAlert[];
  opportunityScore: number;
  badgeLabel: string;
  badgeTone: ValuationBadgeTone;
}

export interface FiiValuationResult {
  badgeLabel: string;
  badgeTone: ValuationBadgeTone;
  isSellRuleTriggered: boolean;
  opportunityScore: number;
  note: string;
}

export type CdbBucket = 'vencido' | 'imediato' | 'curto' | 'medio' | 'longo' | 'liquidez';

export interface CdbMaturityItem {
  position: FixedIncomePosition;
  daysToMaturity: number | null;
  monthKey: string;
  monthLabel: string;
  bucket: CdbBucket;
  statusLabel: string;
  tone: ValuationBadgeTone;
}

export interface CdbLadderBucket {
  monthKey: string;
  monthLabel: string;
  grossValue: number;
  netValue: number;
  count: number;
  hasMatured: boolean;
  items: string[];
}

export type AporteStrategy = 'equilibrio' | 'imovel2028' | 'renda_passiva';

export interface SmartAporteOptions {
  amountBrl: number;
  strategy: AporteStrategy;
  imovelRfPct: number;
  excludedTickers: string[];
  concentrateSingleEtf: boolean;
  usdBrlRate: number;
  maxStocksCount: number;
  maxFiisCount: number;
}

export interface SuggestedOrder {
  assetClass: MacroClassKey;
  assetClassLabel: string;
  ticker: string;
  description: string;
  qty: number;
  unitLabel: string;
  unitPriceBrl: number;
  totalBrl: number;
  usdAmount?: number;
  estimatedFeeUsd?: number;
  feePct?: number;
  rationale: string;
}

export interface AllocationShiftRow {
  key: MacroClassKey;
  name: string;
  targetPct: number;
  beforeValue: number;
  beforePct: number;
  aporteValue: number;
  afterValue: number;
  afterPct: number;
  afterDriftPp: number;
}

export interface SmartAporteResult {
  classAllocations: AllocationShiftRow[];
  orders: SuggestedOrder[];
  totalAllocated: number;
  leftoverBrl: number;
  rationalePoints: string[];
}

export interface Imovel2028Params {
  currentReserve: number;
  goalAmount: number;
  monthsRemaining: number;
  monthlyAporte: number;
  annualBoost: number;
  cdiAnnualPct: number;
  lciPctCdi: number;
  cdbPctCdi: number;
  lciMixPct: number;
}

export interface ImovelTrajectoryPoint {
  monthIndex: number;
  label: string;
  base: number;
  conservative: number;
  optimistic: number;
  cdbOnly: number;
  goal: number;
}

export interface Imovel2028Result {
  series: ImovelTrajectoryPoint[];
  projectedFinalBase: number;
  projectedFinalCdbOnly: number;
  projectedFinalConservative: number;
  projectedFinalOptimistic: number;
  estimatedTaxSavings: number;
  goalReachedMonth: number | null;
  goalReachedLabel: string | null;
  requiredMonthlyForGoal: number;
  progressPct: number;
}

export interface DividendSnowballParams {
  currentRvCapital: number;
  currentMonthlyDividend: number;
  monthlyAporteRv: number;
  annualYieldPct: number;
  dividendGrowthPct: number;
  reinvestDividends: boolean;
  horizonMonths: number;
}

export interface SnowballPoint {
  month: number;
  label: string;
  capital: number;
  monthlyIncome: number;
  cumulativeDividends: number;
}

export interface SnowballMilestone {
  targetMonthly: number;
  reachedMonth: number | null;
  reachedLabel: string | null;
}

export interface DividendSnowballResult {
  series: SnowballPoint[];
  finalCapital: number;
  finalMonthlyIncome: number;
  milestones: SnowballMilestone[];
}

export function evaluateStockValuation(
  stock: StockPosition,
  alerts: AssetAlert[]
): StockValuationResult {
  const currentPrice = stock.priceXp > 0 ? stock.priceXp : stock.priceI10;
  const activeAlerts = alerts.filter(
    (a) => a.ticker.toUpperCase() === stock.ticker.toUpperCase()
  );

  const bazinMarginPct =
    stock.bazin && currentPrice > 0
      ? ((stock.bazin - currentPrice) / currentPrice) * 100
      : null;
  const grahamMarginPct =
    stock.graham && currentPrice > 0
      ? ((stock.graham - currentPrice) / currentPrice) * 100
      : null;

  const passesBazin = Boolean(bazinMarginPct !== null && bazinMarginPct > 0 && stock.dy >= 6);
  const passesGraham = Boolean(grahamMarginPct !== null && grahamMarginPct > 0);

  let score = 40;
  if (passesBazin) score += 25 + Math.min(12, (bazinMarginPct ?? 0) * 0.25);
  if (passesGraham) score += 18 + Math.min(8, (grahamMarginPct ?? 0) * 0.15);
  if (stock.dy >= 8) score += 8;
  else if (stock.dy >= 6) score += 4;
  if (stock.variationPct < 0 && !activeAlerts.some((a) => a.severity === 'alta')) {
    score += 5; // abaixo do PM sem alerta grave
  }
  for (const al of activeAlerts) {
    score -= al.severity === 'alta' ? 28 : 8;
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  let badgeLabel = 'Neutro';
  let badgeTone: ValuationBadgeTone = 'neutral';

  if (activeAlerts.some((a) => a.severity === 'alta')) {
    badgeLabel = 'Alerta Ativo';
    badgeTone = 'crimson';
  } else if (passesBazin && passesGraham) {
    badgeLabel = 'Dupla Margem';
    badgeTone = 'emerald';
  } else if (passesBazin) {
    badgeLabel = 'Abaixo do Bazin';
    badgeTone = 'emerald';
  } else if (passesGraham) {
    badgeLabel = 'Abaixo do Graham';
    badgeTone = 'amber';
  } else if (activeAlerts.length > 0) {
    badgeLabel = 'Atenção';
    badgeTone = 'amber';
  }

  return {
    currentPrice,
    bazinMarginPct,
    grahamMarginPct,
    passesBazin,
    passesGraham,
    activeAlerts,
    opportunityScore: score,
    badgeLabel,
    badgeTone,
  };
}

export function evaluateFiiValuation(fii: FiiPosition): FiiValuationResult {
  const isPapel = fii.category === 'papel';
  const isFiagro = fii.category === 'fiagro';

  if (isPapel && fii.pvp > 1.1) {
    return {
      badgeLabel: 'Alerta de Venda',
      badgeTone: 'crimson',
      isSellRuleTriggered: true,
      opportunityScore: 5,
      note: 'FII de papel negociando com ágio acima de 1,10 (Regra de Saída).',
    };
  }

  if (isPapel) {
    const score = Math.round(
      Math.max(10, Math.min(100, 65 + (1 - fii.pvp) * 120 + Math.min(18, fii.dy * 0.9)))
    );
    if (fii.pvp >= 0.95 && fii.pvp <= 1.02) {
      return {
        badgeLabel: 'Faixa Alvo',
        badgeTone: 'emerald',
        isSellRuleTriggered: false,
        opportunityScore: score,
        note: 'P/VP dentro da faixa ideal (0,95 a 1,02) para Papel.',
      };
    }
    if (fii.pvp < 0.95) {
      return {
        badgeLabel: 'Desconto Forte',
        badgeTone: 'emerald',
        isSellRuleTriggered: false,
        opportunityScore: score,
        note: 'Desconto patrimonial relevante — auditar risco de crédito dos CRIs.',
      };
    }
    return {
      badgeLabel: 'Ágio Moderado',
      badgeTone: 'amber',
      isSellRuleTriggered: false,
      opportunityScore: Math.max(20, score - 25),
      note: 'Acima de 1,02; abaixo do teto de venda (1,10).',
    };
  }

  if (isFiagro) {
    const score = Math.round(
      Math.max(15, Math.min(95, 55 + (1 - fii.pvp) * 100 + Math.min(15, fii.dy * 0.8)))
    );
    return {
      badgeLabel: fii.pvp < 0.95 ? 'Desconto Agro' : 'Monitorar',
      badgeTone: fii.pvp < 0.95 ? 'amber' : 'neutral',
      isSellRuleTriggered: false,
      opportunityScore: score,
      note: 'Teto estrutural de 10% da fatia de FIIs.',
    };
  }

  // Tijolo
  const score = Math.round(
    Math.max(15, Math.min(100, 60 + (1 - fii.pvp) * 110 + Math.min(15, fii.dy * 1.1)))
  );
  if (fii.pvp >= 0.8 && fii.pvp <= 0.98) {
    return {
      badgeLabel: 'Faixa Alvo',
      badgeTone: 'emerald',
      isSellRuleTriggered: false,
      opportunityScore: score,
      note: 'P/VP na janela ideal de compra (0,80 a 0,98) para Tijolo.',
    };
  }
  if (fii.pvp < 0.8) {
    return {
      badgeLabel: 'Desconto Forte',
      badgeTone: 'emerald',
      isSellRuleTriggered: false,
      opportunityScore: score,
      note: 'Forte desconto frente ao VP; verificar vacância e qualidade dos imóveis.',
    };
  }
  return {
    badgeLabel: 'Próximo do VP',
    badgeTone: 'neutral',
    isSellRuleTriggered: false,
    opportunityScore: Math.max(25, score - 15),
    note: 'Acima de 0,98; menor margem de segurança patrimonial.',
  };
}

const MONTH_MAP_PT: Record<string, number> = {
  jan: 0,
  fev: 1,
  mar: 2,
  abr: 3,
  mai: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  set: 8,
  out: 9,
  nov: 10,
  dez: 11,
};

const MONTH_LABEL_PT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

function parseMaturityDate(maturityText: string): Date | null {
  const full = maturityText.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (full) {
    return new Date(
      Number.parseInt(full[3], 10),
      Number.parseInt(full[2], 10) - 1,
      Number.parseInt(full[1], 10)
    );
  }
  const monYear = maturityText.match(/([a-zA-Z]{3})\/(\d{4})/);
  if (monYear) {
    const mIdx = MONTH_MAP_PT[monYear[1].toLowerCase()];
    if (mIdx !== undefined) {
      return new Date(Number.parseInt(monYear[2], 10), mIdx, 28);
    }
  }
  return null;
}

export function computeCdbMaturityLadder(
  fixedIncome: FixedIncomePosition[],
  referenceIsoDate = '2026-12-25'
): { items: CdbMaturityItem[]; buckets: CdbLadderBucket[]; maturedGross: number; imminent60Gross: number } {
  const refDate = new Date(`${referenceIsoDate}T00:00:00`);
  const items: CdbMaturityItem[] = fixedIncome.map((position) => {
    const isDaily = position.kind !== 'cdb' || position.isLiquidityDaily;
    const parsedDate = parseMaturityDate(position.maturityDate);

    if (position.kind !== 'cdb' || (!parsedDate && isDaily)) {
      return {
        position,
        daysToMaturity: null,
        monthKey: '9999-99',
        monthLabel: 'D+0 / Liq.',
        bucket: 'liquidez',
        statusLabel: 'Liquidez D+0',
        tone: 'neutral',
      };
    }

    if (!parsedDate) {
      return {
        position,
        daysToMaturity: null,
        monthKey: '9999-98',
        monthLabel: 'Sem data',
        bucket: 'longo',
        statusLabel: 'Longo Prazo',
        tone: 'neutral',
      };
    }

    const diffMs = parsedDate.getTime() - refDate.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const y = parsedDate.getFullYear();
    const m = parsedDate.getMonth();
    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    const monthLabel = `${MONTH_LABEL_PT[m]}/${String(y).slice(2)}`;

    let bucket: CdbBucket = 'longo';
    let statusLabel = `${Math.round(days / 30)} meses`;
    let tone: ValuationBadgeTone = 'neutral';

    if (days <= 0) {
      bucket = 'vencido';
      statusLabel = 'Vencido / Reaplicar';
      tone = 'crimson';
    } else if (days <= 60) {
      bucket = 'imediato';
      statusLabel = `Vence em ${days}d`;
      tone = 'amber';
    } else if (days <= 180) {
      bucket = 'curto';
      statusLabel = `${days} dias`;
      tone = 'amber';
    } else if (days <= 365) {
      bucket = 'medio';
      statusLabel = `${Math.round(days / 30)} meses`;
      tone = 'emerald';
    } else if (position.isLiquidityDaily) {
      bucket = 'longo';
      statusLabel = 'Liq. Diária';
      tone = 'emerald';
    }

    return {
      position,
      daysToMaturity: days,
      monthKey,
      monthLabel,
      bucket,
      statusLabel,
      tone,
    };
  });

  const bucketMap = new Map<string, CdbLadderBucket>();
  let maturedGross = 0;
  let imminent60Gross = 0;

  for (const item of items) {
    if (item.bucket === 'vencido') maturedGross += item.position.grossValue;
    if (item.bucket === 'imediato') imminent60Gross += item.position.grossValue;

    if (item.position.kind !== 'cdb') continue;
    const existing = bucketMap.get(item.monthKey);
    const net = item.position.netValue ?? item.position.grossValue;
    if (existing) {
      existing.grossValue += item.position.grossValue;
      existing.netValue += net;
      existing.count += 1;
      existing.hasMatured = existing.hasMatured || item.bucket === 'vencido';
      existing.items.push(item.position.name);
    } else {
      bucketMap.set(item.monthKey, {
        monthKey: item.monthKey,
        monthLabel: item.monthLabel,
        grossValue: item.position.grossValue,
        netValue: net,
        count: 1,
        hasMatured: item.bucket === 'vencido',
        items: [item.position.name],
      });
    }
  }

  const buckets = Array.from(bucketMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  return {
    items: items.sort((a, b) => (a.daysToMaturity ?? 99999) - (b.daysToMaturity ?? 99999)),
    buckets,
    maturedGross: Number(maturedGross.toFixed(2)),
    imminent60Gross: Number(imminent60Gross.toFixed(2)),
  };
}

export function simulateSmartAporte(
  snapshot: RagSnapshot,
  options: SmartAporteOptions
): SmartAporteResult {
  const budget = Math.max(0, options.amountBrl);
  const excluded = new Set(options.excludedTickers.map((t) => t.toUpperCase()));
  const totalBefore = snapshot.macroAllocation.reduce((acc, m) => acc + m.value, 0);
  const totalAfter = totalBefore + budget;

  const macroMap = new Map(snapshot.macroAllocation.map((m) => [m.key, m]));
  const rf = macroMap.get('rf');
  const acoes = macroMap.get('acoes');
  const fiis = macroMap.get('fiis');
  const intl = macroMap.get('internacional');

  const classBudget: Record<MacroClassKey, number> = {
    rf: 0,
    acoes: 0,
    fiis: 0,
    internacional: 0,
  };

  const rationalePoints: string[] = [];

  if (options.strategy === 'imovel2028') {
    const rfShare = Math.max(0, Math.min(100, options.imovelRfPct)) / 100;
    classBudget.rf = budget * rfShare;
    const remainder = budget - classBudget.rf;
    const rvKeys: MacroClassKey[] = ['acoes', 'fiis', 'internacional'];
    const deficits = rvKeys.map((k) => {
      const m = macroMap.get(k);
      const deficit = m ? Math.max(0, (m.targetPct / 100) * totalAfter - m.value) : 0;
      return { k, deficit };
    });
    const sumDeficit = deficits.reduce((a, b) => a + b.deficit, 0);
    for (const d of deficits) {
      classBudget[d.k] =
        sumDeficit > 0
          ? (d.deficit / sumDeficit) * remainder
          : remainder / rvKeys.length;
    }
    rationalePoints.push(
      `Prioridade Imóvel 2028: ${(rfShare * 100).toFixed(0)}% direcionado para liquidez isenta (LCI/LCA 2028) ou CDB 100% CDI.`
    );
  } else if (options.strategy === 'renda_passiva') {
    classBudget.fiis = budget * 0.55;
    classBudget.acoes = budget * 0.45;
    rationalePoints.push(
      'Foco em geração de renda mensal: 55% em FIIs descontados (priorizando segmentos abaixo da meta 60/30/10) e 45% em ações Bazin.'
    );
  } else {
    // Equilíbrio 50/20/20/10 por déficit real
    const deficits = snapshot.macroAllocation.map((m) => ({
      key: m.key,
      deficit: Math.max(0, (m.targetPct / 100) * totalAfter - m.value),
      targetPct: m.targetPct,
    }));
    const sumDeficit = deficits.reduce((a, b) => a + b.deficit, 0);
    if (sumDeficit > 0) {
      for (const d of deficits) {
        classBudget[d.key] = (d.deficit / sumDeficit) * budget;
      }
      rationalePoints.push(
        'Alocação guiada por déficit real contra a meta 50/20/20/10, evitando aportar em classes já sobrealocadas.'
      );
    } else {
      for (const d of deficits) {
        classBudget[d.key] = (d.targetPct / 100) * budget;
      }
      rationalePoints.push('Todas as classes estão próximas da meta; distribuição proporcional aos pesos alvo.');
    }
  }

  const orders: SuggestedOrder[] = [];
  let residualPool = 0;

  // 1) Renda Fixa order
  if (classBudget.rf >= 50) {
    const val = Math.round(classBudget.rf * 100) / 100;
    orders.push({
      assetClass: 'rf',
      assetClassLabel: 'Renda Fixa',
      ticker: options.strategy === 'imovel2028' ? 'LCI/LCA 2028' : 'CDB 100% CDI',
      description:
        options.strategy === 'imovel2028'
          ? 'Pós-fixado isento de IR com vencimento até Dez/2028'
          : 'Liquidez diária para Reserva Imóvel 2028',
      qty: 1,
      unitLabel: 'aplicação',
      unitPriceBrl: val,
      totalBrl: val,
      rationale: 'Preserva liquidez e previsibilidade para a entrada do imóvel em 2028.',
    });
  } else {
    residualPool += classBudget.rf;
  }

  // 2) ETFs Internacionais
  if (classBudget.internacional >= 50) {
    const eligibleEtfs = snapshot.etfs.filter((e) => !excluded.has(e.ticker.toUpperCase()));
    if (eligibleEtfs.length > 0) {
      const sorted = [...eligibleEtfs].sort(
        (a, b) => a.portfolioPct - a.idealPct - (b.portfolioPct - b.idealPct)
      );
      const selected = options.concentrateSingleEtf ? sorted.slice(0, 1) : sorted.slice(0, 2);
      const feeUsdPerOrder = 1.0;

      if (selected.length === 1) {
        const etf = selected[0];
        const grossUsd = classBudget.internacional / options.usdBrlRate;
        const netUsd = Math.max(0, grossUsd - feeUsdPerOrder);
        const qty = etf.priceUsd > 0 ? Number((netUsd / etf.priceUsd).toFixed(5)) : 0;
        const feePct = grossUsd > 0 ? (feeUsdPerOrder / grossUsd) * 100 : 0;
        orders.push({
          assetClass: 'internacional',
          assetClassLabel: 'ETFs EUA',
          ticker: etf.ticker,
          description: `ETF internacional mais abaixo da meta (${etf.classPct.toFixed(1)}% da classe)`,
          qty,
          unitLabel: 'cotas',
          unitPriceBrl: Number((etf.priceUsd * options.usdBrlRate).toFixed(2)),
          totalBrl: Number(classBudget.internacional.toFixed(2)),
          usdAmount: Number(grossUsd.toFixed(2)),
          estimatedFeeUsd: feeUsdPerOrder,
          feePct: Number(feePct.toFixed(2)),
          rationale: `Concentrado em 1 único ETF para diluir a taxa fixa de US$ 1,00 (${feePct.toFixed(2)}% do aporte em dólar).`,
        });
        rationalePoints.push(
          `Internacional concentrado em ${etf.ticker}: taxa de US$ 1,00 equivale a ${feePct.toFixed(2)}% da ordem (vs. o dobro se dividido).`
        );
      } else {
        const slice = classBudget.internacional / selected.length;
        for (const etf of selected) {
          const grossUsd = slice / options.usdBrlRate;
          const netUsd = Math.max(0, grossUsd - feeUsdPerOrder);
          const qty = etf.priceUsd > 0 ? Number((netUsd / etf.priceUsd).toFixed(5)) : 0;
          const feePct = grossUsd > 0 ? (feeUsdPerOrder / grossUsd) * 100 : 0;
          orders.push({
            assetClass: 'internacional',
            assetClassLabel: 'ETFs EUA',
            ticker: etf.ticker,
            description: `ETF em dólar (${etf.classPct.toFixed(1)}% da classe)`,
            qty,
            unitLabel: 'cotas',
            unitPriceBrl: Number((etf.priceUsd * options.usdBrlRate).toFixed(2)),
            totalBrl: Number(slice.toFixed(2)),
            usdAmount: Number(grossUsd.toFixed(2)),
            estimatedFeeUsd: feeUsdPerOrder,
            feePct: Number(feePct.toFixed(2)),
            rationale: `Diversificação internacional (taxa fixa representa ${feePct.toFixed(2)}% desta ordem).`,
          });
        }
      }
    } else {
      residualPool += classBudget.internacional;
    }
  } else {
    residualPool += classBudget.internacional;
  }

  // 3) FIIs & Fiagros (prioritize underweight segments like Papel!)
  if (classBudget.fiis >= 15) {
    const fiiBudget = classBudget.fiis;
    const categoryDrift = new Map<FiiCategory, number>();
    for (const sub of snapshot.fiiSubAllocation) {
      categoryDrift.set(sub.category, sub.driftPp);
    }

    const eligibleFiis = snapshot.fiis
      .filter((f) => !excluded.has(f.ticker.toUpperCase()))
      .map((f) => {
        const val = evaluateFiiValuation(f);
        const drift = categoryDrift.get(f.category) ?? 0;
        const segmentBonus = drift < 0 ? Math.min(25, Math.abs(drift) * 3.5) : 0;
        return {
          fii: f,
          val,
          rank: val.opportunityScore + segmentBonus,
        };
      })
      .filter((x) => !x.val.isSellRuleTriggered)
      .sort((a, b) => b.rank - a.rank);

    const picks = eligibleFiis.slice(0, Math.max(1, options.maxFiisCount));
    if (picks.length > 0) {
      const perPick = fiiBudget / picks.length;
      let usedFii = 0;
      for (const pick of picks) {
        const unit = pick.fii.priceXp;
        if (unit <= 0) continue;
        const qty = Math.floor(perPick / unit);
        if (qty <= 0) continue;
        const total = Number((qty * unit).toFixed(2));
        usedFii += total;
        orders.push({
          assetClass: 'fiis',
          assetClassLabel: 'FIIs',
          ticker: pick.fii.ticker,
          description: `${pick.fii.segment} — P/VP ${pick.fii.pvp.toFixed(2).replace('.', ',')} | DY ${pick.fii.dy.toFixed(2).replace('.', ',')}%`,
          qty,
          unitLabel: 'cotas',
          unitPriceBrl: unit,
          totalBrl: total,
          rationale: `${pick.val.badgeLabel}. ${pick.val.note}`,
        });
      }
      residualPool += Math.max(0, fiiBudget - usedFii);

      const underweightSeg = snapshot.fiiSubAllocation.find((s) => s.driftPp < -1);
      if (underweightSeg) {
        rationalePoints.push(
          `Em FIIs, priorizamos ${underweightSeg.segment} (desvio de ${underweightSeg.driftPp.toFixed(2).replace('.', ',')} p.p. vs. meta interna).`
        );
      }
    } else {
      residualPool += fiiBudget;
    }
  } else {
    residualPool += classBudget.fiis;
  }

  // 4) Ações B3 (integer shares, respect exclusions & alerts)
  if (classBudget.acoes >= 15) {
    const stockBudget = classBudget.acoes;
    const eligibleStocks = snapshot.stocks
      .filter((s) => !excluded.has(s.ticker.toUpperCase()))
      .map((s) => ({
        stock: s,
        val: evaluateStockValuation(s, snapshot.health.alerts),
      }))
      .filter((x) => !x.val.activeAlerts.some((a) => a.severity === 'alta'))
      .sort((a, b) => b.val.opportunityScore - a.val.opportunityScore);

    const picks = eligibleStocks.slice(0, Math.max(1, options.maxStocksCount));
    if (picks.length > 0) {
      const perPick = stockBudget / picks.length;
      let usedStocks = 0;
      for (const pick of picks) {
        const unit = pick.val.currentPrice;
        if (unit <= 0) continue;
        const qty = Math.floor(perPick / unit);
        if (qty <= 0) continue;
        const total = Number((qty * unit).toFixed(2));
        usedStocks += total;
        const marginText =
          pick.val.bazinMarginPct !== null && pick.val.bazinMarginPct > 0
            ? `Bazin +${pick.val.bazinMarginPct.toFixed(1)}%`
            : pick.val.grahamMarginPct !== null && pick.val.grahamMarginPct > 0
              ? `Graham +${pick.val.grahamMarginPct.toFixed(1)}%`
              : `DY ${pick.stock.dy.toFixed(1)}%`;
        orders.push({
          assetClass: 'acoes',
          assetClassLabel: 'Ações B3',
          ticker: pick.stock.ticker,
          description: `${pick.val.badgeLabel} — ${marginText} | DY ${pick.stock.dy.toFixed(2).replace('.', ',')}%`,
          qty,
          unitLabel: 'ações',
          unitPriceBrl: unit,
          totalBrl: total,
          rationale: `Score ${pick.val.opportunityScore}/100 pelos critérios Bazin/Graham sem alertas graves.`,
        });
      }
      residualPool += Math.max(0, stockBudget - usedStocks);
    } else {
      residualPool += stockBudget;
    }
  } else {
    residualPool += classBudget.acoes;
  }

  // Sweep small leftover into RF if RF is already in orders or leftover >= 10
  const rfOrder = orders.find((o) => o.assetClass === 'rf');
  if (rfOrder && residualPool >= 1) {
    const extra = Math.floor(residualPool * 100) / 100;
    rfOrder.totalBrl = Number((rfOrder.totalBrl + extra).toFixed(2));
    rfOrder.unitPriceBrl = rfOrder.totalBrl;
    residualPool = Math.max(0, residualPool - extra);
  }

  const totalAllocated = Number(
    orders.reduce((acc, o) => acc + o.totalBrl, 0).toFixed(2)
  );
  const leftoverBrl = Number(Math.max(0, budget - totalAllocated).toFixed(2));

  const actualAdded: Record<MacroClassKey, number> = {
    rf: 0,
    acoes: 0,
    fiis: 0,
    internacional: 0,
  };
  for (const o of orders) {
    actualAdded[o.assetClass] += o.totalBrl;
  }

  const finalTotal = totalBefore + totalAllocated;
  const classEntries: { key: MacroClassKey; name: string; targetPct: number; beforeValue: number }[] = [
    { key: 'rf', name: rf?.name ?? 'Renda Fixa & Previdência', targetPct: rf?.targetPct ?? 50, beforeValue: rf?.value ?? 0 },
    { key: 'acoes', name: acoes?.name ?? 'Ações B3', targetPct: acoes?.targetPct ?? 20, beforeValue: acoes?.value ?? 0 },
    { key: 'fiis', name: fiis?.name ?? 'FIIs & Fiagros', targetPct: fiis?.targetPct ?? 20, beforeValue: fiis?.value ?? 0 },
    { key: 'internacional', name: intl?.name ?? 'Internacional (EUA)', targetPct: intl?.targetPct ?? 10, beforeValue: intl?.value ?? 0 },
  ];

  const classAllocations: AllocationShiftRow[] = classEntries.map((entry) => {
    const aporteValue = Number(actualAdded[entry.key].toFixed(2));
    const afterValue = Number((entry.beforeValue + aporteValue).toFixed(2));
    const beforePct = totalBefore > 0 ? (entry.beforeValue / totalBefore) * 100 : 0;
    const afterPct = finalTotal > 0 ? (afterValue / finalTotal) * 100 : 0;
    return {
      key: entry.key,
      name: entry.name,
      targetPct: entry.targetPct,
      beforeValue: entry.beforeValue,
      beforePct: Number(beforePct.toFixed(2)),
      aporteValue,
      afterValue,
      afterPct: Number(afterPct.toFixed(2)),
      afterDriftPp: Number((afterPct - entry.targetPct).toFixed(2)),
    };
  });

  if (options.excludedTickers.length > 0) {
    rationalePoints.push(
      `Exclusões táticas aplicadas: ${options.excludedTickers.join(', ')}.`
    );
  }

  return {
    classAllocations,
    orders,
    totalAllocated,
    leftoverBrl,
    rationalePoints,
  };
}

export function generateIdrMarkdown(
  snapshot: RagSnapshot,
  result: SmartAporteResult,
  options: SmartAporteOptions,
  isoDate = '2026-12-25'
): string {
  const slug = options.strategy === 'imovel2028'
    ? 'APORTE-IMOVEL-2028'
    : options.strategy === 'renda_passiva'
      ? 'APORTE-RENDA-PASSIVA'
      : 'APORTE-REBALANCEAMENTO';
  const brl = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const orderLines = result.orders
    .map(
      (o) =>
        `| **${o.ticker}** | ${o.assetClassLabel} | ${o.qty} ${o.unitLabel} | ${brl(o.unitPriceBrl)} | **${brl(o.totalBrl)}** | ${o.rationale} |`
    )
    .join('\n');

  const shiftLines = result.classAllocations
    .map(
      (c) =>
        `| ${c.name} | ${c.beforePct.toFixed(2).replace('.', ',')}% | ${c.afterPct.toFixed(2).replace('.', ',')}% | ${c.targetPct.toFixed(0)}% | ${c.afterDriftPp >= 0 ? '+' : ''}${c.afterDriftPp.toFixed(2).replace('.', ',')} p.p. |`
    )
    .join('\n');

  const strategyLabel =
    options.strategy === 'imovel2028'
      ? 'Foco Imóvel 2028'
      : options.strategy === 'renda_passiva'
        ? 'Foco Renda Passiva'
        : 'Equilíbrio Macro (50/20/20/10)';

  return `# 📝 IDR-${isoDate}: ${strategyLabel} — Aporte de ${brl(options.amountBrl)}

> **IDR-${isoDate}-${slug}**
> - **Data da Decisão:** ${isoDate}
> - **Tipo:** Aporte Mensal | Rebalanceamento
> - **Participantes:** ${snapshot.profile.holderName} & Vértice Cockpit

---

## 1. Contexto & Situação da Carteira
- **Patrimônio Base (${snapshot.referenceDate}):** ${brl(snapshot.summary.reconciledTotal)}
- **Recurso Planejado:** ${brl(options.amountBrl)} | **Total Alocado:** ${brl(result.totalAllocated)} | **Caixa Residual:** ${brl(result.leftoverBrl)}
- **Estratégia Aplicada:** ${strategyLabel}
- **Exclusões Táticas:** ${options.excludedTickers.length > 0 ? options.excludedTickers.join(', ') : 'Nenhuma'}

---

## 2. Decisão Tomada & Ordens Planejadas

| Ativo | Classe | Quantidade | Preço Unit. | Total (R$) | Racional |
| :--- | :---: | :---: | :---: | :---: | :--- |
${orderLines}

### Impacto na Alocação Macro

| Classe | Antes (%) | Depois (%) | Meta (%) | Desvio Pós-Aporte |
| :--- | :---: | :---: | :---: | :---: |
${shiftLines}

---

## 3. Rationale Fundamentalista
${result.rationalePoints.map((p) => `- ${p}`).join('\n')}

---

## 4. Riscos Mapeados & Mitigadores
- **Custo friccional internacional:** Ordens em dólar consideram taxa fixa estimada de US$ 1,00 por execução.
- **Variação de cotação:** Preços de referência vêm da última foto conciliada no RAG; confirmar livro de ofertas antes da execução.

---

## 5. Gatilhos de Revisão Futura
- Atualizar quantidades, preços médios e saldo no Investidor10 e em \`context/carteira-atual.md\` após execução.
- Revisar desvios no próximo fechamento mensal.
`;
}

export function simulateImovel2028(params: Imovel2028Params): Imovel2028Result {
  const months = Math.max(1, Math.round(params.monthsRemaining));
  const lciFraction = Math.max(0, Math.min(100, params.lciMixPct)) / 100;

  const monthlyRate = (annualPct: number) => Math.pow(1 + annualPct / 100, 1 / 12) - 1;
  // Approximate effective IR drag on 24m CDB (15%–17.5% blended)
  const effectiveIrDrag = 0.16;

  const runScenario = (cdiAnnual: number, mixLci: number) => {
    const netCdbAnnual = cdiAnnual * (params.cdbPctCdi / 100) * (1 - effectiveIrDrag);
    const netLciAnnual = cdiAnnual * (params.lciPctCdi / 100);
    const blendedAnnual = netLciAnnual * mixLci + netCdbAnnual * (1 - mixLci);
    const r = monthlyRate(blendedAnnual);
    const out: number[] = [];
    let bal = params.currentReserve;
    for (let m = 1; m <= months; m++) {
      bal = bal * (1 + r) + params.monthlyAporte;
      if (m % 12 === 0) bal += params.annualBoost;
      out.push(Number(bal.toFixed(2)));
    }
    return out;
  };

  const base = runScenario(params.cdiAnnualPct, lciFraction);
  const conservative = runScenario(Math.max(4, params.cdiAnnualPct - 2.0), lciFraction);
  const optimistic = runScenario(params.cdiAnnualPct + 1.0, lciFraction);
  const cdbOnly = runScenario(params.cdiAnnualPct, 0);

  const series: ImovelTrajectoryPoint[] = [
    {
      monthIndex: 0,
      label: 'Hoje',
      base: Number(params.currentReserve.toFixed(2)),
      conservative: Number(params.currentReserve.toFixed(2)),
      optimistic: Number(params.currentReserve.toFixed(2)),
      cdbOnly: Number(params.currentReserve.toFixed(2)),
      goal: params.goalAmount,
    },
  ];

  const startYear = 2027;
  let goalReachedMonth: number | null = null;
  let goalReachedLabel: string | null = null;

  for (let i = 0; i < months; i++) {
    const mIdx = i % 12;
    const yr = startYear + Math.floor(i / 12);
    const label = `${MONTH_LABEL_PT[mIdx]}/${String(yr).slice(2)}`;
    if (goalReachedMonth === null && base[i] >= params.goalAmount) {
      goalReachedMonth = i + 1;
      goalReachedLabel = label;
    }
    series.push({
      monthIndex: i + 1,
      label,
      base: base[i],
      conservative: conservative[i],
      optimistic: optimistic[i],
      cdbOnly: cdbOnly[i],
      goal: params.goalAmount,
    });
  }

  const finalBase = base[base.length - 1] ?? params.currentReserve;
  const finalCdb = cdbOnly[cdbOnly.length - 1] ?? params.currentReserve;
  const finalCons = conservative[conservative.length - 1] ?? params.currentReserve;
  const finalOpt = optimistic[optimistic.length - 1] ?? params.currentReserve;

  // Estimate required monthly contribution to hit goal in base scenario
  const blendedBaseAnnual =
    params.cdiAnnualPct * (params.lciPctCdi / 100) * lciFraction +
    params.cdiAnnualPct * (params.cdbPctCdi / 100) * (1 - effectiveIrDrag) * (1 - lciFraction);
  const rm = monthlyRate(blendedBaseAnnual);
  const fvCurrent = params.currentReserve * Math.pow(1 + rm, months);
  const boostCount = Math.floor(months / 12);
  let fvBoosts = 0;
  for (let k = 1; k <= boostCount; k++) {
    fvBoosts += params.annualBoost * Math.pow(1 + rm, months - k * 12);
  }
  const gap = Math.max(0, params.goalAmount - fvCurrent - fvBoosts);
  const annuityFactor = rm > 0 ? (Math.pow(1 + rm, months) - 1) / rm : months;
  const requiredMonthlyForGoal = Number((gap / annuityFactor).toFixed(2));

  return {
    series,
    projectedFinalBase: finalBase,
    projectedFinalCdbOnly: finalCdb,
    projectedFinalConservative: finalCons,
    projectedFinalOptimistic: finalOpt,
    estimatedTaxSavings: Number((finalBase - finalCdb).toFixed(2)),
    goalReachedMonth,
    goalReachedLabel,
    requiredMonthlyForGoal,
    progressPct: params.goalAmount > 0 ? Number(((params.currentReserve / params.goalAmount) * 100).toFixed(2)) : 0,
  };
}

export function simulateDividendSnowball(
  params: DividendSnowballParams
): DividendSnowballResult {
  const months = Math.max(12, Math.round(params.horizonMonths));
  const initialMonthlyYield = params.currentRvCapital > 0 && params.currentMonthlyDividend > 0
    ? (params.currentMonthlyDividend / params.currentRvCapital)
    : (params.annualYieldPct / 100) / 12;

  const targetMonthlyYield = (params.annualYieldPct / 100) / 12;
  // Blend gently toward target yield after month 1
  const monthlyGrowth = Math.pow(1 + params.dividendGrowthPct / 100, 1 / 12) - 1;

  let capital = params.currentRvCapital;
  let cumulativeDividends = 0;
  const series: SnowballPoint[] = [];

  const milestoneTargets = [500, 1000, 2000];
  const milestones: SnowballMilestone[] = milestoneTargets.map((targetMonthly) => ({
    targetMonthly,
    reachedMonth: params.currentMonthlyDividend >= targetMonthly ? 0 : null,
    reachedLabel: params.currentMonthlyDividend >= targetMonthly ? 'Atingido' : null,
  }));

  for (let m = 1; m <= months; m++) {
    const effectiveYield = m <= 6
      ? initialMonthlyYield + ((targetMonthlyYield - initialMonthlyYield) * m) / 6
      : targetMonthlyYield * Math.pow(1 + monthlyGrowth, m - 6);

    const monthlyIncome = Number((capital * effectiveYield).toFixed(2));
    cumulativeDividends += monthlyIncome;
    capital = capital + params.monthlyAporteRv + (params.reinvestDividends ? monthlyIncome : 0);

    const yr = 2027 + Math.floor((m - 1) / 12);
    const label = `${MONTH_LABEL_PT[(m - 1) % 12]}/${String(yr).slice(2)}`;

    for (const ms of milestones) {
      if (ms.reachedMonth === null && monthlyIncome >= ms.targetMonthly) {
        ms.reachedMonth = m;
        ms.reachedLabel = label;
      }
    }

    series.push({
      month: m,
      label,
      capital: Number(capital.toFixed(2)),
      monthlyIncome,
      cumulativeDividends: Number(cumulativeDividends.toFixed(2)),
    });
  }

  const last = series[series.length - 1];
  return {
    series,
    finalCapital: last?.capital ?? capital,
    finalMonthlyIncome: last?.monthlyIncome ?? params.currentMonthlyDividend,
    milestones,
  };
}
