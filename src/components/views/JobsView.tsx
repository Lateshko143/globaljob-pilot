import { useMemo, useState } from 'react';
import {
  ExternalLink,
  Filter,
  Globe,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { getPortalsForCountry, PORTAL_REGIONS } from '../../config/portals';
import { JobCard } from '../JobCard';
import { Modal } from '../Modal';
import { analyzeJobWithAI, buildDedupKey, isGeminiConfigured } from '../../services/geminiService';
import type { JobListing, JobStatus, LangHintMode, PortalRegion, UserProfile, VisaTag } from '../../types';

interface JobsViewProps {
  user: UserProfile;
  jobs: JobListing[];
  langHint: LangHintMode;
  onAddJob: (job: JobListing) => { added: boolean; duplicate?: boolean };
  onOpenApplyKit: (job: JobListing) => void;
  onUpdateJobStatus: (jobId: string, status: JobStatus, reason?: string) => void;
}

const VISA_TAGS: Array<'All' | VisaTag> = [
  'All',
  'Visa Sponsorship',
  'Relocation Support',
  'Remote Worldwide',
  'Local Hiring Only',
];

export function JobsView({
  user,
  jobs,
  langHint,
  onAddJob,
  onOpenApplyKit,
  onUpdateJobStatus,
}: JobsViewProps) {
  const [query, setQuery] = useState('');
  const [showAllWorldwide, setShowAllWorldwide] = useState(false);
  const [regionFilter, setRegionFilter] = useState<'Auto' | PortalRegion>('Auto');
  const [visaFilter, setVisaFilter] = useState<'All' | VisaTag>('All');
  const [outsideOnlyFilter, setOutsideOnlyFilter] = useState(user.applyingFromOutside);
  const [hideExcluded, setHideExcluded] = useState(true);
  const [showQuarantinedInline, setShowQuarantinedInline] = useState(false);

  const [scanOpen, setScanOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanFeedback, setScanFeedback] = useState('');
  const [scanForm, setScanForm] = useState({
    company: '',
    title: '',
    location: `${user.targetCity}, ${user.targetCountry}`,
    salaryAedMin: '1500',
    salaryAedMax: '1900',
    recruiterEmail: '',
    recruiterWhatsapp: '',
    applyUrl: '',
    description: '',
  });

  const visiblePortals = useMemo(() => {
    if (regionFilter !== 'Auto') {
      return getPortalsForCountry(user.targetCountry, true).filter(
        (p) => p.region === regionFilter,
      );
    }
    return getPortalsForCountry(user.targetCountry, showAllWorldwide);
  }, [user.targetCountry, showAllWorldwide, regionFilter]);

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (!showQuarantinedInline && j.scamRisk === 'High') return false;
        if (outsideOnlyFilter && j.outsideCountryEligible === false) return false;
        if (hideExcluded && (j.status === 'Skipped' || j.status === 'Not Eligible')) return false;
        if (visaFilter !== 'All') {
          const inferredTag: VisaTag =
            j.visaTag ||
            (j.outsideCountryEligible === true
              ? 'Visa Sponsorship'
              : j.outsideCountryEligible === false
                ? 'Local Hiring Only'
                : 'Relocation Support');
          if (inferredTag !== visaFilter) return false;
        }
        if (q) {
          const hay = `${j.company} ${j.title} ${j.sector} ${j.source} ${j.location}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [jobs, query, outsideOnlyFilter, hideExcluded, showQuarantinedInline, visaFilter]);

  const handleAnalyzeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanForm.company.trim() || !scanForm.title.trim()) return;
    setScanning(true);
    setScanFeedback('');
    try {
      const minSal = Number(scanForm.salaryAedMin) || undefined;
      const maxSal = Number(scanForm.salaryAedMax) || undefined;
      const analysis = await analyzeJobWithAI(
        {
          company: scanForm.company.trim(),
          title: scanForm.title.trim(),
          description: scanForm.description.trim(),
          recruiterEmail: scanForm.recruiterEmail.trim() || undefined,
          recruiterWhatsapp: scanForm.recruiterWhatsapp.trim() || undefined,
          applyUrl: scanForm.applyUrl.trim() || undefined,
          salaryAedMax: maxSal,
        },
        user,
      );
      const newJob: JobListing = {
        id: `job-${Date.now()}`,
        dateFound: new Date().toISOString().slice(0, 10),
        source: `AI Scanner (${analysis.aiEngineUsed === 'gemini' ? 'Gemini' : 'Safety Engine'})`,
        portalId: 'manual',
        company: scanForm.company.trim(),
        companyVerification:
          analysis.scamRisk === 'High'
            ? 'Suspicious'
            : analysis.scamRisk === 'Medium'
              ? 'Unverified'
              : 'Verified Official',
        title: scanForm.title.trim(),
        sector: 'Custom / Scanned',
        location: scanForm.location.trim() || `${user.targetCity}, ${user.targetCountry}`,
        salaryAedMin: minSal,
        salaryAedMax: maxSal,
        benefits: { visa: 'unknown', accommodation: 'unknown', transport: 'unknown', food: 'unknown' },
        visaTag:
          analysis.outsideCountryEligible === true
            ? 'Visa Sponsorship'
            : analysis.outsideCountryEligible === false
              ? 'Local Hiring Only'
              : 'Relocation Support',
        outsideCountryEligible: analysis.outsideCountryEligible,
        scamRisk: analysis.scamRisk,
        scamScore: analysis.scamScore,
        scamReasons: analysis.scamReasons,
        matchScore: analysis.matchScore,
        matchReasons: analysis.matchReasons,
        status: analysis.suggestedStatus,
        reasonOrNextStep: analysis.reasonOrNextStep,
        applyUrl: scanForm.applyUrl.trim() || 'https://www.indeed.com/',
        recruiterEmail: scanForm.recruiterEmail.trim() || undefined,
        recruiterWhatsapp: scanForm.recruiterWhatsapp.trim() || undefined,
        description: scanForm.description.trim(),
        postedAgo: 'Just now',
        dedupKey: buildDedupKey(scanForm.company, scanForm.title),
        isQuarantined: analysis.scamRisk === 'High',
      };
      const result = onAddJob(newJob);
      if (result.duplicate) {
        setScanFeedback('Duplicate listing detected — skipped automatically.');
      } else {
        setScanFeedback(
          analysis.scamRisk === 'High'
            ? `Quarantined to Scam Alerts (Risk ${analysis.scamScore}/100)!`
            : `Added! Match ${analysis.matchScore}% · Risk ${analysis.scamRisk}.`,
        );
        setScanForm({
          company: '',
          title: '',
          location: `${user.targetCity}, ${user.targetCountry}`,
          salaryAedMin: '1500',
          salaryAedMax: '1900',
          recruiterEmail: '',
          recruiterWhatsapp: '',
          applyUrl: '',
          description: '',
        });
      }
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Region-Aware Global Portals Launcher */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-1.5 text-base font-extrabold text-[var(--text-primary)]">
              <Globe className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              Global Job Portals ({visiblePortals.length} Shown)
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Showing {showAllWorldwide ? 'All Countries / Worldwide' : `Worldwide + ${user.targetCountry}`} · Indeed auto-detects country domain.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--brand)]/40 bg-[var(--brand-soft)]/50 px-3 py-1.5 text-[11px] font-bold text-[var(--brand)]">
            <input
              type="checkbox"
              checked={showAllWorldwide}
              onChange={(e) => {
                setShowAllWorldwide(e.target.checked);
                setRegionFilter('Auto');
              }}
              className="accent-teal-600"
            />
            All Countries / Worldwide
          </label>
        </div>

        {/* Region Filter Pills */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setRegionFilter('Auto')}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
              regionFilter === 'Auto'
                ? 'bg-[var(--brand)] text-white'
                : 'bg-[var(--surface-muted)] text-[var(--text-secondary)]'
            }`}
          >
            For {user.targetCountry}
          </button>
          {PORTAL_REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                regionFilter === region
                  ? 'bg-[var(--brand)] text-white'
                  : 'bg-[var(--surface-muted)] text-[var(--text-secondary)]'
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePortals.map((p) => {
            const targetHref = p.buildSearchUrl
              ? p.buildSearchUrl(
                  user.priorityRoles.p1[0] || 'housekeeping',
                  `${user.targetCity}, ${user.targetCountry}`,
                  user.targetCountry,
                )
              : p.url;
            return (
              <a
                key={p.id}
                href={targetHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group muted-surface flex flex-col justify-between rounded-xl p-3 hover:border-[var(--brand)]/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[var(--text-primary)] group-hover:text-[var(--brand)]">
                      {p.name}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{p.description}</p>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand)]">
                    {p.badge}
                  </span>
                  <span className="text-[10px] font-medium text-[var(--text-muted)]">
                    {p.region}
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Search, Filters & AI Add Job Button */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[14rem]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role, company, sector, portal…"
              className="touch-target w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            AI Scan &amp; Add Job
          </button>
        </div>

        {/* Universal Visa & Relocation Tag Filter */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
          <span className="shrink-0 font-semibold text-[var(--text-secondary)]">Visa / Work Mode:</span>
          {VISA_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setVisaFilter(tag)}
              className={`shrink-0 rounded-full px-3 py-1 font-bold ${
                visaFilter === tag
                  ? 'bg-[var(--text-primary)] text-[var(--surface-card)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Strict Filters:
          </span>
          <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 font-medium">
            <input
              type="checkbox"
              checked={outsideOnlyFilter}
              onChange={(e) => setOutsideOnlyFilter(e.target.checked)}
              className="accent-teal-600"
            />
            Hide "Local Hiring Only"
          </label>
          <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 font-medium">
            <input
              type="checkbox"
              checked={hideExcluded}
              onChange={(e) => setHideExcluded(e.target.checked)}
              className="accent-teal-600"
            />
            Hide Skipped / Excluded Keywords
          </label>
          <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 font-medium">
            <input
              type="checkbox"
              checked={showQuarantinedInline}
              onChange={(e) => setShowQuarantinedInline(e.target.checked)}
              className="accent-red-600"
            />
            Include Quarantined Scams
          </label>
        </div>
      </section>

      {/* Filtered Job Feed */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredJobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            langHint={langHint}
            onOpenApplyKit={onOpenApplyKit}
            onUpdateStatus={onUpdateJobStatus}
          />
        ))}
      </div>

      {filteredJobs.length === 0 && (
        <div className="card-surface rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
          No jobs match the active filters. Try clearing your search or toggling "Hide Skipped".
        </div>
      )}

      {/* AI Job Scanner Modal */}
      <Modal
        open={scanOpen}
        onClose={() => {
          setScanOpen(false);
          setScanFeedback('');
        }}
        title="AI Job Match & Anti-Scam Scanner"
        subtitle={
          isGeminiConfigured
            ? 'Powered by Gemini API + deterministic safety engine'
            : 'Using local instant AI mock/safety engine (add VITE_GEMINI_API_KEY anytime)'
        }
      >
        <form onSubmit={handleAnalyzeSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Company / Employer *
              <input
                required
                value={scanForm.company}
                onChange={(e) => setScanForm((f) => ({ ...f, company: e.target.value }))}
                placeholder="e.g. Marriott / Al Enjaz Group"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Job Title *
              <input
                required
                value={scanForm.title}
                onChange={(e) => setScanForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Housekeeping Attendant"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Recruiter Email
              <input
                value={scanForm.recruiterEmail}
                onChange={(e) => setScanForm((f) => ({ ...f, recruiterEmail: e.target.value }))}
                placeholder="hr@company.ae"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              WhatsApp (if listed)
              <input
                value={scanForm.recruiterWhatsapp}
                onChange={(e) => setScanForm((f) => ({ ...f, recruiterWhatsapp: e.target.value }))}
                placeholder="+971 50..."
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Min AED
              <input
                type="number"
                value={scanForm.salaryAedMin}
                onChange={(e) => setScanForm((f) => ({ ...f, salaryAedMin: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Max AED
              <input
                type="number"
                value={scanForm.salaryAedMax}
                onChange={(e) => setScanForm((f) => ({ ...f, salaryAedMax: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Location
              <input
                value={scanForm.location}
                onChange={(e) => setScanForm((f) => ({ ...f, location: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Job Description / WhatsApp Ad Text
            <textarea
              rows={4}
              value={scanForm.description}
              onChange={(e) => setScanForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Paste full job text or email to check match %, outside-country eligibility, and scam red flags…"
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-primary)]"
            />
          </label>
          <button
            type="submit"
            disabled={scanning}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {scanning ? 'Scanning Safety & Match…' : 'Analyze, Deduplicate & Save'}
          </button>
          {scanFeedback && (
            <p className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-xs font-bold text-[var(--brand)]">
              {scanFeedback}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}
