export type MacroClassKey = 'rf' | 'acoes' | 'fiis' | 'internacional';
export type FiiCategory = 'tijolo' | 'papel' | 'fiagro';
export type FixedIncomeKind = 'cdb' | 'fundo' | 'caixa';

export interface MacroAllocationRow {
  name: string;
  key: MacroClassKey;
  value: number;
  currentPct: number;
  targetPct: number;
  driftPp: number;
  driftValue: number;
  composition: string;
}

export interface FiiSubAllocationRow {
  segment: string;
  category: FiiCategory;
  count: number;
  value: number;
  currentPct: number;
  targetPct: number;
  driftPp: number;
  tickers: string[];
}

export interface StockPosition {
  ticker: string;
  url: string | null;
  qty: number;
  pmI10: number;
  pmXp: number;
  priceXp: number;
  balanceXp: number;
  priceI10: number;
  balanceI10: number;
  variationPct: number;
  totalReturnPct: number;
  dividends: number;
  pl: number | null;
  dy: number;
  yoc: number;
  graham: number | null;
  bazin: number | null;
  updatedRecently: boolean;
}

export interface FiiPosition {
  ticker: string;
  url: string | null;
  segment: string;
  category: FiiCategory;
  qty: number;
  pm: number;
  priceXp: number;
  balanceXp: number;
  variationPct: number;
  totalReturnPct: number;
  dividends: number;
  pvp: number;
  dy: number;
  yoc: number;
  dy5y: number | null;
}

export interface FixedIncomePosition {
  name: string;
  rate: string;
  appliedDate: string;
  maturityDate: string;
  appliedValue: number | null;
  grossValue: number;
  estimatedIr: number | null;
  netValue: number | null;
  xpPct: number | null;
  kind: FixedIncomeKind;
  isLiquidityDaily: boolean;
}

export interface EtfPosition {
  ticker: string;
  url: string | null;
  qty: number;
  pmUsd: number;
  priceUsd: number;
  balanceUsd: number;
  balanceBrl: number;
  classPct: number;
  variationUsdPct: number;
  totalReturnPct: number;
  portfolioPct: number;
  idealPct: number;
  shouldBuy: boolean;
}

export interface PensionPosition {
  name: string;
  custody: string;
  regime: string;
  appliedValue: number | null;
  balance: number;
  i10Note: string;
  status: string;
}

export interface WealthHistoryPoint {
  period: string;
  applied: number;
  gain: number;
  total: number;
  variationPct: number;
  isCurrentEstimate?: boolean;
}

export interface TransactionRecord {
  date: string;
  asset: string;
  url: string | null;
  assetClass: string;
  order: string;
  qty: string;
  unitPrice: string;
  total: string;
  postQty: string;
  source: string;
}

export interface BenchmarkRow {
  horizon: string;
  portfolio: number;
  cdi: number;
  ibov: number;
  ipca: number;
  ivvb11: number;
  vsCdi: string;
  vsIpca: string;
}

export interface MonthlyMatrixRow {
  year: number;
  months: (number | null)[];
  annualReturn?: number | null;
  cumulative?: number | null;
  monthlyAvg?: number | null;
  annualTotal?: number | null;
}

export interface UpcomingDividend {
  asset: string;
  event: string;
  exDate: string;
  payDate: string;
  qty: string;
  netI10: number;
  netXp: string;
}

export interface HealthPillar {
  name: string;
  score: number;
  detail: string;
}

export interface AssetAlert {
  id: string;
  ticker: string;
  description: string;
  severity: 'alta' | 'media';
}

export interface ProfileGuidelines {
  holderName: string;
  age: number | null;
  occupation: string;
  monthlyFixedAporte: number;
  pensionMonthlyTotal: number;
  pensionEmployeePart: number;
  pensionCompanyPart: number;
  freedCashflow: number;
  imovelGoal: number;
  imovelTargetYear: number;
  rfReserveCurrent: number;
}

export interface ThesisRecord {
  asset: string;
  assetClass: string;
  thesis: string;
  trigger: string;
}

export interface PendingItem {
  item: string;
  status: string;
  dateOrDue: string;
  detail: string;
  resolutionRule: string;
}

export interface IdrRecord {
  filename: string;
  id: string;
  date: string;
  title: string;
  types: string;
  excerpt: string;
  rawMarkdown: string;
}

export interface RagSummary {
  reconciledTotal: number;
  projectedWithContribution: number;
  i10Total: number;
  i10Applied: number;
  xpCustody: number;
  totalProfit: number;
  capitalGain: number;
  accumulatedDividends: number;
  dividends12m: number;
  monthlyAvg12m: number;
  monthlyAvg2026: number;
  lastMonthDividend: number;
  return12m: number;
  returnTotalTwr: number;
  return2026: number;
  lastMonthReturn: number;
  healthScore: number;
  healthLabel: string;
  volatilityAnnualized: number;
  bestAsset: string;
  worstAsset: string;
  upcomingDividendsTotal: number;
  upcomingDividendsCount: number;
}

export interface RagSnapshot {
  available: boolean;
  source: 'live' | 'demo';
  ragPath: string;
  referenceDate: string;
  loadedAt: string;
  assetCountSummary: string;
  summary: RagSummary;
  macroAllocation: MacroAllocationRow[];
  fiiSubAllocation: FiiSubAllocationRow[];
  stocks: StockPosition[];
  fiis: FiiPosition[];
  fixedIncome: FixedIncomePosition[];
  etfs: EtfPosition[];
  pensions: PensionPosition[];
  wealthHistory: WealthHistoryPoint[];
  transactions: TransactionRecord[];
  benchmarks: BenchmarkRow[];
  monthlyReturns: MonthlyMatrixRow[];
  monthlyDividends: MonthlyMatrixRow[];
  upcomingDividends: UpcomingDividend[];
  health: {
    score: number;
    label: string;
    volatilityAnnualized: number;
    riskProfile: string;
    pillars: HealthPillar[];
    alerts: AssetAlert[];
    best12m: string;
    worst12m: string;
  };
  profile: ProfileGuidelines;
  theses: {
    buyRules: { group: string; rules: string[] }[];
    sellRules: string[];
    active: ThesisRecord[];
  };
  pendencias: {
    open: PendingItem[];
    resolved: PendingItem[];
  };
  idrs: IdrRecord[];
  learningsMarkdown: string;
}

export type ViewId =
  | 'overview'
  | 'portfolio'
  | 'simulator'
  | 'dividends'
  | 'imovel'
  | 'journal';
