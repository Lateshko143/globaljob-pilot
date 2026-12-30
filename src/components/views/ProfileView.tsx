import {
  BookOpen,
  CheckCircle2,
  Crown,
  Download,
  RefreshCcw,
  RefreshCw,
  Share,
  UserCheck,
} from 'lucide-react';
import { getPlanDisplayName, getTrialDaysRemaining } from '../../config/billing';
import { DualProfileBuilder } from '../DualProfileBuilder';
import { PrivacyConnectPanel } from '../PrivacyConnectPanel';
import type { PwaInstallState } from '../../services/pwaService';
import type {
  EmailDigestPrefs,
  RichAlertPayload,
  UserPermissions,
} from '../../services/permissionsService';
import type { ThemePreference } from '../../hooks/useTheme';
import type { JobListing, TabId, UserProfile } from '../../types';

interface ProfileViewProps {
  user: UserProfile;
  jobs: JobListing[];
  unreadInboxCount: number;
  quarantinedCount: number;
  followUpDueCount: number;
  isDemoMode: boolean;
  themePreference: ThemePreference;
  onThemePreferenceChange: (p: ThemePreference) => void;
  pwaState: PwaInstallState;
  onInstallPwa: () => void;
  onSaveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onOpenBilling: () => void;
  onOpenAccount: () => void;
  onResetDemo: () => void;
  onNavigateTab: (tab: TabId) => void;
  permissions: UserPermissions;
  onUpdatePermissions: (patch: Partial<UserPermissions>) => void;
  onRevokeAllPermissions: () => void;
  calendarConnected: boolean;
  onConnectGoogle: (opts: { gmail?: boolean; calendar?: boolean }) => Promise<void>;
  onDisconnectGoogle: (service: 'gmail' | 'calendar') => void;
  emailDigestPrefs: EmailDigestPrefs;
  onUpdateDigestPrefs: (patch: Partial<EmailDigestPrefs>) => void;
  onSendTestNotification: (payload: RichAlertPayload) => void;
  onDeleteLocalData: () => void;
}

export function ProfileView({
  user,
  jobs,
  unreadInboxCount,
  quarantinedCount,
  followUpDueCount,
  isDemoMode,
  themePreference,
  onThemePreferenceChange,
  pwaState,
  onInstallPwa,
  onSaveProfile,
  onOpenBilling,
  onOpenAccount,
  onResetDemo,
  onNavigateTab,
  permissions,
  onUpdatePermissions,
  onRevokeAllPermissions,
  calendarConnected,
  onConnectGoogle,
  onDisconnectGoogle,
  emailDigestPrefs,
  onUpdateDigestPrefs,
  onSendTestNotification,
  onDeleteLocalData,
}: ProfileViewProps) {
  return (
    <div className="space-y-5">
      {/* Subscription & Account Switcher Summary */}
      <section className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-base font-extrabold text-white">
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[var(--text-primary)]">{user.fullName}</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {user.email} · {user.phone}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--warn-text)]">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              {getPlanDisplayName(user.plan)}
              {user.plan === 'trial' ? ` (${getTrialDaysRemaining(user.trialEndsAt)}d left)` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('guide')}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            Guide &amp; Plans
          </button>
          <button
            type="button"
            onClick={onOpenBilling}
            className="touch-target rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white"
          >
            Billing &amp; Global Payments
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)]"
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {isDemoMode ? 'Switch Demo User' : 'Account'}
          </button>
        </div>
      </section>

      {/* Manual Permission & Privacy Center + Google Direct Connect Hub + Serverless Email Digest */}
      <PrivacyConnectPanel
        user={user}
        jobs={jobs}
        unreadInboxCount={unreadInboxCount}
        quarantinedCount={quarantinedCount}
        followUpDueCount={followUpDueCount}
        isDemoMode={isDemoMode}
        permissions={permissions}
        onUpdatePermissions={onUpdatePermissions}
        onRevokeAllPermissions={onRevokeAllPermissions}
        gmailConnected={user.gmailConnected}
        calendarConnected={calendarConnected}
        onConnectGoogle={onConnectGoogle}
        onDisconnectGoogle={onDisconnectGoogle}
        emailDigestPrefs={emailDigestPrefs}
        onUpdateDigestPrefs={onUpdateDigestPrefs}
        onSendTestNotification={onSendTestNotification}
        onDeleteLocalData={onDeleteLocalData}
        onNavigateTab={onNavigateTab}
      />

      {/* Dual Profile Setup: Auto-fill from CV OR Manual Selection */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
            Dual Profile Setup — Auto-fill from CV or Manual Select
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Upload your CV to extract skills, experience, education &amp; suggested roles — or pick chips manually. Every field is always editable.
          </p>
        </div>
        <DualProfileBuilder key={user.uid} user={user} onSave={onSaveProfile} />
      </section>

      {/* Experience & Licences Readout */}
      <section className="card-surface space-y-2 rounded-2xl p-4 text-xs">
        <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
          Saved Experience, Licences &amp; Languages
        </h2>
        {user.experience.map((exp) => (
          <div key={exp.title} className="muted-surface rounded-xl p-3 space-y-0.5">
            <p className="font-bold text-[var(--text-primary)]">
              {exp.title} ·{' '}
              <span className="font-medium text-[var(--text-secondary)]">{exp.period}</span>
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">{exp.highlights[0]}</p>
          </div>
        ))}
        <p className="pt-1 text-[11px] text-[var(--text-primary)]">
          <strong>Licences:</strong> {user.licenses.join(', ')}
        </p>
        <p className="text-[11px] text-[var(--text-primary)]">
          <strong>Languages:</strong>{' '}
          {user.languages.map((l) => `${l.language} (${l.level})`).join(' · ')}
        </p>
      </section>

      {/* Theme Settings (Three-State Control in Settings Surface) */}
      <section className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">Appearance Theme</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Follows your device theme by default or pin Light / Dark mode.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-1 text-xs font-bold">
          {(['system', 'light', 'dark'] as ThemePreference[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onThemePreferenceChange(opt)}
              className={`rounded-lg px-3 py-1.5 capitalize ${
                themePreference === opt
                  ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </section>

      {/* App Install & Auto-Updates (About PWA) */}
      <section className="card-surface space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
              <RefreshCw className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              About App &amp; Auto-Updates
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              GlobalJob Pilot v2.1.0 · Installable Progressive Web App (no Play Store or App Store needed).
            </p>
          </div>

          {pwaState.isInstalled ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ok-soft)] px-3 py-1 text-xs font-bold text-[var(--ok-text)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Installed ✓
            </span>
          ) : (
            <button
              type="button"
              onClick={onInstallPwa}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
            >
              {pwaState.isIosSafari && !pwaState.canPrompt ? (
                <>
                  <Share className="h-3.5 w-3.5" aria-hidden="true" />
                  Install on iPhone
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Install App
                </>
              )}
            </button>
          )}
        </div>

        <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-[var(--ok-soft)] px-3.5 py-2.5 text-xs text-[var(--ok-text)]">
          <p>
            <strong>Auto-Updates Enabled:</strong> You always get the latest version, job portals,
            and anti-scam rules automatically in the background without re-downloading.
          </p>
          <p className="font-semibold">
            No AI subscription or API key required — runs cleanly with built-in smart rules.
          </p>
        </div>
      </section>

      {/* Reset Demo Seed Data */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
        >
          <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Sample Seed Data
        </button>
      </div>
    </div>
  );
}
