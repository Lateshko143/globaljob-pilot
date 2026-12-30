import { useState } from 'react';
import { Globe, Sparkles, UserCheck } from 'lucide-react';
import { Modal } from './Modal';
import { COMMON_COUNTRIES } from '../config/portals';
import type { UserProfile } from '../types';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  isDemoMode: boolean;
  onSwitchDemo: (mode: 'owner' | 'trial') => Promise<void>;
  onSavePreferences: (patch: Partial<UserProfile>) => Promise<void>;
}

export function OnboardingModal({
  open,
  onClose,
  user,
  isDemoMode,
  onSwitchDemo,
  onSavePreferences,
}: OnboardingModalProps) {
  const [sourceCountry, setSourceCountry] = useState(user.sourceCountry);
  const [targetCountry, setTargetCountry] = useState(user.targetCountry);
  const [targetCity, setTargetCity] = useState(user.targetCity);
  const [outside, setOutside] = useState(user.applyingFromOutside);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSavePreferences({
      sourceCountry,
      targetCountry,
      targetCity,
      applyingFromOutside: outside,
      onboardingComplete: true,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Account & Quick Onboarding"
      subtitle={isDemoMode ? 'Running in instant Demo Mode (no Firebase key required yet)' : 'Connected to Firebase Google Auth'}
    >
      <div className="space-y-4">
        {isDemoMode && (
          <div className="muted-surface space-y-2.5 rounded-2xl p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <UserCheck className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
              Switch Multi-User Demo Account (Test Billing &amp; Admin Approvals!)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={async () => {
                  await onSwitchDemo('owner');
                  onClose();
                }}
                className="touch-target rounded-xl border border-amber-500/40 bg-[var(--warn-soft)] px-3 py-2 text-left text-xs font-bold text-[var(--warn-text)]"
              >
                <div>User #1 · Owner / Admin</div>
                <div className="text-[10px] font-medium opacity-85">
                  lateshkohad143@gmail.com (Lifetime Pro)
                </div>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onSwitchDemo('trial');
                  onClose();
                }}
                className="touch-target rounded-xl border border-teal-500/40 bg-[var(--brand-soft)] px-3 py-2 text-left text-xs font-bold text-[var(--brand)]"
              >
                <div>User #2 · New Trial User</div>
                <div className="text-[10px] font-medium opacity-85">
                  Test 14-day trial &amp; Paytm UPI UTR submit
                </div>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
            <Globe className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            Global Route Setup (Works for Any Country)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              From Country
              <select
                value={sourceCountry}
                onChange={(e) => setSourceCountry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {COMMON_COUNTRIES.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              Target Country
              <select
                value={targetCountry}
                onChange={(e) => setTargetCountry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {COMMON_COUNTRIES.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Target City
            <input
              type="text"
              value={targetCity}
              onChange={(e) => setTargetCity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] p-3 text-xs font-semibold text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={outside}
              onChange={(e) => setOutside(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            Applying from outside target country (strictly reject "Inside Country / Visit Visa Only")
          </label>

          <button
            type="submit"
            className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Save Route &amp; Continue
          </button>
        </form>
      </div>
    </Modal>
  );
}
