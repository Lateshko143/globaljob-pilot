import { useState } from 'react';
import {
  FileLock2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatFileSize } from '../../services/currencyService';
import { formatDateTimeIST } from '../../services/gmailCalendarService';
import { parseCvWithAI, isGeminiConfigured } from '../../services/geminiService';
import { uploadVaultFile } from '../../services/storageService';
import type { ParsedCvResult, UserProfile, VaultDocType, VaultDocument } from '../../types';

interface VaultViewProps {
  user: UserProfile;
  vaultDocs: VaultDocument[];
  onAddDoc: (doc: VaultDocument) => void;
  onDeleteDoc: (docId: string) => void;
  onApplyParsedCv: (patch: Partial<UserProfile>) => Promise<void>;
}

const DOC_TYPES: VaultDocType[] = ['CV', 'Passport', 'Driving Licence', 'Certificate', 'Other'];

export function VaultView({
  user,
  vaultDocs,
  onAddDoc,
  onDeleteDoc,
  onApplyParsedCv,
}: VaultViewProps) {
  const [docType, setDocType] = useState<VaultDocType>('CV');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [parsedResult, setParsedResult] = useState<ParsedCvResult | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMsg('');
    try {
      const uploaded = await uploadVaultFile(user.uid, file);
      const newDoc: VaultDocument = {
        id: `doc-${Date.now()}`,
        name: file.name,
        type: docType,
        sizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        uploadedAt: new Date().toISOString(),
        storagePath: uploaded.storagePath,
        localPreviewUrl: uploaded.localPreviewUrl,
        notes: notes.trim() || undefined,
        explicitApprovals: [],
      };
      onAddDoc(newDoc);
      setNotes('');

      if (docType === 'CV') {
        const rawText = await file.text().catch(() => '');
        const parsed = await parseCvWithAI(file.name, rawText, user);
        setParsedResult(parsed);
        setStatusMsg(
          `Uploaded securely & parsed via ${parsed.aiEngineUsed === 'gemini' ? 'Gemini AI' : 'local ATS parser'}! Review JSON below before saving.`,
        );
      } else {
        setStatusMsg(`Uploaded "${file.name}" into your locked Private Vault (Zero Auto-Leak).`);
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveParsedToProfile = async () => {
    if (!parsedResult) return;
    await onApplyParsedCv({
      fullName: parsedResult.fullName,
      email: parsedResult.email,
      phone: parsedResult.phone,
      educationDisplay: parsedResult.educationDisplay,
      skills: parsedResult.skills,
      licenses: parsedResult.licenses,
      languages: parsedResult.languages,
      noticePeriod: parsedResult.noticePeriod,
    });
    setStatusMsg('Structured ATS JSON profile updated cleanly!');
  };

  return (
    <div className="space-y-5">
      {/* Zero Auto-Leak Security Banner */}
      <section className="rounded-2xl border border-teal-500/35 bg-[var(--brand-soft)]/50 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-white">
            <FileLock2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[var(--text-primary)]">
              Private Documents Vault — Zero Auto-Leak
            </h1>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Isolated strictly under <code>users/{user.uid}/vault/</code>. Your CV, Passport,
              Driving Licence &amp; Certificates are <strong>NEVER</strong> sent automatically — only
              when you explicitly click <strong>"Approve &amp; Attach"</strong> for a verified
              employer.
            </p>
          </div>
        </div>
      </section>

      {/* Upload & ATS CV Parser */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
          <Upload className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          Upload Document (PDF / DOCX / JPG / PNG)
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Document Category
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as VaultDocType)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              {DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Optional Security Note
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Share only after interview"
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--brand)]/40 bg-[var(--surface-muted)]/60 p-6 text-center hover:border-[var(--brand)]">
          <Sparkles className="h-6 w-6 text-[var(--brand)]" aria-hidden="true" />
          <span className="text-xs font-bold text-[var(--text-primary)]">
            {uploading ? 'Encrypting & Uploading…' : `Tap to upload ${docType} (${docType === 'CV' ? 'auto-runs ATS Parser' : 'locked storage'})`}
          </span>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Max 10 MB · {isGeminiConfigured ? 'Gemini CV Parser Live' : 'Demo ATS Parser Ready'}
          </span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        {statusMsg && (
          <p className="rounded-xl bg-[var(--ok-soft)] px-3 py-2 text-xs font-semibold text-[var(--ok-text)]">
            {statusMsg}
          </p>
        )}

        {parsedResult && (
          <div className="muted-surface space-y-2 rounded-xl p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[var(--text-primary)]">
                Parsed Structured ATS JSON Preview
              </p>
              <button
                type="button"
                onClick={handleSaveParsedToProfile}
                className="rounded-lg bg-[var(--brand)] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                Apply to Profile
              </button>
            </div>
            <pre className="max-h-52 overflow-auto rounded-lg bg-slate-950 p-3 text-[10px] text-emerald-300">
              {JSON.stringify(parsedResult, null, 2)}
            </pre>
          </div>
        )}
      </section>

      {/* Vault Documents Grid + Approval Audit Log */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
          Stored Private Documents ({vaultDocs.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {vaultDocs.map((doc) => (
            <article key={doc.id} className="card-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-extrabold text-[var(--text-primary)]">
                      {doc.name}
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {doc.type} · {formatFileSize(doc.sizeBytes)} ·{' '}
                      {formatDateTimeIST(doc.uploadedAt).split(',')[0]}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteDoc(doc.id)}
                  aria-label={`Delete ${doc.name}`}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {doc.notes && (
                <p className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {doc.notes}
                </p>
              )}

              <div className="border-t border-[var(--border-subtle)] pt-2">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  <ShieldCheck className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                  Explicit User Approvals ({doc.explicitApprovals.length})
                </p>
                {doc.explicitApprovals.length === 0 ? (
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Never shared — 100% locked inside your vault.
                  </p>
                ) : (
                  <ul className="mt-1 space-y-1 text-[11px] text-[var(--text-secondary)]">
                    {doc.explicitApprovals.slice(0, 3).map((a, idx) => (
                      <li key={`${a.jobId}-${idx}`}>
                        • <strong>{a.company}</strong> ({a.channel}) ·{' '}
                        {formatDateTimeIST(a.approvedAt).split(',')[0]}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
