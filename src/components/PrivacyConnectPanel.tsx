import { useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  Lock,
  Mail,
  ShieldCheck,
  ShieldOff,
  Trash2,
  AlertTriangle,
  Send,
} from 'lucide-react';
import {
  getBrowserNotificationStatus,
  requestBrowserNotificationPermission,
  type EmailDigestPrefs,
  type RichAlertPayload,
  type UserPermissions,
} from '../services/permissionsService';
import { buildPipelineDigestEmail, downloadInterviewIcs } from '../services/gmailCalendarService';
import type { JobListing, TabId, UserProfile } from '../types';

interface PrivacyConnectPanelProps {
  user: UserProfile;
  jobs: JobListing[];
  unreadInboxCount: number;
  quarantinedCount: number;
  followUpDueCount: number;
  isDemoMode: boolean;
  permissions: UserPermissions;
  onUpdatePermissions: (patch: Partial<UserPermissions>) => void;
  onRevokeAllPermissions: () => void;
  gmailConnected: boolean;
  calendarConnected: boolean;
  onConnectGoogle: (opts: { gmail?: boolean; calendar?: boolean }) => Promise<void>;
  onDisconnectGoogle: (service: 'gmail' | 'calendar') => void;
  emailDigestPrefs: EmailDigestPrefs;
  onUpdateDigestPrefs: (patch: Partial<EmailDigestPrefs>) => void;
  onSendTestNotification: (payload: RichAlertPayload) => void;
  onDeleteLocalData: () => void;
  onNavigateTab: (tab: TabId) => void;
}

export function PrivacyConnectPanel({
  user,
  jobs,
  unreadInboxCount,
  quarantinedCount,
  followUpDueCount,
  isDemoMode,
  permissions,
  onUpdatePermissions,
  onRevokeAllPermissions,
  gmailConnected,
  calendarConnected,
  onConnectGoogle,
  onDisconnectGoogle,
  emailDigestPrefs,
  onUpdateDigestPrefs,
  onSendTestNotification,
  onDeleteLocalData,
  onNavigateTab,
}: PrivacyConnectPanelProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string>('');
  const [connecting, setConnecting] = useState<null | 'gmail' | 'calendar'>(null);

  const browserPerm = getBrowserNotificationStatus();

  const togglePermission = async (key: keyof Omit<UserPermissions, 'updatedAt'>) => {
    setStatusNotice('');
    const current = permissions[key];
    if (current) {
      // Turn OFF / Revoke immediately
      onUpdatePermissions({ [key]: false });
      if (key === 'gmailRead' && gmailConnected) onDisconnectGoogle('gmail');
      if (key === 'calendarAutoAdd' && calendarConnected) onDisconnectGoogle('calendar');
      setStatusNotice('Permission turned OFF immediately.');
      return;
    }

    if (key === 'notifications') {
      const outcome = await requestBrowserNotificationPermission();
      onUpdatePermissions({ notifications: true });
      if (outcome === 'granted') {
        setStatusNotice('Browser notifications enabled! Tap "Send Test Notification" below to preview.');
      } else if (outcome === 'denied') {
        setStatusNotice(
          'Browser blocked OS notifications — in-app rich alerts remain enabled inside the app.',
        );
      } else {
        setStatusNotice('Notification preference enabled (in-app rich alert preview active).');
      }
      return;
    }

    onUpdatePermissions({ [key]: true });
    setStatusNotice('Permission enabled by your explicit opt-in.');
  };

  const handleConnect = async (service: 'gmail' | 'calendar') => {
    setConnecting(service);
    setStatusNotice('');
    try {
      // Enabling Google Connect explicitly sets matching opt-in permission
      if (service === 'gmail' && !permissions.gmailRead) {
        onUpdatePermissions({ gmailRead: true });
      }
      if (service === 'calendar' && !permissions.calendarAutoAdd) {
        onUpdatePermissions({ calendarAutoAdd: true });
      }
      await onConnectGoogle(service === 'gmail' ? { gmail: true } : { calendar: true });
      setStatusNotice(
        service === 'gmail'
          ? `Gmail Read/Triage connected${isDemoMode ? ' (Demo Mode preview)' : ''}.`
          : `Google Calendar Auto-Add connected${isDemoMode ? ' (Demo Mode preview)' : ''}.`,
      );
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'Connection canceled — no permission granted.',
      );
    } finally {
      setConnecting(null);
    }
  };

  const handleSampleIcs = () => {
    downloadInterviewIcs({
      title: '[DEMO] Interview: Sheraton Grand Dubai — Public Area Attendant',
      company: 'Sheraton Grand Hotel, Dubai',
      role: 'Public Area Attendant / Kitchen Steward',
      startIso: '2027-01-03T10:30:00+04:00',
      durationMinutes: 30,
      location: 'Microsoft Teams (Online Video Call)',
      meetingLink: 'https://teams.microsoft.com/l/meetup-join/sheraton-dubai-demo',
      notes: 'DEMO sample calendar reminder downloaded directly from GlobalJob Pilot.',
    });
    setStatusNotice('Downloaded .ics Calendar file with 60-min & 15-min reminders!');
  };

  const digest = buildPipelineDigestEmail({
    user: { ...user, email: emailDigestPrefs.targetEmail || user.email },
    jobs,
    unreadInboxCount,
    quarantinedCount,
    followUpDueCount,
  });

  const permRows: Array<{
    key: keyof Omit<UserPermissions, 'updatedAt'>;
    title: string;
    desc: string;
    icon: typeof Bell;
    badge?: string;
  }> = [
    {
      key: 'notifications',
      title: 'Browser Notifications',
      desc: 'Only to alert you about matching jobs, interviews, and scam warnings.',
      icon: Bell,
      badge: browserPerm === 'granted' ? 'Browser: Allowed' : browserPerm === 'denied' ? 'Browser: Blocked' : undefined,
    },
    {
      key: 'gmailRead',
      title: 'Gmail Read / Triage',
      desc: 'Read-only scan for job interview, assessment, and scam emails. Zero spam, zero data selling.',
      icon: Mail,
    },
    {
      key: 'calendarAutoAdd',
      title: 'Google Calendar Auto-Add',
      desc: 'Only to add your interview/assessment reminders when enabled.',
      icon: Calendar,
    },
    {
      key: 'vaultAttach',
      title: 'Private Documents Vault Attachment',
      desc: 'Never auto-sent. Attached only when you explicitly approve each application.',
      icon: Lock,
    },
  ];

  const activeCount = permRows.filter((r) => permissions[r.key]).length;

  return (
    <div className="space-y-5">
      {/* 1. Manual Permission & Privacy Center (Default-OFF Consent) */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              Permissions &amp; Privacy Center (Default-OFF)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              All permissions start <strong>OFF</strong> and activate only when you tap{' '}
              <strong>Allow / Enable</strong>. Revoke anytime in 1 tap. ({activeCount}/4 active)
            </p>
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onRevokeAllPermissions();
                if (gmailConnected) onDisconnectGoogle('gmail');
                if (calendarConnected) onDisconnectGoogle('calendar');
                setStatusNotice('All permissions revoked and turned OFF.');
              }}
              className="touch-target inline-flex items-center gap-1 rounded-xl border border-red-500/35 bg-[var(--danger-soft)] px-3 py-1.5 text-[11px] font-bold text-[var(--danger-text)]"
            >
              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              Revoke All
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {permRows.map(({ key, title, desc, icon: Icon, badge }) => {
            const enabled = permissions[key];
            return (
              <div
                key={key}
                className={`flex flex-col gap-2.5 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  enabled
                    ? 'border-emerald-500/40 bg-[var(--ok-soft)]/35'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]/60'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      enabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[var(--surface-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold text-[var(--text-primary)]">{title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-500/20 text-[var(--text-secondary)]'
                        }`}
                      >
                        {enabled
                          ? key === 'notifications' && browserPerm === 'denied'
                            ? 'ON (In-App)'
                            : 'ON'
                          : 'OFF (Default)'}
                      </span>
                      {badge && (
                        <span className="rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">{desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void togglePermission(key)}
                  aria-pressed={enabled}
                  className={`touch-target w-full shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold sm:w-auto ${
                    enabled
                      ? 'border border-red-500/40 bg-[var(--surface-card)] text-[var(--danger-text)] hover:bg-[var(--danger-soft)]'
                      : 'bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]'
                  }`}
                >
                  {enabled ? 'Turn OFF / Revoke' : 'Allow / Enable'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Rich Test Notification + Delete Local Data */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={!permissions.notifications}
            onClick={() => {
              onSendTestNotification({
                company: 'Sheraton Grand Hotel, Dubai',
                role: 'Public Area Attendant / Kitchen Steward',
                dateTimeIst: '03 Jan 2027, 12:00 PM IST (10:30 AM GST)',
                matchOrRisk: '93% Match · Low Scam Risk',
                nextAction: 'Tap to open Inbox & confirm video screening',
                targetTab: 'inbox',
                isDemo: true,
              });
              setStatusNotice('Test notification sent! Click it to jump straight to Inbox.');
            }}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            Send Test Notification
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen((o) => !o)}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-3 py-2 text-xs font-bold text-[var(--danger-text)] hover:bg-[var(--danger-soft)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Local App Data
          </button>
        </div>

        {!permissions.notifications && (
          <p className="text-[11px] text-[var(--text-muted)]">
            Enable <strong>Browser Notifications</strong> above to activate the{' '}
            <strong>Send Test Notification</strong> button.
          </p>
        )}

        {confirmDeleteOpen && (
          <div className="rounded-xl border border-red-500/45 bg-[var(--danger-soft)] p-3 text-xs space-y-2">
            <p className="flex items-start gap-1.5 font-bold text-[var(--danger-text)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Delete all locally saved jobs, vault records, emails, permissions, and preferences for this account?
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onDeleteLocalData();
                  setConfirmDeleteOpen(false);
                  setStatusNotice('Local app data cleared and reset safely to default-OFF state.');
                }}
                className="touch-target rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
              >
                Yes, Delete Local Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="touch-target rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {statusNotice && (
          <p
            role="status"
            className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-xs font-semibold text-[var(--brand)]"
          >
            {statusNotice}
          </p>
        )}
      </section>

      {/* 2. Per-User Direct Connect Hub (Client-Side OAuth — No Server Needed) */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Mail className="h-4 w-4 text-red-500" aria-hidden="true" />
            Connect Your Google Account — Direct Connect Hub
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Client-side OAuth directly in your browser (no server stores your inbox or calendar).
            {isDemoMode && ' Demo mode active — simulates per-user connect safely.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Gmail Read/Triage */}
          <div className="muted-surface flex flex-col justify-between gap-2.5 rounded-xl p-3.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  Gmail (Read / Triage)
                </p>
                {gmailConnected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ok-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ok-text)]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Connected
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                    Not Connected
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Scopes: <code>gmail.readonly</code>, <code>gmail.compose</code>. Scans job digests,
                interviews, assessments &amp; scam emails directly inside your Inbox tab.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {gmailConnected ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('inbox')}
                    className="touch-target rounded-lg bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Open Inbox
                  </button>
                  <button
                    type="button"
                    onClick={() => onDisconnectGoogle('gmail')}
                    className="touch-target rounded-lg border border-red-500/35 px-3 py-1.5 text-xs font-bold text-[var(--danger-text)]"
                  >
                    Disconnect
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={connecting !== null}
                  onClick={() => void handleConnect('gmail')}
                  className="touch-target rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {connecting === 'gmail' ? 'Connecting…' : 'Connect Gmail'}
                </button>
              )}
            </div>
          </div>

          {/* Google Calendar Auto-Add */}
          <div className="muted-surface flex flex-col justify-between gap-2.5 rounded-xl p-3.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  Google Calendar (Auto-Add)
                </p>
                {calendarConnected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ok-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ok-text)]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Connected
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                    Not Connected
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Scope: <code>calendar.events</code>. Saves Title, Company, Role, IST/GST time,
                meeting link, prep checklist &amp; 60-min / 15-min reminders.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {calendarConnected ? (
                <button
                  type="button"
                  onClick={() => onDisconnectGoogle('calendar')}
                  className="touch-target rounded-lg border border-red-500/35 px-3 py-1.5 text-xs font-bold text-[var(--danger-text)]"
                >
                  Disconnect Calendar
                </button>
              ) : (
                <button
                  type="button"
                  disabled={connecting !== null}
                  onClick={() => void handleConnect('calendar')}
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  {connecting === 'calendar' ? 'Connecting…' : 'Connect Calendar'}
                </button>
              )}
              <button
                type="button"
                onClick={handleSampleIcs}
                className="touch-target inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                1-Click .ics File
              </button>
            </div>
          </div>
        </div>

        {/* 30-Second Step-by-Step Connect Guide */}
        <div className="rounded-xl border border-teal-500/25 bg-[var(--brand-soft)]/35 p-3 text-[11px] text-[var(--text-primary)]">
          <p className="font-extrabold text-[var(--brand)]">30-Second Step-by-Step Connect Guide</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[var(--text-secondary)]">
            <li>Choose whether you want <strong>Gmail Read/Triage</strong>, <strong>Google Calendar</strong>, or both.</li>
            <li>Tap <strong>Connect Gmail</strong> or <strong>Connect Calendar</strong> and select your own Google account.</li>
            <li>Approve only the requested read-only / event scopes in Google&apos;s popup.</li>
            <li>Skip OAuth anytime by tapping <strong>1-Click .ics File</strong> on any interview email.</li>
          </ol>
        </div>
      </section>

      {/* 3. Serverless Email Alerts & Digest Preferences */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
            <Send className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            Serverless Email Alerts &amp; Digest Preferences
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Zero backend server needed — send your summary directly to your email via{' '}
            <code>mailto:</code> / Gmail Draft, or plug in your optional EmailJS keys below.
          </p>
        </div>

        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
          Alert Delivery Email
          <input
            type="email"
            value={emailDigestPrefs.targetEmail}
            onChange={(e) => onUpdateDigestPrefs({ targetEmail: e.target.value })}
            placeholder={user.email}
            className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
        </label>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
          {([
            { key: 'dailyJobDigest', label: 'Daily Verified Job Digest' },
            { key: 'interviewAlerts', label: 'Interview & Assessment Alerts' },
            { key: 'scamWarnings', label: 'High-Risk Scam Warnings' },
            { key: 'followUpReminders', label: '7-Day Follow-Up Reminders' },
          ] as const).map(({ key, label }) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 px-3 py-2 font-semibold text-[var(--text-primary)]"
            >
              <input
                type="checkbox"
                checked={emailDigestPrefs[key]}
                onChange={(e) => onUpdateDigestPrefs({ [key]: e.target.checked })}
                className="accent-teal-600"
              />
              {label}
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={digest.mailtoUrl}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            1-Tap Send Summary to My Email
          </a>
          <a
            href={digest.gmailDraftUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            Open Gmail Draft Summary
          </a>
        </div>

        {/* Optional EmailJS Placeholder (Serverless) */}
        <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 p-3 text-xs">
          <summary className="cursor-pointer font-bold text-[var(--text-primary)]">
            Optional: EmailJS Client-Side Config (Zero Backend Placeholder)
          </summary>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Leave blank to keep using 1-tap <code>mailto:</code> / Gmail Draft. Add your EmailJS
            Service, Template &amp; Public Key only if you want automated browser-side sending.
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={emailDigestPrefs.emailJsServiceId || ''}
              onChange={(e) => onUpdateDigestPrefs({ emailJsServiceId: e.target.value })}
              placeholder="Service ID (placeholder)"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-[11px]"
            />
            <input
              value={emailDigestPrefs.emailJsTemplateId || ''}
              onChange={(e) => onUpdateDigestPrefs({ emailJsTemplateId: e.target.value })}
              placeholder="Template ID (placeholder)"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-[11px]"
            />
            <input
              value={emailDigestPrefs.emailJsPublicKey || ''}
              onChange={(e) => onUpdateDigestPrefs({ emailJsPublicKey: e.target.value })}
              placeholder="Public Key (placeholder)"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-[11px]"
            />
          </div>
        </details>
      </section>
    </div>
  );
}
