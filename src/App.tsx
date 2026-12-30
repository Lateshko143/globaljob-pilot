import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { AppStateProvider, useAppState } from './hooks/useAppState';
import { useTheme } from './hooks/useTheme';
import { Layout } from './components/Layout';
import { ApplyKitModal } from './components/ApplyKitModal';
import { BillingModal } from './components/BillingModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { InstallAppBanner, IosInstallGuideModal } from './components/InstallAppBanner';
import { DashboardView } from './components/views/DashboardView';
import { JobsView } from './components/views/JobsView';
import { TrackerView } from './components/views/TrackerView';
import { ScamAlertsView } from './components/views/ScamAlertsView';
import { InboxView } from './components/views/InboxView';
import { VaultView } from './components/views/VaultView';
import { ProfileView } from './components/views/ProfileView';
import { AdminView } from './components/views/AdminView';
import {
  getPwaInstallState,
  initPwaListener,
  promptPwaInstall,
  subscribePwaState,
  type PwaInstallState,
} from './services/pwaService';
import type { JobListing, TabId } from './types';

function GlobalJobPilotApp() {
  const { user, loading, isAdmin, isDemoMode, signInWithGoogle, switchDemoAccount, updateProfileLocal } =
    useAuth();
  const {
    jobs,
    vaultDocs,
    emails,
    events,
    updatesFeed,
    paymentSubmissions,
    managedUsers,
    currency,
    setCurrency,
    langHint,
    setLangHint,
    unreadEventsCount,
    quarantinedCount,
    followUpDueCount,
    unreadInboxCount,
    pendingPaymentsCount,
    addJob,
    updateJobStatus,
    addVaultDoc,
    deleteVaultDoc,
    approveDocForJob,
    addEmail,
    markEmailRead,
    markAllEventsRead,
    createPaymentSubmission,
    adminReviewPayment,
    resetDemoData,
  } = useAppState();
  const { preference, resolvedTheme, setPreference, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [applyJob, setApplyJob] = useState<JobListing | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [pwaState, setPwaState] = useState<PwaInstallState>(() => getPwaInstallState());
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('gjp_install_dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    initPwaListener();
    return subscribePwaState(setPwaState);
  }, []);

  const handleInstallPwa = useCallback(async () => {
    if (pwaState.canPrompt) {
      const outcome = await promptPwaInstall();
      if (outcome === 'unavailable') {
        setInstallGuideOpen(true);
      }
      return;
    }
    setInstallGuideOpen(true);
  }, [pwaState.canPrompt]);

  const handleDismissInstallBanner = useCallback(() => {
    setInstallBannerDismissed(true);
    try {
      sessionStorage.setItem('gjp_install_dismissed', '1');
    } catch {
      // ignore
    }
  }, []);

  // Guard Admin tab if user switches away from owner account
  useEffect(() => {
    if (activeTab === 'admin' && !isAdmin) {
      setActiveTab('dashboard');
    }
  }, [activeTab, isAdmin]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-bg)] p-6">
        <div className="flex flex-col items-center gap-3">
          <img src="./icon.svg" alt="GlobalJob Pilot" className="h-14 w-14 animate-pulse rounded-2xl" />
          <p className="text-sm font-bold text-[var(--text-primary)]">Loading GlobalJob Pilot…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--surface-bg)] p-4">
        <div className="card-surface w-full max-w-md rounded-3xl p-6 text-center shadow-lg space-y-5">
          <img src="./icon.svg" alt="GlobalJob Pilot" className="mx-auto h-16 w-16 rounded-2xl shadow" />
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">GlobalJob Pilot</h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              100% global multi-country job search, Anti-Scam Shield, Gmail Triage, Private Vault
              &amp; Assisted Apply — 14-day free trial included.
            </p>
            <p className="mt-2 rounded-xl border border-emerald-500/30 bg-[var(--ok-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--ok-text)]">
              No AI subscription or API key required — runs cleanly with built-in smart rules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => signInWithGoogle(true)}
            className="touch-target w-full rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            Continue with Google OAuth
          </button>
          <p className="text-[11px] text-[var(--text-muted)]">
            Owner lifetime free access enabled for <code>lateshkohad143@gmail.com</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      user={user}
      isAdmin={isAdmin}
      isDemoMode={isDemoMode}
      resolvedTheme={resolvedTheme}
      onToggleTheme={toggleTheme}
      langHint={langHint}
      onLangHintChange={setLangHint}
      unreadEventsCount={unreadEventsCount}
      quarantinedCount={quarantinedCount}
      unreadInboxCount={unreadInboxCount}
      pendingPaymentsCount={pendingPaymentsCount}
      canInstallPwa={!pwaState.isInstalled && (pwaState.canPrompt || pwaState.isIosSafari)}
      onInstallPwa={() => void handleInstallPwa()}
      onOpenNotifications={() => setNotifOpen(true)}
      onOpenBilling={() => setBillingOpen(true)}
      onOpenAccount={() => setAccountOpen(true)}
    >
      {activeTab === 'dashboard' && (
        <>
          <InstallAppBanner
            pwaState={pwaState}
            dismissed={installBannerDismissed}
            onDismiss={handleDismissInstallBanner}
            onInstallClick={() => void handleInstallPwa()}
          />
          <DashboardView
            user={user}
            jobs={jobs}
            updatesFeed={updatesFeed}
            followUpDueCount={followUpDueCount}
            quarantinedCount={quarantinedCount}
            unreadInboxCount={unreadInboxCount}
            langHint={langHint}
            onTabChange={setActiveTab}
            onOpenApplyKit={setApplyJob}
            onUpdateJobStatus={updateJobStatus}
            onOpenBilling={() => setBillingOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
          />
        </>
      )}

      {activeTab === 'jobs' && (
        <JobsView
          user={user}
          jobs={jobs}
          langHint={langHint}
          onAddJob={addJob}
          onOpenApplyKit={setApplyJob}
          onUpdateJobStatus={updateJobStatus}
        />
      )}

      {activeTab === 'tracker' && (
        <TrackerView
          jobs={jobs}
          langHint={langHint}
          onUpdateJobStatus={updateJobStatus}
          onOpenApplyKit={setApplyJob}
        />
      )}

      {activeTab === 'scam' && <ScamAlertsView jobs={jobs} langHint={langHint} />}

      {activeTab === 'inbox' && (
        <InboxView
          user={user}
          emails={emails}
          onConnectGmail={() => signInWithGoogle(true)}
          onAddEmail={addEmail}
          onMarkRead={markEmailRead}
        />
      )}

      {activeTab === 'vault' && (
        <VaultView
          user={user}
          vaultDocs={vaultDocs}
          onAddDoc={addVaultDoc}
          onDeleteDoc={deleteVaultDoc}
          onApplyParsedCv={updateProfileLocal}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          user={user}
          isDemoMode={isDemoMode}
          themePreference={preference}
          onThemePreferenceChange={setPreference}
          pwaState={pwaState}
          onInstallPwa={() => void handleInstallPwa()}
          onSaveProfile={updateProfileLocal}
          onOpenBilling={() => setBillingOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onResetDemo={resetDemoData}
        />
      )}

      {activeTab === 'admin' && isAdmin && (
        <AdminView
          paymentSubmissions={paymentSubmissions}
          managedUsers={managedUsers}
          onReview={adminReviewPayment}
        />
      )}

      <ApplyKitModal
        job={applyJob}
        profile={user}
        vaultDocs={vaultDocs}
        onClose={() => setApplyJob(null)}
        onUpdateStatus={updateJobStatus}
        onApproveDoc={approveDocForJob}
      />

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        events={events}
        onMarkAllRead={markAllEventsRead}
      />

      <BillingModal
        open={billingOpen}
        onClose={() => setBillingOpen(false)}
        user={user}
        isDemoMode={isDemoMode}
        currency={currency}
        onCurrencyChange={setCurrency}
        onSubmitPayment={createPaymentSubmission}
      />

      <OnboardingModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={user}
        isDemoMode={isDemoMode}
        onSwitchDemo={switchDemoAccount}
        onSavePreferences={updateProfileLocal}
      />

      <IosInstallGuideModal
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
        isIos={pwaState.isIosSafari}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppStateProvider>
        <GlobalJobPilotApp />
      </AppStateProvider>
    </AuthProvider>
  );
}
