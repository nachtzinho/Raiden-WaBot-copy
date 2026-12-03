import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  FolderGit2,
  LayoutGrid,
  ListChecks,
  Menu,
  SquareTerminal,
  Sticker,
  X,
} from 'lucide-react';
import { DEFAULT_BOT_CONFIG, type BotConfig } from './data/botTypes';
import { COMMANDS_CATALOG } from './data/commandsCatalog';
import { exportRepositoryZip, generateRepositoryFiles } from './data/repoGenerator';
import { OverviewPanel } from './components/OverviewPanel';
import { RepoExplorer } from './components/RepoExplorer';
import { StickerStudio } from './components/StickerStudio';
import { CommandsTable } from './components/CommandsTable';
import { BotSimulator } from './components/BotSimulator';

type TabId = 'overview' | 'files' | 'stickers' | 'commands' | 'simulator';

const STORAGE_KEY = 'raiden-turbo-nacht-config-v1';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof LayoutGrid }> = [
  { id: 'overview', label: 'Repositório & Dono', icon: LayoutGrid },
  { id: 'files', label: 'Arquivos do Código', icon: FolderGit2 },
  { id: 'stickers', label: 'Estúdio de Figurinhas', icon: Sticker },
  { id: 'commands', label: 'Catálogo de Comandos', icon: ListChecks },
  { id: 'simulator', label: 'Simulador do Bot', icon: SquareTerminal },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [config, setConfig] = useState<BotConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_BOT_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_BOT_CONFIG;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  const repoFiles = useMemo(() => generateRepositoryFiles(config), [config]);
  const stickerCommandsCount = useMemo(
    () => COMMANDS_CATALOG.filter((c) => c.category === 'STICKERS').length,
    []
  );

  const handleDownloadZip = async () => {
    setExporting(true);
    try {
      await exportRepositoryZip(config);
    } finally {
      setExporting(false);
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center border-b border-slate-200">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
            {config.botName || 'Raiden Turbo'}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <p className="font-medium text-slate-800 truncate">Dono: {config.ownerName || 'nacht'}</p>
          <p className="font-mono text-[11px] truncate">
            {config.githubUsername || 'nacht'}/{config.repoName || 'raiden-turbo'}
          </p>
        </div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold tracking-tight text-slate-900 truncate">
                {config.botName || 'Raiden Turbo'}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb à esquerda + 1 ação primária à direita */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-mono text-slate-400 truncate hidden sm:inline">
                {config.repoName || 'raiden-turbo'}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">{currentNav.label}</h1>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Gerando .zip...' : 'Baixar Repositório (.zip)'}
          </button>
        </header>

        {/* Viewport principal */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeTab === 'overview' && (
            <OverviewPanel
              config={config}
              files={repoFiles}
              totalCommands={COMMANDS_CATALOG.length}
              stickerCommandsCount={stickerCommandsCount}
              onChangeConfig={setConfig}
              onResetConfig={() => setConfig(DEFAULT_BOT_CONFIG)}
              onDownloadZip={handleDownloadZip}
              onNavigate={handleSelectTab}
            />
          )}

          {activeTab === 'files' && (
            <RepoExplorer files={repoFiles} repoName={config.repoName} />
          )}

          {activeTab === 'stickers' && <StickerStudio config={config} />}

          {activeTab === 'commands' && (
            <CommandsTable commands={COMMANDS_CATALOG} prefix={config.prefix} />
          )}

          {activeTab === 'simulator' && (
            <BotSimulator config={config} commands={COMMANDS_CATALOG} />
          )}
        </main>
      </div>
    </div>
  );
}
