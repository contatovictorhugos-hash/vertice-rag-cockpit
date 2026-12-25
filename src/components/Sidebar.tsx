import React from 'react';
import {
  LayoutDashboard,
  Layers,
  Calculator,
  Coins,
  Home,
  BookOpen,
  Eye,
  EyeOff,
  RefreshCw,
  Database,
  X,
} from 'lucide-react';
import type { RagSnapshot, ViewId } from '../types/rag.ts';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  snapshot: RagSnapshot;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  isDemoMode: boolean;
  onToggleDemo: () => void;
  onReload: () => void;
  isReloading: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
  { id: 'portfolio', label: 'Carteira & Valuation', icon: Layers },
  { id: 'simulator', label: 'Simulador de Aporte', icon: Calculator },
  { id: 'dividends', label: 'Proventos & Bola de Neve', icon: Coins },
  { id: 'imovel', label: 'Meta Imóvel 2028', icon: Home },
  { id: 'journal', label: 'Diário & Teses', icon: BookOpen },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  snapshot,
  privacyMode,
  onTogglePrivacy,
  isDemoMode,
  onToggleDemo,
  onReload,
  isReloading,
  mobileOpen,
  onCloseMobile,
}) => {
  const openPendencias = snapshot.pendencias.open.length;

  const content = (
    <aside className="flex h-full w-60 flex-col border-r border-[#D8E0DC] bg-white select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#D8E0DC] px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#0E5A42] text-white">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 18L12 5L20 18" strokeLinecap="square" strokeLinejoin="miter" />
              <path d="M8.5 18L12 12L15.5 18" strokeLinecap="square" />
            </svg>
          </div>
          <div>
            <div className="font-display text-lg font-semibold leading-none tracking-tight text-[#10211B]">
              Vértice
            </div>
            <div className="mt-1 text-[11px] text-[#52665E]">
              Cockpit patrimonial
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu"
          className="rounded p-1 text-[#52665E] hover:bg-[#EDF1EE] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Data source status */}
      <div className="border-b border-[#D8E0DC] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              isDemoMode ? 'bg-[#B46918]' : 'bg-[#0E5A42]'
            }`}
          />
          <span className="text-xs font-medium text-[#10211B]">
            {isDemoMode ? 'Modo demonstração' : 'RAG local conectado'}
          </span>
        </div>
        <div className="mt-1 text-[11px] leading-snug text-[#52665E]">
          Base: {snapshot.referenceDate}
        </div>
        <div className="mt-0.5 text-[11px] text-[#52665E]">
          {snapshot.stocks.length} ações, {snapshot.fiis.length} FIIs,{' '}
          {snapshot.fixedIncome.filter((f) => f.kind === 'cdb').length} CDBs
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Navegação principal" className="flex-1 space-y-0.5 px-3 py-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectView(id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-[#E3EFEA] text-[#0E5A42]'
                  : 'text-[#52665E] hover:bg-[#EDF1EE] hover:text-[#10211B]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </span>
              {id === 'journal' && openPendencias > 0 && (
                <span className="tabular rounded-sm bg-[#FAF0E2] px-1.5 py-0.5 text-[11px] font-semibold text-[#B46918]">
                  {openPendencias}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities */}
      <div className="space-y-1.5 border-t border-[#D8E0DC] px-3 py-3.5">
        <button
          type="button"
          onClick={onTogglePrivacy}
          className={`flex w-full items-center justify-between rounded-sm border px-3 py-2 text-xs font-medium transition-colors ${
            privacyMode
              ? 'border-[#0E5A42] bg-[#E3EFEA] text-[#0E5A42]'
              : 'border-[#D8E0DC] bg-white text-[#10211B] hover:bg-[#EDF1EE]'
          }`}
        >
          <span className="flex items-center gap-2">
            {privacyMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{privacyMode ? 'Valores ocultos' : 'Ocultar valores'}</span>
          </span>
          <kbd className="rounded border border-[#D8E0DC] bg-[#F5F7F5] px-1.5 py-0.5 text-[10px] font-semibold text-[#52665E]">
            P
          </kbd>
        </button>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onReload}
            disabled={isReloading || isDemoMode}
            title="Reler arquivos Markdown do RAG (somente leitura)"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-[#D8E0DC] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#10211B] hover:bg-[#EDF1EE] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isReloading ? 'animate-spin' : ''}`} />
            <span>Recarregar</span>
          </button>

          <button
            type="button"
            onClick={onToggleDemo}
            title={isDemoMode ? 'Voltar para RAG local' : 'Visualizar dados fictícios'}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-[#D8E0DC] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#10211B] hover:bg-[#EDF1EE]"
          >
            <Database className="h-3 w-3" />
            <span>{isDemoMode ? 'Usar RAG' : 'Demo'}</span>
          </button>
        </div>

        <p className="px-1 pt-1 text-[10px] leading-snug text-[#52665E]">
          Acesso estritamente somente-leitura à pasta local. Nenhum dado sai desta máquina.
        </p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {content}
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#10211B]/30" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
