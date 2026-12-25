import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { RagSnapshot } from '../types/rag.ts';
import { simulateDividendSnowball } from '../engine/finance.ts';
import { formatBRL } from '../utils/format.ts';

interface DividendsViewProps {
  snapshot: RagSnapshot;
  privacyMode: boolean;
}

const MONTH_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export const DividendsView: React.FC<DividendsViewProps> = ({ snapshot, privacyMode }) => {
  const rvCapital = useMemo(
    () =>
      snapshot.stocks.reduce((a, b) => a + b.balanceXp, 0) +
      snapshot.fiis.reduce((a, b) => a + b.balanceXp, 0),
    [snapshot.stocks, snapshot.fiis]
  );

  const [monthlyAporteRv, setMonthlyAporteRv] = useState<number>(1000);
  const [annualYieldPct, setAnnualYieldPct] = useState<number>(9.2);
  const [dividendGrowthPct, setDividendGrowthPct] = useState<number>(4.0);
  const [reinvestDividends, setReinvestDividends] = useState<boolean>(true);
  const [horizonYears, setHorizonYears] = useState<number>(8);

  const annualTotals = useMemo(
    () =>
      [...snapshot.monthlyDividends]
        .sort((a, b) => a.year - b.year)
        .map((r) => ({
          year: String(r.year),
          total: r.annualTotal ?? 0,
          avg: r.monthlyAvg ?? 0,
        })),
    [snapshot.monthlyDividends]
  );

  const snowball = useMemo(
    () =>
      simulateDividendSnowball({
        currentRvCapital: rvCapital,
        currentMonthlyDividend: snapshot.summary.monthlyAvg12m,
        monthlyAporteRv,
        annualYieldPct,
        dividendGrowthPct,
        reinvestDividends,
        horizonMonths: horizonYears * 12,
      }),
    [rvCapital, snapshot.summary.monthlyAvg12m, monthlyAporteRv, annualYieldPct, dividendGrowthPct, reinvestDividends, horizonYears]
  );

  const chartSample = useMemo(
    () => snowball.series.filter((_, idx) => idx % 3 === 2 || idx === snowball.series.length - 1),
    [snowball.series]
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#10211B]">
          Proventos & Bola de Neve
        </h1>
        <p className="mt-1 text-[13px] text-[#52665E]">
          Evolução histórica de dividendos/JCP, agenda futura provisionada e simulação de renda passiva mensal.
        </p>
      </header>

      {/* Top stats */}
      <section className="ledger-panel grid grid-cols-2 divide-x divide-y divide-[#D8E0DC] lg:grid-cols-4 lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-[#52665E]">Média mensal (12M)</p>
          <p className="tabular mt-1.5 text-2xl font-semibold text-[#0E5A42]">
            {formatBRL(snapshot.summary.monthlyAvg12m, privacyMode)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#52665E]">Acumulado 12 meses</p>
          <p className="tabular mt-1.5 text-2xl font-semibold text-[#10211B]">
            {formatBRL(snapshot.summary.dividends12m, privacyMode)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#52665E]">Total histórico</p>
          <p className="tabular mt-1.5 text-2xl font-semibold text-[#10211B]">
            {formatBRL(snapshot.summary.accumulatedDividends, privacyMode)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#52665E]">Provisionados futuros</p>
          <p className="tabular mt-1.5 text-2xl font-semibold text-[#B46918]">
            {formatBRL(snapshot.summary.upcomingDividendsTotal, privacyMode)}
          </p>
        </div>
      </section>

      {/* Annual growth + Upcoming dividends */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="ledger-panel p-6 xl:col-span-5">
          <h2 className="font-display text-xl font-semibold text-[#10211B]">
            Crescimento anual de proventos
          </h2>
          <p className="mt-0.5 text-xs text-[#52665E]">
            Soma líquida recebida por ano (2023 a 2026)
          </p>

          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={annualTotals} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E5EBE7" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#52665E' }} axisLine={{ stroke: '#D8E0DC' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#52665E' }}
                  axisLine={false}
                  tickLine={false}
                  width={privacyMode ? 44 : 60}
                  tickFormatter={(v) => (privacyMode ? '•••' : formatBRL(v, false, true))}
                />
                <Tooltip
                  formatter={(v: number) => [formatBRL(v, privacyMode), 'Total no Ano']}
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #D8E0DC', borderRadius: 2, fontSize: 12 }}
                />
                <Bar dataKey="total" fill="#0E5A42" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ledger-panel overflow-x-auto p-6 xl:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#10211B]">
            Cronograma de proventos provisionados
          </h2>
          <p className="mt-0.5 text-xs text-[#52665E]">
            Lançamentos futuros registrados no Investidor10 / XP
          </p>

          <table className="mt-4 w-full min-w-[500px] text-left text-xs">
            <thead className="border-b border-[#D8E0DC] text-[#52665E]">
              <tr>
                <th className="pb-2 font-medium">Ativo</th>
                <th className="pb-2 font-medium">Evento</th>
                <th className="pb-2 font-medium">Data Com</th>
                <th className="pb-2 font-medium">Pagamento</th>
                <th className="pb-2 text-right font-medium">Líquido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EE]">
              {snapshot.upcomingDividends.map((d, i) => (
                <tr key={`${d.asset}-${i}`}>
                  <td className="py-2.5 font-semibold text-[#10211B]">{d.asset}</td>
                  <td className="py-2.5 text-[#52665E]">{d.event}</td>
                  <td className="tabular py-2.5 text-[#52665E]">{d.exDate}</td>
                  <td className="tabular py-2.5 font-medium text-[#10211B]">{d.payDate}</td>
                  <td className="tabular py-2.5 text-right font-semibold text-[#0E5A42]">
                    {formatBRL(d.netI10, privacyMode)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Monthly Matrix */}
      <section className="ledger-panel overflow-x-auto p-6">
        <h2 className="font-display text-xl font-semibold text-[#10211B]">
          Matriz mensal histórica (R$)
        </h2>
        <table className="mt-4 w-full min-w-[700px] text-right text-[11px]">
          <thead className="border-b border-[#D8E0DC] text-[#52665E]">
            <tr>
              <th className="pb-2 text-left font-medium">Ano</th>
              {MONTH_SHORT.map((m) => (
                <th key={m} className="pb-2 font-medium">{m}</th>
              ))}
              <th className="pb-2 font-medium">Média</th>
              <th className="pb-2 font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF1EE]">
            {snapshot.monthlyDividends.map((row) => (
              <tr key={row.year}>
                <td className="tabular py-2.5 text-left font-semibold text-[#10211B]">{row.year}</td>
                {row.months.map((v, i) => (
                  <td key={i} className="tabular py-2.5 text-[#52665E]">
                    {privacyMode ? '••' : v === null ? '—' : v.toFixed(2).replace('.', ',')}
                  </td>
                ))}
                <td className="tabular py-2.5 font-medium text-[#10211B]">
                  {formatBRL(row.monthlyAvg ?? null, privacyMode)}
                </td>
                <td className="tabular py-2.5 font-semibold text-[#0E5A42]">
                  {formatBRL(row.annualTotal ?? null, privacyMode)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Snowball Simulator */}
      <section className="ledger-panel grid grid-cols-1 gap-6 p-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#10211B]">
              Simulador bola de neve
            </h2>
            <p className="mt-1 text-xs text-[#52665E]">
              Base atual de RV (Ações + FIIs):{' '}
              <strong className="tabular text-[#10211B]">{formatBRL(rvCapital, privacyMode)}</strong>
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Aporte mensal em RV</span>
              <span className="tabular font-semibold">{formatBRL(monthlyAporteRv, privacyMode)}</span>
            </div>
            <input type="range" min={0} max={4000} step={100} value={monthlyAporteRv} onChange={(e) => setMonthlyAporteRv(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Dividend Yield médio anual</span>
              <span className="tabular font-semibold">{annualYieldPct.toFixed(1).replace('.', ',')}%</span>
            </div>
            <input type="range" min={5} max={13} step={0.2} value={annualYieldPct} onChange={(e) => setAnnualYieldPct(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Crescimento anual de proventos</span>
              <span className="tabular font-semibold">{dividendGrowthPct.toFixed(1).replace('.', ',')}%</span>
            </div>
            <input type="range" min={0} max={10} step={0.5} value={dividendGrowthPct} onChange={(e) => setDividendGrowthPct(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Horizonte</span>
              <span className="tabular font-semibold">{horizonYears} anos</span>
            </div>
            <input type="range" min={3} max={15} step={1} value={horizonYears} onChange={(e) => setHorizonYears(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#10211B]">
            <input type="checkbox" checked={reinvestDividends} onChange={(e) => setReinvestDividends(e.target.checked)} className="accent-[#0E5A42]" />
            <span>Reinvestir 100% dos proventos</span>
          </label>
        </div>

        <div className="flex flex-col xl:col-span-8">
          <div className="grid grid-cols-3 gap-3">
            {snowball.milestones.map((ms) => (
              <div key={ms.targetMonthly} className="rounded-sm border border-[#D8E0DC] bg-[#F5F7F5] p-3.5">
                <div className="text-[11px] text-[#52665E]">
                  Meta {formatBRL(ms.targetMonthly, false)}/mês
                </div>
                <div className="tabular mt-1 text-base font-semibold text-[#10211B]">
                  {ms.reachedLabel ?? `> ${horizonYears} anos`}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 h-64 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSample} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E5EBE7" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#52665E' }} axisLine={{ stroke: '#D8E0DC' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#52665E' }}
                  axisLine={false}
                  tickLine={false}
                  width={privacyMode ? 44 : 64}
                  tickFormatter={(v) => (privacyMode ? '•••' : formatBRL(v, false, true))}
                />
                <Tooltip
                  formatter={(v: number) => [formatBRL(v, privacyMode), 'Renda Mensal Estimada']}
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #D8E0DC', borderRadius: 2, fontSize: 12 }}
                />
                <Line type="monotone" dataKey="monthlyIncome" stroke="#0E5A42" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-[#52665E]">
            Ao final de {horizonYears} anos: renda estimada de{' '}
            <strong className="tabular text-[#0E5A42]">{formatBRL(snowball.finalMonthlyIncome, privacyMode)}/mês</strong>{' '}
            sobre capital de RV de <strong className="tabular text-[#10211B]">{formatBRL(snowball.finalCapital, privacyMode)}</strong>.
          </p>
        </div>
      </section>
    </div>
  );
};
