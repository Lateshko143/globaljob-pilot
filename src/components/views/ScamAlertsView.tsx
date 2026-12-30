import { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { analyzeScamRisk, type ScamAnalysisResult } from '../../services/scamEngine';
import { COUNTRY_VERIFICATION_REGISTRY } from '../../config/portals';
import { getRiskLabel } from '../../services/i18nHints';
import { DemoBadge } from '../DemoBadge';
import type { JobListing, LangHintMode } from '../../types';

interface ScamAlertsViewProps {
  jobs: JobListing[];
  langHint: LangHintMode;
}

export function ScamAlertsView({ jobs, langHint }: ScamAlertsViewProps) {
  const highRiskJobs = jobs.filter((j) => j.scamRisk === 'High' || j.isQuarantined);
  const mediumRiskJobs = jobs.filter((j) => j.scamRisk === 'Medium' && !j.isQuarantined);

  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [text, setText] = useState('');
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(
      analyzeScamRisk({
        company,
        title: text.slice(0, 60),
        description: text,
        recruiterEmail: email || undefined,
        recruiterWhatsapp: whatsapp || undefined,
      }),
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-2xl border border-red-500/30 bg-[var(--danger-soft)] p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[var(--danger-text)]">
              Anti-Scam Shield — Quarantined Threats ({highRiskJobs.length})
            </h1>
            <p className="mt-0.5 text-xs text-[var(--danger-text)]/90">
              High-risk ads, suspicious <code>.co</code> / free Gmail impersonations,{' '}
              <code>searcheureka.com</code> blogs, advance fees, and fake WhatsApp posters (e.g.
              ADNOC Cruise, Al Enjaz Group) are locked out of your Apply Queue automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Instant Scam Checker */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
          <SearchCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          Quick Anti-Scam Checker (Paste WhatsApp Ad / Email / URL)
        </h2>
        <form onSubmit={handleCheck} className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company name (e.g. ADNOC Cruise)"
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Sender email (e.g. info@alenjazgroup.co)"
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="WhatsApp number (optional)"
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste message text, salary claim, or fee request (e.g. pay ₹12,500 medical charge, send passport scan today)…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="touch-target rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            Run Safety Verification
          </button>
        </form>

        {result && (
          <div
            role="status"
            className={`rounded-xl border p-3.5 text-xs ${
              result.risk === 'High'
                ? 'border-red-500/40 bg-[var(--danger-soft)] text-[var(--danger-text)]'
                : result.risk === 'Medium'
                  ? 'border-amber-500/40 bg-[var(--warn-soft)] text-[var(--warn-text)]'
                  : 'border-emerald-500/40 bg-[var(--ok-soft)] text-[var(--ok-text)]'
            }`}
          >
            <p className="font-extrabold">
              Result: {getRiskLabel(result.risk, langHint)} — Risk Score {result.score}/100
            </p>
            {result.reasons.length > 0 ? (
              <ul className="mt-1.5 space-y-1">
                {result.reasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1">
                No obvious scam markers found — still verify eMigrate (MEA) or MOHRE registration before sharing documents.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Quarantined High-Risk Items */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
          Quarantined High-Risk Listings &amp; Impersonations
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {highRiskJobs.map((job) => (
            <article
              key={job.id}
              className="rounded-2xl border border-red-500/35 bg-[var(--surface-card)] p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      Risk {job.scamScore}/100 · Blocked
                    </span>
                    {job.isDemo && <DemoBadge />}
                  </div>
                  <h3 className="mt-1.5 text-sm font-extrabold text-[var(--text-primary)]">
                    {job.company}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">{job.title}</p>
                </div>
                <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                  {job.dateFound}
                </span>
              </div>

              {(job.recruiterEmail || job.recruiterWhatsapp || job.contactDomain) && (
                <div className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--danger-text)]">
                  Flagged Contact: {job.recruiterEmail || job.recruiterWhatsapp || job.contactDomain}
                </div>
              )}

              <ul className="space-y-1 rounded-xl bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger-text)]">
                {job.scamReasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>

              <p className="text-[11px] font-bold text-[var(--danger-text)]">
                {job.reasonOrNextStep}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Medium-Risk Caution */}
      {mediumRiskJobs.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
            <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Medium-Risk Caution ({mediumRiskJobs.length})
          </h2>
          <div className="space-y-2">
            {mediumRiskJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-amber-500/30 bg-[var(--warn-soft)]/50 p-3 text-xs"
              >
                <p className="font-bold text-[var(--text-primary)]">
                  {job.company} — {job.title} (Risk {job.scamScore}/100)
                </p>
                <ul className="mt-1 space-y-0.5 text-[var(--warn-text)]">
                  {job.scamReasons.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Global Government Verification Portals */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Country-Specific Agency &amp; Visa Verification Registry
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Always verify recruitment agencies, sponsor licences, and work permits directly on official government portals — never trust forwarded PDFs alone.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {COUNTRY_VERIFICATION_REGISTRY.map((item) => (
            <a
              key={item.country}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="muted-surface flex flex-col justify-between rounded-xl p-3 hover:border-[var(--brand)]/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand)]">
                    {item.country}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                </div>
                <p className="mt-0.5 text-xs font-extrabold text-[var(--text-primary)]">
                  {item.agency}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{item.description}</p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
