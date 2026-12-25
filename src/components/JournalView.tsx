import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { RagSnapshot } from '../types/rag.ts';

interface JournalViewProps {
  snapshot: RagSnapshot;
  privacyMode: boolean;
}

type JournalTab = 'idrs' | 'teses' | 'pendencias';

export const JournalView: React.FC<JournalViewProps> = ({ snapshot, privacyMode }) => {
  const [tab, setTab] = useState<JournalTab>('idrs');
  const [selectedIdrIdx, setSelectedIdrIdx] = useState<number>(0);

  const selectedIdr = snapshot.idrs[selectedIdrIdx] ?? snapshot.idrs[0];

  const tabs: { id: JournalTab; label: string; count?: number }[] = [
    { id: 'idrs', label: 'Diário de decisões (IDRs)', count: snapshot.idrs.length },
    { id: 'teses', label: 'Teses, regras & alertas', count: snapshot.health.alerts.length },
    { id: 'pendencias', label: 'Pendências & lançamentos', count: snapshot.pendencias.open.length },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#10211B]">
          Diário & Teses
        </h1>
        <p className="mt-1 text-[13px] text-[#52665E]">
          Leitura direta de <code>memory/decisoes/</code>, <code>teses-e-filtros.md</code> e <code>pendencias-e-acoes.md</code>.
        </p>
      </header>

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
              {t.label}
              {t.count !== undefined && (
                <span className="tabular ml-1.5 text-xs opacity-75">({t.count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* IDRS */}
      {tab === 'idrs' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <aside className="ledger-panel divide-y divide-[#EDF1EE] xl:col-span-4 max-h-[680px] overflow-y-auto">
            {snapshot.idrs.map((idr, idx) => {
              const active = idx === selectedIdrIdx;
              return (
                <button
                  key={idr.filename}
                  type="button"
                  onClick={() => setSelectedIdrIdx(idx)}
                  className={`block w-full p-4 text-left transition-colors ${
                    active ? 'bg-[#E3EFEA]/70 border-l-4 border-l-[#0E5A42]' : 'hover:bg-[#F5F7F5]'
                  }`}
                >
                  <div className="tabular text-[11px] font-medium text-[#52665E]">{idr.date}</div>
                  <div className="mt-1 text-[13px] font-semibold leading-snug text-[#10211B]">
                    {idr.title}
                  </div>
                  <div className="mt-1 text-[11px] text-[#52665E]">{idr.types}</div>
                </button>
              );
            })}
          </aside>

          <article className="ledger-panel p-6 xl:col-span-8">
            {selectedIdr ? (
              <>
                <div className="border-b border-[#D8E0DC] pb-4">
                  <div className="tabular text-xs font-medium text-[#0E5A42]">{selectedIdr.id}</div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#10211B]">
                    {selectedIdr.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#52665E]">
                    {selectedIdr.date} · {selectedIdr.types} · <code>{selectedIdr.filename}</code>
                  </p>
                </div>
                <div className="mt-4 max-h-[540px] overflow-y-auto whitespace-pre-wrap rounded-sm bg-[#F5F7F5] p-5 text-[12.5px] leading-relaxed text-[#10211B]">
                  {privacyMode
                    ? selectedIdr.rawMarkdown.replace(/R\$\s*[\d.,]+/g, 'R$ ••••').replace(/US\$\s*[\d.,]+/g, 'US$ •••')
                    : selectedIdr.rawMarkdown}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#52665E]">Nenhum IDR encontrado.</p>
            )}
          </article>
        </div>
      )}

      {/* TESES, REGRAS & ALERTAS */}
      {tab === 'teses' && (
        <div className="space-y-6">
          {/* Active alerts */}
          <section className="ledger-panel p-6">
            <h2 className="font-display text-xl font-semibold text-[#10211B]">
              Alertas ativos por ativo ({snapshot.health.alerts.length})
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {snapshot.health.alerts.map((al) => (
                <div
                  key={al.id}
                  className={`flex items-start gap-3 rounded-sm border p-3.5 ${
                    al.severity === 'alta'
                      ? 'border-[#EBCACA] bg-[#F9E8E8]/60'
                      : 'border-[#EAD2AF] bg-[#FAF0E2]/60'
                  }`}
                >
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      al.severity === 'alta' ? 'text-[#A82E2E]' : 'text-[#B46918]'
                    }`}
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-[#10211B]">{al.ticker}</span>
                    <p className="mt-0.5 leading-relaxed text-[#52665E]">{al.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Buy & Sell Rules */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="ledger-panel p-6">
              <h2 className="font-display text-xl font-semibold text-[#0E5A42]">
                Filtros de entrada (buy rules)
              </h2>
              <div className="mt-4 space-y-4">
                {snapshot.theses.buyRules.map((g) => (
                  <div key={g.group}>
                    <h3 className="text-xs font-semibold text-[#10211B]">{g.group}</h3>
                    <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-[#52665E]">
                      {g.rules.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="ledger-panel p-6">
              <h2 className="font-display text-xl font-semibold text-[#A82E2E]">
                Regras de saída (sell rules)
              </h2>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#52665E]">
                {snapshot.theses.sellRules.map((r, i) => (
                  <li key={i} className="rounded-sm border border-[#EBCACA] bg-[#F9E8E8]/40 p-3 text-[#10211B]">
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Active Theses */}
          <section className="ledger-panel overflow-x-auto p-6">
            <h2 className="font-display text-xl font-semibold text-[#10211B]">
              Teses ativas registradas
            </h2>
            <table className="mt-4 w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[#D8E0DC] text-[#52665E]">
                <tr>
                  <th className="pb-2 font-medium">Ativo</th>
                  <th className="pb-2 font-medium">Classe</th>
                  <th className="pb-2 font-medium">Tese principal</th>
                  <th className="pb-2 font-medium">Gatilho de monitoramento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE]">
                {snapshot.theses.active.map((t) => (
                  <tr key={t.asset}>
                    <td className="py-3 pr-3 font-semibold text-[#10211B]">{t.asset}</td>
                    <td className="py-3 pr-3 text-[#52665E]">{t.assetClass}</td>
                    <td className="py-3 pr-4 leading-relaxed text-[#10211B]">{t.thesis}</td>
                    <td className="py-3 leading-relaxed text-[#52665E]">{t.trigger}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* PENDÊNCIAS & LANÇAMENTOS */}
      {tab === 'pendencias' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="ledger-panel p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#10211B]">
                <Clock className="h-5 w-5 text-[#B46918]" />
                <span>Em aberto ({snapshot.pendencias.open.length})</span>
              </h2>
              <div className="mt-4 space-y-3">
                {snapshot.pendencias.open.map((p, i) => (
                  <div key={i} className="rounded-sm border border-[#EAD2AF] bg-[#FAF0E2]/40 p-3.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#10211B]">{p.item}</span>
                      <span className="tabular text-[11px] font-medium text-[#9A5812]">{p.dateOrDue}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-[#52665E]">{p.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="ledger-panel p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#10211B]">
                <CheckCircle2 className="h-5 w-5 text-[#0E5A42]" />
                <span>Resolvidos ({snapshot.pendencias.resolved.length})</span>
              </h2>
              <div className="mt-4 space-y-3">
                {snapshot.pendencias.resolved.map((p, i) => (
                  <div key={i} className="rounded-sm border border-[#D8E0DC] bg-[#F5F7F5] p-3.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#10211B]">{p.item}</span>
                      <span className="tabular text-[11px] text-[#52665E]">{p.dateOrDue}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-[#52665E]">{p.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="ledger-panel overflow-x-auto p-6">
            <h2 className="font-display text-xl font-semibold text-[#10211B]">
              Lançamentos recentes registrados
            </h2>
            <table className="mt-4 w-full min-w-[740px] text-left text-xs">
              <thead className="border-b border-[#D8E0DC] text-[#52665E]">
                <tr>
                  <th className="pb-2 font-medium">Data</th>
                  <th className="pb-2 font-medium">Ativo</th>
                  <th className="pb-2 font-medium">Classe</th>
                  <th className="pb-2 font-medium">Ordem</th>
                  <th className="pb-2 text-right font-medium">Qtd.</th>
                  <th className="pb-2 text-right font-medium">Preço</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                  <th className="pb-2 text-right font-medium">Fonte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE]">
                {snapshot.transactions.slice(0, 20).map((tx, i) => (
                  <tr key={i}>
                    <td className="tabular py-2.5 text-[#52665E]">{tx.date}</td>
                    <td className="py-2.5 font-semibold text-[#10211B]">{tx.asset}</td>
                    <td className="py-2.5 text-[#52665E]">{tx.assetClass}</td>
                    <td className="py-2.5">{tx.order}</td>
                    <td className="tabular py-2.5 text-right">{tx.qty}</td>
                    <td className="tabular py-2.5 text-right text-[#52665E]">
                      {privacyMode ? '••••' : tx.unitPrice}
                    </td>
                    <td className="tabular py-2.5 text-right font-semibold text-[#10211B]">
                      {privacyMode ? 'R$ ••••' : tx.total}
                    </td>
                    <td className="py-2.5 text-right text-[#52665E]">{tx.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
};
