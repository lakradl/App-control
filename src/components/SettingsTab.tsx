import { useState } from 'react';
import { ChevronRight, KeyRound, RotateCcw } from 'lucide-react';
import { PERMISSION_DEFINITIONS, PROTOTYPE_FOOTER_NOTE } from '../data/initialData';
import { PermissionKey } from '../types';
import { PermissionsChecklist } from './PermissionsChecklist';

interface SettingsTabProps {
  masterEnabled: boolean;
  permissions: Record<PermissionKey, boolean>;
  missingPermissionsCount: number;
  onToggleMaster: (nextValue: boolean) => void;
  onGrantPermission: (key: PermissionKey) => void;
  onRevokePermission: (key: PermissionKey) => void;
  onChangePin: () => void;
  onResetPrototype: () => void;
}

export function SettingsTab({
  masterEnabled,
  permissions,
  missingPermissionsCount,
  onToggleMaster,
  onGrantPermission,
  onRevokePermission,
  onChangePin,
  onResetPrototype,
}: SettingsTabProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const grantedCount = PERMISSION_DEFINITIONS.length - missingPermissionsCount;

  return (
    <div className="phone-scroll flex-1 overflow-y-auto px-4 pb-6 pt-3">
      {/* Header */}
      <header className="mb-4">
        <h1 className="text-lg font-semibold leading-tight tracking-tight text-white">
          Settings
        </h1>
        <p className="text-xs text-[#8C95AA]">
          Permissions, PIN security, and local preferences
        </p>
      </header>

      {/* Permissions Section */}
      <section aria-label="Android permissions" className="mb-5">
        <div className="mb-2 flex items-baseline justify-between px-0.5">
          <h2 className="text-sm font-semibold text-white">
            Permissions Checklist
          </h2>
          <span
            className={`font-mono text-xs tabular-nums ${
              missingPermissionsCount === 0 ? 'text-[#34D399]' : 'text-[#F87171]'
            }`}
          >
            {grantedCount}/{PERMISSION_DEFINITIONS.length} granted
          </span>
        </div>

        <PermissionsChecklist
          permissions={permissions}
          onGrant={onGrantPermission}
          onRevoke={onRevokePermission}
        />
      </section>

      {/* Security Section */}
      <section aria-label="Security settings" className="mb-5">
        <h2 className="mb-2 px-0.5 text-sm font-semibold text-white">
          Security
        </h2>

        <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#171B26]">
          {/* Change PIN */}
          <button
            type="button"
            onClick={onChangePin}
            className="flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#7C83FF]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7C83FF]/15 text-[#7C83FF]">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-medium text-white">Change PIN</div>
                <div className="text-xs text-[#8C95AA]">
                  Required when modifying app rules
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#7B8499]" />
          </button>

          {/* Master Protection Switch */}
          <div className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3">
            <div>
              <div className="text-sm font-medium text-white">
                Master Protection
              </div>
              <div className="text-xs text-[#8C95AA]">
                {masterEnabled
                  ? 'Active on all Blocked and Always Ask apps'
                  : 'Paused — lock prompts disabled'}
              </div>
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
        </div>
      </section>

      {/* Local Prototype Storage Section */}
      <section aria-label="Prototype data" className="mb-5">
        <h2 className="mb-2 px-0.5 text-sm font-semibold text-white">
          Local Storage
        </h2>
        <div className="rounded-2xl border border-white/[0.06] bg-[#171B26] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-medium text-white">
                Reset Prototype Data
              </div>
              <p className="mt-0.5 text-xs text-[#8C95AA]">
                Clears saved PIN, permissions, rules, and activity log.
              </p>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E1117] px-3 text-xs font-medium text-[#CBD3E3] hover:text-white whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] rounded-xl px-2.5 text-xs font-medium text-[#9BA3B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetPrototype();
                  }}
                  className="min-h-[36px] rounded-xl bg-[#EF4444] px-3 text-xs font-semibold text-white hover:bg-[#DC2626]"
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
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
