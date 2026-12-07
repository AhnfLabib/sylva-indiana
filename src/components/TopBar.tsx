import React from 'react';

export type AppView = 'network' | 'atlas' | 'species' | 'management' | 'learn';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenSources: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'atlas', label: 'Canopy Atlas' },
  { id: 'network', label: 'Stand Lab' },
  { id: 'species', label: 'Species' },
  { id: 'management', label: 'Management' },
  { id: 'learn', label: 'Learn' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onOpenSources,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b border-[var(--color-hairline)]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('atlas')}
          className="text-lg sm:text-xl font-medium tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Sylva Indiana
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--color-ecm)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSources}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[var(--color-ink)] rounded-md hover:bg-[#2a2e29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sources &amp; Export
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation strip (keeps total sticky height <= 11.5% on 390x844) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] px-2 overflow-x-auto"
      >
        <div className="flex items-center justify-between min-w-max gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`relative px-3 h-10 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2px] bg-[var(--color-ecm)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
