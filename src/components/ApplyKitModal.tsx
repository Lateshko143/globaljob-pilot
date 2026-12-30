import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from './Modal';
import {
  buildGmailDraftUrl,
  buildScreeningAnswers,
} from '../services/gmailCalendarService';
import {
  downloadCoverLetterTxt,
  generateRuleBasedCoverLetter,
  printCoverLetterPdf,
  type CoverLetterTone,
} from '../services/coverLetterService';
import type { JobListing, JobStatus, UserProfile, VaultDocument } from '../types';

interface ApplyKitModalProps {
  job: JobListing | null;
  profile: UserProfile;
  vaultDocs: VaultDocument[];
  vaultAttachAllowed: boolean;
  onEnableVaultAttach: () => void;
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
  vaultAttachAllowed,
  onEnableVaultAttach,
  onClose,
  onUpdateStatus,
  onApproveDoc,
}: ApplyKitModalProps) {
  const [approvedIds, setApprovedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tone, setTone] = useState<CoverLetterTone>('standard');
  const [editedLetter, setEditedLetter] = useState<string | null>(null);

  // Reset edited draft whenever job/tone/approved docs changes
  useEffect(() => {
    setEditedLetter(null);
  }, [job?.id, tone]);

  const screeningAnswers = useMemo(
    () => (job ? buildScreeningAnswers(job, profile) : []),
    [job, profile],
  );

  const approvedDocNames = useMemo(
    () =>
      vaultAttachAllowed
        ? vaultDocs.filter((d) => approvedIds.includes(d.id)).map((d) => d.name)
        : [],
    [vaultDocs, approvedIds, vaultAttachAllowed],
  );

  const generatedLetter = useMemo(
    () =>
      job
        ? generateRuleBasedCoverLetter(job, profile, {
            tone,
            approvedDocNames,
          })
        : { sector: 'General' as const, subject: '', body: '' },
    [job, profile, tone, approvedDocNames],
  );

  const activeCoverLetter = editedLetter ?? generatedLetter.body;

  if (!job) return null;

  const toggleDocApproval = (doc: VaultDocument) => {
    if (!vaultAttachAllowed) return;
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
    if (vaultAttachAllowed) {
      approvedIds.forEach((id) => onApproveDoc(id, job.id, job.company, 'Manual Official Portal'));
    }
    window.open(job.applyUrl, '_blank', 'noopener,noreferrer');
  };

  const handleOpenGmailDraft = () => {
    if (!job.recruiterEmail) return;
    if (vaultAttachAllowed) {
      approvedIds.forEach((id) => onApproveDoc(id, job.id, job.company, 'Gmail Draft'));
    }
    const url = buildGmailDraftUrl({
      to: job.recruiterEmail,
      subject: generatedLetter.subject,
      body: activeCoverLetter,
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
    setEditedLetter(null);
    onClose();
  };

  const safeFileBase = `${profile.fullName}_${job.company}_Cover_Letter`;

  return (
    <Modal
      open={Boolean(job)}
      onClose={() => {
        setApprovedIds([]);
        setEditedLetter(null);
        onClose();
      }}
      title="1-Tap Assisted Apply Kit & Cover Letter"
      subtitle={`${job.company} · ${job.title} (ToS-Safe · Zero AI / Zero API Key)`}
    >
      <div className="space-y-4">
        {/* Zero Auto-Leak Security Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-teal-500/30 bg-[var(--brand-soft)]/50 p-3 text-xs text-[var(--text-primary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
          <p>
            <strong>Zero Auto-Leak Active:</strong> Your CV, Passport &amp; Licence stay locked in
            your Private Vault. Nothing is attached unless both the Vault permission is ON and you
            explicitly click <strong>Approve &amp; Attach</strong> below.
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

        {/* Explicit Vault Document Approval (Gated by Default-OFF Permission!) */}
        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Approve &amp; Attach Documents (Optional)
            </h2>
            {!vaultAttachAllowed && (
              <button
                type="button"
                onClick={onEnableVaultAttach}
                className="rounded-lg bg-[var(--brand)] px-2.5 py-1 text-[10px] font-bold text-white"
              >
                Enable Vault Attach Permission
              </button>
            )}
          </div>

          {!vaultAttachAllowed && (
            <p className="mb-2 rounded-xl border border-amber-500/35 bg-[var(--warn-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--warn-text)]">
              Private Vault Attachment permission is currently <strong>OFF (Default)</strong>. Enable it above or in Profile → Permissions Center if you want to approve documents for this employer.
            </p>
          )}

          <div className="space-y-2">
            {vaultDocs.map((doc) => {
              const isApproved = vaultAttachAllowed && approvedIds.includes(doc.id);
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
                    disabled={!vaultAttachAllowed}
                    onClick={() => toggleDocApproval(doc)}
                    className={`touch-target rounded-lg px-3 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45 ${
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

        {/* Automatic Rule-Based Cover Letter Generator (Copy, Edit, Download .txt / PDF) */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                <FileText className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                Auto Cover Letter ({generatedLetter.sector} Template)
              </h2>
              <p className="text-[10px] text-[var(--text-muted)]">
                Rule-based &amp; editable — auto-fills Name, Experience, {profile.educationDisplay} &amp; Notice Period.
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-0.5 text-[10px] font-bold">
              {([
                { id: 'standard', label: 'Standard' },
                { id: 'short', label: 'Short Note' },
                { id: 'simple', label: 'Simple' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTone(opt.id)}
                  className={`rounded-md px-2 py-1 ${
                    tone === opt.id
                      ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            aria-label="Editable cover letter"
            value={activeCoverLetter}
            onChange={(e) => setEditedLetter(e.target.value)}
            rows={10}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText('cover', activeCoverLetter)}
              className="touch-target inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-[11px] font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedId === 'cover' ? 'Copied!' : 'Copy'}
            </button>
            {editedLetter !== null && (
              <button
                type="button"
                onClick={() => setEditedLetter(null)}
                className="touch-target inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Template
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadCoverLetterTxt(`${safeFileBase}.txt`, activeCoverLetter)}
              className="touch-target inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download .txt
            </button>
            <button
              type="button"
              onClick={() =>
                printCoverLetterPdf(generatedLetter.subject, activeCoverLetter, profile.fullName)
              }
              className="touch-target inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Printable PDF
            </button>
          </div>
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
