import { Check, ShieldCheck, X } from 'lucide-react';
import { PERMISSION_DEFINITIONS } from '../data/initialData';
import { PermissionKey } from '../types';

interface PermissionsChecklistProps {
  permissions: Record<PermissionKey, boolean>;
  onGrant: (key: PermissionKey) => void;
  onRevoke?: (key: PermissionKey) => void;
}

export function PermissionsChecklist({
  permissions,
  onGrant,
  onRevoke,
}: PermissionsChecklistProps) {
  return (
    <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#171B26]">
      {PERMISSION_DEFINITIONS.map((perm) => {
        const granted = permissions[perm.key];
        return (
          <div
            key={perm.key}
            className="flex items-center justify-between gap-3 px-4 py-3.5"
          >
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-white">{perm.title}</div>
              <p className="mt-0.5 text-xs leading-snug text-[#8C95AA]">
                {perm.description}
              </p>
            </div>

            {granted ? (
              <div className="flex shrink-0 items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#34D399] whitespace-nowrap">
                  <Check className="h-3.5 w-3.5" />
                  Granted
                </span>
                {onRevoke && (
                  <button
                    type="button"
                    onClick={() => onRevoke(perm.key)}
                    className="min-h-[34px] rounded-lg px-2 text-[11px] font-medium text-[#7F889E] transition-colors hover:bg-white/[0.06] hover:text-[#CBD3E3]"
                    aria-label={`Turn off ${perm.title}`}
                  >
                    Off
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onGrant(perm.key)}
                className="min-h-[38px] shrink-0 rounded-xl bg-[#7C83FF] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#6B73F5] active:scale-[0.97] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Grant
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface PermissionsSheetProps {
  permissions: Record<PermissionKey, boolean>;
  missingCount: number;
  onGrant: (key: PermissionKey) => void;
  onRevoke: (key: PermissionKey) => void;
  onClose: () => void;
}

export function PermissionsSheet({
  permissions,
  missingCount,
  onGrant,
  onRevoke,
  onClose,
}: PermissionsSheetProps) {
  const grantedCount = PERMISSION_DEFINITIONS.length - missingCount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Android Permissions Checklist"
      className="absolute inset-0 z-50 flex flex-col justify-end bg-black/65 backdrop-blur-xs"
    >
      <div className="flex max-h-[88%] flex-col rounded-t-3xl border-t border-white/10 bg-[#0E1117]">
        {/* Sheet Header */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#7C83FF]" />
            <div>
              <h2 className="text-base font-semibold text-white">
                Required Permissions
              </h2>
              <p className="font-mono text-xs tabular-nums text-[#8C95AA]">
                {grantedCount} of {PERMISSION_DEFINITIONS.length} granted
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close permissions checklist"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#9BA3B8] hover:bg-[#171B26] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Checklist */}
        <div className="phone-scroll overflow-y-auto px-4 py-4">
          <PermissionsChecklist
            permissions={permissions}
            onGrant={onGrant}
            onRevoke={onRevoke}
          />
        </div>

        {/* Done CTA */}
        <div className="border-t border-white/[0.06] px-4 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-2xl bg-[#171B26] text-sm font-semibold text-white transition-colors hover:bg-[#1E2433]"
          >
            {missingCount === 0 ? 'All Set — Done' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
