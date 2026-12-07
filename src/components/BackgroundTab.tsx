import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Play,
  ShieldBan,
  ShieldOff,
} from 'lucide-react';
import { PROTOTYPE_FOOTER_NOTE } from '../data/initialData';
import { ManagedApp } from '../types';

interface BackgroundTabProps {
  masterEnabled: boolean;
  monitorEnabled: boolean;
  apps: ManagedApp[];
  now: number;
  lastMonitorEvent: { appName: string; timestamp: number } | null;
  onToggleMonitor: (nextValue: boolean) => void;
  onSimulateBackgroundLaunch: (app: ManagedApp) => void;
  onSimulateRandomAttempt: () => void;
}

type BackgroundFilter = 'all' | 'stopped' | 'allowed' | 'ask';

function isAppBackgroundBlocked(app: ManagedApp): boolean {
  return app.rule === 'blocked' || Boolean(app.backgroundDenied);
}

function formatShortTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function BackgroundTab({
  masterEnabled,
  monitorEnabled,
  apps,
  now,
  lastMonitorEvent,
  onToggleMonitor,
  onSimulateBackgroundLaunch,
  onSimulateRandomAttempt,
}: BackgroundTabProps) {
  const [filter, setFilter] = useState<BackgroundFilter>('all');

  const monitorActive = masterEnabled && monitorEnabled;

  const summary = useMemo(() => {
    let stopped = 0;
    let allowed = 0;
    let totalCaught = 0;
    for (const app of apps) {
      if (isAppBackgroundBlocked(app)) stopped++;
      else if (app.rule === 'allowed') allowed++;
      totalCaught += app.backgroundBlocksCount ?? 0;
    }
    return { stopped, allowed, totalCaught };
  }, [apps]);

  const sortedAndFilteredApps = useMemo(() => {
    const filtered = apps.filter((app) => {
      const stopped = isAppBackgroundBlocked(app);
      if (filter === 'stopped') return stopped;
      if (filter === 'allowed') return !stopped && app.rule === 'allowed';
      if (filter === 'ask') return !stopped && app.rule === 'ask';
      return true;
    });

    // Show Blocked and Denied apps first so stopped background apps are immediately visible
    return [...filtered].sort((a, b) => {
      const aRank = isAppBackgroundBlocked(a) ? 0 : a.rule === 'ask' ? 1 : 2;
      const bRank = isAppBackgroundBlocked(b) ? 0 : b.rule === 'ask' ? 1 : 2;
      if (aRank !== bRank) return aRank - bRank;
      return a.name.localeCompare(b.name);
    });
  }, [apps, filter]);

  return (
    <div className="phone-scroll flex-1 overflow-y-auto px-4 pb-6 pt-3">
      {/* Header */}
      <header className="mb-4">
        <h1 className="text-lg font-semibold leading-tight tracking-tight text-white">
          Background
        </h1>
        <p className="text-xs text-[#8C95AA]">
          Prevents blocked and denied apps from running in the background
        </p>
      </header>

      {/* Background Monitor Card */}
      <section
        aria-label="Background monitor status"
        className="rounded-2xl border border-white/[0.06] bg-[#171B26] p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-white">
              Background Monitor
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-[#9BA3B8]">
              {!masterEnabled
                ? 'Paused while Master Protection is off.'
                : monitorEnabled
                  ? 'Watching blocked apps and stopping background wake attempts automatically.'
                  : 'Monitor paused — toggle on to stop background launches.'}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={monitorEnabled}
            aria-label="Toggle background monitor"
            disabled={!masterEnabled}
            onClick={() => onToggleMonitor(!monitorEnabled)}
            className="flex min-h-[44px] shrink-0 items-center justify-center px-1 disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
          >
            <span
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 ${
                monitorActive ? 'bg-[#7C83FF]' : 'bg-[#2B3245]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  monitorEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        {/* 3-column tabular stats strip */}
        <div className="mt-4 grid grid-cols-3 divide-x divide-white/[0.07] border-t border-white/[0.07] pt-3.5 text-center">
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#F87171]">
              {summary.stopped}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA]">
              Not Running
            </div>
          </div>
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#34D399]">
              {summary.allowed}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA]">
              Allowed
            </div>
          </div>
          <div className="px-1">
            <div className="font-mono text-lg font-semibold tabular-nums text-[#A5AAFF]">
              {summary.totalCaught}
            </div>
            <div className="mt-0.5 text-[10px] leading-tight text-[#8C95AA]">
              Stopped Events
            </div>
          </div>
        </div>

        {/* Live last-caught notice & manual test button */}
        <div className="mt-3.5 flex flex-col gap-2.5 border-t border-white/[0.07] pt-3.5">
          {lastMonitorEvent && (
            <div className="flex items-center justify-between gap-2 text-xs text-[#CBD3E3]">
              <span className="truncate">
                Last stopped: <strong className="font-medium text-white">{lastMonitorEvent.appName}</strong>
              </span>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#8C95AA]">
                {formatShortTime(lastMonitorEvent.timestamp)}
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={summary.stopped === 0}
            onClick={onSimulateRandomAttempt}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#7C83FF]/15 px-3 text-xs font-semibold text-[#B4B8FF] transition-colors hover:bg-[#7C83FF]/25 active:scale-[0.98] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
          >
            <Play className="h-3.5 w-3.5" />
            Simulate Background Attempt Now
          </button>
        </div>
      </section>

      {/* Filter Tabs */}
      <section aria-label="Filter background list" className="mt-4">
        <div
          role="tablist"
          aria-label="Filter apps by background status"
          className="flex items-center gap-1 rounded-xl border border-white/[0.05] bg-[#171B26] p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'stopped', label: 'Not Running' },
              { id: 'allowed', label: 'Always Allow' },
              { id: 'ask', label: 'Always Ask' },
            ] as { id: BackgroundFilter; label: string }[]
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

      {/* Full App Background List */}
      <section aria-label="All apps background states" className="mt-4">
        <div className="mb-2.5 flex items-center justify-between px-0.5 text-xs text-[#8C95AA]">
          <span>All apps background status</span>
          <span className="font-mono tabular-nums">
            {sortedAndFilteredApps.length} / {apps.length}
          </span>
        </div>

        <div className="space-y-2.5">
          {sortedAndFilteredApps.map((app) => {
            const stopped = isAppBackgroundBlocked(app);
            const isTempAllowed =
              typeof app.tempAllowedUntil === 'number' && app.tempAllowedUntil > now;
            const ruleLabel =
              app.rule === 'blocked'
                ? 'Blocked'
                : app.backgroundDenied
                  ? 'Denied'
                  : app.rule === 'allowed'
                    ? 'Always Allow'
                    : 'Always Ask';

            const bgStatusText = stopped
              ? 'Not running in background'
              : app.rule === 'allowed'
                ? 'Allowed in background'
                : isTempAllowed
                  ? 'Allowed in background (15-min pass)'
                  : 'Paused until allowed';

            const blocksCount = app.backgroundBlocksCount ?? 0;

            return (
              <article
                key={app.id}
                className="rounded-2xl border border-white/[0.06] bg-[#171B26] p-3.5"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold tracking-tight text-white shadow-sm"
                    style={{ backgroundColor: app.color }}
                    aria-hidden="true"
                  >
                    {app.initials}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate text-[15px] font-medium text-white">
                        {app.name}
                      </h3>
                      <span className="shrink-0 text-[11px] text-[#8C95AA]">
                        {ruleLabel}
                      </span>
                    </div>

                    {/* Explicit Background State Line */}
                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                      {stopped ? (
                        <ShieldBan className="h-3.5 w-3.5 shrink-0 text-[#F87171]" />
                      ) : app.rule === 'allowed' || isTempAllowed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                      )}
                      <span
                        className={
                          stopped
                            ? 'font-medium text-[#FCA5A5]'
                            : app.rule === 'allowed' || isTempAllowed
                              ? 'text-[#6EE7B7]'
                              : 'text-[#FCD34D]'
                        }
                      >
                        {bgStatusText}
                      </span>
                    </div>

                    {/* Persisted block count & last caught timestamp */}
                    {stopped && blocksCount > 0 && (
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#7F889E]">
                        <span className="font-mono tabular-nums">
                          {blocksCount} {blocksCount === 1 ? 'attempt' : 'attempts'} stopped
                        </span>
                        {app.lastBackgroundBlockedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Last {formatShortTime(app.lastBackgroundBlockedAt)}
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Simulate Background Launch Action on Blocked / Denied Apps */}
                {stopped && (
                  <div className="mt-3 border-t border-white/[0.06] pt-2.5">
                    <button
                      type="button"
                      onClick={() => onSimulateBackgroundLaunch(app)}
                      className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#F87171]/25 bg-[#0E1117] px-3 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#2A141A] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
                    >
                      <ShieldOff className="h-3.5 w-3.5" />
                      Simulate background launch
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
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
