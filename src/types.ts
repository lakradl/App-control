export type AppRule = 'allowed' | 'blocked' | 'ask';

export type TabId = 'apps' | 'background' | 'activity' | 'settings';

export type PermissionKey =
  | 'usageAccess'
  | 'displayOverApps'
  | 'accessibilityService'
  | 'notifications'
  | 'batteryOptimisation';

export interface PermissionDefinition {
  key: PermissionKey;
  title: string;
  description: string;
}

export interface ManagedApp {
  id: string;
  name: string;
  initials: string;
  color: string;
  category: string;
  rule: AppRule;
  /** Epoch ms until which the app is temporarily allowed via "Allow for 15 Minutes" */
  tempAllowedUntil?: number | null;
  /** True when the user explicitly tapped Deny on the lock popup */
  backgroundDenied?: boolean;
  /** Count of background launch attempts stopped by the background monitor */
  backgroundBlocksCount?: number;
  /** Epoch ms of the most recent stopped background launch attempt */
  lastBackgroundBlockedAt?: number | null;
}

export interface ActivityEvent {
  id: string;
  timestamp: number;
  message: string;
  kind: 'block' | 'allow' | 'rule' | 'permission' | 'security' | 'background';
}

export interface AppControlState {
  pin: string | null;
  masterEnabled: boolean;
  backgroundMonitorEnabled: boolean;
  permissions: Record<PermissionKey, boolean>;
  apps: ManagedApp[];
  activity: ActivityEvent[];
}
