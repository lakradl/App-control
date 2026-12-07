import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createDefaultState,
  INITIAL_APPS,
  INITIAL_PERMISSIONS,
  PERMISSION_DEFINITIONS,
} from '../data/initialData';
import {
  ActivityEvent,
  AppControlState,
  AppRule,
  ManagedApp,
  PermissionKey,
} from '../types';

const STORAGE_KEY = 'app_control_state_v1';
const MAX_ACTIVITY_ITEMS = 10;

function formatRuleLabel(rule: AppRule): string {
  if (rule === 'allowed') return 'Always Allow';
  if (rule === 'blocked') return 'Blocked';
  return 'Always Ask';
}

function loadInitialState(): AppControlState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppControlState>;
    const defaults = createDefaultState();

    const mergedPermissions: Record<PermissionKey, boolean> = {
      ...INITIAL_PERMISSIONS,
      ...(parsed.permissions ?? {}),
    };

    const parsedAppsMap = new Map<string, ManagedApp>(
      Array.isArray(parsed.apps) ? parsed.apps.map((a) => [a.id, a]) : []
    );

    const mergedApps: ManagedApp[] = INITIAL_APPS.map((baseApp) => {
      const saved = parsedAppsMap.get(baseApp.id);
      if (!saved) {
        return {
          ...baseApp,
          tempAllowedUntil: null,
          backgroundDenied: false,
          backgroundBlocksCount: 0,
          lastBackgroundBlockedAt: null,
        };
      }
      const validRule: AppRule =
        saved.rule === 'allowed' || saved.rule === 'blocked' || saved.rule === 'ask'
          ? saved.rule
          : baseApp.rule;
      return {
        ...baseApp,
        rule: validRule,
        tempAllowedUntil:
          typeof saved.tempAllowedUntil === 'number' ? saved.tempAllowedUntil : null,
        backgroundDenied: Boolean(saved.backgroundDenied),
        backgroundBlocksCount:
          typeof saved.backgroundBlocksCount === 'number'
            ? saved.backgroundBlocksCount
            : 0,
        lastBackgroundBlockedAt:
          typeof saved.lastBackgroundBlockedAt === 'number'
            ? saved.lastBackgroundBlockedAt
            : null,
      };
    });

    const validActivity: ActivityEvent[] = Array.isArray(parsed.activity)
      ? parsed.activity.slice(0, MAX_ACTIVITY_ITEMS)
      : defaults.activity;

    return {
      pin: typeof parsed.pin === 'string' && /^\d{4}$/.test(parsed.pin) ? parsed.pin : null,
      masterEnabled:
        typeof parsed.masterEnabled === 'boolean' ? parsed.masterEnabled : true,
      backgroundMonitorEnabled:
        typeof parsed.backgroundMonitorEnabled === 'boolean'
          ? parsed.backgroundMonitorEnabled
          : true,
      permissions: mergedPermissions,
      apps: mergedApps,
      activity: validActivity,
    };
  } catch {
    return createDefaultState();
  }
}

function createEvent(message: string, kind: ActivityEvent['kind']): ActivityEvent {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    message,
    kind,
  };
}

export function useAppControlStore() {
  const [state, setState] = useState<AppControlState>(loadInitialState);
  const [now, setNow] = useState<number>(() => Date.now());

  // Persist to localStorage on every state update
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [state]);

  // Keep countdown timers fresh only when an app has an active temporary allow timer
  const hasActiveTempUnlock = useMemo(
    () =>
      state.apps.some(
        (app) => typeof app.tempAllowedUntil === 'number' && app.tempAllowedUntil > now
      ),
    [state.apps, now]
  );

  useEffect(() => {
    if (!hasActiveTempUnlock) return;
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasActiveTempUnlock]);

  const setPin = useCallback((newPin: string, isChange = false) => {
    setState((prev) => ({
      ...prev,
      pin: newPin,
      activity: [
        createEvent(
          isChange ? 'Changed 4-digit security PIN' : 'Created 4-digit security PIN',
          'security'
        ),
        ...prev.activity,
      ].slice(0, MAX_ACTIVITY_ITEMS),
    }));
  }, []);

  const setMasterEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      masterEnabled: enabled,
      activity: [
        createEvent(
          enabled ? 'Turned App Control protection ON' : 'Paused App Control protection',
          'security'
        ),
        ...prev.activity,
      ].slice(0, MAX_ACTIVITY_ITEMS),
    }));
  }, []);

  const setPermission = useCallback((key: PermissionKey, granted: boolean) => {
    const def = PERMISSION_DEFINITIONS.find((p) => p.key === key);
    const label = def ? def.title : key;
    setState((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [key]: granted,
      },
      activity: [
        createEvent(
          granted ? `Granted ${label} permission` : `Revoked ${label} permission`,
          'permission'
        ),
        ...prev.activity,
      ].slice(0, MAX_ACTIVITY_ITEMS),
    }));
  }, []);

  const setBackgroundMonitorEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      backgroundMonitorEnabled: enabled,
      activity: [
        createEvent(
          enabled
            ? 'Turned Background Monitor ON'
            : 'Paused Background Monitor',
          'background'
        ),
        ...prev.activity,
      ].slice(0, MAX_ACTIVITY_ITEMS),
    }));
  }, []);

  const recordBackgroundBlock = useCallback((appId: string) => {
    const blockedAt = Date.now();
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) =>
          app.id === appId
            ? {
                ...app,
                backgroundBlocksCount: (app.backgroundBlocksCount ?? 0) + 1,
                lastBackgroundBlockedAt: blockedAt,
              }
            : app
        ),
        activity: [
          createEvent(`Blocked in background — ${target.name}`, 'background'),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const setAppRule = useCallback((appId: string, rule: AppRule) => {
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) =>
          app.id === appId
            ? {
                ...app,
                rule,
                tempAllowedUntil: rule === 'allowed' ? null : app.tempAllowedUntil,
                backgroundDenied: rule === 'allowed' ? false : app.backgroundDenied,
              }
            : app
        ),
        activity: [
          createEvent(
            `Changed ${target.name} rule to ${formatRuleLabel(rule)}`,
            'rule'
          ),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const allowAppOnce = useCallback((appId: string) => {
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) =>
          app.id === appId ? { ...app, backgroundDenied: false } : app
        ),
        activity: [
          createEvent(`Allowed ${target.name} once from lock prompt`, 'allow'),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const allowAppFor15Min = useCallback((appId: string) => {
    const expiresAt = Date.now() + 15 * 60 * 1000;
    setNow(Date.now());
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) =>
          app.id === appId
            ? { ...app, tempAllowedUntil: expiresAt, backgroundDenied: false }
            : app
        ),
        activity: [
          createEvent(`Allowed ${target.name} for 15 minutes`, 'allow'),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const allowAppAlways = useCallback((appId: string) => {
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) =>
          app.id === appId
            ? {
                ...app,
                rule: 'allowed',
                tempAllowedUntil: null,
                backgroundDenied: false,
              }
            : app
        ),
        activity: [
          createEvent(`Changed ${target.name} rule to Always Allow`, 'rule'),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const denyAppLaunch = useCallback((appId: string) => {
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) =>
          app.id === appId
            ? { ...app, backgroundDenied: true, tempAllowedUntil: null }
            : app
        ),
        activity: [
          createEvent(`Denied launch of ${target.name}`, 'block'),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const logAppOpened = useCallback((appId: string, note: string) => {
    setState((prev) => {
      const target = prev.apps.find((a) => a.id === appId);
      if (!target) return prev;
      return {
        ...prev,
        activity: [
          createEvent(`Opened ${target.name} (${note})`, 'allow'),
          ...prev.activity,
        ].slice(0, MAX_ACTIVITY_ITEMS),
      };
    });
  }, []);

  const clearActivity = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activity: [],
    }));
  }, []);

  const resetPrototype = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }, []);

  const stats = useMemo(() => {
    let allowed = 0;
    let blocked = 0;
    let ask = 0;
    for (const app of state.apps) {
      if (app.rule === 'allowed') allowed++;
      else if (app.rule === 'blocked') blocked++;
      else ask++;
    }
    return {
      total: state.apps.length,
      allowed,
      blocked,
      ask,
    };
  }, [state.apps]);

  const missingPermissionsCount = useMemo(
    () =>
      PERMISSION_DEFINITIONS.filter((def) => !state.permissions[def.key]).length,
    [state.permissions]
  );

  return {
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
  };
}
