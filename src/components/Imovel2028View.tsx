import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import type { RagSnapshot } from '../types/rag.ts';
import { simulateImovel2028 } from '../engine/finance.ts';
import { formatBRL, formatPct } from '../utils/format.ts';

interface Imovel2028ViewProps {
  snapshot: RagSnapshot;
  privacyMode: boolean;
}

export const Imovel2028View: React.FC<Imovel2028ViewProps> = ({ snapshot, privacyMode }) => {
  const { profile } = snapshot;

  const [monthlyAporte, setMonthlyAporte] = useState<number>(1500);
  const [annualBoost, setAnnualBoost] = useState<number>(3000);
  const [cdiAnnualPct, setCdiAnnualPct] = useState<number>(14.25);
  const [lciPctCdi, setLciPctCdi] = useState<number>(92);
  const [lciMixPct, setLciMixPct] = useState<number>(70);
  const [monthsRemaining, setMonthsRemaining] = useState<number>(24);

  const sim = useMemo(
    () =>
      simulateImovel2028({
        currentReserve: profile.rfReserveCurrent,
        goalAmount: profile.imovelGoal,
        monthsRemaining,
        monthlyAporte,
        annualBoost,
        cdiAnnualPct,
        lciPctCdi,
        cdbPctCdi: 100,
        lciMixPct,
      }),
    [profile.rfReserveCurrent, profile.imovelGoal, monthsRemaining, monthlyAporte, annualBoost, cdiAnnualPct, lciPctCdi, lciMixPct]
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#10211B]">
          Meta Imóvel {profile.imovelTargetYear}
        </h1>
        <p className="mt-1 text-[13px] text-[#52665E]">
          Projeção de liquidez até a entrada de {formatBRL(profile.imovelGoal, privacyMode)} e comparação tributária entre CDB e LCI/LCA isenta.
        </p>
      </header>

      {/* Progress banner */}
      <section className="ledger-panel border-l-4 border-l-[#B46918] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#52665E]">Reserva de liquidez atual (CDBs + Investback + Caixa)</p>
            <div className="font-display tabular mt-1 text-3xl font-semibold text-[#10211B] sm:text-4xl">
              {formatBRL(profile.rfReserveCurrent, privacyMode)}
              <span className="ml-2 text-lg font-normal text-[#52665E]">
                / {formatBRL(profile.imovelGoal, privacyMode)}
              </span>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <div className="tabular text-3xl font-semibold text-[#B46918]">
              {formatPct(sim.progressPct, 2)}
            </div>
            <p className="text-xs text-[#52665E]">
              {sim.goalReachedLabel
                ? `Meta atingida em ${sim.goalReachedLabel}`
                : 'Ajuste o aporte mensal para atingir no prazo'}
            </p>
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#EDF1EE]">
          <div
            className="h-full bg-[#B46918] transition-all duration-300"
            style={{ width: `${Math.min(100, sim.progressPct)}%` }}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Sliders */}
        <section className="ledger-panel space-y-5 p-6 xl:col-span-4">
          <h2 className="font-display text-lg font-semibold text-[#10211B]">
            Premissas de acumulação
          </h2>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Aporte mensal em RF</span>
              <span className="tabular font-semibold">{formatBRL(monthlyAporte, privacyMode)}</span>
            </div>
            <input type="range" min={500} max={3500} step={100} value={monthlyAporte} onChange={(e) => setMonthlyAporte(Number(e.target.value))} className="ledger-range mt-2 w-full" />
            <p className="tabular mt-1 text-[11px] text-[#52665E]">
              Mínimo necessário p/ meta (base): {formatBRL(sim.requiredMonthlyForGoal, privacyMode)}/mês
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Reforço anual (13º / PLR)</span>
              <span className="tabular font-semibold">{formatBRL(annualBoost, privacyMode)}</span>
            </div>
            <input type="range" min={0} max={12000} step={500} value={annualBoost} onChange={(e) => setAnnualBoost(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">CDI médio anual projetado</span>
              <span className="tabular font-semibold">{formatPct(cdiAnnualPct, 2)}</span>
            </div>
            <input type="range" min={8} max={16} step={0.25} value={cdiAnnualPct} onChange={(e) => setCdiAnnualPct(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Taxa média LCI/LCA (% CDI)</span>
              <span className="tabular font-semibold">{lciPctCdi}% CDI</span>
            </div>
            <input type="range" min={82} max={100} step={1} value={lciPctCdi} onChange={(e) => setLciPctCdi(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Parcela nova em LCI/LCA isenta</span>
              <span className="tabular font-semibold">{lciMixPct}%</span>
            </div>
            <input type="range" min={0} max={100} step={5} value={lciMixPct} onChange={(e) => setLciMixPct(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#52665E]">Prazo restante</span>
              <span className="tabular font-semibold">{monthsRemaining} meses</span>
            </div>
            <input type="range" min={12} max={36} step={1} value={monthsRemaining} onChange={(e) => setMonthsRemaining(Number(e.target.value))} className="ledger-range mt-2 w-full" />
          </div>
        </section>

        {/* Chart & IR Comparison */}
        <section className="space-y-6 xl:col-span-8">
          <div className="ledger-panel p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-[#10211B]">
                Trajetória projetada (3 cenários)
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#52665E]">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0E5A42]" /> Base</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#2B6E8A]" /> Otimista</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#8FA39B]" /> Conservador</span>
              </div>
            </div>

            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sim.series} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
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
                    formatter={(value: number, name: string) => [
                      formatBRL(value, privacyMode),
                      name === 'base'
                        ? 'Cenário Base'
                        : name === 'optimistic'
                          ? 'Otimista (+1% CDI)'
                          : 'Conservador (-2% CDI)',
                    ]}
                    contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #D8E0DC', borderRadius: 2, fontSize: 12 }}
                  />
                  <ReferenceLine
                    y={profile.imovelGoal}
                    stroke="#B46918"
                    strokeDasharray="5 4"
                    label={{ value: 'Meta', position: 'insideTopRight', fill: '#B46918', fontSize: 11 }}
                  />
                  <Line type="monotone" dataKey="optimistic" stroke="#2B6E8A" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
                  <Line type="monotone" dataKey="base" stroke="#0E5A42" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="conservative" stroke="#8FA39B" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* CDB vs LCI Comparison */}
          <div className="ledger-panel grid grid-cols-1 divide-y divide-[#D8E0DC] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs text-[#52665E]">100% CDB (100% CDI líq. IR)</p>
              <p className="tabular mt-1.5 text-xl font-semibold text-[#10211B]">
                {formatBRL(sim.projectedFinalCdbOnly, privacyMode)}
              </p>
              <p className="mt-1 text-[11px] text-[#52665E]">Estimando alíquota efetiva ~16%.</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#52665E]">Mix atual ({lciMixPct}% LCI/LCA {lciPctCdi}% CDI)</p>
              <p className="tabular mt-1.5 text-xl font-semibold text-[#0E5A42]">
                {formatBRL(sim.projectedFinalBase, privacyMode)}
              </p>
              <p className="mt-1 text-[11px] text-[#52665E]">
                Otimista: {formatBRL(sim.projectedFinalOptimistic, privacyMode)}
              </p>
            </div>
            <div className="p-5 bg-[#E3EFEA]/40">
              <p className="text-xs font-medium text-[#0E5A42]">Ganho líquido vs. só CDB</p>
              <p className="tabular mt-1.5 text-xl font-semibold text-[#0E5A42]">
                {sim.estimatedTaxSavings >= 0 ? '+' : ''}
                {formatBRL(sim.estimatedTaxSavings, privacyMode)}
              </p>
              <p className="mt-1 text-[11px] text-[#52665E]">
                Economia fiscal acumulada no período.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
