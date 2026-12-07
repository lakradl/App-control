import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, LayoutGrid, Settings, ShieldBan } from 'lucide-react';
import { ActivityTab } from './components/ActivityTab';
import { AppsTab } from './components/AppsTab';
import { BackgroundTab } from './components/BackgroundTab';
import { LockPopup } from './components/LockPopup';
import { PermissionsSheet } from './components/PermissionsChecklist';
import { PhoneFrame } from './components/PhoneFrame';
import { PinScreen } from './components/PinScreen';
import { useAppControlStore } from './hooks/useAppControlStore';
import { SettingsTab } from './components/SettingsTab';
import { AppRule, ManagedApp, PermissionKey, TabId } from './types';

interface PendingPinAction {
  title: string;
  subtitle: string;
  onApproved: () => void;
}

function ruleDisplayName(rule: AppRule): string {
  if (rule === 'allowed') return 'Always Allow';
  if (rule === 'blocked') return 'Blocked';
  return 'Always Ask';
}

export default function App() {
  const {
    state,
    now,
    stats,
    missingPermissionsCount,
    setPin,
    setMasterEnabled,
    setBackgroundMonitorEnabled,
    recordBackgroundBlock,
    setPermission,
    setAppRule,
    allowAppOnce,
    allowAppFor15Min,
    allowAppAlways,
    denyAppLaunch,
    logAppOpened,
    clearActivity,
    resetPrototype,
  } = useAppControlStore();

  const [activeTab, setActiveTab] = useState<TabId>('apps');
  const [lockedApp, setLockedApp] = useState<ManagedApp | null>(null);
  const [permissionsSheetOpen, setPermissionsSheetOpen] = useState(false);
  const [changingPin, setChangingPin] = useState(false);
  const [pendingPinAction, setPendingPinAction] = useState<PendingPinAction | null>(
    null
  );
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    tone?: 'info' | 'success' | 'danger';
  } | null>(null);
  const [lastMonitorEvent, setLastMonitorEvent] = useState<{
    appName: string;
    timestamp: number;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const appsRef = useRef<ManagedApp[]>(state.apps);
  const monitorCursorRef = useRef<number>(0);

  useEffect(() => {
    appsRef.current = state.apps;
  }, [state.apps]);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'danger' = 'info') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleToggleMaster = useCallback(
    (nextValue: boolean) => {
      if (nextValue) {
        setMasterEnabled(true);
        showToast('Master protection enabled', 'success');
        return;
      }

      setPendingPinAction({
        title: 'Pause Protection',
        subtitle: 'Enter your 4-digit PIN to turn off Master Protection.',
        onApproved: () => {
          setMasterEnabled(false);
          showToast('Master protection paused', 'info');
        },
      });
    },
    [setMasterEnabled, showToast]
  );

  const handleRequestRuleChange = useCallback(
    (app: ManagedApp, nextRule: AppRule) => {
      setPendingPinAction({
        title: 'Enter PIN to Change Rule',
        subtitle: `Set ${app.name} to ${ruleDisplayName(nextRule)}.`,
        onApproved: () => {
          setAppRule(app.id, nextRule);
          showToast(`${app.name} set to ${ruleDisplayName(nextRule)}`, 'success');
        },
      });
    },
    [setAppRule, showToast]
  );

  const handleLaunchApp = useCallback(
    (app: ManagedApp) => {
      if (!state.masterEnabled) {
        logAppOpened(app.id, 'protection paused');
        showToast(`Opened ${app.name} (protection is off)`, 'info');
        return;
      }

      const isTempAllowed =
        typeof app.tempAllowedUntil === 'number' && app.tempAllowedUntil > now;

      if (app.rule === 'allowed') {
        logAppOpened(app.id, 'Always Allow');
        showToast(`Opened ${app.name}`, 'success');
        return;
      }

      if (isTempAllowed) {
        logAppOpened(app.id, '15-minute pass active');
        showToast(`Opened ${app.name} (temporary 15-min pass)`, 'success');
        return;
      }

      // Rule is Blocked or Ask Every Time -> show full-screen Lock Popup simulation
      setLockedApp(app);
    },
    [state.masterEnabled, now, logAppOpened, showToast]
  );

  const handleGrantPermission = useCallback(
    (key: PermissionKey) => {
      setPermission(key, true);
      showToast('Permission granted', 'success');
    },
    [setPermission, showToast]
  );

  const handleRevokePermission = useCallback(
    (key: PermissionKey) => {
      setPermission(key, false);
      showToast('Permission turned off', 'info');
    },
    [setPermission, showToast]
  );

  const handleClearActivity = useCallback(() => {
    clearActivity();
    showToast('Activity log cleared', 'info');
  }, [clearActivity, showToast]);

  const handleToggleBackgroundMonitor = useCallback(
    (nextValue: boolean) => {
      setBackgroundMonitorEnabled(nextValue);
      showToast(
        nextValue ? 'Background monitor active' : 'Background monitor paused',
        nextValue ? 'success' : 'info'
      );
    },
    [setBackgroundMonitorEnabled, showToast]
  );

  const handleSimulateBackgroundLaunch = useCallback(
    (app: ManagedApp) => {
      if (!state.masterEnabled) {
        showToast(
          'Turn on Master Protection to block background launches',
          'info'
        );
        return;
      }
      recordBackgroundBlock(app.id);
      setLastMonitorEvent({ appName: app.name, timestamp: Date.now() });
      showToast(`Blocked in background — ${app.name}`, 'danger');
    },
    [state.masterEnabled, recordBackgroundBlock, showToast]
  );

  const handleSimulateRandomAttempt = useCallback(() => {
    const blockedApps = appsRef.current.filter(
      (app) => app.rule === 'blocked' || app.backgroundDenied
    );
    if (blockedApps.length === 0) {
      showToast('No blocked or denied apps to intercept', 'info');
      return;
    }
    const nextApp =
      blockedApps[monitorCursorRef.current % blockedApps.length];
    monitorCursorRef.current += 1;
    handleSimulateBackgroundLaunch(nextApp);
  }, [handleSimulateBackgroundLaunch, showToast]);

  // Continuous background monitor simulation: periodically catches a blocked/denied app waking in background
  useEffect(() => {
    if (
      state.pin === null ||
      !state.masterEnabled ||
      !state.backgroundMonitorEnabled
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      const blockedApps = appsRef.current.filter(
        (app) => app.rule === 'blocked' || app.backgroundDenied
      );
      if (blockedApps.length === 0) return;
      const target =
        blockedApps[monitorCursorRef.current % blockedApps.length];
      monitorCursorRef.current += 1;
      recordBackgroundBlock(target.id);
      setLastMonitorEvent({ appName: target.name, timestamp: Date.now() });
      showToast(`Blocked in background — ${target.name}`, 'danger');
    }, 22000);

    return () => window.clearInterval(interval);
  }, [
    state.pin,
    state.masterEnabled,
    state.backgroundMonitorEnabled,
    recordBackgroundBlock,
    showToast,
  ]);

  const handleResetPrototype = useCallback(() => {
    resetPrototype();
    setLockedApp(null);
    setPermissionsSheetOpen(false);
    setPendingPinAction(null);
    setChangingPin(false);
    setLastMonitorEvent(null);
    setActiveTab('apps');
  }, [resetPrototype]);

  const needsInitialPinSetup = state.pin === null;

  return (
    <PhoneFrame toast={toast}>
      {/* First-run 4-digit PIN Setup */}
      {needsInitialPinSetup ? (
        <PinScreen
          mode="setup"
          currentPin={null}
          onSuccess={(newPin) => {
            if (newPin) {
              setPin(newPin, false);
              showToast('4-digit PIN saved', 'success');
            }
          }}
        />
      ) : (
        <>
          {/* Active Tab Screen */}
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {activeTab === 'apps' && (
              <AppsTab
                masterEnabled={state.masterEnabled}
                stats={stats}
                missingPermissionsCount={missingPermissionsCount}
                apps={state.apps}
                now={now}
                onToggleMaster={handleToggleMaster}
                onOpenPermissions={() => setPermissionsSheetOpen(true)}
                onLaunchApp={handleLaunchApp}
                onRequestRuleChange={handleRequestRuleChange}
              />
            )}

            {activeTab === 'background' && (
              <BackgroundTab
                masterEnabled={state.masterEnabled}
                monitorEnabled={state.backgroundMonitorEnabled}
                apps={state.apps}
                now={now}
                lastMonitorEvent={lastMonitorEvent}
                onToggleMonitor={handleToggleBackgroundMonitor}
                onSimulateBackgroundLaunch={handleSimulateBackgroundLaunch}
                onSimulateRandomAttempt={handleSimulateRandomAttempt}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityTab
                events={state.activity}
                onClear={handleClearActivity}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsTab
                masterEnabled={state.masterEnabled}
                permissions={state.permissions}
                missingPermissionsCount={missingPermissionsCount}
                onToggleMaster={handleToggleMaster}
                onGrantPermission={handleGrantPermission}
                onRevokePermission={handleRevokePermission}
                onChangePin={() => setChangingPin(true)}
                onResetPrototype={handleResetPrototype}
              />
            )}
          </main>

          {/* Bottom Navigation Bar: Apps / Background / Activity / Settings */}
          <nav
            aria-label="Primary navigation"
            className="shrink-0 border-t border-white/[0.07] bg-[#121620]/95 backdrop-blur-md"
          >
            <div className="grid h-16 grid-cols-4 items-center px-1.5">
              {(
                [
                  { id: 'apps', label: 'Apps', Icon: LayoutGrid },
                  { id: 'background', label: 'Background', Icon: ShieldBan },
                  { id: 'activity', label: 'Activity', Icon: Clock },
                  { id: 'settings', label: 'Settings', Icon: Settings },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(id)}
                    className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#7C83FF] ${
                      active
                        ? 'text-[#7C83FF]'
                        : 'text-[#7F889E] hover:text-[#CBD3E3]'
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.9} />
                    <span className="text-[11px] font-medium leading-none tracking-tight">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Permissions Checklist Sheet (opened from Dashboard Red Banner) */}
          {permissionsSheetOpen && (
            <PermissionsSheet
              permissions={state.permissions}
              missingCount={missingPermissionsCount}
              onGrant={handleGrantPermission}
              onRevoke={handleRevokePermission}
              onClose={() => setPermissionsSheetOpen(false)}
            />
          )}

          {/* Full-screen Lock Popup Simulation */}
          {lockedApp && (
            <LockPopup
              app={lockedApp}
              onAllowOnce={() => {
                allowAppOnce(lockedApp.id);
                const appName = lockedApp.name;
                setLockedApp(null);
                showToast(`Opened ${appName} (allowed once)`, 'success');
              }}
              onAllow15Min={() => {
                allowAppFor15Min(lockedApp.id);
                const appName = lockedApp.name;
                setLockedApp(null);
                showToast(`${appName} allowed for 15 minutes`, 'success');
              }}
              onAllowAlways={() => {
                const target = lockedApp;
                setPendingPinAction({
                  title: 'Allow Always',
                  subtitle: `Enter PIN to permanently allow ${target.name}.`,
                  onApproved: () => {
                    allowAppAlways(target.id);
                    setLockedApp(null);
                    showToast(`${target.name} set to Always Allow`, 'success');
                  },
                });
              }}
              onDeny={() => {
                denyAppLaunch(lockedApp.id);
                const appName = lockedApp.name;
                setLockedApp(null);
                showToast(`Blocked launch of ${appName}`, 'danger');
              }}
            />
          )}

          {/* PIN Verification Overlay (for rule changes, Allow Always, or pausing protection) */}
          {pendingPinAction && (
            <PinScreen
              mode="verify"
              currentPin={state.pin}
              title={pendingPinAction.title}
              subtitle={pendingPinAction.subtitle}
              onSuccess={() => {
                const action = pendingPinAction;
                setPendingPinAction(null);
                action.onApproved();
              }}
              onCancel={() => setPendingPinAction(null)}
            />
          )}

          {/* Change PIN Overlay (from Settings) */}
          {changingPin && (
            <PinScreen
              mode="change"
              currentPin={state.pin}
              onSuccess={(newPin) => {
                if (newPin) {
                  setPin(newPin, true);
                  showToast('PIN updated successfully', 'success');
                }
                setChangingPin(false);
              }}
              onCancel={() => setChangingPin(false)}
            />
          )}
        </>
      )}
    </PhoneFrame>
  );
}
