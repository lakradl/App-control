import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  Search,
  Shield,
  ShieldOff,
  X,
} from 'lucide-react';
import { PROTOTYPE_FOOTER_NOTE } from '../data/initialData';
import { AppRule, ManagedApp } from '../types';

interface AppsTabProps {
  masterEnabled: boolean;
  stats: {
    total: number;
    allowed: number;
    blocked: number;
    ask: number;
  };
  missingPermissionsCount: number;
  apps: ManagedApp[];
  now: number;
  onToggleMaster: (nextValue: boolean) => void;
  onOpenPermissions: () => void;
  onLaunchApp: (app: ManagedApp) => void;
  onRequestRuleChange: (app: ManagedApp, nextRule: AppRule) => void;
}

type FilterOption = 'all' | AppRule;

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const RULE_OPTIONS: { value: AppRule; label: string }[] = [
  { value: 'allowed', label: 'Always Allow' },
  { value: 'ask', label: 'Always Ask' },
  { value: 'blocked', label: 'Blocked' },
];

export function AppsTab({
  masterEnabled,
  stats,
  missingPermissionsCount,
  apps,
  now,
  onToggleMaster,
  onOpenPermissions,
  onLaunchApp,
  onRequestRuleChange,
}: AppsTabProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterOption>('all');

  const filteredApps = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return apps.filter((app) => {
      if (filter !== 'all' && app.rule !== filter) return false;
      if (!normalized) return true;
      return (
        app.name.toLowerCase().includes(normalized) ||
        app.category.toLowerCase().includes(normalized)
      );
    });
  }, [apps, query, filter]);

  return (
    <div className="phone-scroll flex-1 overflow-y-auto px-4 pb-6 pt-3">
      {/* Compact Header */}
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C83FF]/15 text-[#7C83FF]">
            {masterEnabled ? (
              <Shield className="h-5 w-5" />
            ) : (
              <ShieldOff className="h-5 w-5 text-[#9BA3B8]" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight tracking-tight text-white">
              App Control
            </h1>
            <p className="text-xs text-[#8C95AA]">
              {masterEnabled ? 'Protection active' : 'Protection paused'}
            </p>
          </div>
        </div>
      </header>

      {/* Dashboard Card: Master Switch + 4 Stats */}
      <section
        aria-label="Protection dashboard"
        className="rounded-2xl border border-white/[0.06] bg-[#171B26] p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-white">
              Master Protection
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-[#9BA3B8]">
              {masterEnabled
                ? 'Blocked and Always Ask apps trigger the lock screen on launch.'
                : 'All apps open freely while protection is off.'}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={masterEnabled}
            aria-label="Toggle master protection"
            onClick={() => onToggleMaster(!masterEnabled)}
            className="flex min-h-[44px] shrink-0 items-center justify-center px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
          >
            <span
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 ${
                masterEnabled ? 'bg-[#7C83FF]' : 'bg-[#2B3245]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  masterEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        {/* 4-column tabular stats strip */}
        <div className="mt-4 grid grid-cols-4 divide-x divide-white/[0.07] border-t border-white/[0.07] pt-3.5 text-center">
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-white">
              {stats.total}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA] whitespace-nowrap">
              Total
            </div>
          </div>
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#34D399]">
              {stats.allowed}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA] whitespace-nowrap">
              Always Allow
            </div>
          </div>
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#F87171]">
              {stats.blocked}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA] whitespace-nowrap">
              Blocked
            </div>
          </div>
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#FBBF24]">
              {stats.ask}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA] whitespace-nowrap">
              Always Ask
            </div>
          </div>
        </div>
      </section>

      {/* Red Warning Banner when required permissions are off */}
      {missingPermissionsCount > 0 && (
        <section
          role="alert"
          aria-label="Permissions warning"
          className="mt-3 rounded-2xl border border-[#F87171]/35 bg-[#2A141A] p-3.5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F87171]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#FECACA]">
                Permissions needed ({missingPermissionsCount} off)
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#FCA5A5]/85">
                Turn on all Android permissions so App Control can detect and lock apps reliably.
              </p>
              <button
                type="button"
                onClick={onOpenPermissions}
                className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#EF4444] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#DC2626] active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Review Permissions
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Search & Rule Filters */}
      <section aria-label="Search and filter apps" className="mt-4 space-y-2.5">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8499]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps..."
            aria-label="Search apps"
            className="h-11 w-full rounded-xl border border-white/[0.07] bg-[#171B26] pl-10 pr-10 text-sm text-white placeholder-[#7B8499] transition-colors focus:border-[#7C83FF] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#8C95AA] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Interactive rule filter bar */}
        <div
          role="tablist"
          aria-label="Filter apps by rule"
          className="flex items-center gap-1 rounded-xl border border-white/[0.05] bg-[#171B26] p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'allowed', label: 'Always Allow' },
              { id: 'ask', label: 'Always Ask' },
              { id: 'blocked', label: 'Blocked' },
            ] as { id: FilterOption; label: string }[]
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.id)}
                className={`min-h-[34px] flex-1 rounded-lg px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  item.id === 'all' ? 'flex-[0.55]' : ''
                } ${
                  active
                    ? 'bg-[#7C83FF] text-white'
                    : 'text-[#9BA3B8] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* App List */}
      <section aria-label="Installed apps" className="mt-4">
        <div className="mb-2.5 flex items-center justify-between px-0.5 text-xs text-[#8C95AA]">
          <span>Tap an app to test lock popup</span>
          <span className="font-mono tabular-nums">
            {filteredApps.length} / {apps.length}
          </span>
        </div>

        {filteredApps.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.06] bg-[#171B26] px-4 py-10 text-center">
            <p className="text-sm font-medium text-white">No matching apps</p>
            <p className="mt-1 text-xs text-[#8C95AA]">
              Try a different app name or reset the active filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-3 min-h-[38px] rounded-xl bg-[#7C83FF]/15 px-4 text-xs font-medium text-[#A5AAFF] hover:bg-[#7C83FF]/25"
            >
              Show All Apps
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredApps.map((app) => {
              const tempRemaining =
                typeof app.tempAllowedUntil === 'number'
                  ? app.tempAllowedUntil - now
                  : 0;
              const isTempAllowed = tempRemaining > 0;

              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-white/[0.06] bg-[#171B26] p-3 transition-colors hover:border-white/12"
                >
                  {/* Top row: tap to simulate launching the app */}
                  <button
                    type="button"
                    onClick={() => onLaunchApp(app)}
                    className="flex min-h-[44px] w-full items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF] rounded-xl"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold tracking-tight text-white shadow-sm"
                      style={{ backgroundColor: app.color }}
                      aria-hidden="true"
                    >
                      {app.initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium text-white">
                        {app.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#8C95AA]">
                        <span>{app.category}</span>
                        {isTempAllowed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-[#34D399]">
                              Unlocked {formatRemaining(tempRemaining)}
                            </span>
                          </>
                        )}
                      </div>
                      {app.rule === 'blocked' && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-[#FCA5A5]">
                          <span>Blocked in foreground</span>
                          <span aria-hidden="true" className="text-[#F87171]/55">
                            ·
                          </span>
                          <span>Blocked in background</span>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5 text-xs text-[#7B8499]">
                      <span>Open</span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>

                  {/* Rule Picker: Always Allow / Always Ask / Blocked */}
                  <div
                    role="group"
                    aria-label={`Rule for ${app.name}`}
                    className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-[#0E1117] p-1"
                  >
                    {RULE_OPTIONS.map((option) => {
                      const selected = app.rule === option.value;
                      let activeClasses = 'bg-[#7C83FF]/20 text-[#C4C7FF]';
                      if (option.value === 'allowed') {
                        activeClasses = 'bg-[#10B981]/20 text-[#6EE7B7]';
                      } else if (option.value === 'blocked') {
                        activeClasses = 'bg-[#EF4444]/20 text-[#FCA5A5]';
                      } else if (option.value === 'ask') {
                        activeClasses = 'bg-[#F59E0B]/20 text-[#FCD34D]';
                      }

                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            if (!selected) {
                              onRequestRuleChange(app, option.value);
                            }
                          }}
                          className={`min-h-[34px] rounded-lg px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#7C83FF] ${
                            selected
                              ? activeClasses
                              : 'text-[#7F889E] hover:text-[#CBD3E3]'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Prototype Footer Note */}
      <footer className="mt-6 border-t border-white/[0.06] pt-4 pb-2">
        <p className="text-[11px] leading-relaxed text-[#788196]">
          {PROTOTYPE_FOOTER_NOTE}
        </p>
      </footer>
    </div>
  );
}
