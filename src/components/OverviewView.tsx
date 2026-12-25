import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AlertCircle, CalendarClock, ArrowUpRight, ShieldCheck } from 'lucide-react';
import type { RagSnapshot, ViewId } from '../types/rag.ts';
import { computeCdbMaturityLadder } from '../engine/finance.ts';
import { formatBRL, formatPct, formatPp } from '../utils/format.ts';

interface OverviewViewProps {
  snapshot: RagSnapshot;
  privacyMode: boolean;
  onNavigate: (view: ViewId, presetAporte?: number) => void;
}

const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const MACRO_COLORS: Record<string, string> = {
  rf: '#0E5A42',
  acoes: '#2B6E8A',
  fiis: '#B46918',
  internacional: '#5B518A',
};

function heatColor(val: number | null): string {
  if (val === null) return 'bg-[#F5F7F5] text-[#9AA8A2]';
  if (val >= 3) return 'bg-[#0E5A42] text-white';
  if (val >= 1.5) return 'bg-[#2C7A61] text-white';
  if (val >= 0.5) return 'bg-[#C8E0D6] text-[#10211B]';
  if (val > 0) return 'bg-[#E8F2EE] text-[#10211B]';
  if (val === 0) return 'bg-[#EDF1EE] text-[#52665E]';
  if (val > -1.5) return 'bg-[#F8DFDF] text-[#7D2121]';
  return 'bg-[#A82E2E] text-white';
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  snapshot,
  privacyMode,
  onNavigate,
}) => {
  const { summary, macroAllocation, fiiSubAllocation, wealthHistory, benchmarks, monthlyReturns, profile, health } = snapshot;

  const ladder = useMemo(
    () => computeCdbMaturityLadder(snapshot.fixedIncome, '2026-12-25'),
    [snapshot.fixedIncome]
  );

  const imovelProgressPct = profile.imovelGoal > 0
    ? Math.min(100, (profile.rfReserveCurrent / profile.imovelGoal) * 100)
    : 0;

  const actionableAmount = ladder.maturedGross > 0
    ? Math.round((ladder.maturedGross * 0.96) / 100) * 100
    : profile.monthlyFixedAporte;

  return (
    <div className="space-y-6">
      {/* Hero Net Worth Ledger */}
      <section className="ledger-panel grid grid-cols-1 divide-y divide-[#D8E0DC] xl:grid-cols-12 xl:divide-x xl:divide-y-0">
        <div className="p-6 sm:p-8 xl:col-span-6">
          <p className="text-xs font-medium text-[#52665E]">
            Patrimônio conciliado real ({snapshot.referenceDate})
          </p>
          <div className="font-display tabular mt-2 text-4xl font-semibold tracking-tight text-[#10211B] sm:text-5xl">
            {formatBRL(summary.reconciledTotal, privacyMode)}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-[#52665E]">
            <span>
              Projeção pós-aporte:{' '}
              <strong className="tabular font-semibold text-[#10211B]">
                {formatBRL(summary.projectedWithContribution, privacyMode)}
              </strong>
            </span>
            <span>
              Custódia corretora:{' '}
              <strong className="tabular font-semibold text-[#10211B]">
                {formatBRL(summary.xpCustody, privacyMode)}
              </strong>
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('simulator', profile.monthlyFixedAporte)}
              className="rounded-sm bg-[#0E5A42] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#0B4734]"
            >
              Planejar próximo aporte
            </button>
            <button
              type="button"
              onClick={() => onNavigate('portfolio')}
              className="rounded-sm border border-[#D8E0DC] bg-white px-4 py-2 text-[13px] font-medium text-[#10211B] hover:bg-[#EDF1EE]"
            >
              Abrir carteira completa
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-[#D8E0DC] xl:col-span-6">
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#52665E]">Rentabilidade total (TWR)</p>
            <p className="tabular mt-2 text-2xl font-semibold text-[#0E5A42]">
              {formatPct(summary.returnTotalTwr, 2, true)}
            </p>
            <p className="tabular mt-1 text-xs text-[#52665E]">
              12M: {formatPct(summary.return12m, 2, true)} · 2026: {formatPct(summary.return2026, 2, true)}
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#52665E]">Média de proventos (12M)</p>
            <p className="tabular mt-2 text-2xl font-semibold text-[#10211B]">
              {formatBRL(summary.monthlyAvg12m, privacyMode)}
            </p>
            <p className="tabular mt-1 text-xs text-[#52665E]">
              Total 12M: {formatBRL(summary.dividends12m, privacyMode)}
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="flex items-center gap-1.5 text-xs text-[#52665E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0E5A42]" />
              <span>Saúde financeira</span>
            </p>
            <p className="tabular mt-2 text-2xl font-semibold text-[#10211B]">
              {summary.healthScore}
              <span className="text-sm font-normal text-[#52665E]">/100</span>
            </p>
            <p className="mt-1 text-xs text-[#52665E]">
              {summary.healthLabel} · Volatilidade {formatPct(summary.volatilityAnnualized, 2)}
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#52665E]">Reserva Imóvel {profile.imovelTargetYear}</p>
            <p className="tabular mt-2 text-2xl font-semibold text-[#B46918]">
              {formatPct(imovelProgressPct, 1)}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1EE]">
              <div
                className="h-full bg-[#B46918]"
                style={{ width: `${imovelProgressPct}%` }}
              />
            </div>
            <p className="tabular mt-1 text-xs text-[#52665E]">
              {formatBRL(profile.rfReserveCurrent, privacyMode)} de {formatBRL(profile.imovelGoal, privacyMode)}
            </p>
          </div>
        </div>
      </section>

      {/* Actionable Strip */}
      {(ladder.maturedGross > 0 || ladder.imminent60Gross > 0 || snapshot.pendencias.open.length > 0) && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(ladder.maturedGross > 0 || ladder.imminent60Gross > 0) && (
            <div className="ledger-panel flex flex-col justify-between gap-3 border-l-4 border-l-[#B46918] p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-[#B46918]" />
                <div>
                  <h3 className="text-[13px] font-semibold text-[#10211B]">
                    {ladder.maturedGross > 0
                      ? 'CDBs vencidos prontos para reaplicação'
                      : 'Vencimentos nos próximos 60 dias'}
                  </h3>
                  <p className="tabular mt-0.5 text-xs text-[#52665E]">
                    {ladder.maturedGross > 0 && `Vencido: ${formatBRL(ladder.maturedGross, privacyMode)} bruto. `}
                    {ladder.imminent60Gross > 0 && `Próximos 60d: ${formatBRL(ladder.imminent60Gross, privacyMode)} bruto.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('simulator', actionableAmount)}
                className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-[#EAD2AF] bg-[#FAF0E2] px-3 py-1.5 text-xs font-medium text-[#9A5812] hover:bg-[#F3E2C9]"
              >
                <span>Simular destino</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {snapshot.pendencias.open.length > 0 && (
            <div className="ledger-panel flex flex-col justify-between gap-3 border-l-4 border-l-[#A82E2E] p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#A82E2E]" />
                <div>
                  <h3 className="text-[13px] font-semibold text-[#10211B]">
                    {snapshot.pendencias.open.length} pendências operacionais e {health.alerts.length} alertas de ativos
                  </h3>
                  <p className="mt-0.5 text-xs text-[#52665E]">
                    Consulte prazos, consultas formais e indicadores monitorados no RAG.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-[#D8E0DC] bg-white px-3 py-1.5 text-xs font-medium text-[#10211B] hover:bg-[#EDF1EE]"
              >
                <span>Revisar diário</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Allocation 50/20/20/10 + Wealth Evolution */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="ledger-panel p-6 xl:col-span-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold text-[#10211B]">
              Alocação macro (50/20/20/10)
            </h2>
            <span className="text-xs text-[#52665E]">Desvio vs. meta</span>
          </div>

          <div className="mt-5 space-y-5">
            {macroAllocation.map((row) => {
              const color = MACRO_COLORS[row.key] || '#0E5A42';
              const under = row.driftPp < 0;
              return (
                <div key={row.key}>
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="font-medium text-[#10211B]">{row.name}</span>
                    <span className="tabular font-semibold text-[#10211B]">
                      {formatPct(row.currentPct, 2)}{' '}
                      <span className="font-normal text-[#52665E]">/ {row.targetPct}%</span>
                    </span>
                  </div>
                  <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EDF1EE]">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${Math.min(100, row.currentPct)}%`, backgroundColor: color }}
                    />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-[#10211B]/60"
                      style={{ left: `${row.targetPct}%` }}
                      title={`Meta: ${row.targetPct}%`}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-[#52665E]">
                    <span className="tabular">{formatBRL(row.value, privacyMode)}</span>
                    <span
                      className={`tabular font-medium ${
                        under ? 'text-[#B46918]' : 'text-[#0E5A42]'
                      }`}
                    >
                      {formatPp(row.driftPp)} ({formatBRL(row.driftValue, privacyMode)})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* FII sub-allocation ledger */}
          <div className="mt-7 border-t border-[#D8E0DC] pt-5">
            <h3 className="text-xs font-semibold text-[#10211B]">
              Sub-alocação interna de FIIs (meta 60/30/10)
            </h3>
            <div className="mt-3 space-y-2">
              {fiiSubAllocation.map((seg) => (
                <div
                  key={seg.segment}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-[#52665E]">
                    {seg.segment} ({seg.count})
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="tabular font-medium text-[#10211B]">
                      {formatPct(seg.currentPct, 1)} / {seg.targetPct}%
                    </span>
                    <span
                      className={`tabular w-16 text-right font-medium ${
                        seg.driftPp < -1
                          ? 'text-[#B46918]'
                          : seg.driftPp > 1
                            ? 'text-[#52665E]'
                            : 'text-[#0E5A42]'
                      }`}
                    >
                      {formatPp(seg.driftPp, 1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Wealth evolution chart */}
        <div className="ledger-panel flex flex-col p-6 xl:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#10211B]">
                Evolução patrimonial
              </h2>
              <p className="mt-0.5 text-xs text-[#52665E]">
                Valor aplicado acumulado versus patrimônio total conciliado
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#52665E]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0E5A42]" /> Patrimônio
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#8FA39B]" /> Aplicado
              </span>
            </div>
          </div>

          <div className="mt-5 h-72 w-full flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={wealthHistory} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="patrimonioGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0E5A42" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0E5A42" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E5EBE7" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11, fill: '#52665E' }}
                  axisLine={{ stroke: '#D8E0DC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#52665E' }}
                  axisLine={false}
                  tickLine={false}
                  width={privacyMode ? 52 : 68}
                  tickFormatter={(v) => (privacyMode ? '•••' : formatBRL(v, false, true))}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatBRL(value, privacyMode),
                    name === 'total' ? 'Patrimônio Total' : 'Valor Aplicado',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #D8E0DC',
                    borderRadius: 2,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="applied"
                  stroke="#8FA39B"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#0E5A42"
                  strokeWidth={2.25}
                  fill="url(#patrimonioGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Monthly Returns Heatmap & Benchmarks */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="ledger-panel overflow-x-auto p-6 xl:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#10211B]">
            Rentabilidade mensal histórica
          </h2>
          <p className="mt-0.5 text-xs text-[#52665E]">
            Retorno percentual mês a mês reportado pelo Investidor10
          </p>

          <table className="mt-4 w-full min-w-[640px] border-separate border-spacing-1 text-[11px]">
            <thead>
              <tr className="text-[#52665E]">
                <th className="py-1 text-left font-medium">Ano</th>
                {MONTH_SHORT.map((m) => (
                  <th key={m} className="py-1 text-center font-medium">
                    {m}
                  </th>
                ))}
                <th className="py-1 text-right font-medium">Anual</th>
              </tr>
            </thead>
            <tbody>
              {monthlyReturns.map((row) => (
                <tr key={row.year}>
                  <td className="tabular pr-2 font-semibold text-[#10211B]">{row.year}</td>
                  {row.months.map((val, idx) => (
                    <td
                      key={idx}
                      className={`tabular rounded-[2px] px-1 py-2 text-center font-medium ${heatColor(val)}`}
                    >
                      {val === null ? '—' : `${val > 0 ? '+' : ''}${val.toFixed(1).replace('.', ',')}`}
                    </td>
                  ))}
                  <td
                    className={`tabular pl-2 text-right font-semibold ${
                      (row.annualReturn ?? 0) >= 0 ? 'text-[#0E5A42]' : 'text-[#A82E2E]'
                    }`}
                  >
                    {formatPct(row.annualReturn, 2, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ledger-panel overflow-x-auto p-6 xl:col-span-5">
          <h2 className="font-display text-xl font-semibold text-[#10211B]">
            Benchmarks
          </h2>
          <p className="mt-0.5 text-xs text-[#52665E]">
            Comparativo contra CDI, Ibovespa e IPCA
          </p>

          <table className="mt-4 w-full text-left text-xs">
            <thead className="border-b border-[#D8E0DC] text-[#52665E]">
              <tr>
                <th className="pb-2 font-medium">Horizonte</th>
                <th className="pb-2 text-right font-medium">Carteira</th>
                <th className="pb-2 text-right font-medium">CDI</th>
                <th className="pb-2 text-right font-medium">IBOV</th>
                <th className="pb-2 text-right font-medium">IPCA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE]">
              {benchmarks.map((b) => (
                <tr key={b.horizon}>
                  <td className="py-3 font-medium text-[#10211B]">{b.horizon}</td>
                  <td
                    className={`tabular py-3 text-right font-semibold ${
                      b.portfolio >= b.cdi ? 'text-[#0E5A42]' : 'text-[#10211B]'
                    }`}
                  >
                    {formatPct(b.portfolio, 2, true)}
                  </td>
                  <td className="tabular py-3 text-right text-[#52665E]">
                    {formatPct(b.cdi, 2, true)}
                  </td>
                  <td className="tabular py-3 text-right text-[#52665E]">
                    {formatPct(b.ibov, 2, true)}
                  </td>
                  <td className="tabular py-3 text-right text-[#52665E]">
                    {formatPct(b.ipca, 2, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 border-t border-[#D8E0DC] pt-4">
            <h3 className="text-xs font-semibold text-[#10211B]">Pilares da saúde financeira</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {health.pillars.map((p) => (
                <div key={p.name} className="rounded-sm bg-[#F5F7F5] p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] font-medium text-[#52665E]">{p.name}</span>
                    <span className="tabular text-sm font-semibold text-[#10211B]">{p.score}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#D8E0DC]">
                    <div
                      className="h-full bg-[#0E5A42]"
                      style={{ width: `${p.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
