import {
  ArrowRight,
  Clock,
  Crown,
  ExternalLink,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getPortalsForCountry } from '../../config/portals';
import { getPlanDisplayName, getTrialDaysRemaining, LAUNCH_OFFER_BADGE } from '../../config/billing';
import { JobCard } from '../JobCard';
import { GlobalSalaryConverter } from '../GlobalSalaryConverter';
import { getDefaultCurrencyForCountry } from '../../services/currencyService';
import { formatRelativeDate } from '../../services/gmailCalendarService';
import type {
  JobListing,
  JobStatus,
  LangHintMode,
  NewsUpdateItem,
  TabId,
  UserProfile,
} from '../../types';

interface DashboardViewProps {
  user: UserProfile;
  jobs: JobListing[];
  updatesFeed: NewsUpdateItem[];
  followUpDueCount: number;
  quarantinedCount: number;
  unreadInboxCount: number;
  langHint: LangHintMode;
  onTabChange: (tab: TabId) => void;
  onOpenApplyKit: (job: JobListing) => void;
  onUpdateJobStatus: (jobId: string, status: JobStatus, reason?: string) => void;
  onOpenBilling: () => void;
  onOpenAccount: () => void;
}

export function DashboardView({
  user,
  jobs,
  updatesFeed,
  followUpDueCount,
  quarantinedCount,
  unreadInboxCount,
  langHint,
  onTabChange,
  onOpenApplyKit,
  onUpdateJobStatus,
  onOpenBilling,
  onOpenAccount,
}: DashboardViewProps) {
  const trialDays = getTrialDaysRemaining(user.trialEndsAt);
  const safeJobs = jobs.filter((j) => j.scamRisk !== 'High');
  const activePipeline = safeJobs.filter(
    (j) => j.status === 'Applied' || j.status === 'Talent Pool' || j.status === 'Interview' || j.status === 'Assessment',
  );
  const topMatches = [...safeJobs]
    .filter((j) => j.status !== 'Skipped' && j.status !== 'Not Eligible' && j.status !== 'Rejected')
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);

  const regionPortals = getPortalsForCountry(user.targetCountry, false);
  const featuredPortals = regionPortals.slice(0, 6);
  const homeCurrency = getDefaultCurrencyForCountry(user.sourceCountry);
  const targetCurrency = getDefaultCurrencyForCountry(user.targetCountry);

  return (
    <div className="space-y-5">
      {/* Plan / Trial / Lifetime Pro Banner */}
      {user.plan === 'lifetime_pro' ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-teal-700 via-teal-800 to-sky-900 p-4 text-white shadow-md">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              {getPlanDisplayName(user.plan)} · Unlimited Free
            </p>
            <h1 className="mt-1.5 text-lg font-extrabold leading-snug">
              Welcome back, {user.fullName.split(' ')[0]}
            </h1>
            <p className="mt-0.5 text-xs text-teal-100">
              {user.sourceCity} → {user.targetCity}, {user.targetCountry} · {user.educationDisplay} · Notice: {user.noticePeriod}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenBilling}
              className="touch-target rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white backdrop-blur hover:bg-white/25"
            >
              View UPI Plans
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              className="touch-target rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              Switch Demo User
            </button>
          </div>
        </section>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-teal-500/15 p-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--warn-text)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {user.plan === 'trial'
                ? `14-Day Free Trial — ${trialDays} Days Remaining`
                : `${getPlanDisplayName(user.plan)} Active`}
              {' · '}
              {LAUNCH_OFFER_BADGE}
            </p>
            <h1 className="mt-1 text-base font-extrabold text-[var(--text-primary)]">
              {user.fullName} · {user.sourceCity.split(',')[0]} → {user.targetCity}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Lock in Pro at ₹299/mo (was ₹399) via Paytm UPI before your trial ends.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBilling}
            className="touch-target rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            Upgrade Now (25% OFF)
          </button>
        </section>
      )}

      {/* KPI Cards */}
      <section aria-label="Overview metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onTabChange('jobs')}
          className="card-surface flex flex-col gap-1 rounded-2xl p-3.5 text-left hover:border-[var(--brand)]/50"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Verified Openings
          </span>
          <span className="text-2xl font-extrabold text-[var(--text-primary)]">{safeJobs.length}</span>
          <span className="text-[10px] text-[var(--text-muted)]">Deduplicated across portals</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('tracker')}
          className="card-surface flex flex-col gap-1 rounded-2xl p-3.5 text-left hover:border-[var(--brand)]/50"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <TrendingUp className="h-4 w-4 text-sky-500" aria-hidden="true" />
            Active Pipeline
          </span>
          <span className="text-2xl font-extrabold text-[var(--text-primary)]">
            {activePipeline.length}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">
            {followUpDueCount > 0 ? `${followUpDueCount} follow-up due (7d)` : 'All on track'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('scam')}
          className="card-surface flex flex-col gap-1 rounded-2xl p-3.5 text-left hover:border-red-500/50"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <ShieldAlert className="h-4 w-4 text-red-500" aria-hidden="true" />
            Scams Quarantined
          </span>
          <span className="text-2xl font-extrabold text-red-600 dark:text-red-400">
            {quarantinedCount}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">Blocked from Apply Queue</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('inbox')}
          className="card-surface flex flex-col gap-1 rounded-2xl p-3.5 text-left hover:border-[var(--brand)]/50"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <Mail className="h-4 w-4 text-teal-500" aria-hidden="true" />
            Inbox Alerts
          </span>
          <span className="text-2xl font-extrabold text-[var(--text-primary)]">
            {unreadInboxCount}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">Interview / AssessFirst</span>
        </button>
      </section>

      {/* Follow-up Alert Callout */}
      {followUpDueCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-[var(--warn-soft)] px-4 py-3 text-xs font-semibold text-[var(--warn-text)]">
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            {followUpDueCount} applied / talent-pool role(s) reached the 7-day follow-up alert.
          </span>
          <button
            type="button"
            onClick={() => onTabChange('tracker')}
            className="inline-flex items-center gap-1 underline"
          >
            Open Tracker <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-column grid: Top Matches + Live Updates & News Feed */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_1fr]">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              Top Verified Matches (Ready for 1-Tap Apply)
            </h2>
            <button
              type="button"
              onClick={() => onTabChange('jobs')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)]"
            >
              See All <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="space-y-3">
            {topMatches.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                langHint={langHint}
                onOpenApplyKit={onOpenApplyKit}
                onUpdateStatus={onUpdateJobStatus}
              />
            ))}
          </div>
        </section>

        <div className="space-y-5">
          {/* Interactive 13-Currency Global Salary Converter */}
          <GlobalSalaryConverter defaultFrom={targetCurrency} defaultTo={homeCurrency} />

          {/* Live Updates & News Feed */}
          <section className="card-surface rounded-2xl p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              Live Updates &amp; News Feed
            </h2>
            <ul className="space-y-2.5">
              {updatesFeed.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="muted-surface rounded-xl p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.tag === 'Scam Alert'
                          ? 'bg-red-600 text-white'
                          : item.tag === 'Status'
                            ? 'bg-sky-600 text-white'
                            : item.tag === 'Opening'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-600 text-white'
                      }`}
                    >
                      {item.tag}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {formatRelativeDate(item.timestamp)}
                    </span>
                  </div>
                  <p className="font-bold text-[var(--text-primary)]">{item.title}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">{item.summary}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Source: {item.source}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* Quick Verified Portals */}
          <section className="card-surface rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                Portals for {user.targetCountry}
              </h2>
              <button
                type="button"
                onClick={() => onTabChange('jobs')}
                className="text-xs font-bold text-[var(--brand)]"
              >
                All Global Portals →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {featuredPortals.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="muted-surface flex items-center justify-between gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--brand)]/50"
                >
                  <span className="truncate">{p.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
