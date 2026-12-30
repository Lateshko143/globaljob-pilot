import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  SEED_ACTIVITY_EVENTS,
  SEED_EMAILS,
  SEED_JOBS,
  SEED_MANAGED_USERS,
  SEED_PAYMENT_SUBMISSIONS,
  SEED_UPDATES_FEED,
  SEED_VAULT_DOCS,
} from '../data/seedData';
import { deduplicateJobs } from '../services/jobEngine';
import {
  fetchUserCollectionRemote,
  loadManagedUsers,
  loadPaymentSubmissions,
  loadUserCollection,
  reviewPaymentSubmission,
  saveManagedUsers,
  saveUserCollection,
  submitPaymentProof,
} from '../services/storageService';
import { getFollowUpStatus } from '../services/gmailCalendarService';
import {
  DEFAULT_EMAIL_DIGEST_PREFS,
  DEFAULT_PERMISSIONS,
  deleteUserLocalAppData,
  loadEmailDigestPrefs,
  loadUserPermissions,
  saveEmailDigestPrefs,
  saveUserPermissions,
  type EmailDigestPrefs,
  type UserPermissions,
} from '../services/permissionsService';
import { useAuth } from './useAuth';
import type {
  ActivityEvent,
  CurrencyMode,
  EmailMessage,
  JobListing,
  JobStatus,
  LangHintMode,
  ManagedUserRecord,
  NewsUpdateItem,
  PaymentSubmission,
  VaultDocument,
} from '../types';

const SEED_JOB_IDS = new Set(SEED_JOBS.map((j) => j.id));
const SEED_EMAIL_IDS = new Set(SEED_EMAILS.map((e) => e.id));
const SEED_EVENT_IDS = new Set(SEED_ACTIVITY_EVENTS.map((e) => e.id));

interface AppStateContextValue {
  jobs: JobListing[];
  vaultDocs: VaultDocument[];
  emails: EmailMessage[];
  events: ActivityEvent[];
  updatesFeed: NewsUpdateItem[];
  paymentSubmissions: PaymentSubmission[];
  managedUsers: ManagedUserRecord[];
  currency: CurrencyMode;
  setCurrency: (c: CurrencyMode) => void;
  langHint: LangHintMode;
  setLangHint: (l: LangHintMode) => void;
  permissions: UserPermissions;
  updatePermissions: (patch: Partial<UserPermissions>) => void;
  revokeAllPermissions: () => void;
  emailDigestPrefs: EmailDigestPrefs;
  updateDigestPrefs: (patch: Partial<EmailDigestPrefs>) => void;
  unreadEventsCount: number;
  quarantinedCount: number;
  followUpDueCount: number;
  unreadInboxCount: number;
  pendingPaymentsCount: number;
  addJob: (job: JobListing) => { added: boolean; duplicate?: boolean };
  updateJobStatus: (jobId: string, status: JobStatus, reason?: string) => void;
  addVaultDoc: (doc: VaultDocument) => void;
  deleteVaultDoc: (docId: string) => void;
  approveDocForJob: (docId: string, jobId: string, company: string, channel: 'Gmail Draft' | 'Manual Official Portal') => void;
  addEmail: (email: EmailMessage) => void;
  markEmailRead: (emailId: string) => void;
  addEvent: (event: Omit<ActivityEvent, 'id' | 'timestamp' | 'read'>) => void;
  markAllEventsRead: () => void;
  createPaymentSubmission: (sub: PaymentSubmission) => Promise<void>;
  adminReviewPayment: (submission: PaymentSubmission, decision: 'approved' | 'rejected', note?: string) => Promise<void>;
  resetDemoData: () => void;
  deleteLocalData: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const { user, updateProfileLocal } = useAuth();
  const uid = user?.uid || 'guest';

  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [vaultDocs, setVaultDocs] = useState<VaultDocument[]>([]);
  const [emails, setEmails] = useState<EmailMessage[]>([]);
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [updatesFeed, setUpdatesFeed] = useState<NewsUpdateItem[]>(SEED_UPDATES_FEED);
  const [paymentSubmissions, setPaymentSubmissions] = useState<PaymentSubmission[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUserRecord[]>([]);
  const [currency, setCurrency] = useState<CurrencyMode>('INR');
  const [langHint, setLangHint] = useState<LangHintMode>('en');
  const [permissions, setPermissions] = useState<UserPermissions>({ ...DEFAULT_PERMISSIONS });
  const [emailDigestPrefs, setEmailDigestPrefs] = useState<EmailDigestPrefs>({
    ...DEFAULT_EMAIL_DIGEST_PREFS,
  });

  // Hydrate per-user state whenever authenticated user changes (strict tenant isolation)
  useEffect(() => {
    if (!user) return;
    const loadedJobs = loadUserCollection<JobListing>(uid, 'jobs', SEED_JOBS).map((j) =>
      SEED_JOB_IDS.has(j.id) ? { ...j, isDemo: true } : j,
    );
    const { unique } = deduplicateJobs(loadedJobs);
    setJobs(unique);
    setVaultDocs(loadUserCollection<VaultDocument>(uid, 'vault', SEED_VAULT_DOCS));
    setEmails(
      loadUserCollection<EmailMessage>(uid, 'emails', SEED_EMAILS).map((e) =>
        SEED_EMAIL_IDS.has(e.id) ? { ...e, isDemo: true } : e,
      ),
    );
    setEvents(
      loadUserCollection<ActivityEvent>(uid, 'events', SEED_ACTIVITY_EVENTS).map((ev) =>
        SEED_EVENT_IDS.has(ev.id) ? { ...ev, isDemo: true } : ev,
      ),
    );
    setUpdatesFeed(SEED_UPDATES_FEED);
    setPaymentSubmissions(loadPaymentSubmissions(SEED_PAYMENT_SUBMISSIONS));
    setManagedUsers(loadManagedUsers(SEED_MANAGED_USERS));
    setPermissions(loadUserPermissions(uid));
    setEmailDigestPrefs(loadEmailDigestPrefs(uid, user.email));

    // Try hydrating remote Firestore docs if configured
    void (async () => {
      const [rj, rv, re, rev] = await Promise.all([
        fetchUserCollectionRemote<JobListing>(uid, 'jobs'),
        fetchUserCollectionRemote<VaultDocument>(uid, 'vault'),
        fetchUserCollectionRemote<EmailMessage>(uid, 'emails'),
        fetchUserCollectionRemote<ActivityEvent>(uid, 'events'),
      ]);
      if (rj?.length) {
        setJobs(
          deduplicateJobs(rj.map((j) => (SEED_JOB_IDS.has(j.id) ? { ...j, isDemo: true } : j))).unique,
        );
      }
      if (rv?.length) setVaultDocs(rv);
      if (re?.length) {
        setEmails(re.map((e) => (SEED_EMAIL_IDS.has(e.id) ? { ...e, isDemo: true } : e)));
      }
      if (rev?.length) {
        setEvents(rev.map((ev) => (SEED_EVENT_IDS.has(ev.id) ? { ...ev, isDemo: true } : ev)));
      }
    })();
  }, [uid, user]);

  const updatePermissions = useCallback(
    (patch: Partial<UserPermissions>) => {
      setPermissions((prev) => saveUserPermissions(uid, { ...prev, ...patch }));
    },
    [uid],
  );

  const revokeAllPermissions = useCallback(() => {
    setPermissions(saveUserPermissions(uid, { ...DEFAULT_PERMISSIONS }));
  }, [uid]);

  const updateDigestPrefs = useCallback(
    (patch: Partial<EmailDigestPrefs>) => {
      setEmailDigestPrefs((prev) => {
        const next = { ...prev, ...patch };
        saveEmailDigestPrefs(uid, next);
        return next;
      });
    },
    [uid],
  );

  const addEvent = useCallback(
    (event: Omit<ActivityEvent, 'id' | 'timestamp' | 'read'>) => {
      setEvents((prev) => {
        const next: ActivityEvent[] = [
          {
            ...event,
            isDemo: event.isDemo ?? false,
            id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            read: false,
          },
          ...prev,
        ].slice(0, 80);
        void saveUserCollection(uid, 'events', next);
        return next;
      });
    },
    [uid],
  );

  const addJob = useCallback(
    (job: JobListing) => {
      let added = false;
      let duplicate = false;
      setJobs((prev) => {
        if (prev.some((j) => j.dedupKey === job.dedupKey)) {
          duplicate = true;
          return prev;
        }
        added = true;
        const next = [job, ...prev];
        void saveUserCollection(uid, 'jobs', next);
        return next;
      });
      if (added) {
        addEvent({
          type: job.scamRisk === 'High' ? 'scam_blocked' : 'job_new',
          title:
            job.scamRisk === 'High'
              ? `Scam Blocked: ${job.company}`
              : `New Verified Job: ${job.company}`,
          detail: `${job.title} · Match ${job.matchScore}% · Risk ${job.scamRisk}`,
          source: job.source,
        });
        setUpdatesFeed((prev) => [
          {
            id: `upd-${Date.now()}`,
            timestamp: new Date().toISOString(),
            tag: job.scamRisk === 'High' ? 'Scam Alert' : 'Opening',
            title:
              job.scamRisk === 'High'
                ? `Quarantined ${job.company} (${job.scamScore}/100 risk)`
                : `${job.company} — ${job.title}`,
            summary: job.reasonOrNextStep,
            source: job.source,
            url: job.scamRisk === 'High' ? undefined : job.applyUrl,
          },
          ...prev,
        ]);
      }
      return { added, duplicate };
    },
    [uid, addEvent],
  );

  const updateJobStatus = useCallback(
    (jobId: string, status: JobStatus, reason?: string) => {
      setJobs((prev) => {
        const next = prev.map((j) => {
          if (j.id !== jobId) return j;
          const nowIso = new Date().toISOString();
          const appliedDate = status === 'Applied' ? j.appliedDate || nowIso : j.appliedDate;
          const followUpDueDate =
            status === 'Applied'
              ? new Date(new Date(appliedDate!).getTime() + 7 * 86400000).toISOString()
              : j.followUpDueDate;
          return {
            ...j,
            status,
            appliedDate,
            followUpDueDate,
            skipOrRejectReason:
              status === 'Skipped' || status === 'Rejected' || status === 'Not Eligible'
                ? reason || j.skipOrRejectReason
                : j.skipOrRejectReason,
            reasonOrNextStep:
              reason ||
              (status === 'Applied'
                ? 'Applied — 7-day follow-up reminder scheduled'
                : status === 'Queued'
                  ? 'Ready in Assisted Apply Queue'
                  : j.reasonOrNextStep),
            isQuarantined: status === 'Scam Quarantined' ? true : j.isQuarantined,
          };
        });
        void saveUserCollection(uid, 'jobs', next);
        const changed = next.find((j) => j.id === jobId);
        if (changed) {
          addEvent({
            type:
              status === 'Applied'
                ? 'job_applied'
                : status === 'Queued'
                  ? 'job_queued'
                  : status === 'Rejected' || status === 'Skipped' || status === 'Not Eligible'
                    ? 'rejected'
                    : status === 'Scam Quarantined'
                      ? 'scam_blocked'
                      : 'system',
            title: `${changed.company}: marked ${status}`,
            detail: reason || changed.title,
            source: 'Tracker',
          });
        }
        return next;
      });
    },
    [uid, addEvent],
  );

  const addVaultDoc = useCallback(
    (doc: VaultDocument) => {
      setVaultDocs((prev) => {
        const next = [doc, ...prev];
        void saveUserCollection(uid, 'vault', next);
        return next;
      });
      addEvent({
        type: 'system',
        title: `Uploaded to Private Vault: ${doc.type}`,
        detail: `${doc.name} (Locked — Zero Auto-Leak enabled)`,
        source: 'Documents Vault',
      });
    },
    [uid, addEvent],
  );

  const deleteVaultDoc = useCallback(
    (docId: string) => {
      setVaultDocs((prev) => {
        const next = prev.filter((d) => d.id !== docId);
        void saveUserCollection(uid, 'vault', next);
        return next;
      });
    },
    [uid],
  );

  const approveDocForJob = useCallback(
    (
      docId: string,
      jobId: string,
      company: string,
      channel: 'Gmail Draft' | 'Manual Official Portal',
    ) => {
      setVaultDocs((prev) => {
        const next = prev.map((d) =>
          d.id === docId
            ? {
                ...d,
                explicitApprovals: [
                  { jobId, company, approvedAt: new Date().toISOString(), channel },
                  ...d.explicitApprovals,
                ],
              }
            : d,
        );
        void saveUserCollection(uid, 'vault', next);
        const found = next.find((d) => d.id === docId);
        if (found) {
          addEvent({
            type: 'vault_approved',
            title: `Explicit Attachment Approved: ${found.name}`,
            detail: `Approved by user for ${company} via ${channel}`,
            source: 'Private Vault',
          });
        }
        return next;
      });
    },
    [uid, addEvent],
  );

  const addEmail = useCallback(
    (email: EmailMessage) => {
      setEmails((prev) => {
        const next = [email, ...prev];
        void saveUserCollection(uid, 'emails', next);
        return next;
      });
      addEvent({
        type:
          email.category === 'SCAM ALERT'
            ? 'scam_blocked'
            : email.category === 'INTERVIEW'
              ? 'interview'
              : email.category === 'ASSESSMENT'
                ? 'assessment'
                : 'system',
        title: `[${email.category}] ${email.subject}`,
        detail: `From: ${email.fromEmail}`,
        source: 'Gmail Triage',
      });
    },
    [uid, addEvent],
  );

  const markEmailRead = useCallback(
    (emailId: string) => {
      setEmails((prev) => {
        const next = prev.map((e) => (e.id === emailId ? { ...e, isRead: true } : e));
        void saveUserCollection(uid, 'emails', next);
        return next;
      });
    },
    [uid],
  );

  const markAllEventsRead = useCallback(() => {
    setEvents((prev) => {
      const next = prev.map((e) => ({ ...e, read: true }));
      void saveUserCollection(uid, 'events', next);
      return next;
    });
  }, [uid]);

  const createPaymentSubmission = useCallback(
    async (sub: PaymentSubmission) => {
      await submitPaymentProof(sub);
      setPaymentSubmissions((prev) => [sub, ...prev.filter((p) => p.id !== sub.id)]);
      if (sub.method === 'License Key' && sub.status === 'approved') {
        await updateProfileLocal({
          plan: sub.planId,
          planExpiresAt: new Date(
            Date.now() + (sub.planId === 'saver_3m' ? 90 : 30) * 86400000,
          ).toISOString(),
        });
      }
      addEvent({
        type: 'billing',
        title:
          sub.status === 'approved'
            ? `Plan Activated: ${sub.planName}`
            : `Payment Proof Submitted (UTR ${sub.utr})`,
        detail:
          sub.status === 'approved'
            ? `Redeemed via License Key`
            : `Awaiting admin verification for ${sub.planName}`,
        source: 'Billing',
      });
    },
    [addEvent, updateProfileLocal],
  );

  const adminReviewPayment = useCallback(
    async (submission: PaymentSubmission, decision: 'approved' | 'rejected', note?: string) => {
      if (!user) return;
      const updated = await reviewPaymentSubmission({
        submission,
        decision,
        reviewerEmail: user.email,
        note,
      });
      setPaymentSubmissions(updated);
      if (decision === 'approved') {
        setManagedUsers((prev) => {
          const exists = prev.some((u) => u.uid === submission.userId);
          const next = exists
            ? prev.map((u) =>
                u.uid === submission.userId ? { ...u, plan: submission.planId } : u,
              )
            : [
                {
                  uid: submission.userId,
                  name: submission.userName,
                  email: submission.userEmail,
                  plan: submission.planId,
                  role: 'user' as const,
                  trialEndsAt: new Date().toISOString(),
                  joinedAt: submission.submittedAt,
                },
                ...prev,
              ];
          saveManagedUsers(next);
          return next;
        });
      }
      addEvent({
        type: 'billing',
        title: `Admin ${decision === 'approved' ? 'Approved' : 'Rejected'} ${submission.userName}`,
        detail: `${submission.planName} · UTR ${submission.utr}`,
        source: 'Admin Approvals',
      });
    },
    [user, addEvent],
  );

  const resetDemoData = useCallback(() => {
    setJobs(SEED_JOBS);
    setVaultDocs(SEED_VAULT_DOCS);
    setEmails(SEED_EMAILS);
    setEvents(SEED_ACTIVITY_EVENTS);
    void saveUserCollection(uid, 'jobs', SEED_JOBS);
    void saveUserCollection(uid, 'vault', SEED_VAULT_DOCS);
    void saveUserCollection(uid, 'emails', SEED_EMAILS);
    void saveUserCollection(uid, 'events', SEED_ACTIVITY_EVENTS);
  }, [uid]);

  const deleteLocalData = useCallback(() => {
    deleteUserLocalAppData(uid);
    setJobs(SEED_JOBS);
    setVaultDocs([]);
    setEmails([]);
    setEvents([]);
    setPermissions({ ...DEFAULT_PERMISSIONS });
    setEmailDigestPrefs({
      ...DEFAULT_EMAIL_DIGEST_PREFS,
      targetEmail: user?.email || '',
    });
  }, [uid, user?.email]);

  const unreadEventsCount = useMemo(() => events.filter((e) => !e.read).length, [events]);
  const quarantinedCount = useMemo(
    () => jobs.filter((j) => j.scamRisk === 'High' || j.isQuarantined).length,
    [jobs],
  );
  const followUpDueCount = useMemo(
    () => jobs.filter((j) => getFollowUpStatus(j).isDue).length,
    [jobs],
  );
  const unreadInboxCount = useMemo(() => emails.filter((e) => !e.isRead).length, [emails]);
  const pendingPaymentsCount = useMemo(
    () => paymentSubmissions.filter((p) => p.status === 'pending').length,
    [paymentSubmissions],
  );

  const value = useMemo<AppStateContextValue>(
    () => ({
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
      permissions,
      updatePermissions,
      revokeAllPermissions,
      emailDigestPrefs,
      updateDigestPrefs,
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
      addEvent,
      markAllEventsRead,
      createPaymentSubmission,
      adminReviewPayment,
      resetDemoData,
      deleteLocalData,
    }),
    [
      jobs,
      vaultDocs,
      emails,
      events,
      updatesFeed,
      paymentSubmissions,
      managedUsers,
      currency,
      langHint,
      permissions,
      updatePermissions,
      revokeAllPermissions,
      emailDigestPrefs,
      updateDigestPrefs,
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
      addEvent,
      markAllEventsRead,
      createPaymentSubmission,
      adminReviewPayment,
      resetDemoData,
      deleteLocalData,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
