import { AppControlState, ManagedApp, PermissionDefinition, PermissionKey } from '../types';

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  {
    key: 'usageAccess',
    title: 'Usage Access',
    description: 'Detects when a protected app moves to the foreground.',
  },
  {
    key: 'displayOverApps',
    title: 'Display Over Other Apps',
    description: 'Shows the full-screen lock prompt above locked apps.',
  },
  {
    key: 'accessibilityService',
    title: 'Accessibility Service',
    description: 'Enforces real-time app launch interception reliably.',
  },
  {
    key: 'notifications',
    title: 'Notifications',
    description: 'Displays persistent protection status and temporary unlock timers.',
  },
  {
    key: 'batteryOptimisation',
    title: 'Battery Optimisation',
    description: 'Prevents Android from pausing App Control in the background.',
  },
];

export const INITIAL_PERMISSIONS: Record<PermissionKey, boolean> = {
  usageAccess: false,
  displayOverApps: false,
  accessibilityService: false,
  notifications: true,
  batteryOptimisation: false,
};

export const INITIAL_APPS: ManagedApp[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    initials: 'WA',
    color: '#22C55E',
    category: 'Messaging',
    rule: 'ask',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    initials: 'IG',
    color: '#E1306C',
    category: 'Social',
    rule: 'blocked',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    initials: 'YT',
    color: '#EF4444',
    category: 'Video',
    rule: 'ask',
  },
  {
    id: 'chrome',
    name: 'Chrome',
    initials: 'CH',
    color: '#3B82F6',
    category: 'Browser',
    rule: 'allowed',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    initials: 'FB',
    color: '#1877F2',
    category: 'Social',
    rule: 'blocked',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    initials: 'GM',
    color: '#EA4335',
    category: 'Email',
    rule: 'allowed',
  },
  {
    id: 'maps',
    name: 'Maps',
    initials: 'MP',
    color: '#16A34A',
    category: 'Navigation',
    rule: 'allowed',
  },
  {
    id: 'camera',
    name: 'Camera',
    initials: 'CM',
    color: '#64748B',
    category: 'Photography',
    rule: 'allowed',
  },
  {
    id: 'gallery',
    name: 'Gallery',
    initials: 'GL',
    color: '#F59E0B',
    category: 'Media',
    rule: 'ask',
  },
  {
    id: 'play-store',
    name: 'Play Store',
    initials: 'PS',
    color: '#0EA5E9',
    category: 'Store',
    rule: 'blocked',
  },
  {
    id: 'settings',
    name: 'Settings',
    initials: 'ST',
    color: '#6366F1',
    category: 'System',
    rule: 'blocked',
  },
  {
    id: 'phone',
    name: 'Phone',
    initials: 'PH',
    color: '#10B981',
    category: 'Communication',
    rule: 'allowed',
  },
  {
    id: 'messages',
    name: 'Messages',
    initials: 'MS',
    color: '#2563EB',
    category: 'Communication',
    rule: 'allowed',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    initials: 'SP',
    color: '#1DB954',
    category: 'Music',
    rule: 'allowed',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    initials: 'TG',
    color: '#229ED9',
    category: 'Messaging',
    rule: 'ask',
  },
  {
    id: 'x',
    name: 'X',
    initials: 'X',
    color: '#3F4756',
    category: 'Social',
    rule: 'blocked',
  },
  {
    id: 'netflix',
    name: 'Netflix',
    initials: 'NF',
    color: '#DC2626',
    category: 'Entertainment',
    rule: 'ask',
  },
  {
    id: 'amazon',
    name: 'Amazon',
    initials: 'AZ',
    color: '#EA580C',
    category: 'Shopping',
    rule: 'allowed',
  },
];

export const PROTOTYPE_FOOTER_NOTE =
  'This AI Studio version is a working UI prototype. Real on-device blocking needs the native Android Kotlin app, AI Studio alone cannot produce a real installable APK that controls other apps.';

export function createDefaultState(): AppControlState {
  const now = Date.now();
  return {
    pin: null,
    masterEnabled: true,
    backgroundMonitorEnabled: true,
    permissions: { ...INITIAL_PERMISSIONS },
    apps: INITIAL_APPS.map((app) => ({
      ...app,
      tempAllowedUntil: null,
      backgroundDenied: false,
      backgroundBlocksCount: app.id === 'instagram' ? 1 : 0,
      lastBackgroundBlockedAt: app.id === 'instagram' ? now - 1000 * 60 * 4 : null,
    })),
    activity: [
      {
        id: 'init-1',
        timestamp: now - 1000 * 60 * 12,
        message: 'App Control protection enabled with default rules',
        kind: 'security',
      },
      {
        id: 'init-2',
        timestamp: now - 1000 * 60 * 4,
        message: 'Blocked in background — Instagram',
        kind: 'background',
      },
      {
        id: 'init-3',
        timestamp: now - 1000 * 60 * 2,
        message: 'Notifications permission granted',
        kind: 'permission',
      },
    ],
  };
}
