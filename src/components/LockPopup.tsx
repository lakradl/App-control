import { CheckCircle2, Clock, ShieldAlert, Unlock, XCircle } from 'lucide-react';
import { ManagedApp } from '../types';

interface LockPopupProps {
  app: ManagedApp;
  onAllowOnce: () => void;
  onAllow15Min: () => void;
  onAllowAlways: () => void;
  onDeny: () => void;
}

export function LockPopup({
  app,
  onAllowOnce,
  onAllow15Min,
  onAllowAlways,
  onDeny,
}: LockPopupProps) {
  const isBlocked = app.rule === 'blocked';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${app.name} is locked by App Control`}
      className="absolute inset-0 z-50 flex flex-col justify-between bg-[#0E1117]/98 px-6 py-7 backdrop-blur-md"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between text-xs text-[#8C95AA]">
        <span className="font-medium text-[#A5AAFF]">App Control Lock Screen</span>
        <span>{isBlocked ? 'Rule: Blocked' : 'Rule: Always Ask'}</span>
      </div>

      {/* App Identity & Lock Message */}
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-5">
          <div
            className="flex h-20 w-20 items-center justify-center rounded-3xl text-2xl font-bold tracking-tight text-white shadow-xl"
            style={{ backgroundColor: app.color }}
          >
            {app.initials}
          </div>
          <div className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#0E1117] bg-[#171B26]">
            <ShieldAlert
              className={`h-4 w-4 ${isBlocked ? 'text-[#F87171]' : 'text-[#FBBF24]'}`}
            />
          </div>
        </div>

        <h2 className="text-2xl font-semibold tracking-tight text-white">
          {app.name} is locked
        </h2>
        <p className="mt-2 max-w-[270px] text-sm leading-relaxed text-[#9BA3B8]">
          {isBlocked
            ? `${app.name} is currently blocked by your App Control rules. Choose how to proceed.`
            : `${app.name} is set to Always Ask before opening. Choose an option below.`}
        </p>
      </div>

      {/* 4 Action Buttons */}
      <div className="space-y-2.5 pb-1">
        <button
          type="button"
          onClick={onAllowOnce}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#7C83FF] px-4 text-sm font-semibold text-white transition-all hover:bg-[#6B73F5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Unlock className="h-4 w-4" />
          Allow Once
        </button>

        <button
          type="button"
          onClick={onAllow15Min}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#171B26] px-4 text-sm font-medium text-white transition-all hover:bg-[#1E2433] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
        >
          <Clock className="h-4 w-4 text-[#A5AAFF]" />
          Allow for 15 Minutes
        </button>

        <button
          type="button"
          onClick={onAllowAlways}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#171B26] px-4 text-sm font-medium text-white transition-all hover:bg-[#1E2433] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
          Allow Always
        </button>

        <button
          type="button"
          onClick={onDeny}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#F87171]/30 bg-[#2A141A] px-4 text-sm font-semibold text-[#FCA5A5] transition-all hover:bg-[#381A22] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F87171]"
        >
          <XCircle className="h-4 w-4" />
          Deny
        </button>
      </div>
    </div>
  );
}
