/**
 * GlobalJob Pilot — Manual Permission & Privacy Center + Serverless Email Digest Preferences
 * ALL permissions default to FALSE (OFF) and require explicit user opt-in.
 * Pure client-side storage scoped per user (zero backend server needed).
 */

import type { TabId } from '../types';

export interface UserPermissions {
  notifications: boolean;
  gmailRead: boolean;
  calendarAutoAdd: boolean;
  vaultAttach: boolean;
  updatedAt?: string;
}

export interface EmailDigestPrefs {
  dailyJobDigest: boolean;
  interviewAlerts: boolean;
  scamWarnings: boolean;
  followUpReminders: boolean;
  targetEmail: string;
  emailJsServiceId?: string;
  emailJsTemplateId?: string;
  emailJsPublicKey?: string;
}

export interface RichAlertPayload {
  company: string;
  role: string;
  dateTimeIst: string;
  matchOrRisk: string;
  nextAction: string;
  targetTab: TabId;
  isDemo?: boolean;
}

export const DEFAULT_PERMISSIONS: UserPermissions = {
  notifications: false,
  gmailRead: false,
  calendarAutoAdd: false,
  vaultAttach: false,
};

export const DEFAULT_EMAIL_DIGEST_PREFS: EmailDigestPrefs = {
  dailyJobDigest: false,
  interviewAlerts: true,
  scamWarnings: true,
  followUpReminders: true,
  targetEmail: '',
  emailJsServiceId: '',
  emailJsTemplateId: '',
  emailJsPublicKey: '',
};

const PERMS_KEY_PREFIX = 'globaljob_pilot_v2_perms_';
const DIGEST_KEY_PREFIX = 'globaljob_pilot_v2_digest_';

export function loadUserPermissions(uid: string): UserPermissions {
  try {
    const raw = localStorage.getItem(`${PERMS_KEY_PREFIX}${uid}`);
    if (!raw) return { ...DEFAULT_PERMISSIONS };
    const parsed = JSON.parse(raw) as Partial<UserPermissions>;
    return {
      notifications: parsed.notifications === true,
      gmailRead: parsed.gmailRead === true,
      calendarAutoAdd: parsed.calendarAutoAdd === true,
      vaultAttach: parsed.vaultAttach === true,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return { ...DEFAULT_PERMISSIONS };
  }
}

export function saveUserPermissions(uid: string, perms: UserPermissions): UserPermissions {
  const next: UserPermissions = {
    ...perms,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(`${PERMS_KEY_PREFIX}${uid}`, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadEmailDigestPrefs(uid: string, fallbackEmail: string): EmailDigestPrefs {
  try {
    const raw = localStorage.getItem(`${DIGEST_KEY_PREFIX}${uid}`);
    if (!raw) return { ...DEFAULT_EMAIL_DIGEST_PREFS, targetEmail: fallbackEmail };
    const parsed = JSON.parse(raw) as Partial<EmailDigestPrefs>;
    return {
      dailyJobDigest: Boolean(parsed.dailyJobDigest),
      interviewAlerts: parsed.interviewAlerts !== false,
      scamWarnings: parsed.scamWarnings !== false,
      followUpReminders: parsed.followUpReminders !== false,
      targetEmail: parsed.targetEmail || fallbackEmail,
      emailJsServiceId: parsed.emailJsServiceId || '',
      emailJsTemplateId: parsed.emailJsTemplateId || '',
      emailJsPublicKey: parsed.emailJsPublicKey || '',
    };
  } catch {
    return { ...DEFAULT_EMAIL_DIGEST_PREFS, targetEmail: fallbackEmail };
  }
}

export function saveEmailDigestPrefs(uid: string, prefs: EmailDigestPrefs): void {
  try {
    localStorage.setItem(`${DIGEST_KEY_PREFIX}${uid}`, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function getBrowserNotificationStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function dispatchRichBrowserNotification(
  payload: RichAlertPayload,
  onNavigateTab?: (tab: TabId) => void,
): { delivered: boolean; mode: 'browser' | 'in-app-fallback'; reason?: string } {
  const prefix = payload.isDemo ? '[DEMO] ' : '';
  const title = `${prefix}${payload.company} — ${payload.role}`;
  const body = [
    `Time: ${payload.dateTimeIst}`,
    `Status: ${payload.matchOrRisk}`,
    `Next: ${payload.nextAction}`,
  ].join('\n');

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { delivered: false, mode: 'in-app-fallback', reason: 'Browser Notifications unsupported on this device.' };
  }
  if (Notification.permission !== 'granted') {
    return {
      delivered: false,
      mode: 'in-app-fallback',
      reason: 'Browser permission not granted yet — shown as rich in-app preview.',
    };
  }

  try {
    const n = new Notification(title, {
      body,
      icon: './icon.svg',
      badge: './icon.svg',
      tag: `gjp-${payload.targetTab}-${payload.company}`,
    });
    n.onclick = () => {
      window.focus();
      onNavigateTab?.(payload.targetTab);
      n.close();
    };
    return { delivered: true, mode: 'browser' };
  } catch {
    return {
      delivered: false,
      mode: 'in-app-fallback',
      reason: 'OS notification drawer blocked popup — shown as rich in-app preview.',
    };
  }
}

/**
 * Deletes ONLY this user's local app data keys (tenant-safe wipe).
 */
export function deleteUserLocalAppData(uid: string): number {
  let removed = 0;
  try {
    const prefixes = [
      `globaljob_pilot_v2_${uid}_`,
      `globaljob_pilot_v2_profile_${uid}`,
      `${PERMS_KEY_PREFIX}${uid}`,
      `${DIGEST_KEY_PREFIX}${uid}`,
    ];
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && prefixes.some((p) => k.startsWith(p))) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // ignore
  }
  return removed;
}
