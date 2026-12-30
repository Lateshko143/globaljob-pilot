import { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Globe,
  RefreshCcw,
  Save,
  UserCheck,
} from 'lucide-react';
import { COMMON_COUNTRIES } from '../../config/portals';
import { getPlanDisplayName, getTrialDaysRemaining } from '../../config/billing';
import { sanitizeEducationDisplay } from '../../services/scamEngine';
import type { ThemePreference } from '../../hooks/useTheme';
import type { UserProfile } from '../../types';

interface ProfileViewProps {
  user: UserProfile;
  isDemoMode: boolean;
  themePreference: ThemePreference;
  onThemePreferenceChange: (p: ThemePreference) => void;
  onSaveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onOpenBilling: () => void;
  onOpenAccount: () => void;
  onResetDemo: () => void;
}

export function ProfileView({
  user,
  isDemoMode,
  themePreference,
  onThemePreferenceChange,
  onSaveProfile,
  onOpenBilling,
  onOpenAccount,
  onResetDemo,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [sourceCountry, setSourceCountry] = useState(user.sourceCountry);
  const [sourceCity, setSourceCity] = useState(user.sourceCity);
  const [targetCountry, setTargetCountry] = useState(user.targetCountry);
  const [targetCity, setTargetCity] = useState(user.targetCity);
  const [applyingFromOutside, setApplyingFromOutside] = useState(user.applyingFromOutside);
  const [educationDisplay, setEducationDisplay] = useState(user.educationDisplay);
  const [noticePeriod, setNoticePeriod] = useState(user.noticePeriod);
  const [minSalaryAed, setMinSalaryAed] = useState(String(user.minSalaryAed));
  const [p1Text, setP1Text] = useState(user.priorityRoles.p1.join(', '));
  const [p2Text, setP2Text] = useState(user.priorityRoles.p2.join(', '));
  const [p3Text, setP3Text] = useState(user.priorityRoles.p3.join(', '));
  const [excludedText, setExcludedText] = useState(user.excludedKeywords.join(', '));
  const [reqBenefits, setReqBenefits] = useState(user.requiredBenefits);
  const [savedBanner, setSavedBanner] = useState('');

  const splitList = (s: string) =>
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeEdu = sanitizeEducationDisplay(educationDisplay);
    setEducationDisplay(safeEdu);
    await onSaveProfile({
      fullName: fullName.trim(),
      phone: phone.trim(),
      sourceCountry,
      sourceCity: sourceCity.trim(),
      targetCountry,
      targetCity: targetCity.trim(),
      applyingFromOutside,
      educationDisplay: safeEdu,
      noticePeriod: noticePeriod.trim(),
      minSalaryAed: Math.max(0, Number(minSalaryAed) || 0),
      priorityRoles: {
        p1: splitList(p1Text),
        p2: splitList(p2Text),
        p3: splitList(p3Text),
      },
      excludedKeywords: splitList(excludedText),
      requiredBenefits: reqBenefits,
    });
    setSavedBanner('Profile & eligibility preferences saved cleanly!');
    setTimeout(() => setSavedBanner(''), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Subscription & Account Switcher Summary */}
      <section className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-base font-extrabold text-white">
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-base font-extrabold text-[var(--text-primary)]">{user.fullName}</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {user.email} · {user.phone}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--warn-text)]">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              {getPlanDisplayName(user.plan)}
              {user.plan === 'trial' ? ` (${getTrialDaysRemaining(user.trialEndsAt)}d left)` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenBilling}
            className="touch-target rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white"
          >
            Billing &amp; Paytm UPI
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)]"
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {isDemoMode ? 'Switch Demo User' : 'Account'}
          </button>
        </div>
      </section>

      {/* Main Editable Profile Form */}
      <form onSubmit={handleSave} className="card-surface space-y-4 rounded-2xl p-4">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
          <Globe className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          Global Eligibility, Seed Profile &amp; Filters
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Full Name
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Contact Phone / WhatsApp
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Source Country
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
            Source City
            <input
              value={sourceCity}
              onChange={(e) => setSourceCity(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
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
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Target City
            <input
              value={targetCity}
              onChange={(e) => setTargetCity(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-teal-500/30 bg-[var(--brand-soft)]/40 p-3 text-xs font-bold text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={applyingFromOutside}
            onChange={(e) => setApplyingFromOutside(e.target.checked)}
            className="h-4 w-4 accent-teal-600"
          />
          Applying from outside target country? (Strictly reject "Inside Country / Visit Visa Only")
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Minimum Salary (AED/mo)
            <input
              type="number"
              value={minSalaryAed}
              onChange={(e) => setMinSalaryAed(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-[var(--text-primary)]">Required Benefits</legend>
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

        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Priority 1 Roles (Hospitality / Primary)
            <input
              value={p1Text}
              onChange={(e) => setP1Text(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Priority 2 Roles (Logistics / Quality)
            <input
              value={p2Text}
              onChange={(e) => setP2Text(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Priority 3 Roles (General Support)
            <input
              value={p3Text}
              onChange={(e) => setP3Text(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Excluded Keywords (auto-filter out)
            <input
              value={excludedText}
              onChange={(e) => setExcludedText(e.target.value)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
        </div>

        {/* Experience & Languages Readout */}
        <div className="muted-surface space-y-2 rounded-xl p-3 text-xs">
          <p className="font-extrabold text-[var(--text-primary)]">Experience &amp; Licences</p>
          {user.experience.map((exp) => (
            <div key={exp.title} className="space-y-0.5">
              <p className="font-bold text-[var(--text-primary)]">
                {exp.title} · <span className="font-medium text-[var(--text-secondary)]">{exp.period}</span>
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">{exp.highlights[0]}</p>
            </div>
          ))}
          <p className="pt-1 text-[11px] text-[var(--text-primary)]">
            <strong>Licences:</strong> {user.licenses.join(', ')}
          </p>
          <p className="text-[11px] text-[var(--text-primary)]">
            <strong>Languages:</strong>{' '}
            {user.languages.map((l) => `${l.language} (${l.level})`).join(' · ')}
          </p>
        </div>

        <button
          type="submit"
          className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          Save Profile &amp; Preferences
        </button>

        {savedBanner && (
          <p className="flex items-center gap-1.5 rounded-xl bg-[var(--ok-soft)] px-3 py-2 text-xs font-bold text-[var(--ok-text)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {savedBanner}
          </p>
        )}
      </form>

      {/* Theme Settings (Three-State Control in Settings Surface) */}
      <section className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">Appearance Theme</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Follows your device theme by default or pin Light / Dark mode.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-1 text-xs font-bold">
          {(['system', 'light', 'dark'] as ThemePreference[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onThemePreferenceChange(opt)}
              className={`rounded-lg px-3 py-1.5 capitalize ${
                themePreference === opt
                  ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </section>

      {/* Reset Demo Seed Data */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
        >
          <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Sample Seed Data
        </button>
      </div>
    </div>
  );
}
