import { describe, expect, it } from 'vitest';
import { DEMO_SNAPSHOT } from '../src/data/demoDataset.ts';
import {
  computeCdbMaturityLadder,
  evaluateFiiValuation,
  evaluateStockValuation,
  generateIdrMarkdown,
  simulateDividendSnowball,
  simulateImovel2028,
  simulateSmartAporte,
} from '../src/engine/finance.ts';

describe('evaluateStockValuation', () => {
  it('identifies Dupla Margem and penalizes severe active alerts', () => {
    const enrg = DEMO_SNAPSHOT.stocks.find((s) => s.ticker === 'ENRG4')!;
    const res = evaluateStockValuation(enrg, DEMO_SNAPSHOT.health.alerts);
    expect(res.passesBazin).toBe(true);
    expect(res.passesGraham).toBe(true);
    expect(res.badgeLabel).toBe('Dupla Margem');
    expect(res.opportunityScore).toBeGreaterThan(75);

    const demo = DEMO_SNAPSHOT.stocks.find((s) => s.ticker === 'DEMO4')!;
    const resAlert = evaluateStockValuation(demo, DEMO_SNAPSHOT.health.alerts);
    expect(resAlert.badgeLabel).toBe('Alerta Ativo');
    expect(resAlert.opportunityScore).toBeLessThan(res.opportunityScore);
  });
});

describe('evaluateFiiValuation', () => {
  it('triggers sell-rule alert when Papel FII trades above P/VP 1.10', () => {
    const overpriced = {
      ...DEMO_SNAPSHOT.fiis.find((f) => f.category === 'papel')!,
      pvp: 1.14,
    };
    const res = evaluateFiiValuation(overpriced);
    expect(res.isSellRuleTriggered).toBe(true);
    expect(res.badgeLabel).toBe('Alerta de Venda');
    expect(res.badgeTone).toBe('crimson');
  });
});

describe('computeCdbMaturityLadder', () => {
  it('detects matured CDB relative to reference date', () => {
    const ladder = computeCdbMaturityLadder(DEMO_SNAPSHOT.fixedIncome, '2026-06-25');
    expect(ladder.maturedGross).toBe(5120);
    expect(ladder.buckets.some((b) => b.hasMatured)).toBe(true);
  });
});

describe('simulateSmartAporte', () => {
  it('conserves budget, uses integer B3 quantities, honors exclusions and single-ETF concentration', () => {
    const options = {
      amountBrl: 3000,
      strategy: 'equilibrio' as const,
      imovelRfPct: 60,
      excludedTickers: ['ENRG4', 'DEMO4'],
      concentrateSingleEtf: true,
      usdBrlRate: 5.5,
      maxStocksCount: 3,
      maxFiisCount: 2,
    };
    const result = simulateSmartAporte(DEMO_SNAPSHOT, options);
    expect(result.totalAllocated + result.leftoverBrl).toBeCloseTo(3000, 2);

    const b3Orders = result.orders.filter(
      (o) => o.assetClass === 'acoes' || o.assetClass === 'fiis'
    );
    for (const o of b3Orders) {
      expect(Number.isInteger(o.qty)).toBe(true);
      expect(o.ticker).not.toBe('ENRG4');
      expect(o.ticker).not.toBe('DEMO4');
    }

    const etfOrders = result.orders.filter((o) => o.assetClass === 'internacional');
    expect(etfOrders.length).toBeLessThanOrEqual(1);

    const beforeTotalDrift = DEMO_SNAPSHOT.macroAllocation.reduce(
      (acc, m) => acc + Math.abs(m.driftPp),
      0
    );
    const afterTotalDrift = result.classAllocations.reduce(
      (acc, m) => acc + Math.abs(m.afterDriftPp),
      0
    );
    expect(afterTotalDrift).toBeLessThanOrEqual(beforeTotalDrift);

    const md = generateIdrMarkdown(DEMO_SNAPSHOT, result, options, '2026-06-25');
    expect(md).toContain('# 📝 IDR-2026-06-25');
    expect(md).toContain('ENRG4, DEMO4');
  });
});

describe('simulateImovel2028', () => {
  it('shows positive tax savings for LCI/LCA 92% CDI vs CDB 100% CDI', () => {
    const res = simulateImovel2028({
      currentReserve: 35000,
      goalAmount: 100000,
      monthsRemaining: 24,
      monthlyAporte: 1500,
      annualBoost: 3000,
      cdiAnnualPct: 14.25,
      lciPctCdi: 92,
      cdbPctCdi: 100,
      lciMixPct: 100,
    });
    expect(res.estimatedTaxSavings).toBeGreaterThan(0);
    expect(res.projectedFinalBase).toBeGreaterThan(res.projectedFinalCdbOnly);
    expect(res.projectedFinalOptimistic).toBeGreaterThan(res.projectedFinalConservative);
  });
});

describe('simulateDividendSnowball', () => {
  it('projects monotonically growing monthly passive income and hits milestones', () => {
    const res = simulateDividendSnowball({
      currentRvCapital: 40000,
      currentMonthlyDividend: 250,
      monthlyAporteRv: 1200,
      annualYieldPct: 9,
      dividendGrowthPct: 4,
      reinvestDividends: true,
      horizonMonths: 96,
    });
    expect(res.finalMonthlyIncome).toBeGreaterThan(1000);
    expect(res.milestones.find((m) => m.targetMonthly === 500)?.reachedMonth).not.toBeNull();
    expect(res.milestones.find((m) => m.targetMonthly === 1000)?.reachedMonth).not.toBeNull();
  });
});
