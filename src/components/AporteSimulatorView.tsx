import React, { useMemo, useState } from 'react';
import { Copy, Download, Check, FileText } from 'lucide-react';
import type { RagSnapshot } from '../types/rag.ts';
import {
  type AporteStrategy,
  computeCdbMaturityLadder,
  generateIdrMarkdown,
  simulateSmartAporte,
} from '../engine/finance.ts';
import { formatBRL, formatPct, formatPp, formatUSD } from '../utils/format.ts';

interface AporteSimulatorViewProps {
  snapshot: RagSnapshot;
  privacyMode: boolean;
  initialAmount?: number;
}

const STRATEGIES: { id: AporteStrategy; label: string; desc: string }[] = [
  {
    id: 'equilibrio',
    label: 'Equilíbrio 50/20/20/10',
    desc: 'Corrige déficits reais contra a meta macro.',
  },
  {
    id: 'imovel2028',
    label: 'Foco Imóvel 2028',
    desc: 'Garante liquidez isenta (LCI/LCA) primeiro.',
  },
  {
    id: 'renda_passiva',
    label: 'Renda Passiva',
    desc: '55% em FIIs descontados + 45% em ações Bazin.',
  },
];

export const AporteSimulatorView: React.FC<AporteSimulatorViewProps> = ({
  snapshot,
  privacyMode,
  initialAmount,
}) => {
  const [amountBrl, setAmountBrl] = useState<number>(initialAmount ?? 2000);
  const [strategy, setStrategy] = useState<AporteStrategy>('equilibrio');
  const [imovelRfPct, setImovelRfPct] = useState<number>(60);
  const [excludedTickers, setExcludedTickers] = useState<string[]>([]);
  const [concentrateSingleEtf, setConcentrateSingleEtf] = useState<boolean>(true);
  const [usdBrlRate, setUsdBrlRate] = useState<number>(5.5);
  const [maxStocksCount, setMaxStocksCount] = useState<number>(3);
  const [maxFiisCount, setMaxFiisCount] = useState<number>(2);
  const [showIdr, setShowIdr] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const options = useMemo(
    () => ({
      amountBrl,
      strategy,
      imovelRfPct,
      excludedTickers,
      concentrateSingleEtf,
      usdBrlRate,
      maxStocksCount,
      maxFiisCount,
    }),
    [amountBrl, strategy, imovelRfPct, excludedTickers, concentrateSingleEtf, usdBrlRate, maxStocksCount, maxFiisCount]
  );

  const result = useMemo(
    () => simulateSmartAporte(snapshot, options),
    [snapshot, options]
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const cdbLadder = useMemo(
    () => computeCdbMaturityLadder(snapshot.fixedIncome, todayIso),
    [snapshot.fixedIncome, todayIso]
  );

  const idrMarkdown = useMemo(
    () => generateIdrMarkdown(snapshot, result, options, todayIso),
    [snapshot, result, options, todayIso]
  );

  const toggleExclusion = (ticker: string) => {
    setExcludedTickers((prev) =>
      prev.includes(ticker) ? prev.filter((t) => t !== ticker) : [...prev, ticker]
    );
  };

  const quickPresets = [
    { label: 'Aporte mensal', value: snapshot.profile.monthlyFixedAporte || 2000 },
    {
      label: cdbLadder.maturedGross > 0 ? 'CDBs vencidos' : 'Aporte extra',
      value:
        cdbLadder.maturedGross > 0
          ? Math.round((cdbLadder.maturedGross * 0.96) / 100) * 100
          : 5000,
    },
    { label: 'Proventos', value: Math.round(snapshot.summary.monthlyAvg12m / 10) * 10 || 250 },
    { label: 'Aporte + Proventos', value: 3000 },
  ];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(idrMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([idrMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${todayIso}-idr-${strategy}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const popularTickers = useMemo(
    () => snapshot.stocks.slice(0, 8).map((x) => x.ticker),
    [snapshot.stocks]
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#10211B]">
          Simulador de Aporte Inteligente
        </h1>
        <p className="mt-1 text-[13px] text-[#52665E]">
          Calcula ordens inteiras na B3 segundo os desvios da sua meta e gera o rascunho de IDR em Markdown.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Controls Column */}
        <section className="ledger-panel space-y-6 p-6 xl:col-span-5">
          <div>
            <label htmlFor="aporte-amount" className="block text-xs font-semibold text-[#10211B]">
              Valor disponível para alocar (R$)
            </label>
            <input
              id="aporte-amount"
              type="number"
              min={100}
              step={100}
              value={amountBrl}
              onChange={(e) => setAmountBrl(Math.max(0, Number(e.target.value) || 0))}
              className="tabular mt-2 w-full rounded-sm border border-[#D8E0DC] bg-white px-3 py-2.5 text-xl font-semibold text-[#10211B]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickPresets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setAmountBrl(p.value)}
                  className={`rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    amountBrl === p.value
                      ? 'border-[#0E5A42] bg-[#E3EFEA] text-[#0E5A42]'
                      : 'border-[#D8E0DC] bg-[#F5F7F5] text-[#52665E] hover:text-[#10211B]'
                  }`}
                >
                  {p.label}: {formatBRL(p.value, privacyMode)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#10211B]">Estratégia</p>
            <div className="mt-2 space-y-2">
              {STRATEGIES.map((s) => {
                const active = strategy === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStrategy(s.id)}
                    className={`w-full rounded-sm border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#0E5A42] bg-[#E3EFEA]/60'
                        : 'border-[#D8E0DC] bg-white hover:bg-[#F5F7F5]'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#10211B]">{s.label}</div>
                    <div className="mt-0.5 text-xs text-[#52665E]">{s.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {strategy === 'imovel2028' && (
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold text-[#10211B]">Fatia em Renda Fixa (LCI/LCA 2028)</span>
                <span className="tabular font-semibold text-[#0E5A42]">{imovelRfPct}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                value={imovelRfPct}
                onChange={(e) => setImovelRfPct(Number(e.target.value))}
                className="ledger-range mt-2 w-full"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 border-t border-[#EDF1EE] pt-4">
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#52665E]">Máx. ações</span>
                <span className="tabular font-semibold">{maxStocksCount}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={maxStocksCount}
                onChange={(e) => setMaxStocksCount(Number(e.target.value))}
                className="ledger-range mt-2 w-full"
              />
            </div>
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#52665E]">Máx. FIIs</span>
                <span className="tabular font-semibold">{maxFiisCount}</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                value={maxFiisCount}
                onChange={(e) => setMaxFiisCount(Number(e.target.value))}
                className="ledger-range mt-2 w-full"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-[#EDF1EE] pt-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={concentrateSingleEtf}
                onChange={(e) => setConcentrateSingleEtf(e.target.checked)}
                className="mt-0.5 accent-[#0E5A42]"
              />
              <span className="text-[#10211B]">
                Concentrar dólar em <strong>1 único ETF EUA</strong>
                <span className="block text-[#52665E]">
                  Dilui o peso da taxa fixa de US$ 1,00 da corretora em aportes menores.
                </span>
              </span>
            </label>

            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#52665E]">Câmbio USD/BRL estimado</span>
                <span className="tabular font-semibold text-[#10211B]">
                  R$ {usdBrlRate.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <input
                type="range"
                min={4.8}
                max={6.4}
                step={0.05}
                value={usdBrlRate}
                onChange={(e) => setUsdBrlRate(Number(e.target.value))}
                className="ledger-range mt-2 w-full"
              />
            </div>
          </div>

          <div className="border-t border-[#EDF1EE] pt-4">
            <p className="text-xs font-semibold text-[#10211B]">Exclusões táticas</p>
            <p className="mt-0.5 text-[11px] text-[#52665E]">
              Ativos marcados não entrarão na sugestão de ordens.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {popularTickers.map((t) => {
                const blocked = excludedTickers.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleExclusion(t)}
                    className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors ${
                      blocked
                        ? 'border-[#EBCACA] bg-[#F9E8E8] text-[#A82E2E] line-through'
                        : 'border-[#D8E0DC] bg-white text-[#10211B] hover:bg-[#EDF1EE]'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Output Column */}
        <section className="space-y-6 xl:col-span-7">
          {/* Summary strip */}
          <div className="ledger-panel grid grid-cols-3 divide-x divide-[#D8E0DC]">
            <div className="p-5">
              <p className="text-xs text-[#52665E]">Total alocado</p>
              <p className="tabular mt-1 text-2xl font-semibold text-[#0E5A42]">
                {formatBRL(result.totalAllocated, privacyMode)}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#52665E]">Caixa residual</p>
              <p className="tabular mt-1 text-2xl font-semibold text-[#10211B]">
                {formatBRL(result.leftoverBrl, privacyMode)}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#52665E]">Ordens geradas</p>
              <p className="tabular mt-1 text-2xl font-semibold text-[#10211B]">
                {result.orders.length}
              </p>
            </div>
          </div>

          {/* Orders Table */}
          <div className="ledger-panel overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E0DC] px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-[#10211B]">
                Ordens sugeridas
              </h2>
              <button
                type="button"
                onClick={() => setShowIdr((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#0E5A42] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0B4734]"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{showIdr ? 'Ocultar rascunho IDR' : 'Gerar rascunho IDR (.md)'}</span>
              </button>
            </div>

            {result.orders.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#52665E]">
                Aumente o valor do aporte ou reduza as exclusões táticas para gerar ordens válidas.
              </div>
            ) : (
              <table className="w-full min-w-[600px] text-left text-[13px]">
                <thead className="border-b border-[#D8E0DC] bg-[#EDF1EE] text-xs text-[#52665E]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Ativo</th>
                    <th className="px-3 py-2.5 font-medium">Classe</th>
                    <th className="px-3 py-2.5 text-right font-medium">Qtd.</th>
                    <th className="px-3 py-2.5 text-right font-medium">Preço unit.</th>
                    <th className="px-4 py-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE]">
                  {result.orders.map((o, i) => (
                    <tr key={`${o.ticker}-${i}`} className="align-top">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#10211B]">{o.ticker}</div>
                        <div className="mt-0.5 text-[11px] text-[#52665E]">{o.rationale}</div>
                        {o.usdAmount !== undefined && (
                          <div className="tabular mt-0.5 text-[11px] text-[#5B518A]">
                            ≈ {formatUSD(o.usdAmount, privacyMode)} (taxa est. US$ {o.estimatedFeeUsd?.toFixed(2)} / {o.feePct?.toFixed(2)}%)
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-[#52665E]">{o.assetClassLabel}</td>
                      <td className="tabular px-3 py-3 text-right font-medium">
                        {o.unitLabel === 'cotas' && o.assetClass === 'internacional'
                          ? o.qty.toFixed(4).replace('.', ',')
                          : o.qty}{' '}
                        <span className="text-[11px] font-normal text-[#52665E]">{o.unitLabel}</span>
                      </td>
                      <td className="tabular px-3 py-3 text-right text-[#52665E]">
                        {formatBRL(o.unitPriceBrl, privacyMode)}
                      </td>
                      <td className="tabular px-4 py-3 text-right font-semibold text-[#10211B]">
                        {formatBRL(o.totalBrl, privacyMode)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Before / After Allocation table */}
          <div className="ledger-panel overflow-x-auto p-5">
            <h3 className="text-xs font-semibold text-[#10211B]">Impacto na alocação macro (antes vs. depois)</h3>
            <table className="mt-3 w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-[#D8E0DC] text-[#52665E]">
                <tr>
                  <th className="pb-2 font-medium">Classe</th>
                  <th className="pb-2 text-right font-medium">Antes</th>
                  <th className="pb-2 text-right font-medium">Aporte</th>
                  <th className="pb-2 text-right font-medium">Depois</th>
                  <th className="pb-2 text-right font-medium">Meta</th>
                  <th className="pb-2 text-right font-medium">Desvio final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE]">
                {result.classAllocations.map((c) => (
                  <tr key={c.key}>
                    <td className="py-2.5 font-medium text-[#10211B]">{c.name}</td>
                    <td className="tabular py-2.5 text-right text-[#52665E]">{formatPct(c.beforePct, 2)}</td>
                    <td className="tabular py-2.5 text-right font-medium text-[#0E5A42]">
                      {c.aporteValue > 0 ? `+${formatBRL(c.aporteValue, privacyMode)}` : '—'}
                    </td>
                    <td className="tabular py-2.5 text-right font-semibold text-[#10211B]">{formatPct(c.afterPct, 2)}</td>
                    <td className="tabular py-2.5 text-right text-[#52665E]">{c.targetPct}%</td>
                    <td
                      className={`tabular py-2.5 text-right font-medium ${
                        c.afterDriftPp < -0.5 ? 'text-[#B46918]' : 'text-[#0E5A42]'
                      }`}
                    >
                      {formatPp(c.afterDriftPp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {result.rationalePoints.length > 0 && (
              <ul className="mt-4 space-y-1 border-t border-[#EDF1EE] pt-3 text-xs text-[#52665E]">
                {result.rationalePoints.map((pt, i) => (
                  <li key={i}>• {pt}</li>
                ))}
              </ul>
            )}
          </div>

          {/* IDR Markdown Panel */}
          {showIdr && (
            <div className="ledger-panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#10211B]">
                  Rascunho pronto para <code>memory/decisoes/</code>
                </h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#D8E0DC] bg-white px-3 py-1.5 text-xs font-medium text-[#10211B] hover:bg-[#EDF1EE]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#0E5A42]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copiado' : 'Copiar Markdown'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[#10211B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D352C]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Baixar .md</span>
                  </button>
                </div>
              </div>
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-sm border border-[#D8E0DC] bg-[#F5F7F5] p-4 font-mono text-[11px] leading-relaxed text-[#10211B]">
                {idrMarkdown}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
