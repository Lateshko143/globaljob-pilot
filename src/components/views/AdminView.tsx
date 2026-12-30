import { CheckCircle2, Crown, ShieldCheck, Users, XCircle } from 'lucide-react';
import { getPlanDisplayName, PAYPAL_CONFIG, PAYTM_BUSINESS_UPI } from '../../config/billing';
import { formatDateTimeIST } from '../../services/gmailCalendarService';
import type { ManagedUserRecord, PaymentSubmission } from '../../types';

interface AdminViewProps {
  paymentSubmissions: PaymentSubmission[];
  managedUsers: ManagedUserRecord[];
  onReview: (sub: PaymentSubmission, decision: 'approved' | 'rejected', note?: string) => Promise<void>;
}

export function AdminView({ paymentSubmissions, managedUsers, onReview }: AdminViewProps) {
  const pending = paymentSubmissions.filter((p) => p.status === 'pending');
  const reviewed = paymentSubmissions.filter((p) => p.status !== 'pending');

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-gradient-to-r from-amber-600 to-orange-700 p-4 text-white shadow-md">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <Crown className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-extrabold">Admin Approvals — Owner Console</h1>
            <p className="mt-0.5 text-xs text-amber-100">
              Visible exclusively to <code>lateshkohad143@gmail.com</code> · UPI:{' '}
              <code>{PAYTM_BUSINESS_UPI.upiId}</code> · PayPal:{' '}
              <code>{PAYPAL_CONFIG.businessEmail}</code>
            </p>
          </div>
        </div>
      </section>

      {/* Pending Payment Proofs Verification Queue */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
          <ShieldCheck className="h-4 w-4 text-amber-500" aria-hidden="true" />
          Pending Paytm UPI / PayPal Proofs ({pending.length})
        </h2>

        {pending.length === 0 ? (
          <div className="card-surface rounded-2xl p-6 text-center text-xs text-[var(--text-secondary)]">
            All payment proofs reviewed! When a user submits a 12-digit UPI UTR or PayPal Transaction ID/Email, it appears here for 1-tap Pro unlock.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pending.map((sub) => (
              <article key={sub.id} className="card-surface rounded-2xl border-amber-500/40 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[var(--text-primary)]">
                      {sub.userName}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{sub.userEmail}</p>
                  </div>
                  <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-[var(--warn-text)]">
                    PENDING · {sub.method}
                  </span>
                </div>

                <div className="muted-surface grid grid-cols-2 gap-2 rounded-xl p-3 text-xs">
                  <div>
                    <p className="text-[10px] text-[var(--text-muted)]">Plan</p>
                    <p className="font-bold text-[var(--text-primary)]">{sub.planName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[var(--text-muted)]">Amount</p>
                    <p className="font-bold text-[var(--brand)]">
                      ₹{sub.amountInr} (${sub.amountUsd.toFixed(2)})
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {sub.method === 'PayPal'
                        ? 'PayPal Transaction ID / Sender Email'
                        : sub.method === 'Paytm UPI'
                          ? '12-Digit UTR / Transaction ID'
                          : 'Reference / License Key'}
                    </p>
                    <code className="text-sm font-extrabold text-[var(--text-primary)] break-all">
                      {sub.utr}
                    </code>
                  </div>
                </div>

                <p className="text-[11px] text-[var(--text-muted)]">
                  Submitted {formatDateTimeIST(sub.submittedAt)} · {sub.method}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onReview(
                        sub,
                        'approved',
                        sub.method === 'PayPal'
                          ? 'Verified in PayPal app'
                          : 'Verified in Paytm Business app',
                      )
                    }
                    className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Approve &amp; Unlock
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onReview(
                        sub,
                        'rejected',
                        sub.method === 'PayPal'
                          ? 'Payment not matched in PayPal'
                          : 'UTR not matched in Paytm Business',
                      )
                    }
                    className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/40 bg-[var(--danger-soft)] px-3 py-2 text-xs font-bold text-[var(--danger-text)]"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Users Overview */}
      <section className="card-surface rounded-2xl p-4 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
          <Users className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          SaaS Users &amp; Active Plans ({managedUsers.length})
        </h2>
        <div role="region" aria-label="Managed users table" tabIndex={0} className="table-scroll-region">
          <table className="w-full min-w-[34rem] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Plan</th>
                <th className="py-2">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {managedUsers.map((u) => (
                <tr key={u.uid}>
                  <td className="py-2.5 pr-3 font-bold text-[var(--text-primary)]">{u.name}</td>
                  <td className="py-2.5 pr-3 text-[var(--text-secondary)]">{u.email}</td>
                  <td className="py-2.5 pr-3 uppercase text-[10px] font-bold">{u.role}</td>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--brand)]">
                    {getPlanDisplayName(u.plan)}
                  </td>
                  <td className="py-2.5 text-[var(--text-muted)]">
                    {formatDateTimeIST(u.joinedAt).split(',')[0]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit History */}
      {reviewed.length > 0 && (
        <section className="card-surface rounded-2xl p-4 space-y-2.5">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
            Reviewed Payment Audit Log ({reviewed.length})
          </h2>
          <ul className="space-y-2 text-xs">
            {reviewed.map((sub) => (
              <li
                key={sub.id}
                className="muted-surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2"
              >
                <div>
                  <span className="font-bold text-[var(--text-primary)]">{sub.userName}</span> ·{' '}
                  {sub.planName} · <code>{sub.utr}</code>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    sub.status === 'approved'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-600 text-white'
                  }`}
                >
                  {sub.status.toUpperCase()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
