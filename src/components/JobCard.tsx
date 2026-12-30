import {
  AlertTriangle,
  BadgeCheck,
  Bus,
  Clock,
  ExternalLink,
  Home,
  Plane,
  ShieldAlert,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import { formatAedAndInr } from '../services/currencyService';
import { getFollowUpStatus } from '../services/gmailCalendarService';
import { getRiskLabel, getStatusLabel } from '../services/i18nHints';
import { SKIP_REJECT_REASONS } from '../config/portals';
import { DemoBadge } from './DemoBadge';
import type { JobListing, JobStatus, LangHintMode } from '../types';

interface JobCardProps {
  job: JobListing;
  langHint: LangHintMode;
  onOpenApplyKit: (job: JobListing) => void;
  onUpdateStatus: (jobId: string, status: JobStatus, reason?: string) => void;
}

export function JobCard({ job, langHint, onOpenApplyKit, onUpdateStatus }: JobCardProps) {
  const { aedText, inrText } = formatAedAndInr(job.salaryAedMin, job.salaryAedMax);
  const followUp = getFollowUpStatus(job);

  const riskBadgeClass =
    job.scamRisk === 'High'
      ? 'bg-[var(--danger-soft)] text-[var(--danger-text)] border-red-500/30'
      : job.scamRisk === 'Medium'
        ? 'bg-[var(--warn-soft)] text-[var(--warn-text)] border-amber-500/30'
        : 'bg-[var(--ok-soft)] text-[var(--ok-text)] border-emerald-500/30';

  const statusPillClass =
    job.status === 'Interview' || job.status === 'Offer'
      ? 'bg-emerald-600 text-white'
      : job.status === 'Applied' || job.status === 'Talent Pool'
        ? 'bg-sky-600 text-white'
        : job.status === 'Queued'
          ? 'bg-teal-600 text-white'
          : job.status === 'Scam Quarantined'
            ? 'bg-red-600 text-white'
            : job.status === 'Skipped' || job.status === 'Rejected' || job.status === 'Not Eligible'
              ? 'bg-slate-500 text-white'
              : 'bg-[var(--surface-muted)] text-[var(--text-primary)]';

  const benefitFlags: Array<{ label: string; value: boolean | 'unknown'; icon: typeof Plane }> = [
    { label: 'Visa', value: job.benefits.visa, icon: Plane },
    { label: 'Accomm', value: job.benefits.accommodation, icon: Home },
    { label: 'Transport', value: job.benefits.transport, icon: Bus },
    { label: 'Food', value: job.benefits.food, icon: Utensils },
  ];

  return (
    <article className="card-surface flex flex-col gap-3 rounded-2xl p-4 shadow-sm transition-shadow hover:shadow-md">
      {/* Top row: Verification + Match % + Scam Risk */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${riskBadgeClass}`}
          >
            {job.scamRisk === 'High' ? (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            ) : job.scamRisk === 'Medium' ? (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {getRiskLabel(job.scamRisk, langHint)}
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass}`}>
            {getStatusLabel(job.status, langHint)}
          </span>
          {job.isDemo && <DemoBadge />}
          {job.visaTag ? (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                job.visaTag === 'Local Hiring Only'
                  ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                  : job.visaTag === 'Remote Worldwide'
                    ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
              }`}
            >
              {job.visaTag}
            </span>
          ) : job.outsideCountryEligible === true ? (
            <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
              Visa Sponsorship
            </span>
          ) : job.outsideCountryEligible === false ? (
            <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-700 dark:text-red-300">
              Local Hiring Only
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[var(--brand-soft)] px-2.5 py-1 text-right">
          <span className="text-sm font-extrabold text-[var(--brand)]">{job.matchScore}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--brand)]">
            Match
          </span>
        </div>
      </div>

      {/* Title & Company */}
      <div>
        <h3 className="text-base font-bold leading-snug text-[var(--text-primary)]">{job.title}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
            {job.companyVerification === 'Verified Official' && (
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            )}
            {job.company}
          </span>
          <span>·</span>
          <span>{job.location}</span>
          <span>·</span>
          <span>{job.source}</span>
          <span>·</span>
          <span>{job.postedAgo}</span>
        </div>
      </div>

      {/* Salary AED -> INR + Benefits flags */}
      <div className="muted-surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2">
        <div>
          <p className="text-xs font-bold text-[var(--text-primary)]">{aedText}</p>
          <p className="text-[11px] font-medium text-[var(--brand)]">{inrText}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {benefitFlags.map(({ label, value, icon: Icon }) => (
            <span
              key={label}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                value === true
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : value === false
                    ? 'bg-red-500/12 text-red-700 dark:text-red-300 line-through'
                    : 'bg-slate-500/15 text-[var(--text-secondary)]'
              }`}
              title={`${label}: ${value === true ? 'Included' : value === false ? 'Not included' : 'Confirm'}`}
            >
              <Icon className="h-3 w-3" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Follow-up alert */}
      {followUp.isDue && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-[var(--warn-soft)] px-3 py-2 text-xs font-medium text-[var(--warn-text)]">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            7-day follow-up due ({followUp.daysSinceApplied}d since applied) — send a polite check-in!
          </span>
        </div>
      )}

      {/* Scam / Skip reason callout */}
      {job.scamReasons.length > 0 && job.scamRisk !== 'Low' && (
        <ul className="space-y-1 rounded-xl border border-red-500/25 bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger-text)]">
          {job.scamReasons.slice(0, 3).map((r) => (
            <li key={r}>• {r}</li>
          ))}
        </ul>
      )}

      {job.skipOrRejectReason && (
        <p className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          Reason logged: <strong className="text-[var(--text-primary)]">{job.skipOrRejectReason}</strong>
        </p>
      )}

      {/* Match reasons */}
      {job.scamRisk !== 'High' && job.matchReasons.length > 0 && (
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {job.matchReasons.slice(0, 2).join(' · ')}
        </p>
      )}

      {/* Actions */}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        {job.scamRisk !== 'High' ? (
          <>
            <button
              type="button"
              onClick={() => onOpenApplyKit(job)}
              className="touch-target flex-1 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--brand-hover)]"
            >
              1-Tap Apply Kit
            </button>
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
            >
              Official Site
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <select
              aria-label={`Set skip or reject reason for ${job.company}`}
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                onUpdateStatus(job.id, 'Skipped', e.target.value);
                e.target.value = '';
              }}
              className="touch-target max-w-[9.5rem] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-2 text-xs text-[var(--text-secondary)]"
            >
              <option value="">Skip / Reason…</option>
              {SKIP_REJECT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-[var(--danger-soft)] px-3 py-2 text-xs font-bold text-[var(--danger-text)]">
            <span>Apply Locked — Quarantined for Safety</span>
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
        )}
      </div>
    </article>
  );
}
