import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from './Modal';
import {
  buildGmailDraftUrl,
  buildScreeningAnswers,
  buildTailoredCoverNote,
} from '../services/gmailCalendarService';
import type { JobListing, JobStatus, UserProfile, VaultDocument } from '../types';

interface ApplyKitModalProps {
  job: JobListing | null;
  profile: UserProfile;
  vaultDocs: VaultDocument[];
  onClose: () => void;
  onUpdateStatus: (jobId: string, status: JobStatus, reason?: string) => void;
  onApproveDoc: (
    docId: string,
    jobId: string,
    company: string,
    channel: 'Gmail Draft' | 'Manual Official Portal',
  ) => void;
}

export function ApplyKitModal({
  job,
  profile,
  vaultDocs,
  onClose,
  onUpdateStatus,
  onApproveDoc,
}: ApplyKitModalProps) {
  const [approvedIds, setApprovedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const screeningAnswers = useMemo(
    () => (job ? buildScreeningAnswers(job, profile) : []),
    [job, profile],
  );

  const approvedDocNames = useMemo(
    () => vaultDocs.filter((d) => approvedIds.includes(d.id)).map((d) => d.name),
    [vaultDocs, approvedIds],
  );

  const coverNote = useMemo(
    () => (job ? buildTailoredCoverNote(job, profile, approvedDocNames) : ''),
    [job, profile, approvedDocNames],
  );

  if (!job) return null;

  const toggleDocApproval = (doc: VaultDocument) => {
    setApprovedIds((prev) => {
      if (prev.includes(doc.id)) return prev.filter((x) => x !== doc.id);
      return [...prev, doc.id];
    });
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenOfficial = () => {
    approvedIds.forEach((id) => onApproveDoc(id, job.id, job.company, 'Manual Official Portal'));
    window.open(job.applyUrl, '_blank', 'noopener,noreferrer');
  };

  const handleOpenGmailDraft = () => {
    if (!job.recruiterEmail) return;
    approvedIds.forEach((id) => onApproveDoc(id, job.id, job.company, 'Gmail Draft'));
    const url = buildGmailDraftUrl({
      to: job.recruiterEmail,
      subject: `Application: ${job.title} — ${profile.fullName}`,
      body: coverNote,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmApplied = () => {
    onUpdateStatus(
      job.id,
      'Applied',
      `Applied via ${job.recruiterEmail ? 'Gmail Draft / ' : ''}Official Portal — 7-day follow-up scheduled`,
    );
    setApprovedIds([]);
    onClose();
  };

  return (
    <Modal
      open={Boolean(job)}
      onClose={() => {
        setApprovedIds([]);
        onClose();
      }}
      title="1-Tap Assisted Apply Kit"
      subtitle={`${job.company} · ${job.title} (ToS-Safe — no spam bots)`}
    >
      <div className="space-y-4">
        {/* Zero Auto-Leak Security Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-teal-500/30 bg-[var(--brand-soft)]/50 p-3 text-xs text-[var(--text-primary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
          <p>
            <strong>Zero Auto-Leak Active:</strong> Your CV, Passport & Licence stay locked in your
            Private Vault. Nothing is attached unless you explicitly click{' '}
            <strong>Approve &amp; Attach</strong> below.
          </p>
        </div>

        {/* Truthful Screening Answers */}
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Truthful Screening Answers (From Your Profile)
          </h2>
          <div className="space-y-2">
            {screeningAnswers.map((qa, idx) => (
              <div key={qa.question} className="muted-surface rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{qa.question}</p>
                  <button
                    type="button"
                    onClick={() => copyText(`qa-${idx}`, qa.answer)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiedId === `qa-${idx}` ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{qa.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Explicit Vault Document Approval */}
        <section>
          <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Approve &amp; Attach Documents (Optional)
          </h2>
          <div className="space-y-2">
            {vaultDocs.map((doc) => {
              const isApproved = approvedIds.includes(doc.id);
              const isPassport = doc.type === 'Passport';
              return (
                <div
                  key={doc.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 ${
                    isApproved
                      ? 'border-emerald-500/40 bg-[var(--ok-soft)]/50'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {doc.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {doc.type}
                      {isPassport && ' · Avoid before verified interview'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDocApproval(doc)}
                    className={`touch-target rounded-lg px-3 py-1.5 text-xs font-bold ${
                      isApproved
                        ? 'bg-emerald-600 text-white'
                        : 'border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    {isApproved ? 'Approved ✓' : 'Approve & Attach'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tailored Cover Note */}
        <section>
          <div className="mb-1.5 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Tailored Cover Note / Recruiter Message
            </h2>
            <button
              type="button"
              onClick={() => copyText('cover', coverNote)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedId === 'cover' ? 'Copied!' : 'Copy Note'}
            </button>
          </div>
          <textarea
            readOnly
            value={coverNote}
            rows={8}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]"
          />
        </section>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleOpenOfficial}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            Open Official Apply
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </button>

          {job.recruiterEmail && job.scamRisk !== 'High' && (
            <button
              type="button"
              onClick={handleOpenGmailDraft}
              className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--brand)] bg-[var(--surface-card)] px-4 py-2.5 text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              1-Tap Gmail Draft
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleConfirmApplied}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Mark as Applied &amp; Schedule 7-Day Follow-Up
        </button>
      </div>
    </Modal>
  );
}
