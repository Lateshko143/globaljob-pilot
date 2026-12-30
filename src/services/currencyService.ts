import type { BenefitsInfo, SupportedCurrency } from '../types';

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  /** Indicative mid-market value of 1 unit in USD */
  usdRate: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', usdRate: 0.0119 },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', usdRate: 0.2723 },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', usdRate: 0.2666 },
  { code: 'QAR', symbol: 'QAR ', name: 'Qatari Riyal', usdRate: 0.2747 },
  { code: 'OMR', symbol: 'OMR ', name: 'Omani Rial', usdRate: 2.5974 },
  { code: 'KWD', symbol: 'KWD ', name: 'Kuwaiti Dinar', usdRate: 3.25 },
  { code: 'BHD', symbol: 'BHD ', name: 'Bahraini Dinar', usdRate: 2.6525 },
  { code: 'USD', symbol: '$', name: 'US Dollar', usdRate: 1.0 },
  { code: 'EUR', symbol: '€', name: 'Euro', usdRate: 1.085 },
  { code: 'GBP', symbol: '£', name: 'British Pound', usdRate: 1.265 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', usdRate: 0.725 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', usdRate: 0.65 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', usdRate: 0.745 },
];

export const CURRENCY_MAP: Record<SupportedCurrency, CurrencyMeta> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c]),
) as Record<SupportedCurrency, CurrencyMeta>;

export const COUNTRY_CURRENCY: Record<string, SupportedCurrency> = {
  India: 'INR',
  UAE: 'AED',
  'Saudi Arabia': 'SAR',
  Qatar: 'QAR',
  Oman: 'OMR',
  Kuwait: 'KWD',
  Bahrain: 'BHD',
  USA: 'USD',
  Germany: 'EUR',
  Europe: 'EUR',
  Ireland: 'EUR',
  'United Kingdom': 'GBP',
  Canada: 'CAD',
  Australia: 'AUD',
  'New Zealand': 'AUD',
  Singapore: 'SGD',
  Malaysia: 'SGD',
  Philippines: 'USD',
};

export function getDefaultCurrencyForCountry(country: string): SupportedCurrency {
  return COUNTRY_CURRENCY[country] || 'USD';
}

export function convertCurrency(
  amount: number,
  from: SupportedCurrency,
  to: SupportedCurrency,
): number {
  if (!Number.isFinite(amount)) return 0;
  if (from === to) return amount;
  const usd = amount * CURRENCY_MAP[from].usdRate;
  return usd / CURRENCY_MAP[to].usdRate;
}

export function formatCurrencyAmount(amount: number, code: SupportedCurrency): string {
  const meta = CURRENCY_MAP[code];
  const rounded = code === 'INR' || amount >= 100 ? Math.round(amount) : Number(amount.toFixed(2));
  const formatted = rounded.toLocaleString(code === 'INR' ? 'en-IN' : 'en-US');
  return `${meta.symbol}${formatted}`;
}

export function aedToInr(aed: number): number {
  return Math.round(convertCurrency(aed, 'AED', 'INR'));
}

export function formatSalaryPair(
  min?: number,
  max?: number,
  from: SupportedCurrency = 'AED',
  to: SupportedCurrency = 'INR',
): { primaryText: string; convertedText: string } {
  if (!min && !max) {
    return { primaryText: 'Not disclosed', convertedText: 'Confirm in interview' };
  }
  if (min && max && min !== max) {
    const p = `${formatCurrencyAmount(min, from)}–${formatCurrencyAmount(max, from)}/mo`;
    const c =
      from === to
        ? 'Local currency'
        : `≈ ${formatCurrencyAmount(convertCurrency(min, from, to), to)}–${formatCurrencyAmount(convertCurrency(max, from, to), to)}/mo`;
    return { primaryText: p, convertedText: c };
  }
  const val = min || max || 0;
  return {
    primaryText: `${formatCurrencyAmount(val, from)}/mo`,
    convertedText:
      from === to ? 'Local currency' : `≈ ${formatCurrencyAmount(convertCurrency(val, from, to), to)}/mo`,
  };
}

/** Backwards-compatible helper for AED -> INR displays */
export function formatAedAndInr(min?: number, max?: number): {
  aedText: string;
  inrText: string;
} {
  const pair = formatSalaryPair(min, max, 'AED', 'INR');
  return { aedText: pair.primaryText, inrText: pair.convertedText };
}

export function formatBenefitsSummary(benefits: BenefitsInfo): {
  countConfirmed: number;
  label: string;
} {
  const items: Array<[string, boolean | 'unknown']> = [
    ['Visa', benefits.visa],
    ['Accomm', benefits.accommodation],
    ['Transport', benefits.transport],
    ['Food', benefits.food],
  ];
  const confirmed = items.filter(([, v]) => v === true).map(([k]) => k);
  return {
    countConfirmed: confirmed.length,
    label: confirmed.length > 0 ? confirmed.join(' + ') : 'No benefits confirmed',
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
