import { Download, PlusSquare, RefreshCw, Share, Smartphone, X } from 'lucide-react';
import { Modal } from './Modal';
import type { PwaInstallState } from '../services/pwaService';

interface InstallAppBannerProps {
  pwaState: PwaInstallState;
  dismissed: boolean;
  onDismiss: () => void;
  onInstallClick: () => void;
}

/**
 * Smart non-intrusive PWA Install Banner:
 * - Android Chrome (beforeinstallprompt ready): 1-tap native install button
 * - iPhone Safari: opens simple 2-step "Tap Share -> Add to Home Screen" guide modal
 * - Already installed in standalone mode: hidden automatically
 */
export function InstallAppBanner({
  pwaState,
  dismissed,
  onDismiss,
  onInstallClick,
}: InstallAppBannerProps) {
  if (pwaState.isInstalled || dismissed) return null;

  // Show when native prompt is ready, or on iPhone Safari, or on Android Chrome before prompt fires
  const shouldShow = pwaState.canPrompt || pwaState.isIosSafari || pwaState.isAndroidChrome;
  if (!shouldShow) return null;

  const isIosGuide = pwaState.isIosSafari && !pwaState.canPrompt;

  return (
    <aside
      aria-label="Install GlobalJob Pilot app"
      className="card-surface mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[var(--brand)]/35 bg-[var(--brand-soft)]/35 p-3.5 shadow-sm"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <img
          src="./icon.svg"
          alt="GlobalJob Pilot"
          className="h-10 w-10 shrink-0 rounded-xl shadow-sm"
        />
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-[var(--text-primary)]">
            Install GlobalJob Pilot on Your Phone
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {isIosGuide
              ? 'Fast full-screen app — no App Store needed (2 quick taps in Safari).'
              : pwaState.canPrompt
                ? '1-tap install straight to your home screen — auto-updates automatically.'
                : 'Add to your home screen directly from Chrome — no Play Store needed.'}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onInstallClick}
          className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--brand-hover)]"
        >
          {isIosGuide ? (
            <>
              <Share className="h-3.5 w-3.5" aria-hidden="true" />
              How to Install
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Install App
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install banner"
          className="touch-target flex items-center justify-center rounded-xl p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}

interface IosInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  isIos: boolean;
}

export function IosInstallGuideModal({ open, onClose, isIos }: IosInstallGuideModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isIos ? 'Install on iPhone (Safari)' : 'Install GlobalJob Pilot App'}
      subtitle="No App Store or Play Store required — runs full-screen & updates automatically."
    >
      <div className="space-y-4">
        {isIos ? (
          <ol className="space-y-3">
            <li className="muted-surface flex items-start gap-3 rounded-2xl p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-white font-extrabold text-sm">
                1
              </div>
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
                  Tap Share
                  <Share className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom of Safari.
                </p>
              </div>
            </li>
            <li className="muted-surface flex items-start gap-3 rounded-2xl p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-white font-extrabold text-sm">
                2
              </div>
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
                  Tap &ldquo;Add to Home Screen&rdquo;
                  <PlusSquare className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Scroll down in the Share sheet, tap <strong>Add to Home Screen</strong>, then tap{' '}
                  <strong>Add</strong> in the top-right corner.
                </p>
              </div>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3">
            <li className="muted-surface flex items-start gap-3 rounded-2xl p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-white">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[var(--text-primary)]">
                  Android Chrome / Edge
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Tap the browser menu (<strong>⋮</strong>) → <strong>Install app</strong> or{' '}
                  <strong>Add to Home screen</strong>.
                </p>
              </div>
            </li>
            <li className="muted-surface flex items-start gap-3 rounded-2xl p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] text-white">
                <Share className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[var(--text-primary)]">
                  iPhone / iPad Safari
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> →{' '}
                  <strong>Add</strong>.
                </p>
              </div>
            </li>
          </ol>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-[var(--ok-soft)] p-3 text-xs font-semibold text-[var(--ok-text)]">
          <RefreshCw className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Auto-Updates Enabled:</strong> You always get the newest features and anti-scam
            protections automatically — no re-downloading required.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="touch-target w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
        >
          Got It
        </button>
      </div>
    </Modal>
  );
}
