import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Globe,
  KeyRound,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Modal } from './Modal';
import { UpiQrCode } from './UpiQrCode';
import {
  BILLING_PLANS,
  buildPayPalCheckoutUrl,
  buildUpiDeepLink,
  DEMO_LICENSE_KEYS,
  getPlanDisplayName,
  getTrialDaysRemaining,
  LAUNCH_OFFER_BADGE,
  NO_AI_SUBSCRIPTION_NOTE,
  PAYPAL_CONFIG,
  PAYTM_BUSINESS_UPI,
  type BillingPlanConfig,
} from '../config/billing';
import {
  convertCurrency,
  formatCurrencyAmount,
  getDefaultCurrencyForCountry,
} from '../services/currencyService';
import type {
  CurrencyMode,
  PaymentSubmission,
  SupportedCurrency,
  UserProfile,
} from '../types';

const BILLING_CURRENCIES: SupportedCurrency[] = [
  'INR',
  'USD',
  'AED',
  'GBP',
  'EUR',
  'CAD',
  'AUD',
  'SGD',
];

// Currencies directly supported by PayPal _xclick checkout (AED falls back to USD cleanly)
const PAYPAL_SUPPORTED_CURRENCIES = new Set(['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'SGD']);

interface BillingModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  isDemoMode: boolean;
  currency: CurrencyMode;
  onCurrencyChange: (c: CurrencyMode) => void;
  onSubmitPayment: (sub: PaymentSubmission) => Promise<void>;
}

export function BillingModal({
  open,
  onClose,
  user,
  isDemoMode,
  currency,
  onCurrencyChange,
  onSubmitPayment,
}: BillingModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<BillingPlanConfig>(BILLING_PLANS[1]);
  const [displayCurrency, setDisplayCurrency] = useState<SupportedCurrency>(() => {
    const inferred = getDefaultCurrencyForCountry(user.sourceCountry);
    return BILLING_CURRENCIES.includes(inferred) ? inferred : 'USD';
  });
  const [showUpiOverride, setShowUpiOverride] = useState(false);
  const [utr, setUtr] = useState('');
  const [paypalRef, setPaypalRef] = useState('');
  const [licenseKey, setLicenseKey] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'upi' | 'paypal' | null>(null);

  useEffect(() => {
    if (!open) return;
    const inferred = getDefaultCurrencyForCountry(user.sourceCountry);
    const next: SupportedCurrency = BILLING_CURRENCIES.includes(inferred) ? inferred : 'USD';
    setDisplayCurrency(next);
    onCurrencyChange(next === 'INR' ? 'INR' : 'USD');
    setShowUpiOverride(false);
    setMessage(null);
  }, [open, user.sourceCountry, onCurrencyChange]);

  const isIndiaRegion = displayCurrency === 'INR';
  const showPaytmUpi = isIndiaRegion || showUpiOverride;

  const isOwner = user.plan === 'lifetime_pro';
  const trialDays = getTrialDaysRemaining(user.trialEndsAt);
  const upiLink = buildUpiDeepLink(
    selectedPlan.inrPrice,
    `${PAYTM_BUSINESS_UPI.merchantNotePrefix} ${selectedPlan.name}`,
  );

  // Use PayPal direct currency when supported; otherwise bill USD exact launch price
  const paypalCurrency = PAYPAL_SUPPORTED_CURRENCIES.has(displayCurrency)
    ? displayCurrency
    : 'USD';
  const paypalAmount =
    paypalCurrency === 'USD'
      ? selectedPlan.usdPrice
      : Number(convertCurrency(selectedPlan.usdPrice, 'USD', paypalCurrency as SupportedCurrency).toFixed(2));
  const paypalCheckoutUrl = buildPayPalCheckoutUrl(
    selectedPlan.name,
    paypalAmount,
    paypalCurrency,
  );

  const handleSelectCurrency = (code: SupportedCurrency) => {
    setDisplayCurrency(code);
    onCurrencyChange(code === 'INR' ? 'INR' : 'USD');
    setShowUpiOverride(false);
    setMessage(null);
  };

  const formatPlanAmount = (plan: BillingPlanConfig, original = false) => {
    if (displayCurrency === 'INR') {
      return `₹${original ? plan.inrOriginal : plan.inrPrice}`;
    }
    const baseUsd = original ? plan.usdOriginal : plan.usdPrice;
    if (displayCurrency === 'USD') {
      return `$${baseUsd.toFixed(2)}`;
    }
    const converted = convertCurrency(baseUsd, 'USD', displayCurrency);
    return formatCurrencyAmount(converted, displayCurrency);
  };

  const copyValue = async (which: 'upi' | 'paypal', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(which);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleUtrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = utr.replace(/\D/g, '');
    if (cleaned.length !== 12) {
      setMessage({
        type: 'err',
        text: 'Please enter a valid 12-digit UTR / Transaction ID from your UPI app.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitPayment({
        id: `pay-${Date.now()}`,
        userId: user.uid,
        userEmail: user.email,
        userName: user.fullName,
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        amountInr: selectedPlan.inrPrice,
        amountUsd: selectedPlan.usdPrice,
        currency: 'INR',
        method: 'Paytm UPI',
        utr: cleaned,
        status: 'pending',
        submittedAt: new Date().toISOString(),
      });
      setUtr('');
      setMessage({
        type: 'ok',
        text: `UTR ${cleaned} submitted! Admin will verify in Paytm Business and unlock ${selectedPlan.name} shortly.`,
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not submit UTR proof. Please retry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayPalProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = paypalRef.trim();
    if (cleaned.length < 4 || cleaned.length > 100) {
      setMessage({
        type: 'err',
        text: 'Please enter your PayPal Transaction ID or the email address used for payment (4–100 chars).',
      });
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitPayment({
        id: `pp-${Date.now()}`,
        userId: user.uid,
        userEmail: user.email,
        userName: user.fullName,
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        amountInr: selectedPlan.inrPrice,
        amountUsd: selectedPlan.usdPrice,
        currency: 'USD',
        method: 'PayPal',
        utr: cleaned,
        status: 'pending',
        submittedAt: new Date().toISOString(),
      });
      setPaypalRef('');
      setMessage({
        type: 'ok',
        text: `PayPal proof "${cleaned}" submitted! Admin will confirm in PayPal and unlock ${selectedPlan.name} in 1 tap.`,
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not submit PayPal proof. Please retry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRedeemKey = async () => {
    const k = licenseKey.trim().toUpperCase();
    if (k.length < 4) {
      setMessage({ type: 'err', text: 'Please enter a valid license key.' });
      return;
    }
    setSubmitting(true);
    try {
      if (isDemoMode) {
        const match = DEMO_LICENSE_KEYS[k];
        if (!match) {
          setMessage({
            type: 'err',
            text: 'Invalid demo key. Try: GJP-PRO-2026, GJP-SAVER-90, or GJP-BASIC-30.',
          });
          return;
        }
        const planCfg = BILLING_PLANS.find((p) => p.id === match.planId) || BILLING_PLANS[1];
        await onSubmitPayment({
          id: `lic-${Date.now()}`,
          userId: user.uid,
          userEmail: user.email,
          userName: user.fullName,
          planId: planCfg.id,
          planName: planCfg.name,
          amountInr: planCfg.inrPrice,
          amountUsd: planCfg.usdPrice,
          currency,
          method: 'License Key',
          utr: k,
          status: 'approved',
          submittedAt: new Date().toISOString(),
          reviewedAt: new Date().toISOString(),
          note: `Demo instant redemption: ${match.label}`,
        });
        setLicenseKey('');
        setMessage({ type: 'ok', text: `Demo success! ${match.label} activated.` });
        return;
      }

      await onSubmitPayment({
        id: `lic-${Date.now()}`,
        userId: user.uid,
        userEmail: user.email,
        userName: user.fullName,
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        amountInr: selectedPlan.inrPrice,
        amountUsd: selectedPlan.usdPrice,
        currency,
        method: 'License Key',
        utr: k,
        status: 'pending',
        submittedAt: new Date().toISOString(),
      });
      setLicenseKey('');
      setMessage({
        type: 'ok',
        text: `License key ${k} submitted for admin verification. ${selectedPlan.name} will unlock once verified.`,
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not redeem license key. Please retry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Global Plans, 14-Day Trial & Checkout"
      subtitle={`Current plan: ${getPlanDisplayName(user.plan)}${user.plan === 'trial' ? ` · ${trialDays} days remaining` : ''}`}
      maxWidthClass="w-[min(96vw,52rem)]"
    >
      <div className="space-y-5">
        {isOwner && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[var(--warn-soft)] p-3 text-xs font-semibold text-[var(--warn-text)]">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Owner Lifetime Pro Account ({user.email}) — always unlimited free! Switch regions
              below to preview India (Paytm UPI QR) vs Global (PayPal) checkouts.
            </span>
          </div>
        )}

        {/* No AI Subscription / Built-in Smart Rules Callout */}
        <p className="rounded-xl border border-emerald-500/30 bg-[var(--ok-soft)] px-3 py-2 text-xs font-semibold text-[var(--ok-text)]">
          {NO_AI_SUBSCRIPTION_NOTE}
        </p>

        {/* Region-Aware Currency Switch + Launch Offer Badge */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1 text-xs font-extrabold text-white shadow-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {LAUNCH_OFFER_BADGE} — Pay Only 75%!
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
              <Globe className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
              Active: {isIndiaRegion ? 'India · Paytm Business UPI' : `Global · PayPal (${paypalCurrency})`}
            </span>
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {BILLING_CURRENCIES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleSelectCurrency(code)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  displayCurrency === code
                    ? 'bg-[var(--brand)] text-white shadow-sm'
                    : 'border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {code === 'INR' ? '🇮🇳 INR (India)' : code}
              </button>
            ))}
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {BILLING_PLANS.map((plan) => {
            const active = selectedPlan.id === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => {
                  setSelectedPlan(plan);
                  setMessage(null);
                }}
                className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/35 ring-2 ring-[var(--brand)]/40'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--brand)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-extrabold text-[var(--text-primary)]">
                    {plan.name}
                  </span>
                  {plan.badge && (
                    <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-[var(--text-primary)]">
                    {formatPlanAmount(plan, false)}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] line-through">
                    {formatPlanAmount(plan, true)}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {plan.periodLabel} · 25% OFF Launch Offer
                </span>
                <ul className="mt-3 space-y-1 text-[11px] text-[var(--text-secondary)]">
                  {plan.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-1">
                      <CheckCircle2
                        className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500"
                        aria-hidden="true"
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* REGION-AWARE PRIMARY CHECKOUT PANEL */}
        {!showPaytmUpi ? (
          <section className="muted-surface space-y-3 rounded-2xl border border-[#0070ba]/35 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0070ba] text-white">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                    Global Checkout — PayPal (Active · Direct Payout)
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Pay worldwide with PayPal balance, Visa, Mastercard, or debit card.
                    {displayCurrency !== paypalCurrency &&
                      ` Billed at $${selectedPlan.usdPrice.toFixed(2)} USD (≈ ${formatPlanAmount(selectedPlan, false)}).`}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <code className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-bold text-[#0070ba] dark:text-sky-400">
                      {PAYPAL_CONFIG.businessEmail}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyValue('paypal', PAYPAL_CONFIG.businessEmail)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      {copiedKey === 'paypal' ? 'Copied!' : 'Copy PayPal Email'}
                    </button>
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-[#0070ba]/15 px-2.5 py-1 text-xs font-extrabold text-[#0070ba] dark:text-sky-300">
                ${selectedPlan.usdPrice.toFixed(2)} USD
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
              <a
                href={paypalCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[#0070ba] px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#005ea6]"
              >
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Pay with PayPal ({formatCurrencyAmount(paypalAmount, paypalCurrency as SupportedCurrency)} {paypalCurrency})
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <a
                href={PAYPAL_CONFIG.paypalMePlaceholder}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                PayPal.me Link
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <form onSubmit={handlePayPalProofSubmit} className="space-y-2 pt-1">
              <label
                htmlFor="paypal-ref-input"
                className="block text-xs font-semibold text-[var(--text-primary)]"
              >
                Already paid on PayPal? Enter Transaction ID or your PayPal Email for 1-tap unlock:
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="paypal-ref-input"
                  type="text"
                  maxLength={100}
                  value={paypalRef}
                  onChange={(e) => setPaypalRef(e.target.value)}
                  placeholder="e.g. 9AB12345CD678901E or name@email.com"
                  className="touch-target flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="touch-target rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
                >
                  {submitting ? 'Submitting…' : 'Submit Proof'}
                </button>
              </div>
            </form>

            <p className="rounded-xl border border-emerald-500/30 bg-[var(--ok-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--ok-text)]">
              All PayPal payouts settle directly into the owner&apos;s verified account &amp;
              convert automatically to INR in the owner&apos;s Indian bank.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setShowUpiOverride(true)}
                className="font-bold text-[var(--brand)] underline"
              >
                In India / have a UPI app? Pay ₹{selectedPlan.inrPrice} via Paytm UPI QR instead →
              </button>
            </div>
          </section>
        ) : (
          <section className="muted-surface grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <UpiQrCode
              upiLink={upiLink}
              size={196}
              label={`Pay ₹${selectedPlan.inrPrice} for ${selectedPlan.name}`}
            />
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                  Live Paytm for Business UPI (India · Active)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Payee:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {PAYTM_BUSINESS_UPI.payeeName}
                  </strong>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <code className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-bold text-[var(--brand)]">
                    {PAYTM_BUSINESS_UPI.upiId}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyValue('upi', PAYTM_BUSINESS_UPI.upiId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    {copiedKey === 'upi' ? 'Copied!' : 'Copy UPI ID'}
                  </button>
                </div>
              </div>

              <a
                href={upiLink}
                className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[#002970] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#001f54]"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                Pay ₹{selectedPlan.inrPrice} via UPI App (Paytm / GPay / PhonePe)
              </a>

              <form onSubmit={handleUtrSubmit} className="space-y-2">
                <label
                  htmlFor="utr-input"
                  className="block text-xs font-semibold text-[var(--text-primary)]"
                >
                  Already paid? Enter 12-digit UTR / Transaction ID for verification:
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="utr-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="e.g. 636419283746"
                    className="touch-target flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="touch-target rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
                  >
                    {submitting ? 'Submitting…' : 'Submit Proof'}
                  </button>
                </div>
              </form>
              {showUpiOverride && !isIndiaRegion && (
                <button
                  type="button"
                  onClick={() => setShowUpiOverride(false)}
                  className="text-[11px] font-bold text-[var(--brand)] underline"
                >
                  ← Back to PayPal Checkout ({paypalCurrency})
                </button>
              )}
            </div>
          </section>
        )}

        {/* Secondary Gateway + License Key */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="card-surface rounded-xl p-3 space-y-2">
            <h3 className="text-xs font-bold text-[var(--text-primary)]">
              Optional Future Gateways
            </h3>
            <div className="flex flex-wrap gap-2">
              <a
                href={selectedPlan.razorpayLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                Razorpay (India)
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={selectedPlan.globalCheckoutLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                Gumroad / LemonSqueezy
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <p className="text-[10px] text-[var(--text-muted)]">
              Edit PayPal.me &amp; gateway placeholders anytime in <code>src/config/billing.ts</code>.
            </p>
          </div>

          <div className="card-surface rounded-xl p-3 space-y-2">
            <h3 className="flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
              <KeyRound className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
              Redeem License Key
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={100}
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value)}
                placeholder="GJP-PRO-2026"
                className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1.5 font-mono text-xs uppercase text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleRedeemKey}
                disabled={submitting}
                className="rounded-lg bg-[var(--text-primary)] px-3 py-1.5 text-xs font-bold text-[var(--surface-card)]"
              >
                Redeem
              </button>
            </div>
          </div>
        </div>

        {message && (
          <div
            role="status"
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              message.type === 'ok'
                ? 'border-emerald-500/40 bg-[var(--ok-soft)] text-[var(--ok-text)]'
                : 'border-red-500/40 bg-[var(--danger-soft)] text-[var(--danger-text)]'
            }`}
          >
            {message.text}
          </div>
        )}
      </div>
    </Modal>
  );
}
