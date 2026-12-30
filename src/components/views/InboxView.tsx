import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  ExternalLink,
  Mail,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { Modal } from '../Modal';
import { buildGoogleCalendarUrl, formatDateTimeIST } from '../../services/gmailCalendarService';
import { triageEmailLocally } from '../../services/geminiService';
import type { EmailCategory, EmailMessage, UserProfile } from '../../types';

interface InboxViewProps {
  user: UserProfile;
  emails: EmailMessage[];
  onConnectGmail: () => Promise<void>;
  onAddEmail: (email: EmailMessage) => void;
  onMarkRead: (emailId: string) => void;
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
  onConnectGmail,
  onAddEmail,
  onMarkRead,
}: InboxViewProps) {
  const [filterCat, setFilterCat] = useState<'All' | EmailCategory>('All');
  const [composeOpen, setComposeOpen] = useState(false);
  const [form, setForm] = useState({ from: '', fromEmail: '', subject: '', body: '' });

  const visible = useMemo(
    () => (filterCat === 'All' ? emails : emails.filter((e) => e.category === filterCat)),
    [emails, filterCat],
  );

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
    });
    setForm({ from: '', fromEmail: '', subject: '', body: '' });
    setComposeOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Gmail OAuth Connection Bar */}
      <section className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[var(--text-primary)]">
              Gmail Triage &amp; IST Interview Calendar
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {user.gmailConnected
                ? `Connected: ${user.gmailEmail || user.email} (scopes: gmail.readonly, gmail.compose)`
                : 'Connect your Google account so every user triages their own inbox securely.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!user.gmailConnected && (
            <button
              type="button"
              onClick={onConnectGmail}
              className="touch-target rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              Connect Gmail OAuth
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
        {visible.map((em) => {
          const calUrl = em.interviewDateIso
            ? buildGoogleCalendarUrl({
                title: `Interview: ${em.company || em.from}`,
                startIso: em.interviewDateIso,
                durationMinutes: 30,
                details: `${em.subject}\n${em.meetingLink ? `Meeting Link: ${em.meetingLink}\n` : ''}${em.actionSummary}`,
                location: em.meetingLink || 'Online Video Call',
              })
            : em.deadlineIso
              ? buildGoogleCalendarUrl({
                  title: `Deadline: ${em.subject}`,
                  startIso: em.deadlineIso,
                  durationMinutes: 30,
                  details: `${em.actionSummary}\n${em.meetingLink || ''}`,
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
                <p className="rounded-xl bg-[var(--ok-soft)] px-3 py-2 text-xs font-bold text-[var(--ok-text)]">
                  Interview Time (IST): {formatDateTimeIST(em.interviewDateIso)}
                </p>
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
                      className="touch-target inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                    >
                      Open Link
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {calUrl && em.category !== 'SCAM ALERT' && (
                    <a
                      href={calUrl}
                      target="_blank"
                      rel="noopener noreferrer"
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
