import { useMemo, useState } from 'react';
import { Clock, Download, ExternalLink } from 'lucide-react';
import { formatAedAndInr, formatBenefitsSummary } from '../../services/currencyService';
import { getFollowUpStatus } from '../../services/gmailCalendarService';
import { getRiskLabel, getStatusLabel } from '../../services/i18nHints';
import { DemoBadge } from '../DemoBadge';
import type { JobListing, JobStatus, LangHintMode } from '../../types';

interface TrackerViewProps {
  jobs: JobListing[];
  langHint: LangHintMode;
  onUpdateJobStatus: (jobId: string, status: JobStatus, reason?: string) => void;
  onOpenApplyKit: (job: JobListing) => void;
}

const ALL_STATUSES: JobStatus[] = [
  'New',
  'Queued',
  'Applied',
  'Talent Pool',
  'Assessment',
  'Interview',
  'Offer',
  'Skipped',
  'Rejected',
  'Not Eligible',
  'Scam Quarantined',
];

export function TrackerView({
  jobs,
  langHint,
  onUpdateJobStatus,
  onOpenApplyKit,
}: TrackerViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | JobStatus>('All');

  const filtered = useMemo(
    () => (statusFilter === 'All' ? jobs : jobs.filter((j) => j.status === statusFilter)),
    [jobs, statusFilter],
  );

  const exportCsv = () => {
    const header = [
      'Date',
      'Source',
      'Company',
      'Verification',
      'Job Title',
      'Location',
      'Salary AED',
      'Salary INR',
      'Benefits',
      'Outside Country Eligible',
      'Scam Risk',
      'Match %',
      'Status',
      'Reason / Next Step',
      'Link',
    ];
    const rows = filtered.map((j) => {
      const sal = formatAedAndInr(j.salaryAedMin, j.salaryAedMax);
      const ben = formatBenefitsSummary(j.benefits).label;
      return [
        j.dateFound,
        j.source,
        j.company,
        j.companyVerification,
        j.title,
        j.location,
        sal.aedText,
        sal.inrText,
        ben,
        j.outsideCountryEligible === true ? 'Yes' : j.outsideCountryEligible === false ? 'No' : 'Unknown',
        j.scamRisk,
        `${j.matchScore}%`,
        j.status,
        j.skipOrRejectReason || j.reasonOrNextStep,
        j.applyUrl,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `globaljob-pilot-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-extrabold text-[var(--text-primary)]">
            A-to-Z Master Application Tracker
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {filtered.length} rows · Horizontal swipe enabled on mobile · Sample rows labeled DEMO.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {(['All', ...ALL_STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${
              statusFilter === st
                ? 'bg-[var(--brand)] text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
            }`}
          >
            {st === 'All' ? `All (${jobs.length})` : getStatusLabel(st, langHint)}
          </button>
        ))}
      </div>

      {/* Keyboard-scrollable Master Tracker Table */}
      <div
        role="region"
        aria-label="Master job application tracker table"
        tabIndex={0}
        className="card-surface table-scroll-region rounded-2xl shadow-sm"
      >
        <table className="w-full min-w-[76rem] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[11px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
              <th className="px-3 py-3">Date</th>
              <th className="px-3 py-3">Source</th>
              <th className="px-3 py-3">Company &amp; Verification</th>
              <th className="px-3 py-3">Job Title</th>
              <th className="px-3 py-3">Location</th>
              <th className="px-3 py-3">Salary &amp; Benefits</th>
              <th className="px-3 py-3">Outside Country?</th>
              <th className="px-3 py-3">Scam Risk</th>
              <th className="px-3 py-3">Match %</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Reason / Next Step / Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((job) => {
              const { aedText, inrText } = formatAedAndInr(job.salaryAedMin, job.salaryAedMax);
              const benefits = formatBenefitsSummary(job.benefits);
              const followUp = getFollowUpStatus(job);
              return (
                <tr key={job.id} className="hover:bg-[var(--surface-muted)]/45">
                  <td className="whitespace-nowrap px-3 py-3 font-medium text-[var(--text-secondary)]">
                    {job.dateFound}
                  </td>
                  <td className="px-3 py-3 font-medium text-[var(--text-primary)]">{job.source}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1.5 font-bold text-[var(--text-primary)]">
                      <span>{job.company}</span>
                      {job.isDemo && <DemoBadge />}
                    </div>
                    <div
                      className={`text-[10px] font-semibold ${
                        job.companyVerification === 'Suspicious'
                          ? 'text-red-600 dark:text-red-400'
                          : job.companyVerification === 'Verified Official'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {job.companyVerification}
                    </div>
                  </td>
                  <td className="max-w-[14rem] px-3 py-3 font-semibold text-[var(--text-primary)]">
                    {job.title}
                  </td>
                  <td className="px-3 py-3 text-[var(--text-secondary)]">{job.location}</td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-[var(--text-primary)]">{aedText}</div>
                    <div className="text-[10px] font-semibold text-[var(--brand)]">{inrText}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">{benefits.label}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        job.outsideCountryEligible === true
                          ? 'bg-[var(--ok-soft)] text-[var(--ok-text)]'
                          : job.outsideCountryEligible === false
                            ? 'bg-[var(--danger-soft)] text-[var(--danger-text)]'
                            : 'bg-[var(--surface-muted)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {job.outsideCountryEligible === true
                        ? 'Yes'
                        : job.outsideCountryEligible === false
                          ? 'No'
                          : 'Confirm'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        job.scamRisk === 'High'
                          ? 'bg-[var(--danger-soft)] text-[var(--danger-text)]'
                          : job.scamRisk === 'Medium'
                            ? 'bg-[var(--warn-soft)] text-[var(--warn-text)]'
                            : 'bg-[var(--ok-soft)] text-[var(--ok-text)]'
                      }`}
                    >
                      {getRiskLabel(job.scamRisk, langHint)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-extrabold text-[var(--brand)]">
                    {job.matchScore}%
                  </td>
                  <td className="px-3 py-3">
                    <select
                      aria-label={`Status for ${job.company}`}
                      value={job.status}
                      onChange={(e) => onUpdateJobStatus(job.id, e.target.value as JobStatus)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {getStatusLabel(st, langHint)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="max-w-[16rem] px-3 py-3">
                    <p className="text-[11px] text-[var(--text-primary)]">
                      {job.skipOrRejectReason || job.reasonOrNextStep}
                    </p>
                    {followUp.isDue && (
                      <p className="mt-1 inline-flex items-center gap-1 rounded bg-[var(--warn-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--warn-text)]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        7d follow-up due
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-2">
                      {job.scamRisk !== 'High' && (
                        <button
                          type="button"
                          onClick={() => onOpenApplyKit(job)}
                          className="text-[11px] font-bold text-[var(--brand)] hover:underline"
                        >
                          Apply Kit
                        </button>
                      )}
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Link <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
