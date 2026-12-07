import { useCallback, useEffect, useState } from 'react';
import { Delete, Lock, ShieldCheck, X } from 'lucide-react';

export type PinMode = 'setup' | 'verify' | 'change';

interface PinScreenProps {
  mode: PinMode;
  currentPin: string | null;
  title?: string;
  subtitle?: string;
  onSuccess: (newPin?: string) => void;
  onCancel?: () => void;
}

type Step = 'current' | 'create' | 'confirm' | 'verify';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function PinScreen({
  mode,
  currentPin,
  title,
  subtitle,
  onSuccess,
  onCancel,
}: PinScreenProps) {
  const initialStep: Step =
    mode === 'setup' ? 'create' : mode === 'change' ? 'current' : 'verify';

  const [step, setStep] = useState<Step>(initialStep);
  const [digits, setDigits] = useState<string>('');
  const [draftPin, setDraftPin] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [shaking, setShaking] = useState<boolean>(false);

  const triggerError = useCallback((message: string) => {
    setError(message);
    setShaking(true);
    window.setTimeout(() => {
      setShaking(false);
      setDigits('');
    }, 340);
  }, []);

  const handleCompletePin = useCallback(
    (entered: string) => {
      if (step === 'verify') {
        if (entered === currentPin) {
          onSuccess();
        } else {
          triggerError('Incorrect PIN. Please try again.');
        }
        return;
      }

      if (step === 'current') {
        if (entered === currentPin) {
          setError('');
          setDigits('');
          setStep('create');
        } else {
          triggerError('Current PIN does not match.');
        }
        return;
      }

      if (step === 'create') {
        setDraftPin(entered);
        setError('');
        setDigits('');
        setStep('confirm');
        return;
      }

      if (step === 'confirm') {
        if (entered === draftPin) {
          onSuccess(entered);
        } else {
          setDraftPin('');
          setStep('create');
          triggerError('PINs did not match. Enter a new 4-digit PIN.');
        }
      }
    },
    [step, currentPin, draftPin, onSuccess, triggerError]
  );

  const pushDigit = useCallback(
    (digit: string) => {
      if (shaking || digits.length >= 4) return;
      setError('');
      const next = digits + digit;
      setDigits(next);
      if (next.length === 4) {
        window.setTimeout(() => handleCompletePin(next), 110);
      }
    },
    [digits, shaking, handleCompletePin]
  );

  const backspace = useCallback(() => {
    if (shaking) return;
    setDigits((prev) => prev.slice(0, -1));
  }, [shaking]);

  // Physical keyboard support for desktop testing
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key >= '0' && event.key <= '9') {
        event.preventDefault();
        pushDigit(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        backspace();
      } else if (event.key === 'Escape' && onCancel) {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushDigit, backspace, onCancel]);

  const heading = (() => {
    if (mode === 'verify') return title ?? 'Enter PIN';
    if (mode === 'setup') {
      return step === 'create' ? 'Set Up Security PIN' : 'Confirm Your PIN';
    }
    if (step === 'current') return 'Enter Current PIN';
    if (step === 'create') return 'Create New PIN';
    return 'Confirm New PIN';
  })();

  const description = (() => {
    if (mode === 'verify') {
      return subtitle ?? 'Enter your 4-digit PIN to apply this change.';
    }
    if (mode === 'setup') {
      return step === 'create'
        ? 'Create a 4-digit PIN to protect app rules and security settings.'
        : 'Re-enter your 4-digit PIN to confirm.';
    }
    if (step === 'current') return 'Verify your existing 4-digit PIN first.';
    if (step === 'create') return 'Choose a new 4-digit PIN for App Control.';
    return 'Re-enter your new 4-digit PIN to save.';
  })();

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-between bg-[#0E1117] px-6 py-6 text-[#F1F4FA]"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      {/* Top action bar */}
      <div className="flex items-center justify-between min-h-[44px]">
        {mode === 'setup' ? (
          <div className="flex items-center gap-2 text-sm font-medium text-[#9BA3B8]">
            <ShieldCheck className="h-4 w-4 text-[#7C83FF]" />
            <span>App Control</span>
          </div>
        ) : (
          <div className="text-xs font-medium text-[#8C95AA]">
            {mode === 'change' ? 'Change PIN' : 'PIN Verification'}
          </div>
        )}

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#9BA3B8] transition-colors hover:bg-[#171B26] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
            aria-label="Cancel PIN entry"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Center prompt & PIN indicator dots */}
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#171B26] border border-white/6">
          {mode === 'setup' ? (
            <ShieldCheck className="h-7 w-7 text-[#7C83FF]" />
          ) : (
            <Lock className="h-6 w-6 text-[#7C83FF]" />
          )}
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-white">
          {heading}
        </h2>
        <p className="mt-1.5 max-w-[270px] text-sm leading-relaxed text-[#9BA3B8]">
          {description}
        </p>

        {/* 4 PIN dots */}
        <div
          className={`mt-7 flex items-center gap-4 ${shaking ? 'animate-pin-shake' : ''}`}
          aria-live="polite"
        >
          {[0, 1, 2, 3].map((index) => {
            const filled = index < digits.length;
            return (
              <div
                key={index}
                className={`h-3.5 w-3.5 rounded-full transition-all duration-150 ${
                  filled
                    ? 'scale-110 bg-[#7C83FF] shadow-[0_0_12px_rgba(124,131,255,0.55)]'
                    : 'border border-white/25 bg-transparent'
                }`}
              />
            );
          })}
        </div>

        {/* Validation / step feedback */}
        <div className="mt-4 min-h-[20px]">
          {error ? (
            <p className="text-xs font-medium text-[#F87171]" role="alert">
              {error}
            </p>
          ) : mode === 'setup' ? (
            <p className="text-xs text-[#6E778C]">
              Stored locally on this browser
            </p>
          ) : null}
        </div>
      </div>

      {/* Tactile Numeric Keypad */}
      <div className="mx-auto w-full max-w-[280px] pb-2">
        <div className="grid grid-cols-3 gap-3">
          {KEYPAD_ROWS.flat().map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pushDigit(digit)}
              className="flex h-15 items-center justify-center rounded-2xl bg-[#171B26] font-mono text-2xl font-medium tabular-nums text-white transition-transform duration-100 hover:bg-[#1E2433] active:scale-95 active:bg-[#7C83FF]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
            >
              {digit}
            </button>
          ))}

          {/* Bottom-left slot: Cancel text or empty spacer */}
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="flex h-15 items-center justify-center rounded-2xl text-sm font-medium text-[#9BA3B8] transition-colors hover:bg-[#171B26] hover:text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
            >
              Cancel
            </button>
          ) : (
            <div aria-hidden="true" />
          )}

          {/* Zero key */}
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="flex h-15 items-center justify-center rounded-2xl bg-[#171B26] font-mono text-2xl font-medium tabular-nums text-white transition-transform duration-100 hover:bg-[#1E2433] active:scale-95 active:bg-[#7C83FF]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
          >
            0
          </button>

          {/* Backspace key */}
          <button
            type="button"
            onClick={backspace}
            disabled={digits.length === 0}
            aria-label="Delete last digit"
            className="flex h-15 items-center justify-center rounded-2xl text-[#9BA3B8] transition-colors hover:bg-[#171B26] hover:text-white active:scale-95 disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF]"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
