import React, { useCallback, useEffect, useState } from 'react';
import { Menu, Eye, EyeOff } from 'lucide-react';
import type { RagSnapshot, ViewId } from './types/rag.ts';
import { DEMO_SNAPSHOT } from './data/demoDataset.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { PortfolioView } from './components/PortfolioView.tsx';
import { AporteSimulatorView } from './components/AporteSimulatorView.tsx';
import { DividendsView } from './components/DividendsView.tsx';
import { Imovel2028View } from './components/Imovel2028View.tsx';
import { JournalView } from './components/JournalView.tsx';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [snapshot, setSnapshot] = useState<RagSnapshot | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [privacyMode, setPrivacyMode] = useState<boolean>(false);
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [simulatorPreset, setSimulatorPreset] = useState<number | undefined>(undefined);

  const loadLiveRag = useCallback(async () => {
    setIsReloading(true);
    setLoadNotice(null);
    try {
      const resp = await fetch('/api/rag', { cache: 'no-store' });
      const data = (await resp.json()) as RagSnapshot & { reason?: string };
      if (data && data.available && data.source === 'live') {
        setSnapshot(data);
        setIsDemoMode(false);
      } else {
        setSnapshot(DEMO_SNAPSHOT);
        setIsDemoMode(true);
        setLoadNotice(data.reason || 'Base RAG local indisponível. Exibindo dados fictícios de demonstração.');
      }
    } catch {
      setSnapshot(DEMO_SNAPSHOT);
      setIsDemoMode(true);
      setLoadNotice('Não foi possível conectar ao servidor local /api/rag. Exibindo Modo Demonstração.');
    } finally {
      setIsReloading(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveRag();
  }, [loadLiveRag]);

  // Global keyboard shortcut: "P" toggles Privacy Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'p' || e.key === 'P') {
        setPrivacyMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleDemo = () => {
    if (isDemoMode) {
      void loadLiveRag();
    } else {
      setSnapshot(DEMO_SNAPSHOT);
      setIsDemoMode(true);
      setLoadNotice(null);
    }
  };

  const handleNavigate = (view: ViewId, presetAporte?: number) => {
    if (presetAporte !== undefined) {
      setSimulatorPreset(presetAporte);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7F5] text-sm text-[#52665E]">
        Carregando base patrimonial local...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#10211B]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        snapshot={snapshot}
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode((p) => !p)}
        isDemoMode={isDemoMode}
        onToggleDemo={handleToggleDemo}
        onReload={() => void loadLiveRag()}
        isReloading={isReloading}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Mobile top bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#D8E0DC] bg-white px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu"
          className="rounded p-1.5 text-[#10211B] hover:bg-[#EDF1EE]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-display text-lg font-semibold text-[#10211B]">Vértice</span>
        <button
          type="button"
          onClick={() => setPrivacyMode((p) => !p)}
          aria-label="Alternar privacidade"
          className="rounded p-1.5 text-[#10211B] hover:bg-[#EDF1EE]"
        >
          {privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Content */}
      <main className="lg:pl-60">
        <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8 sm:py-8">
          {loadNotice && (
            <div className="mb-5 rounded-sm border border-[#EAD2AF] bg-[#FAF0E2] px-4 py-2.5 text-xs text-[#9A5812]">
              {loadNotice}
            </div>
          )}

          {activeView === 'overview' && (
            <OverviewView
              snapshot={snapshot}
              privacyMode={privacyMode}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'portfolio' && (
            <PortfolioView snapshot={snapshot} privacyMode={privacyMode} />
          )}

          {activeView === 'simulator' && (
            <AporteSimulatorView
              key={`sim-${simulatorPreset ?? 'default'}`}
              snapshot={snapshot}
              privacyMode={privacyMode}
              initialAmount={simulatorPreset}
            />
          )}

          {activeView === 'dividends' && (
            <DividendsView snapshot={snapshot} privacyMode={privacyMode} />
          )}

          {activeView === 'imovel' && (
            <Imovel2028View snapshot={snapshot} privacyMode={privacyMode} />
          )}

          {activeView === 'journal' && (
            <JournalView snapshot={snapshot} privacyMode={privacyMode} />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
