import { UserCheck } from 'lucide-react';
import { Modal } from './Modal';
import { DualProfileBuilder } from './DualProfileBuilder';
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
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Account & Dual Profile Onboarding"
      subtitle={
        isDemoMode
          ? 'Auto-fill from CV OR select manually — editable anytime (Demo Mode)'
          : 'Auto-fill from CV OR select manually — synced securely with Firebase'
      }
      maxWidthClass="w-[min(96vw,48rem)]"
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

        <DualProfileBuilder
          key={user.uid}
          user={user}
          compact
          saveLabel="Save Profile & Continue"
          onSave={async (patch) => {
            await onSavePreferences(patch);
            onClose();
          }}
        />
      </div>
    </Modal>
  );
}
