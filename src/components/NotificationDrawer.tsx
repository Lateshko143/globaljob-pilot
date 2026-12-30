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
import { formatDateTimeIST, formatRelativeDate } from '../services/gmailCalendarService';
import type { ActivityEvent } from '../types';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  events: ActivityEvent[];
  onMarkAllRead: () => void;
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
}: NotificationDrawerProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="A-to-Z Notification Center"
      subtitle="Every verified job, application, assessment, interview, rejection & blocked scam logged with IST timestamps."
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          {events.length} logged events · {events.filter((e) => !e.read).length} unread
        </span>
        <button
          type="button"
          onClick={onMarkAllRead}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark all read
        </button>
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
                  <p className="text-xs font-bold text-[var(--text-primary)]">{evt.title}</p>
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
