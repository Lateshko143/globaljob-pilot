import { useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  ListChecks,
  Plus,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { COMMON_COUNTRIES } from '../config/portals';
import { parseCvWithAI, isGeminiConfigured } from '../services/geminiService';
import { sanitizeEducationDisplay } from '../services/scamEngine';
import {
  convertCurrency,
  formatCurrencyAmount,
  getDefaultCurrencyForCountry,
} from '../services/currencyService';
import type { LanguageSkill, UserProfile } from '../types';

export type ProfileSetupMode = 'cv' | 'manual';

const SECTOR_TITLES: Record<string, string[]> = {
  Hospitality: [
    'Housekeeping Attendant',
    'Room Attendant',
    'Public Area Attendant',
    'Laundry Attendant',
    'Kitchen Steward',
    'Waiter / Server',
  ],
  'Logistics / Quality': [
    'Visual Quality Checker',
    'Table Packaging',
    'Sticker / Barcode Labeling',
    'Packing Helper',
    'Warehouse Assistant',
    'Inventory Clerk',
  ],
  'General Support': ['Office Cleaner', 'Pantry Assistant', 'Facility Helper', 'Maintenance Assistant'],
  'Delivery / Driving': ['Delivery Executive', 'Light Vehicle Driver', 'Motorcycle Rider', 'Dispatch Coordinator'],
  'Retail / Service': ['Store Associate', 'Cashier', 'Customer Support', 'Receptionist'],
  'IT / Remote': ['Data Entry Operator', 'Virtual Assistant', 'QA Tester', 'IT Support'],
  'Healthcare Support': ['Hospital Cleaner', 'Patient Care Assistant', 'Ward Helper'],
  'Construction / Trades': ['Helper / Laborer', 'Electrician Helper', 'Plumber Helper', 'Carpenter'],
};

const EXPERIENCE_LEVELS = [
  'Fresher (0–1 yr)',
  'Junior (1–3 yrs)',
  'Mid (3–5 yrs)',
  'Experienced (5–10 yrs)',
  'Senior (10+ yrs)',
];

const VISA_OPTIONS = [
  'Visa Sponsorship',
  'Relocation Support',
  'Remote Worldwide',
  'Local / Already Authorized',
];

const EXCLUDED_PRESETS = [
  'sales',
  'cold calling',
  'marketing',
  'telesales',
  'commission only',
  'inside uae only',
  'visit visa only',
  'b.tech',
  'civil engineer',
  'accountant',
];

const SALARY_PRESETS_AED = [1000, 1200, 1500, 1800, 2200, 3000, 4500];

interface DualProfileBuilderProps {
  user: UserProfile;
  onSave: (patch: Partial<UserProfile>) => Promise<void>;
  compact?: boolean;
  saveLabel?: string;
}

export function DualProfileBuilder({
  user,
  onSave,
  compact = false,
  saveLabel = 'Save Profile & Preferences',
}: DualProfileBuilderProps) {
  const [mode, setMode] = useState<ProfileSetupMode>('manual');

  // Editable profile fields (shared between CV override and Manual select)
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [sourceCountry, setSourceCountry] = useState(user.sourceCountry);
  const [sourceCity, setSourceCity] = useState(user.sourceCity);
  const [targetCountry, setTargetCountry] = useState(user.targetCountry);
  const [targetCity, setTargetCity] = useState(user.targetCity);
  const [educationDisplay, setEducationDisplay] = useState(user.educationDisplay);
  const [noticePeriod, setNoticePeriod] = useState(user.noticePeriod);
  const [skills, setSkills] = useState<string[]>(user.skills);
  const [languages, setLanguages] = useState<LanguageSkill[]>(user.languages);
  const [experienceSummary, setExperienceSummary] = useState(
    user.experience.map((e) => `${e.title} (${e.period})`).join(' | '),
  );
  const [selectedSectors, setSelectedSectors] = useState<string[]>(['Hospitality', 'Logistics / Quality']);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([
    ...user.priorityRoles.p1,
    ...user.priorityRoles.p2,
    ...user.priorityRoles.p3,
  ]);
  const [experienceLevel, setExperienceLevel] = useState<string>(EXPERIENCE_LEVELS[4]);
  const [minSalaryAed, setMinSalaryAed] = useState<number>(user.minSalaryAed);
  const [visaNeeds, setVisaNeeds] = useState<string[]>(() => {
    const initial: string[] = [];
    if (user.requiredBenefits.visa) initial.push('Visa Sponsorship');
    if (user.applyingFromOutside) initial.push('Relocation Support');
    if (initial.length === 0) initial.push('Local / Already Authorized');
    return initial;
  });
  const [excludedKeywords, setExcludedKeywords] = useState<string[]>(user.excludedKeywords);
  const [reqBenefits, setReqBenefits] = useState(user.requiredBenefits);

  // Inputs for custom chips
  const [customRole, setCustomRole] = useState('');
  const [customExcluded, setCustomExcluded] = useState('');
  const [customSkill, setCustomSkill] = useState('');

  // CV parsing states
  const [parsing, setParsing] = useState(false);
  const [cvFileName, setCvFileName] = useState('');
  const [cvBanner, setCvBanner] = useState('');
  const [suggestedRoles, setSuggestedRoles] = useState<string[]>([]);
  const [savedBanner, setSavedBanner] = useState('');

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setCvFileName(file.name);
    setCvBanner('');
    try {
      const rawText = await file.text().catch(() => '');
      const parsed = await parseCvWithAI(file.name, rawText, user);
      setFullName(parsed.fullName || fullName);
      setPhone(parsed.phone || phone);
      setEducationDisplay(sanitizeEducationDisplay(parsed.educationDisplay || educationDisplay));
      setNoticePeriod(parsed.noticePeriod || noticePeriod);
      setSkills(parsed.skills);
      setLanguages(parsed.languages);
      if (parsed.experience?.length) {
        setExperienceSummary(parsed.experience.map((ex) => `${ex.title} (${ex.period})`).join(' | '));
      }
      const roles = parsed.suggestedRoles || [];
      setSuggestedRoles(roles);
      if (roles.length > 0) {
        setSelectedRoles((prev) => [...new Set([...roles, ...prev])]);
      }
      setCvBanner(
        `Extracted via ${parsed.aiEngineUsed === 'gemini' ? 'Gemini AI' : 'instant local CV parser'} — review and manually override any field below before saving.`,
      );
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  };

  const availableTitles = Array.from(
    new Set(
      selectedSectors.flatMap((sec) => SECTOR_TITLES[sec] || []).concat(selectedRoles),
    ),
  );

  const targetCurrency = getDefaultCurrencyForCountry(targetCountry);
  const homeCurrency = getDefaultCurrencyForCountry(sourceCountry);
  const convertedTarget = formatCurrencyAmount(
    convertCurrency(minSalaryAed, 'AED', targetCurrency),
    targetCurrency,
  );
  const convertedHome = formatCurrencyAmount(
    convertCurrency(minSalaryAed, 'AED', homeCurrency),
    homeCurrency,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeEdu = sanitizeEducationDisplay(educationDisplay);
    setEducationDisplay(safeEdu);

    const uniqueRoles = Array.from(new Set(selectedRoles.filter(Boolean)));
    const p1 = uniqueRoles.slice(0, 5);
    const p2 = uniqueRoles.slice(5, 10);
    const p3 = uniqueRoles.slice(10);

    const needsOutside =
      visaNeeds.includes('Visa Sponsorship') || visaNeeds.includes('Relocation Support');

    // Keep experience array schema-compatible with Firestore rules while capturing manual override summary
    const updatedExperience =
      user.experience.length > 0
        ? [
            {
              ...user.experience[0],
              title: experienceSummary.split('|')[0]?.split('(')[0]?.trim() || user.experience[0].title,
              highlights: [
                `Experience Level: ${experienceLevel}`,
                ...user.experience[0].highlights.filter((h) => !h.startsWith('Experience Level:')),
              ].slice(0, 5),
            },
            ...user.experience.slice(1),
          ]
        : [
            {
              title: experienceLevel,
              company: 'Self-reported',
              location: `${sourceCity}, ${sourceCountry}`,
              period: experienceLevel,
              highlights: [`Experience Level: ${experienceLevel}`],
            },
          ];

    await onSave({
      fullName: fullName.trim() || user.fullName,
      phone: phone.trim(),
      sourceCountry,
      sourceCity: sourceCity.trim(),
      targetCountry,
      targetCity: targetCity.trim(),
      applyingFromOutside: needsOutside,
      educationDisplay: safeEdu,
      noticePeriod: noticePeriod.trim() || 'Immediate',
      skills: skills.slice(0, 60),
      languages: languages.slice(0, 15),
      experience: updatedExperience,
      minSalaryAed: Math.max(0, minSalaryAed),
      priorityRoles: { p1, p2, p3 },
      excludedKeywords: Array.from(new Set(excludedKeywords)).slice(0, 50),
      requiredBenefits: {
        ...reqBenefits,
        visa: visaNeeds.includes('Visa Sponsorship') || reqBenefits.visa,
      },
      onboardingComplete: true,
    });

    setSavedBanner('Profile & preferences saved cleanly!');
    setTimeout(() => setSavedBanner(''), 3000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Dual Mode Segmented Switch */}
      <div
        role="tablist"
        aria-label="Profile setup mode"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'cv'}
          onClick={() => setMode('cv')}
          className={`touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
            mode === 'cv'
              ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          Auto-fill from CV
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'manual'}
          onClick={() => setMode('manual')}
          className={`touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
            mode === 'manual'
              ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ListChecks className="h-4 w-4 shrink-0" aria-hidden="true" />
          Manual Selection
        </button>
      </div>

      {/* MODE A: AUTO-FILL FROM CV */}
      {mode === 'cv' && (
        <section className="space-y-3 rounded-2xl border border-[var(--brand)]/35 bg-[var(--brand-soft)]/25 p-3.5">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--brand)]/50 bg-[var(--surface-card)] p-5 text-center hover:border-[var(--brand)]">
            <Sparkles className="h-6 w-6 text-[var(--brand)]" aria-hidden="true" />
            <span className="text-xs font-extrabold text-[var(--text-primary)]">
              {parsing
                ? 'Extracting profile from CV…'
                : cvFileName
                  ? `Re-upload CV (${cvFileName})`
                  : 'Upload PDF / DOCX / TXT CV to Auto-Fill'}
            </span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              {isGeminiConfigured
                ? 'Powered by Gemini AI parser — all fields stay editable below.'
                : 'Uses instant local CV parser fallback — all fields stay editable below.'}
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleCvUpload}
              className="sr-only"
            />
          </label>

          {cvBanner && (
            <p className="rounded-xl bg-[var(--ok-soft)] px-3 py-2 text-xs font-semibold text-[var(--ok-text)]">
              {cvBanner}
            </p>
          )}

          {/* Always-editable CV extracted fields */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Full Name (override anytime)
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Phone / WhatsApp
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Education (Safe Display)
              <input
                value={educationDisplay}
                onChange={(e) => setEducationDisplay(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Notice Period
              <input
                value={noticePeriod}
                onChange={(e) => setNoticePeriod(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Experience Summary (editable)
            <input
              value={experienceSummary}
              onChange={(e) => setExperienceSummary(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>

          {/* Editable Skills Chips */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Extracted Skills (tap × to remove, or add your own)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSkills((prev) => prev.filter((x) => x !== s))}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  {s}
                  <X className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                placeholder="Add skill…"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = customSkill.trim();
                  if (!val || skills.includes(val)) return;
                  setSkills((prev) => [...prev, val]);
                  setCustomSkill('');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--brand)] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add
              </button>
            </div>
          </div>

          {/* Languages Readout */}
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Languages
            </span>
            <div className="flex flex-wrap gap-1.5">
              {languages.map((l) => (
                <span
                  key={l.language}
                  className="rounded-full bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]"
                >
                  {l.language} ({l.level})
                </span>
              ))}
            </div>
          </div>

          {/* Suggested Job Roles from CV */}
          {suggestedRoles.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Suggested Job Roles from CV (toggle to keep or skip)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {suggestedRoles.map((role) => {
                  const active = selectedRoles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleItem(selectedRoles, role, setSelectedRoles)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        active
                          ? 'bg-[var(--brand)] text-white'
                          : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-[11px] text-[var(--text-secondary)]">
            Want to fine-tune countries, sectors, salary, or visa needs? Switch to{' '}
            <button
              type="button"
              onClick={() => setMode('manual')}
              className="font-bold text-[var(--brand)] underline"
            >
              Manual Selection
            </button>{' '}
            anytime — your extracted CV values carry over automatically.
          </p>
        </section>
      )}

      {/* MODE B: MANUAL SELECTION (Multi-Select Chips & Dropdowns) */}
      {mode === 'manual' && (
        <div className="space-y-4">
          {/* Countries */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              From Country
              <select
                value={sourceCountry}
                onChange={(e) => setSourceCountry(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {COMMON_COUNTRIES.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Target Country
              <select
                value={targetCountry}
                onChange={(e) => setTargetCountry(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {COMMON_COUNTRIES.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country}
                  </option>
                ))}
              </select>
            </label>
            {!compact && (
              <>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                  Source City
                  <input
                    value={sourceCity}
                    onChange={(e) => setSourceCity(e.target.value)}
                    className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </label>
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                  Target City
                  <input
                    value={targetCity}
                    onChange={(e) => setTargetCity(e.target.value)}
                    className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </label>
              </>
            )}
          </div>

          {compact && (
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Target City
              <input
                value={targetCity}
                onChange={(e) => setTargetCity(e.target.value)}
                className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          )}

          {/* Job Sector Multi-Select Chips */}
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-bold text-[var(--text-primary)]">
              Job Sectors (multi-select)
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(SECTOR_TITLES).map((sector) => {
                const active = selectedSectors.includes(sector);
                return (
                  <button
                    key={sector}
                    type="button"
                    onClick={() => toggleItem(selectedSectors, sector, setSelectedSectors)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      active
                        ? 'bg-[var(--brand)] text-white'
                        : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {sector}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Job Titles Multi-Select Chips + Custom Add */}
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-bold text-[var(--text-primary)]">
              Target Job Titles ({selectedRoles.length} selected)
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {availableTitles.map((title) => {
                const active = selectedRoles.includes(title);
                return (
                  <button
                    key={title}
                    type="button"
                    onClick={() => toggleItem(selectedRoles, title, setSelectedRoles)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-teal-600 text-white'
                        : 'border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {title}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1.5 pt-1">
              <input
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Add custom job title…"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = customRole.trim();
                  if (!val || selectedRoles.includes(val)) return;
                  setSelectedRoles((prev) => [...prev, val]);
                  setCustomRole('');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--text-primary)] px-3 py-1.5 text-xs font-bold text-[var(--surface-card)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add
              </button>
            </div>
          </fieldset>

          {/* Experience Level Chips */}
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-bold text-[var(--text-primary)]">
              Experience Level
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setExperienceLevel(lvl)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
                    experienceLevel === lvl
                      ? 'bg-[var(--text-primary)] text-[var(--surface-card)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Salary Range */}
          <div className="muted-surface space-y-2 rounded-xl p-3">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="font-bold text-[var(--text-primary)]">Minimum Monthly Salary</span>
              <span className="font-extrabold text-[var(--brand)]">
                AED {minSalaryAed.toLocaleString()}/mo · {convertedTarget} · {convertedHome}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SALARY_PRESETS_AED.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setMinSalaryAed(amt)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    minSalaryAed === amt
                      ? 'bg-[var(--brand)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                  }`}
                >
                  AED {amt.toLocaleString()}+
                </button>
              ))}
            </div>
            <input
              type="range"
              min={800}
              max={6000}
              step={100}
              value={Math.min(6000, Math.max(800, minSalaryAed))}
              onChange={(e) => setMinSalaryAed(Number(e.target.value))}
              aria-label="Minimum monthly salary in AED"
              className="w-full accent-teal-600"
            />
          </div>

          {/* Visa Needs Multi-Select Chips */}
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-bold text-[var(--text-primary)]">
              Visa &amp; Relocation Needs
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {VISA_OPTIONS.map((opt) => {
                const active = visaNeeds.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleItem(visaNeeds, opt, setVisaNeeds)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {opt}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Required Benefits */}
          {!compact && (
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-bold text-[var(--text-primary)]">
                Required Benefits
              </legend>
              <div className="flex flex-wrap gap-2">
                {(['visa', 'accommodation', 'transport', 'food'] as const).map((key) => (
                  <label
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold capitalize"
                  >
                    <input
                      type="checkbox"
                      checked={reqBenefits[key]}
                      onChange={(e) =>
                        setReqBenefits((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="accent-teal-600"
                    />
                    {key}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {/* Education & Notice (full mode) */}
          {!compact && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Education Display Preference
                <input
                  value={educationDisplay}
                  onChange={(e) => setEducationDisplay(e.target.value)}
                  className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <span className="mt-1 block text-[10px] text-[var(--brand)]">
                  Positive wording enforced automatically
                </span>
              </label>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Notice Period
                <input
                  value={noticePeriod}
                  onChange={(e) => setNoticePeriod(e.target.value)}
                  className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>
          )}

          {/* Excluded Keywords Multi-Select Chips */}
          <fieldset className="space-y-1.5">
            <legend className="text-xs font-bold text-[var(--text-primary)]">
              Excluded Keywords (auto-hide these jobs)
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {Array.from(new Set([...EXCLUDED_PRESETS, ...excludedKeywords])).map((kw) => {
                const active = excludedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleItem(excludedKeywords, kw, setExcludedKeywords)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      active
                        ? 'bg-red-600 text-white'
                        : 'border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {active ? '✕ ' : '+ '}
                    {kw}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-1.5 pt-1">
              <input
                value={customExcluded}
                onChange={(e) => setCustomExcluded(e.target.value)}
                placeholder="Add excluded keyword…"
                className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = customExcluded.trim().toLowerCase();
                  if (!val || excludedKeywords.includes(val)) return;
                  setExcludedKeywords((prev) => [...prev, val]);
                  setCustomExcluded('');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-[var(--danger-soft)] px-3 py-1.5 text-xs font-bold text-[var(--danger-text)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Exclude
              </button>
            </div>
          </fieldset>
        </div>
      )}

      <button
        type="submit"
        className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
      >
        <Save className="h-4 w-4" aria-hidden="true" />
        {saveLabel}
      </button>

      {savedBanner && (
        <p
          role="status"
          className="flex items-center gap-1.5 rounded-xl bg-[var(--ok-soft)] px-3 py-2 text-xs font-bold text-[var(--ok-text)]"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {savedBanner}
        </p>
      )}
    </form>
  );
}
