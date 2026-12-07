import { ReactNode, useEffect, useState } from 'react';
import { BatteryFull, Signal, Wifi } from 'lucide-react';

interface PhoneFrameProps {
  children: ReactNode;
  toast: { id: number; message: string; tone?: 'info' | 'success' | 'danger' } | null;
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function PhoneFrame({ children, toast }: PhoneFrameProps) {
  const [clock, setClock] = useState<string>(() => formatClock(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-[#0E1117] md:flex md:items-center md:justify-center md:bg-[#080A0F] md:p-6">
      {/* Ambient backdrop glow on desktop only */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden md:block"
        style={{
          background:
            'radial-gradient(620px circle at 50% 42%, rgba(124, 131, 255, 0.09), transparent 70%)',
        }}
      />

      {/* Phone chassis on desktop; edge-to-edge full-screen container on mobile */}
      <div className="relative flex h-[100dvh] w-full flex-col bg-[#0E1117] md:h-[min(836px,calc(100dvh-48px))] md:w-[404px] md:rounded-[48px] md:border md:border-white/12 md:bg-[#131722] md:p-[11px] md:shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
        {/* Physical side buttons on desktop phone frame */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute -right-[3px] top-[156px] h-14 w-[3px] rounded-r-sm bg-white/18"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute -right-[3px] top-[230px] h-24 w-[3px] rounded-r-sm bg-white/14"
        />

        {/* Inner viewport screen */}
        <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0E1117] md:rounded-[37px] md:border md:border-white/[0.06]">
          {/* Simulated Android status bar (visible inside desktop phone frame) */}
          <div
            aria-hidden="true"
            className="hidden md:flex shrink-0 items-center justify-between px-6 pt-3 pb-1.5 text-[11px] font-medium text-[#CBD3E3]"
          >
            <span className="font-mono tabular-nums tracking-tight">{clock}</span>
            <div className="h-3.5 w-3.5 rounded-full bg-[#07090E] ring-1 ring-white/10" />
            <div className="flex items-center gap-1.5 text-[#CBD3E3]">
              <Wifi className="h-3.5 w-3.5" />
              <Signal className="h-3.5 w-3.5" />
              <BatteryFull className="h-4 w-4" />
            </div>
          </div>

          {/* Screen content */}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {children}

            {/* Floating feedback toast inside screen */}
            {toast && (
              <div
                key={toast.id}
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute inset-x-4 bottom-[84px] z-40 flex justify-center"
              >
                <div
                  className={`max-w-full rounded-xl border px-3.5 py-2.5 text-center text-xs font-medium shadow-lg backdrop-blur-md ${
                    toast.tone === 'danger'
                      ? 'border-[#F87171]/35 bg-[#2A1419]/95 text-[#FCA5A5]'
                      : toast.tone === 'success'
                        ? 'border-[#34D399]/35 bg-[#122620]/95 text-[#6EE7B7]'
                        : 'border-white/12 bg-[#1E2433]/95 text-[#F1F4FA]'
                  }`}
                >
                  {toast.message}
                </div>
              </div>
            )}
          </div>

          {/* Android home gesture indicator inside desktop phone frame */}
          <div
            aria-hidden="true"
            className="hidden md:flex shrink-0 items-center justify-center bg-[#121620] pb-2 pt-0.5"
          >
            <div className="h-1 w-28 rounded-full bg-white/20" />
          </div>
        </div>
      </div>
    </div>
  );
}
