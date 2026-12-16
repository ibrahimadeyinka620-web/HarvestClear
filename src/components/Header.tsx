import type { TabId } from '../types/crop';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onResetDemo: () => void;
  onGoToCover?: () => void;
  availableCount: number;
  reservedCount: number;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'intake', label: 'Farmer Intake' },
  { id: 'reservation', label: 'Buyer Reservation' },
  { id: 'dashboard', label: 'Escrow Dashboard' },
];

export function Header({
  activeTab,
  onSelectTab,
  onResetDemo,
  onGoToCover,
  availableCount,
  reservedCount,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 md:flex-nowrap md:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => (onGoToCover ? onGoToCover() : onSelectTab('intake'))}
          title="Return to cover page"
          className="font-editorial cursor-pointer whitespace-nowrap shrink-0 text-left text-xl font-semibold tracking-tight text-[#0B251C] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          HarvestClear
        </button>

        {/* Zone 2: Clean single-line tabs */}
        <nav
          aria-label="Primary workspace sections"
          className="order-3 w-full border-t border-slate-100 pt-2.5 md:order-2 md:w-auto md:border-t-0 md:pt-0"
        >
          <div
            role="tablist"
            aria-label="Application tabs"
            className="flex w-full items-center justify-between gap-2 sm:justify-start sm:gap-6"
          >
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              const countValue =
                tab.id === 'reservation'
                  ? availableCount
                  : tab.id === 'dashboard' && reservedCount > 0
                    ? reservedCount
                    : null;

              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 sm:text-sm ${
                    isSelected
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {countValue !== null && (
                    <span className="ml-1 font-mono text-[11px] tabular-nums text-slate-500 sm:text-xs">
                      ({countValue})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Zone 3: Single utility action */}
        <div className="order-2 flex items-center shrink-0 md:order-3">
          <button
            type="button"
            onClick={onResetDemo}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Reset Demo
          </button>
        </div>
      </div>
    </header>
  );
}
