import { History, Trash2 } from 'lucide-react';
import { PROTOTYPE_FOOTER_NOTE } from '../data/initialData';
import { ActivityEvent } from '../types';

interface ActivityTabProps {
  events: ActivityEvent[];
  onClear: () => void;
}

function formatEventTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function formatEventDay(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  if (isToday) return 'Today';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function ActivityTab({ events, onClear }: ActivityTabProps) {
  return (
    <div className="phone-scroll flex-1 overflow-y-auto px-4 pb-6 pt-3">
      {/* Header */}
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold leading-tight tracking-tight text-white">
            Recent Activity
          </h1>
          <p className="text-xs text-[#8C95AA]">
            Last 10 lock, rule, and permission events
          </p>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={events.length === 0}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#171B26] px-3 text-xs font-medium text-[#CBD3E3] transition-colors hover:bg-[#1E2433] hover:text-white disabled:opacity-40 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </header>

      {/* Activity List */}
      {events.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.06] bg-[#171B26] px-5 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0E1117] text-[#7B8499]">
            <History className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-white">No recent activity</p>
          <p className="mt-1 text-xs leading-relaxed text-[#8C95AA]">
            Events appear here when you launch locked apps, update rules, or grant permissions.
          </p>
        </div>
      ) : (
        <section
          aria-label="Recent activity log"
          className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#171B26]"
        >
          {events.map((event) => (
            <div key={event.id} className="px-4 py-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm leading-snug text-[#F1F4FA]">
                  {event.message}
                </p>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#7F889E]">
                <span>{formatEventDay(event.timestamp)}</span>
                <span aria-hidden="true">·</span>
                <time
                  dateTime={new Date(event.timestamp).toISOString()}
                  className="font-mono tabular-nums"
                >
                  {formatEventTime(event.timestamp)}
                </time>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Prototype Footer Note */}
      <footer className="mt-6 border-t border-white/[0.06] pt-4 pb-2">
        <p className="text-[11px] leading-relaxed text-[#788196]">
          {PROTOTYPE_FOOTER_NOTE}
        </p>
      </footer>
    </div>
  );
}
