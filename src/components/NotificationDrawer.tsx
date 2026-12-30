import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CreditCard,
  FileCheck,
  Mail,
  Send,
  ShieldAlert,
  Sparkles,
  Video,
} from 'lucide-react';
import { Modal } from './Modal';
import { DemoBadge } from './DemoBadge';
import { formatDateTimeIST, formatRelativeDate } from '../services/gmailCalendarService';
import type { ActivityEvent, TabId } from '../types';
import type { RichAlertPayload } from '../services/permissionsService';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  events: ActivityEvent[];
  onMarkAllRead: () => void;
  notificationsAllowed: boolean;
  onSendTestNotification: (payload: RichAlertPayload) => void;
  onNavigateTab: (tab: TabId) => void;
}

const iconForType = (type: ActivityEvent['type']) => {
  switch (type) {
    case 'interview':
      return { Icon: Video, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15' };
    case 'assessment':
      return { Icon: Mail, color: 'text-sky-600 dark:text-sky-400 bg-sky-500/15' };
    case 'scam_blocked':
      return { Icon: ShieldAlert, color: 'text-red-600 dark:text-red-400 bg-red-500/15' };
    case 'job_applied':
    case 'job_queued':
      return { Icon: Send, color: 'text-teal-600 dark:text-teal-400 bg-teal-500/15' };
    case 'vault_approved':
      return { Icon: FileCheck, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/15' };
    case 'billing':
      return { Icon: CreditCard, color: 'text-amber-600 dark:text-amber-400 bg-amber-500/15' };
    case 'rejected':
      return { Icon: AlertTriangle, color: 'text-slate-600 dark:text-slate-300 bg-slate-500/15' };
    case 'job_new':
      return { Icon: Sparkles, color: 'text-teal-600 dark:text-teal-400 bg-teal-500/15' };
    default:
      return { Icon: Bell, color: 'text-[var(--text-secondary)] bg-[var(--surface-muted)]' };
  }
};

export function NotificationDrawer({
  open,
  onClose,
  events,
  onMarkAllRead,
  notificationsAllowed,
  onSendTestNotification,
  onNavigateTab,
}: NotificationDrawerProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="A-to-Z Notification Center"
      subtitle="Sample entries are labeled DEMO. Live actions & alerts show without a DEMO tag."
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          {events.length} logged events · {events.filter((e) => !e.read).length} unread
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {notificationsAllowed ? (
            <button
              type="button"
              onClick={() =>
                onSendTestNotification({
                  company: 'Sheraton Grand Hotel, Dubai',
                  role: 'Public Area Attendant / Kitchen Steward',
                  dateTimeIst: '03 Jan 2027, 12:00 PM IST (10:30 AM GST)',
                  matchOrRisk: '93% Match · Low Scam Risk',
                  nextAction: 'Tap to open Inbox & confirm Teams screening',
                  targetTab: 'inbox',
                  isDemo: true,
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand)] px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Test Alert
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateTab('profile');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
            >
              Enable Alerts
            </button>
          )}
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all read
          </button>
        </div>
      </div>

      <ol className="space-y-2.5">
        {events.map((evt) => {
          const { Icon, color } = iconForType(evt.type);
          return (
            <li
              key={evt.id}
              className={`flex gap-3 rounded-xl border p-3 ${
                evt.read
                  ? 'border-[var(--border-subtle)] bg-[var(--surface-card)]'
                  : 'border-[var(--brand)]/35 bg-[var(--brand-soft)]/30'
              }`}
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                    <span>{evt.title}</span>
                    {evt.isDemo && <DemoBadge />}
                  </p>
                  <span className="text-[10px] font-medium text-[var(--text-secondary)]">
                    {formatRelativeDate(evt.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{evt.detail}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[var(--text-muted)]">
                  <span>Source: {evt.source}</span>
                  <span>·</span>
                  <span>{formatDateTimeIST(evt.timestamp)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}
