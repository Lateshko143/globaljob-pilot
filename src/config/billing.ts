/**
 * GlobalJob Pilot — Central Billing, Trial, UPI & Admin Configuration
 * Edit pricing, UPI details, Razorpay/Gumroad links, and license keys here.
 */

export const ADMIN_EMAILS: string[] = [
  (import.meta.env.VITE_ADMIN_EMAIL || 'lateshkohad143@gmail.com').toLowerCase(),
];

export const TRIAL_DURATION_DAYS = 14;

export const LAUNCH_OFFER_BADGE = '25% OFF Launch Offer';

export const NO_AI_SUBSCRIPTION_NOTE =
  'No AI subscription or API key required — runs cleanly with built-in smart rules.';

export const PAYTM_BUSINESS_UPI = {
  upiId: 'paytmqr11rtew4b9n@paytm',
  payeeName: 'Kohad Latesh Nilkanthbhai',
  currency: 'INR',
  merchantNotePrefix: 'GlobalJobPilot',
};

export const PAYPAL_CONFIG = {
  businessEmail: 'lateshkohad143@gmail.com',
  // Replace with your active paypal.me handle when ready (e.g., https://www.paypal.me/yourhandle)
  paypalMePlaceholder: 'https://www.paypal.me/YOUR_PAYPAL_USERNAME',
  itemNamePrefix: 'GlobalJob Pilot',
  defaultCurrency: 'USD',
};

export interface BillingPlanConfig {
  id: 'basic' | 'pro' | 'saver_3m';
  name: string;
  periodLabel: string;
  inrOriginal: number;
  inrPrice: number; // Users pay 75% (25% OFF Launch Offer)
  usdOriginal: number;
  usdPrice: number;
  highlight?: boolean;
  badge?: string;
  durationDays: number;
  features: string[];
  razorpayLink: string;
  globalCheckoutLink: string; // Gumroad / LemonSqueezy
}

export const BILLING_PLANS: BillingPlanConfig[] = [
  {
    id: 'basic',
    name: 'Basic Plan',
    periodLabel: '/month',
    inrOriginal: 199,
    inrPrice: 149,
    usdOriginal: 3.99,
    usdPrice: 2.99,
    durationDays: 30,
    features: [
      '38+ verified portals worldwide (region-aware)',
      'Anti-scam shield & country agency checks',
      'Global 13-currency salary converter',
      'A-to-Z Tracker Table + CSV export',
      'Built-in smart job & scam checks (no API key)',
    ],
    razorpayLink: 'https://rzp.io/l/globaljob-pilot-basic-placeholder',
    globalCheckoutLink: 'https://globaljobpilot.lemonsqueezy.com/buy/basic-placeholder',
  },
  {
    id: 'pro',
    name: 'Pro Plan',
    periodLabel: '/month',
    inrOriginal: 399,
    inrPrice: 299,
    usdOriginal: 6.99,
    usdPrice: 5.25,
    highlight: true,
    badge: 'Most Popular',
    durationDays: 30,
    features: [
      'Everything in Basic Plan',
      'Unlimited Smart CV Parsing & Match Scoring',
      '1-Tap Assisted Apply Kit & Gmail Draft builder',
      'Gmail Keyword Triage + IST Interview Calendar reminders',
      'Private Documents Vault (Zero Auto-Leak approval log)',
      'Hindi / Gujarati quick-read status labels',
    ],
    razorpayLink: 'https://rzp.io/l/globaljob-pilot-pro-placeholder',
    globalCheckoutLink: 'https://globaljobpilot.lemonsqueezy.com/buy/pro-placeholder',
  },
  {
    id: 'saver_3m',
    name: '3-Month Saver',
    periodLabel: '/3 months',
    inrOriginal: 999,
    inrPrice: 749,
    usdOriginal: 15.99,
    usdPrice: 11.99,
    badge: 'Best Value',
    durationDays: 90,
    features: [
      'Full Pro Plan access for 90 days',
      'Priority global sponsor & agency verification alerts',
      '7-day automated follow-up reminders',
      'Extra ₹148 savings vs monthly Pro',
      'Ideal for complete local or international job search',
    ],
    razorpayLink: 'https://rzp.io/l/globaljob-pilot-saver3m-placeholder',
    globalCheckoutLink: 'https://globaljobpilot.lemonsqueezy.com/buy/saver-3m-placeholder',
  },
];

/** Demo license keys users can test in "Redeem License Key" (replace via server in production) */
export const DEMO_LICENSE_KEYS: Record<string, { planId: 'basic' | 'pro' | 'saver_3m'; label: string }> = {
  'GJP-PRO-2026': { planId: 'pro', label: 'Pro Plan (30 Days)' },
  'GJP-SAVER-90': { planId: 'saver_3m', label: '3-Month Saver (90 Days)' },
  'GJP-BASIC-30': { planId: 'basic', label: 'Basic Plan (30 Days)' },
};

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/**
 * Generates exact UPI deep link compatible with Paytm, GPay, PhonePe, BHIM
 * Example: upi://pay?pa=paytmqr11rtew4b9n@paytm&pn=Kohad%20Latesh%20Nilkanthbhai&am=299&cu=INR
 */
export function buildUpiDeepLink(amountInr: number, note?: string): string {
  const pa = PAYTM_BUSINESS_UPI.upiId;
  const pn = encodeURIComponent(PAYTM_BUSINESS_UPI.payeeName);
  const am = Number(amountInr).toFixed(0);
  const cu = PAYTM_BUSINESS_UPI.currency;
  const tn = note ? `&tn=${encodeURIComponent(note)}` : '';
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=${cu}${tn}`;
}

/**
 * Generates standard PayPal _xclick checkout URL (works worldwide with zero API setup)
 * Example: https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=lateshkohad143@gmail.com&item_name=GlobalJob+Pilot+Pro&amount=5.25&currency_code=USD
 */
export function buildPayPalCheckoutUrl(
  planName: string,
  amountUsd: number,
  currencyCode: string = 'USD',
): string {
  const shortPlan = planName.replace(/\s*Plan$/i, '');
  const itemName = `${PAYPAL_CONFIG.itemNamePrefix} ${shortPlan}`.trim();
  const params = new URLSearchParams({
    cmd: '_xclick',
    business: PAYPAL_CONFIG.businessEmail,
    item_name: itemName,
    amount: amountUsd.toFixed(2),
    currency_code: currencyCode,
    no_shipping: '1',
  });
  return `https://www.paypal.com/cgi-bin/webscr?${params.toString().replace(/%20/g, '+')}`;
}

export function getTrialDaysRemaining(trialEndsAt: string): number {
  const endMs = new Date(trialEndsAt).getTime();
  if (Number.isNaN(endMs)) return 0;
  const diff = Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function getPlanDisplayName(plan: string): string {
  switch (plan) {
    case 'lifetime_pro':
      return 'Lifetime Pro (Owner)';
    case 'pro':
      return 'Pro Plan';
    case 'saver_3m':
      return '3-Month Saver';
    case 'basic':
      return 'Basic Plan';
    case 'trial':
      return '14-Day Free Trial';
    default:
      return 'Trial Expired';
  }
}
