import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Download,
  ExternalLink,
  Mail,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from '../Modal';
import { DemoBadge } from '../DemoBadge';
import {
  buildGoogleCalendarUrl,
  buildRichCalendarDetails,
  downloadInterviewIcs,
  fetchRecentJobEmailsClientSide,
  formatDateTimeGST,
  formatDateTimeIST,
} from '../../services/gmailCalendarService';
import { triageEmailLocally } from '../../services/jobEngine';
import type { EmailCategory, EmailMessage, TabId, UserProfile } from '../../types';

interface InboxViewProps {
  user: UserProfile;
  emails: EmailMessage[];
  gmailReadAllowed: boolean;
  calendarAutoAddAllowed: boolean;
  gmailAccessToken: string | null;
  onEnableGmailPermission: () => void;
  onConnectGmail: () => Promise<void>;
  onAddEmail: (email: EmailMessage) => void;
  onMarkRead: (emailId: string) => void;
  onNavigateTab: (tab: TabId) => void;
}

const CATEGORIES: Array<'All' | EmailCategory> = [
  'All',
  'INTERVIEW',
  'ASSESSMENT',
  'TALENT POOL',
  'REJECTED',
  'SCAM ALERT',
  'JOB DIGEST',
];

const badgeTone = (cat: EmailCategory) => {
  switch (cat) {
    case 'INTERVIEW':
      return 'bg-emerald-600 text-white';
    case 'ASSESSMENT':
      return 'bg-sky-600 text-white';
    case 'TALENT POOL':
      return 'bg-teal-600 text-white';
    case 'SCAM ALERT':
      return 'bg-red-600 text-white';
    case 'REJECTED':
      return 'bg-slate-600 text-white';
    default:
      return 'bg-amber-600 text-white';
  }
};

export function InboxView({
  user,
  emails,
  gmailReadAllowed,
  calendarAutoAddAllowed,
  gmailAccessToken,
  onEnableGmailPermission,
  onConnectGmail,
  onAddEmail,
  onMarkRead,
  onNavigateTab,
}: InboxViewProps) {
  const [filterCat, setFilterCat] = useState<'All' | EmailCategory>('All');
  const [composeOpen, setComposeOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState('');
  const [form, setForm] = useState({ from: '', fromEmail: '', subject: '', body: '' });

  const visible = useMemo(
    () => (filterCat === 'All' ? emails : emails.filter((e) => e.category === filterCat)),
    [emails, filterCat],
  );

  const handleScanInbox = async () => {
    setSyncNote('');
    if (!gmailReadAllowed) {
      setSyncNote('Enable "Gmail Read / Triage" permission first — no emails are scanned without consent.');
      return;
    }
    if (!gmailAccessToken || gmailAccessToken === 'demo-oauth-token') {
      setSyncNote(
        'Demo Mode active: connect a live Firebase + Google OAuth session to scan your real Gmail, or use "Paste & Triage Email" right now.',
      );
      return;
    }
    setSyncing(true);
    try {
      const recent = await fetchRecentJobEmailsClientSide(gmailAccessToken, 8);
      const existingSubjects = new Set(emails.map((e) => e.subject.toLowerCase()));
      let imported = 0;
      for (const item of recent) {
        if (existingSubjects.has(item.subject.toLowerCase())) continue;
        const res = triageEmailLocally(item);
        onAddEmail({
          id: `em-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          from: item.from,
          fromEmail: item.fromEmail,
          subject: item.subject,
          snippet: item.body.slice(0, 120),
          body: item.body,
          receivedAt: item.receivedAt,
          category: res.category,
          scamRisk: res.scamRisk,
          scamReasons: res.scamReasons,
          actionSummary: res.actionSummary,
          isRead: false,
          isDemo: false,
        });
        imported += 1;
      }
      setSyncNote(
        imported > 0
          ? `Scanned Gmail directly in browser — imported ${imported} new job email(s).`
          : 'Scan complete — no new job emails found.',
      );
    } catch (err) {
      setSyncNote(err instanceof Error ? err.message : 'Unable to scan Gmail right now.');
    } finally {
      setSyncing(false);
    }
  };

  const handleTriageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = triageEmailLocally(form);
    onAddEmail({
      id: `em-${Date.now()}`,
      from: form.from.trim() || 'Unknown Sender',
      fromEmail: form.fromEmail.trim(),
      subject: form.subject.trim(),
      snippet: form.body.trim().slice(0, 120),
      body: form.body.trim(),
      receivedAt: new Date().toISOString(),
      category: res.category,
      scamRisk: res.scamRisk,
      scamReasons: res.scamReasons,
      actionSummary: res.actionSummary,
      isRead: false,
      isDemo: false,
    });
    setForm({ from: '', fromEmail: '', subject: '', body: '' });
    setComposeOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Gmail OAuth Connection Bar (Gated by Default-OFF Consent) */}
      <section className="card-surface space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[var(--text-primary)]">
                Gmail Triage &amp; IST/GST Interview Calendar
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {user.gmailConnected && gmailReadAllowed
                  ? `Connected: ${user.gmailEmail || user.email} · Read-only client-side scan active`
                  : 'Default-OFF Privacy: Gmail is NEVER scanned until you enable permission and connect.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!gmailReadAllowed ? (
              <button
                type="button"
                onClick={onEnableGmailPermission}
                className="touch-target inline-flex items-center gap-1 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Allow Gmail Read
              </button>
            ) : !user.gmailConnected ? (
              <button
                type="button"
                onClick={() => void onConnectGmail()}
                className="touch-target rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Connect Gmail OAuth
              </button>
            ) : (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleScanInbox()}
                className="touch-target inline-flex items-center gap-1 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                {syncing ? 'Scanning…' : 'Scan Gmail'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="touch-target inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Paste &amp; Triage Email
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            Calendar Auto-Add: <strong>{calendarAutoAddAllowed ? 'ON' : 'OFF (Default)'}</strong> ·
            1-Click <code>.ics</code> downloads (60m &amp; 15m reminders) always work without OAuth!
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="font-bold text-[var(--brand)] hover:underline"
          >
            Manage in Privacy Center →
          </button>
        </div>

        {syncNote && (
          <p
            role="status"
            className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-xs font-semibold text-[var(--brand)]"
          >
            {syncNote}
          </p>
        )}
      </section>

      {/* Category Filter Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${
              filterCat === cat
                ? 'bg-[var(--brand)] text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
            }`}
          >
            {cat === 'All' ? `All (${emails.length})` : `[${cat}]`}
          </button>
        ))}
      </div>

      {/* Triaged Email List */}
      <div className="space-y-3">
        {visible.length === 0 && (
          <div className="card-surface rounded-2xl p-6 text-center text-xs text-[var(--text-secondary)]">
            No emails in this category yet. Use <strong>Paste &amp; Triage Email</strong> above or connect Gmail.
          </div>
        )}
        {visible.map((em) => {
          const eventStartIso = em.interviewDateIso || em.deadlineIso;
          const eventTitle = em.interviewDateIso
            ? `Interview: ${em.company || em.from}`
            : `Deadline: ${em.subject}`;
          const richDetails = eventStartIso
            ? buildRichCalendarDetails({
                company: em.company || em.from,
                role: em.subject,
                startIso: eventStartIso,
                meetingLink: em.meetingLink,
                notes: em.actionSummary,
              })
            : '';

          const calUrl = eventStartIso
            ? buildGoogleCalendarUrl({
                title: eventTitle,
                startIso: eventStartIso,
                durationMinutes: 30,
                details: richDetails,
                location: em.meetingLink || 'Online Video Call',
              })
            : null;

          return (
            <article
              key={em.id}
              onClick={() => {
                if (!em.isRead) onMarkRead(em.id);
              }}
              className={`card-surface rounded-2xl p-4 space-y-2.5 ${
                em.category === 'SCAM ALERT'
                  ? 'border-red-500/40 bg-[var(--danger-soft)]/25'
                  : !em.isRead
                    ? 'border-[var(--brand)]/45'
                    : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badgeTone(em.category)}`}>
                    [{em.category}]
                  </span>
                  {em.isDemo && <DemoBadge />}
                  {!em.isRead && (
                    <span className="h-2 w-2 rounded-full bg-[var(--brand)]" aria-label="Unread" />
                  )}
                  <span className="text-xs font-bold text-[var(--text-primary)]">{em.from}</span>
                  <code className="text-[10px] text-[var(--text-muted)]">&lt;{em.fromEmail}&gt;</code>
                </div>
                <span className="text-[10px] text-[var(--text-secondary)]">
                  {formatDateTimeIST(em.receivedAt)}
                </span>
              </div>

              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">{em.subject}</h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{em.body}</p>

              {em.interviewDateIso && (
                <div className="rounded-xl bg-[var(--ok-soft)] px-3 py-2 text-xs font-bold text-[var(--ok-text)] space-y-0.5">
                  <p>Interview (IST): {formatDateTimeIST(em.interviewDateIso)}</p>
                  <p className="text-[11px] font-semibold">
                    Local Gulf Time (GST): {formatDateTimeGST(em.interviewDateIso)}
                  </p>
                </div>
              )}

              {em.scamReasons.length > 0 && (
                <ul className="rounded-xl bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger-text)] space-y-1">
                  {em.scamReasons.map((r) => (
                    <li key={r} className="flex items-start gap-1.5">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] font-semibold text-[var(--text-primary)]">
                  Action: {em.actionSummary}
                </p>
                <div className="flex flex-wrap gap-2">
                  {em.meetingLink && em.category !== 'SCAM ALERT' && (
                    <a
                      href={em.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="touch-target inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                    >
                      Open Link
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {eventStartIso && em.category !== 'SCAM ALERT' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadInterviewIcs({
                          title: em.isDemo ? `[DEMO] ${eventTitle}` : eventTitle,
                          company: em.company || em.from,
                          role: em.subject,
                          startIso: eventStartIso,
                          durationMinutes: 30,
                          location: em.meetingLink || 'Online Video Call',
                          meetingLink: em.meetingLink,
                          notes: em.actionSummary,
                        });
                      }}
                      className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      .ics (60m/15m)
                    </button>
                  )}
                  {calUrl && em.category !== 'SCAM ALERT' && (
                    <a
                      href={calUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add to Google Calendar
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Paste & Triage Modal */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Paste & Triage Job Email"
        subtitle="Automatically classifies into [INTERVIEW], [ASSESSMENT], [TALENT POOL], [REJECTED], or [SCAM ALERT]."
      >
        <form onSubmit={handleTriageSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              required
              value={form.from}
              onChange={(e) => setForm((f) => ({ ...f, from: e.target.value }))}
              placeholder="Sender Name"
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              required
              type="email"
              value={form.fromEmail}
              onChange={(e) => setForm((f) => ({ ...f, fromEmail: e.target.value }))}
              placeholder="Sender Email (e.g. hr@company.ae)"
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
          <input
            required
            value={form.subject}
            onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            placeholder="Email Subject"
            className="touch-target w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <textarea
            required
            rows={5}
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
            placeholder="Paste full email text here…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="touch-target w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white"
          >
            Classify &amp; Save to Inbox
          </button>
        </form>
      </Modal>
    </div>
  );
}
