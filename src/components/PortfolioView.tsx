import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { Search, X, ExternalLink, AlertTriangle } from 'lucide-react';
import type { EtfPosition, FiiPosition, RagSnapshot, StockPosition } from '../types/rag.ts';
import {
  computeCdbMaturityLadder,
  evaluateFiiValuation,
  evaluateStockValuation,
} from '../engine/finance.ts';
import { formatBRL, formatInt, formatNum, formatPct, formatUSD } from '../utils/format.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface PortfolioViewProps {
  snapshot: RagSnapshot;
  privacyMode: boolean;
}

type PortfolioTab = 'acoes' | 'fiis' | 'rf' | 'etfs' | 'previdencia';

interface SelectedAsset {
  kind: 'stock' | 'fii' | 'etf';
  ticker: string;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({ snapshot, privacyMode }) => {
  const [tab, setTab] = useState<PortfolioTab>('acoes');
  const [search, setSearch] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<SelectedAsset | null>(null);

  const q = search.trim().toLowerCase();

  const evaluatedStocks = useMemo(
    () =>
      snapshot.stocks
        .map((stock) => ({ stock, val: evaluateStockValuation(stock, snapshot.health.alerts) }))
        .filter((item) => item.stock.ticker.toLowerCase().includes(q))
        .sort((a, b) => b.val.opportunityScore - a.val.opportunityScore),
    [snapshot.stocks, snapshot.health.alerts, q]
  );

  const evaluatedFiis = useMemo(
    () =>
      snapshot.fiis
        .map((fii) => ({ fii, val: evaluateFiiValuation(fii) }))
        .filter(
          (item) =>
            item.fii.ticker.toLowerCase().includes(q) ||
            item.fii.segment.toLowerCase().includes(q)
        )
        .sort((a, b) => b.val.opportunityScore - a.val.opportunityScore),
    [snapshot.fiis, q]
  );

  const cdbLadder = useMemo(
    () => computeCdbMaturityLadder(snapshot.fixedIncome, '2026-12-25'),
    [snapshot.fixedIncome]
  );

  const filteredFixedIncome = useMemo(
    () =>
      cdbLadder.items.filter(
        (i) =>
          i.position.name.toLowerCase().includes(q) ||
          i.position.maturityDate.toLowerCase().includes(q)
      ),
    [cdbLadder.items, q]
  );

  const filteredEtfs = useMemo(
    () => snapshot.etfs.filter((e) => e.ticker.toLowerCase().includes(q)),
    [snapshot.etfs, q]
  );

  const activeStock: StockPosition | undefined =
    selectedAsset?.kind === 'stock'
      ? snapshot.stocks.find((s) => s.ticker === selectedAsset.ticker)
      : undefined;
  const activeFii: FiiPosition | undefined =
    selectedAsset?.kind === 'fii'
      ? snapshot.fiis.find((f) => f.ticker === selectedAsset.ticker)
      : undefined;
  const activeEtf: EtfPosition | undefined =
    selectedAsset?.kind === 'etf'
      ? snapshot.etfs.find((e) => e.ticker === selectedAsset.ticker)
      : undefined;

  const activeThesis = selectedAsset
    ? snapshot.theses.active.find((t) =>
        t.asset.toUpperCase().includes(selectedAsset.ticker.toUpperCase())
      )
    : undefined;

  const activeAlerts = selectedAsset
    ? snapshot.health.alerts.filter(
        (a) => a.ticker.toUpperCase() === selectedAsset.ticker.toUpperCase()
      )
    : [];

  const activeTransactions = selectedAsset
    ? snapshot.transactions.filter((tx) =>
        tx.asset.toUpperCase().includes(selectedAsset.ticker.toUpperCase())
      )
    : [];

  const tabs: { id: PortfolioTab; label: string; count: number }[] = [
    { id: 'acoes', label: 'Ações B3', count: snapshot.stocks.length },
    { id: 'fiis', label: 'FIIs & Fiagros', count: snapshot.fiis.length },
    { id: 'rf', label: 'Renda Fixa & CDBs', count: snapshot.fixedIncome.length },
    { id: 'etfs', label: 'ETFs EUA', count: snapshot.etfs.length },
    { id: 'previdencia', label: 'Previdência', count: snapshot.pensions.length },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#10211B]">
            Carteira & Valuation
          </h1>
          <p className="mt-1 text-[13px] text-[#52665E]">
            Clique em uma ação, FII ou ETF para abrir o Raio-X com tese, indicadores e histórico.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52665E]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar ticker ou segmento..."
            className="w-full rounded-sm border border-[#D8E0DC] bg-white py-2 pl-9 pr-3 text-[13px] text-[#10211B] placeholder:text-[#7D9088]"
          />
        </div>
      </header>

      {/* Segmented tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#D8E0DC]">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`border-b-2 px-4 py-2.5 text-[13px] font-medium transition-colors ${
                active
                  ? 'border-[#0E5A42] text-[#0E5A42]'
                  : 'border-transparent text-[#52665E] hover:text-[#10211B]'
              }`}
            >
              {t.label}{' '}
              <span className="tabular ml-1 text-xs opacity-75">({t.count})</span>
            </button>
          );
        })}
      </div>

      {/* AÇÕES B3 */}
      {tab === 'acoes' && (
        <section className="ledger-panel overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-[#D8E0DC] bg-[#EDF1EE] text-[11px] text-[#52665E]">
              <tr>
                <th className="px-3 py-2.5 font-medium">Ticker</th>
                <th className="px-2 py-2.5 text-right font-medium">Qtd.</th>
                <th className="px-2 py-2.5 text-right font-medium">PM</th>
                <th className="px-2 py-2.5 text-right font-medium">Preço</th>
                <th className="px-2 py-2.5 text-right font-medium">Saldo</th>
                <th className="px-2 py-2.5 text-right font-medium">Var.</th>
                <th className="px-2 py-2.5 text-right font-medium">DY</th>
                <th className="px-2 py-2.5 text-right font-medium">Bazin</th>
                <th className="px-2 py-2.5 text-right font-medium">Graham</th>
                <th className="px-2 py-2.5 text-center font-medium">Score</th>
                <th className="px-3 py-2.5 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE]">
              {evaluatedStocks.map(({ stock, val }) => (
                <tr
                  key={stock.ticker}
                  onClick={() => setSelectedAsset({ kind: 'stock', ticker: stock.ticker })}
                  className="cursor-pointer transition-colors hover:bg-[#F5F7F5]"
                >
                  <td className="px-3 py-2.5 font-semibold text-[#10211B] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      {stock.ticker}
                      {val.activeAlerts.length > 0 && (
                        <AlertTriangle className="h-3 w-3 text-[#A82E2E]" />
                      )}
                    </span>
                    {stock.updatedRecently && (
                      <span className="ml-1 rounded-sm bg-[#E3EFEA] px-1 py-0.5 text-[9px] font-medium text-[#0E5A42]">
                        22/12
                      </span>
                    )}
                  </td>
                  <td className="tabular px-2 py-2.5 text-right">{formatInt(stock.qty)}</td>
                  <td className="tabular px-2 py-2.5 text-right text-[#52665E]">
                    {formatBRL(stock.pmXp, privacyMode)}
                  </td>
                  <td className="tabular px-2 py-2.5 text-right font-medium">
                    {formatBRL(val.currentPrice, privacyMode)}
                  </td>
                  <td className="tabular px-2 py-2.5 text-right font-medium">
                    {formatBRL(stock.balanceXp, privacyMode)}
                  </td>
                  <td
                    className={`tabular px-2 py-2.5 text-right font-medium ${
                      stock.variationPct >= 0 ? 'text-[#0E5A42]' : 'text-[#A82E2E]'
                    }`}
                  >
                    {formatPct(stock.variationPct, 1, true)}
                  </td>
                  <td className="tabular px-2 py-2.5 text-right">{formatPct(stock.dy, 2)}</td>
                  <td className="tabular px-2 py-2.5 text-right text-[#52665E]">
                    {stock.bazin ? formatBRL(stock.bazin, privacyMode) : '—'}
                  </td>
                  <td className="tabular px-2 py-2.5 text-right text-[#52665E]">
                    {stock.graham ? formatBRL(stock.graham, privacyMode) : '—'}
                  </td>
                  <td className="tabular px-2 py-2.5 text-center font-semibold text-[#10211B]">
                    {val.opportunityScore}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <StatusBadge label={val.badgeLabel} tone={val.badgeTone} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* FIIS & FIAGROS */}
      {tab === 'fiis' && (
        <section className="ledger-panel overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <thead className="border-b border-[#D8E0DC] bg-[#EDF1EE] text-xs text-[#52665E]">
              <tr>
                <th className="px-4 py-3 font-medium">Ticker</th>
                <th className="px-3 py-3 font-medium">Segmento</th>
                <th className="px-3 py-3 text-right font-medium">Cotas</th>
                <th className="px-3 py-3 text-right font-medium">PM</th>
                <th className="px-3 py-3 text-right font-medium">Preço</th>
                <th className="px-3 py-3 text-right font-medium">Saldo</th>
                <th className="px-3 py-3 text-right font-medium">P/VP</th>
                <th className="px-3 py-3 text-right font-medium">DY Atual</th>
                <th className="px-3 py-3 text-right font-medium">YoC</th>
                <th className="px-4 py-3 text-right font-medium">Regra P/VP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE]">
              {evaluatedFiis.map(({ fii, val }) => (
                <tr
                  key={fii.ticker}
                  onClick={() => setSelectedAsset({ kind: 'fii', ticker: fii.ticker })}
                  className="cursor-pointer transition-colors hover:bg-[#F5F7F5]"
                >
                  <td className="px-4 py-3 font-semibold text-[#10211B]">{fii.ticker}</td>
                  <td className="px-3 py-3 text-[#52665E]">{fii.segment}</td>
                  <td className="tabular px-3 py-3 text-right">{formatInt(fii.qty)}</td>
                  <td className="tabular px-3 py-3 text-right text-[#52665E]">
                    {formatBRL(fii.pm, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-medium">
                    {formatBRL(fii.priceXp, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-medium">
                    {formatBRL(fii.balanceXp, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-semibold text-[#10211B]">
                    {formatNum(fii.pvp, 2)}
                  </td>
                  <td className="tabular px-3 py-3 text-right">{formatPct(fii.dy, 2)}</td>
                  <td className="tabular px-3 py-3 text-right text-[#0E5A42]">
                    {formatPct(fii.yoc, 2)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge label={val.badgeLabel} tone={val.badgeTone} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* RENDA FIXA & CDB LADDER */}
      {tab === 'rf' && (
        <div className="space-y-6">
          <section className="ledger-panel p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#10211B]">
                  Escada de vencimentos de CDBs
                </h2>
                <p className="mt-0.5 text-xs text-[#52665E]">
                  Distribuição do saldo bruto por mês de vencimento (destaque em vermelho para lotes vencidos)
                </p>
              </div>
              <div className="tabular text-xs text-[#52665E]">
                Vencidos:{' '}
                <strong className="text-[#A82E2E]">
                  {formatBRL(cdbLadder.maturedGross, privacyMode)}
                </strong>
                {' · '}Próximos 60d:{' '}
                <strong className="text-[#B46918]">
                  {formatBRL(cdbLadder.imminent60Gross, privacyMode)}
                </strong>
              </div>
            </div>

            <div className="mt-5 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cdbLadder.buckets} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#E5EBE7" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fontSize: 11, fill: '#52665E' }}
                    axisLine={{ stroke: '#D8E0DC' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#52665E' }}
                    axisLine={false}
                    tickLine={false}
                    width={privacyMode ? 44 : 64}
                    tickFormatter={(v) => (privacyMode ? '•••' : formatBRL(v, false, true))}
                  />
                  <Tooltip
                    formatter={(v: number) => [formatBRL(v, privacyMode), 'Saldo Bruto']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #D8E0DC',
                      borderRadius: 2,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="grossValue" radius={[2, 2, 0, 0]}>
                    {cdbLadder.buckets.map((b) => (
                      <Cell
                        key={b.monthKey}
                        fill={b.hasMatured ? '#A82E2E' : b.monthKey.startsWith('2028-12') ? '#B46918' : '#0E5A42'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="ledger-panel overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead className="border-b border-[#D8E0DC] bg-[#EDF1EE] text-xs text-[#52665E]">
                <tr>
                  <th className="px-4 py-3 font-medium">Título / Veículo</th>
                  <th className="px-3 py-3 font-medium">Taxa</th>
                  <th className="px-3 py-3 font-medium">Vencimento</th>
                  <th className="px-3 py-3 text-right font-medium">Aplicado</th>
                  <th className="px-3 py-3 text-right font-medium">Bruto</th>
                  <th className="px-3 py-3 text-right font-medium">Líquido est.</th>
                  <th className="px-4 py-3 text-right font-medium">Prazo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE]">
                {filteredFixedIncome.map((item, idx) => (
                  <tr key={`${item.position.name}-${idx}`} className="hover:bg-[#F5F7F5]">
                    <td className="px-4 py-3 font-medium text-[#10211B]">{item.position.name}</td>
                    <td className="px-3 py-3 text-[#52665E]">{item.position.rate}</td>
                    <td className="tabular px-3 py-3 text-[#52665E]">{item.position.maturityDate}</td>
                    <td className="tabular px-3 py-3 text-right text-[#52665E]">
                      {item.position.appliedValue ? formatBRL(item.position.appliedValue, privacyMode) : '—'}
                    </td>
                    <td className="tabular px-3 py-3 text-right font-medium">
                      {formatBRL(item.position.grossValue, privacyMode)}
                    </td>
                    <td className="tabular px-3 py-3 text-right text-[#0E5A42]">
                      {item.position.netValue ? formatBRL(item.position.netValue, privacyMode) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <StatusBadge label={item.statusLabel} tone={item.tone} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* ETFS EUA */}
      {tab === 'etfs' && (
        <section className="ledger-panel overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-[13px]">
            <thead className="border-b border-[#D8E0DC] bg-[#EDF1EE] text-xs text-[#52665E]">
              <tr>
                <th className="px-4 py-3 font-medium">Ticker</th>
                <th className="px-3 py-3 text-right font-medium">Cotas</th>
                <th className="px-3 py-3 text-right font-medium">PM (USD)</th>
                <th className="px-3 py-3 text-right font-medium">Preço (USD)</th>
                <th className="px-3 py-3 text-right font-medium">Saldo (USD)</th>
                <th className="px-3 py-3 text-right font-medium">Saldo (BRL)</th>
                <th className="px-3 py-3 text-right font-medium">% na Classe</th>
                <th className="px-3 py-3 text-right font-medium">Var. USD</th>
                <th className="px-4 py-3 text-right font-medium">Comprar?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE]">
              {filteredEtfs.map((etf) => (
                <tr
                  key={etf.ticker}
                  onClick={() => setSelectedAsset({ kind: 'etf', ticker: etf.ticker })}
                  className="cursor-pointer hover:bg-[#F5F7F5]"
                >
                  <td className="px-4 py-3 font-semibold text-[#10211B]">{etf.ticker}</td>
                  <td className="tabular px-3 py-3 text-right">{formatNum(etf.qty, 5)}</td>
                  <td className="tabular px-3 py-3 text-right text-[#52665E]">
                    {formatUSD(etf.pmUsd, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-medium">
                    {formatUSD(etf.priceUsd, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-medium">
                    {formatUSD(etf.balanceUsd, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-medium">
                    {formatBRL(etf.balanceBrl, privacyMode)}
                  </td>
                  <td className="tabular px-3 py-3 text-right">{formatPct(etf.classPct, 2)}</td>
                  <td
                    className={`tabular px-3 py-3 text-right font-medium ${
                      etf.variationUsdPct >= 0 ? 'text-[#0E5A42]' : 'text-[#A82E2E]'
                    }`}
                  >
                    {formatPct(etf.variationUsdPct, 2, true)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge
                      label={etf.shouldBuy ? 'Sim' : 'Aguardar'}
                      tone={etf.shouldBuy ? 'emerald' : 'neutral'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* PREVIDÊNCIA */}
      {tab === 'previdencia' && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {snapshot.pensions.map((p) => (
            <div key={p.name} className="ledger-panel flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-sm bg-[#EDF1EE] px-2 py-0.5 text-[11px] font-medium text-[#52665E]">
                    {p.custody}
                  </span>
                  <span className="text-[11px] text-[#52665E]">{p.regime}</span>
                </div>
                <h3 className="mt-3 text-[15px] font-semibold leading-snug text-[#10211B]">
                  {p.name}
                </h3>
                <div className="font-display tabular mt-4 text-3xl font-semibold text-[#10211B]">
                  {formatBRL(p.balance, privacyMode)}
                </div>
                <p className="tabular mt-1 text-xs text-[#52665E]">
                  Aplicado: {p.appliedValue ? formatBRL(p.appliedValue, privacyMode) : '—'}
                </p>
              </div>
              <p className="mt-5 border-t border-[#EDF1EE] pt-3 text-xs leading-relaxed text-[#52665E]">
                {p.status}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Right-side Asset Raio-X Drawer */}
      {selectedAsset && (activeStock || activeFii || activeEtf) && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#10211B]/25"
            onClick={() => setSelectedAsset(null)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#D8E0DC] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#D8E0DC] px-6 py-5">
              <div>
                <p className="text-xs text-[#52665E]">Raio-X do ativo</p>
                <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#10211B]">
                  {selectedAsset.ticker}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAsset(null)}
                aria-label="Fechar painel"
                className="rounded p-1.5 text-[#52665E] hover:bg-[#EDF1EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-[13px]">
              {activeStock && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-sm bg-[#F5F7F5] p-3">
                      <div className="text-[11px] text-[#52665E]">Preço atual</div>
                      <div className="tabular mt-1 text-lg font-semibold">
                        {formatBRL(activeStock.priceXp || activeStock.priceI10, privacyMode)}
                      </div>
                    </div>
                    <div className="rounded-sm bg-[#F5F7F5] p-3">
                      <div className="text-[11px] text-[#52665E]">Saldo total</div>
                      <div className="tabular mt-1 text-lg font-semibold">
                        {formatBRL(activeStock.balanceXp, privacyMode)}
                      </div>
                    </div>
                    <div className="rounded-sm bg-[#F5F7F5] p-3">
                      <div className="text-[11px] text-[#52665E]">Preço-teto Bazin</div>
                      <div className="tabular mt-1 font-semibold text-[#0E5A42]">
                        {activeStock.bazin ? formatBRL(activeStock.bazin, privacyMode) : '—'}
                      </div>
                    </div>
                    <div className="rounded-sm bg-[#F5F7F5] p-3">
                      <div className="text-[11px] text-[#52665E]">Preço justo Graham</div>
                      <div className="tabular mt-1 font-semibold text-[#10211B]">
                        {activeStock.graham ? formatBRL(activeStock.graham, privacyMode) : '—'}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 border-y border-[#EDF1EE] py-3 text-xs text-[#52665E]">
                    <span>P/L: <strong className="tabular text-[#10211B]">{formatNum(activeStock.pl, 2)}</strong></span>
                    <span>DY: <strong className="tabular text-[#10211B]">{formatPct(activeStock.dy, 2)}</strong></span>
                    <span>YoC: <strong className="tabular text-[#0E5A42]">{formatPct(activeStock.yoc, 2)}</strong></span>
                    <span>Proventos: <strong className="tabular text-[#10211B]">{formatBRL(activeStock.dividends, privacyMode)}</strong></span>
                  </div>
                </>
              )}

              {activeFii && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">Segmento</div>
                    <div className="mt-1 font-semibold">{activeFii.segment}</div>
                  </div>
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">P/VP</div>
                    <div className="tabular mt-1 text-lg font-semibold">{formatNum(activeFii.pvp, 2)}</div>
                  </div>
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">DY Atual</div>
                    <div className="tabular mt-1 font-semibold text-[#0E5A42]">{formatPct(activeFii.dy, 2)}</div>
                  </div>
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">DY Méd. 5A</div>
                    <div className="tabular mt-1 font-semibold">{formatPct(activeFii.dy5y, 2)}</div>
                  </div>
                </div>
              )}

              {activeEtf && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">Saldo USD</div>
                    <div className="tabular mt-1 text-lg font-semibold">{formatUSD(activeEtf.balanceUsd, privacyMode)}</div>
                  </div>
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">Saldo BRL</div>
                    <div className="tabular mt-1 text-lg font-semibold">{formatBRL(activeEtf.balanceBrl, privacyMode)}</div>
                  </div>
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">Peso na classe</div>
                    <div className="tabular mt-1 font-semibold">{formatPct(activeEtf.classPct, 2)}</div>
                  </div>
                  <div className="rounded-sm bg-[#F5F7F5] p-3">
                    <div className="text-[11px] text-[#52665E]">Rentabilidade</div>
                    <div className="tabular mt-1 font-semibold text-[#0E5A42]">{formatPct(activeEtf.totalReturnPct, 2, true)}</div>
                  </div>
                </div>
              )}

              {activeAlerts.length > 0 && (
                <div className="rounded-sm border border-[#EBCACA] bg-[#F9E8E8] p-4">
                  <h3 className="text-xs font-semibold text-[#A82E2E]">Alertas ativos no RAG</h3>
                  <ul className="mt-2 space-y-1 text-xs text-[#7D2121]">
                    {activeAlerts.map((a) => (
                      <li key={a.id}>• {a.description}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-[#10211B]">Tese & gatilho de monitoramento</h3>
                {activeThesis ? (
                  <div className="mt-2 space-y-2 rounded-sm border border-[#D8E0DC] p-3 text-xs leading-relaxed text-[#52665E]">
                    <p><strong className="text-[#10211B]">Tese:</strong> {activeThesis.thesis}</p>
                    <p><strong className="text-[#10211B]">Gatilho:</strong> {activeThesis.trigger}</p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#52665E]">
                    Nenhuma tese individual registrada em <code>memory/teses-e-filtros.md</code> para este ticker.
                  </p>
                )}
              </div>

              {activeTransactions.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#10211B]">Lançamentos recentes</h3>
                  <div className="mt-2 divide-y divide-[#EDF1EE] border-y border-[#EDF1EE]">
                    {activeTransactions.map((tx, i) => (
                      <div key={i} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <div className="font-medium text-[#10211B]">{tx.order} · {tx.qty}</div>
                          <div className="text-[#52665E]">{tx.date} ({tx.source})</div>
                        </div>
                        <div className="tabular font-medium text-[#10211B]">
                          {privacyMode ? 'R$ ••••' : tx.total}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(activeStock?.url || activeFii?.url || activeEtf?.url) && (
                <a
                  href={(activeStock?.url || activeFii?.url || activeEtf?.url) ?? '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E5A42] hover:underline"
                >
                  <span>Abrir página no Investidor10</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
