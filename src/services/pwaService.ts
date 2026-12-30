export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedFlag = false;
const listeners = new Set<(state: PwaInstallState) => void>();

export interface PwaInstallState {
  canPrompt: boolean;
  isInstalled: boolean;
  isIosSafari: boolean;
  isAndroidChrome: boolean;
}

export function isStandaloneInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    installedFlag ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    Boolean(nav.standalone)
  );
}

export function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !isOtherBrowser;
  return isSafari;
}

export function isAndroidChrome(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /Android/i.test(ua) && /Chrome/i.test(ua) && !/EdgA|OPR/i.test(ua);
}

export function getPwaInstallState(): PwaInstallState {
  return {
    canPrompt: Boolean(deferredPrompt),
    isInstalled: isStandaloneInstalled(),
    isIosSafari: isIosSafari(),
    isAndroidChrome: isAndroidChrome(),
  };
}

function notify(): void {
  const state = getPwaInstallState();
  listeners.forEach((cb) => cb(state));
}

export function initPwaListener(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedFlag = true;
    notify();
  });

  const mq = window.matchMedia('(display-mode: standalone)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', notify);
  }
}

export function subscribePwaState(cb: (state: PwaInstallState) => void): () => void {
  listeners.add(cb);
  cb(getPwaInstallState());
  return () => listeners.delete(cb);
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  if (choice.outcome === 'accepted') {
    installedFlag = true;
  }
  notify();
  return choice.outcome;
}
