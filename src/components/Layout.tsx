import type { ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Crown,
  Download,
  FileLock2,
  Home,
  Mail,
  Moon,
  ShieldAlert,
  Sun,
  Table2,
  UserCircle,
  Users,
} from 'lucide-react';
import { getPlanDisplayName, getTrialDaysRemaining } from '../config/billing';
import type { LangHintMode, TabId, UserProfile } from '../types';

interface LayoutProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  user: UserProfile;
  isAdmin: boolean;
  isDemoMode: boolean;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  langHint: LangHintMode;
  onLangHintChange: (l: LangHintMode) => void;
  unreadEventsCount: number;
  quarantinedCount: number;
  unreadInboxCount: number;
  pendingPaymentsCount: number;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onOpenNotifications: () => void;
  onOpenBilling: () => void;
  onOpenAccount: () => void;
  children: ReactNode;
}

export function Layout({
  activeTab,
  onTabChange,
  user,
  isAdmin,
  isDemoMode,
  resolvedTheme,
  onToggleTheme,
  langHint,
  onLangHintChange,
  unreadEventsCount,
  quarantinedCount,
  unreadInboxCount,
  pendingPaymentsCount,
  canInstallPwa,
  onInstallPwa,
  onOpenNotifications,
  onOpenBilling,
  onOpenAccount,
  children,
}: LayoutProps) {
  const navItems: Array<{
    id: TabId;
    label: string;
    short: string;
    icon: typeof Home;
    badge?: number;
    badgeTone?: 'red' | 'teal' | 'amber';
  }> = [
    { id: 'dashboard', label: 'Home & Feed', short: 'Home', icon: Home },
    { id: 'jobs', label: 'Jobs & Portals', short: 'Jobs', icon: Briefcase },
    { id: 'tracker', label: 'Master Tracker', short: 'Tracker', icon: Table2 },
    {
      id: 'scam',
      label: 'Scam Alerts',
      short: 'Scams',
      icon: ShieldAlert,
      badge: quarantinedCount,
      badgeTone: 'red',
    },
    {
      id: 'inbox',
      label: 'Gmail Triage',
      short: 'Inbox',
      icon: Mail,
      badge: unreadInboxCount,
      badgeTone: 'teal',
    },
    { id: 'vault', label: 'Private Vault', short: 'Vault', icon: FileLock2 },
    { id: 'guide', label: 'Guide & Plans', short: 'Guide', icon: BookOpen },
    { id: 'profile', label: 'Profile & Settings', short: 'Profile', icon: UserCircle },
    ...(isAdmin
      ? [
          {
            id: 'admin' as TabId,
            label: 'Admin Approvals',
            short: 'Admin',
            icon: Users,
            badge: pendingPaymentsCount,
            badgeTone: 'amber' as const,
          },
        ]
      : []),
  ];

  // Primary 5 mobile bottom nav items (clean touch sizing for Android smartphones)
  const mobileBottomItems = [
    navItems.find((i) => i.id === 'dashboard')!,
    navItems.find((i) => i.id === 'jobs')!,
    navItems.find((i) => i.id === 'tracker')!,
    navItems.find((i) => i.id === 'scam')!,
    navItems.find((i) => i.id === 'inbox')!,
  ];

  const trialDays = getTrialDaysRemaining(user.trialEndsAt);

  return (
    <div className="min-h-dvh bg-[var(--surface-bg)] text-[var(--text-primary)] lg:flex">
      {/* Desktop Sidebar — sticky full viewport height so footer stays visible */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--surface-card)]">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <img src="./icon.svg" alt="GlobalJob Pilot" className="h-9 w-9 rounded-xl shadow-sm" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
              GlobalJob Pilot
            </p>
            <p className="truncate text-[10px] font-medium text-[var(--text-secondary)]">
              {user.sourceCity.split(',')[0]} → {user.targetCity}, {user.targetCountry}
            </p>
          </div>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto space-y-1 p-3">
          {navItems.map(({ id, label, icon: Icon, badge, badgeTone }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                {badge && badge > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white ${
                      badgeTone === 'red'
                        ? 'bg-red-600'
                        : badgeTone === 'amber'
                          ? 'bg-amber-600'
                          : 'bg-teal-600'
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-[var(--border-subtle)] p-3 space-y-2">
          <button
            type="button"
            onClick={onOpenBilling}
            className="flex w-full items-center justify-between rounded-xl border border-amber-500/30 bg-[var(--warn-soft)] px-3 py-2 text-left text-xs font-bold text-[var(--warn-text)]"
          >
            <span className="flex items-center gap-1.5">
              <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{getPlanDisplayName(user.plan)}</span>
            </span>
            {user.plan === 'trial' && (
              <span className="shrink-0 text-[10px]">{trialDays}d left</span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-[var(--surface-muted)]"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-bold text-white">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-[var(--text-primary)]">{user.fullName}</p>
              <p className="truncate text-[10px] text-[var(--text-secondary)]">
                {isDemoMode ? 'Demo Mode · Switch' : user.email}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="safe-top sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
            <div className="flex shrink-0 items-center gap-2.5 lg:hidden">
              <img src="./icon.svg" alt="GlobalJob Pilot" className="h-8 w-8 shrink-0 rounded-lg" />
              <div className="whitespace-nowrap">
                <p className="text-sm font-extrabold leading-tight tracking-tight">GlobalJob Pilot</p>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  {user.sourceCity.split(',')[0]} → {user.targetCity}
                </p>
              </div>
            </div>

            <div className="hidden lg:block">
              <p className="text-sm font-bold text-[var(--text-primary)]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {canInstallPwa && (
                <button
                  type="button"
                  onClick={onInstallPwa}
                  className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-[var(--brand)] px-2.5 py-1.5 text-[11px] font-bold text-white"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Install App
                </button>
              )}

              {/* Desktop / Tablet EN / HI / GU status label toggle */}
              <div className="hidden sm:inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-0.5 text-[10px] font-bold">
                {(['en', 'hi', 'gu'] as LangHintMode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLangHintChange(code)}
                    aria-label={`Set status hint language to ${code === 'en' ? 'English' : code === 'hi' ? 'Hindi' : 'Gujarati'}`}
                    className={`rounded-lg px-2 py-1 ${
                      langHint === code
                        ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'hi' ? 'हि' : 'ગુ'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label={`Open notifications (${unreadEventsCount} unread)`}
                className="touch-target relative flex items-center justify-center rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadEventsCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
                    {unreadEventsCount > 9 ? '9+' : unreadEventsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="touch-target flex items-center justify-center rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onTabChange('profile')}
                aria-label="Open Profile and Settings"
                className={`touch-target flex lg:hidden items-center justify-center rounded-xl border p-2 ${
                  activeTab === 'profile'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <UserCircle className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Spacious Mobile Secondary Strip: EN/HI/GU + Vault + Admin */}
          <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-3 py-1.5 lg:hidden">
            <div className="inline-flex sm:hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-0.5 text-[10px] font-bold">
              {(['en', 'hi', 'gu'] as LangHintMode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangHintChange(code)}
                  aria-label={`Set status hint language to ${code === 'en' ? 'English' : code === 'hi' ? 'Hindi' : 'Gujarati'}`}
                  className={`rounded-md px-2 py-1 ${
                    langHint === code
                      ? 'bg-[var(--surface-card)] text-[var(--brand)] shadow-sm'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {code === 'en' ? 'EN' : code === 'hi' ? 'हि' : 'ગુ'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => onTabChange('guide')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                  activeTab === 'guide'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Guide
              </button>

              <button
                type="button"
                onClick={() => onTabChange('vault')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                  activeTab === 'vault'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <FileLock2 className="h-3.5 w-3.5" aria-hidden="true" />
                Vault
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onTabChange('admin')}
                  className={`relative inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                    activeTab === 'admin'
                      ? 'border-amber-500 bg-[var(--warn-soft)] text-[var(--warn-text)]'
                      : 'border-amber-500/40 bg-[var(--warn-soft)]/60 text-[var(--warn-text)]'
                  }`}
                >
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                  {pendingPaymentsCount > 0 && (
                    <span className="rounded-full bg-amber-600 px-1.5 py-0 text-[9px] font-bold text-white">
                      {pendingPaymentsCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-24 pt-4 sm:px-5 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Android-first, safe-area inset aware) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]/96 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1">
          {mobileBottomItems.map(({ id, short, icon: Icon, badge, badgeTone }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-bold transition-colors ${
                  active ? 'text-[var(--brand)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {badge && badge > 0 ? (
                    <span
                      className={`absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white ${
                        badgeTone === 'red' ? 'bg-red-600' : 'bg-teal-600'
                      }`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </span>
                <span>{short}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 h-0.5 w-8 rounded-full bg-[var(--brand)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
