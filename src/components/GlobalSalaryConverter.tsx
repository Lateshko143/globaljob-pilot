import { useState } from 'react';
import { ArrowLeftRight, Calculator } from 'lucide-react';
import {
  CURRENCIES,
  convertCurrency,
  formatCurrencyAmount,
} from '../services/currencyService';
import type { SupportedCurrency } from '../types';

interface GlobalSalaryConverterProps {
  defaultFrom?: SupportedCurrency;
  defaultTo?: SupportedCurrency;
}

export function GlobalSalaryConverter({
  defaultFrom = 'AED',
  defaultTo = 'INR',
}: GlobalSalaryConverterProps) {
  const [amount, setAmount] = useState('1500');
  const [from, setFrom] = useState<SupportedCurrency>(defaultFrom);
  const [to, setTo] = useState<SupportedCurrency>(defaultTo);

  const numeric = Math.max(0, Number(amount) || 0);
  const converted = convertCurrency(numeric, from, to);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <section className="card-surface rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
          <Calculator className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          Global Salary Converter (13 Currencies)
        </h2>
        <span className="text-[10px] font-semibold text-[var(--text-muted)]">
          Indicative mid-market rates
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-end">
        <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
          Monthly Salary
          <input
            type="number"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
          />
        </label>

        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5 sm:contents">
          <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
            From
            <select
              value={from}
              onChange={(e) => setFrom(e.target.value as SupportedCurrency)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs font-bold text-[var(--text-primary)]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap currencies"
            className="touch-target flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2 text-[var(--brand)] hover:bg-[var(--brand-soft)]"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
            To
            <select
              value={to}
              onChange={(e) => setTo(e.target.value as SupportedCurrency)}
              className="touch-target mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs font-bold text-[var(--text-primary)]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="muted-surface flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5">
        <span className="text-xs text-[var(--text-secondary)]">
          {formatCurrencyAmount(numeric, from)}/mo equals
        </span>
        <span className="text-base font-extrabold text-[var(--brand)]">
          {formatCurrencyAmount(converted, to)}/mo
        </span>
      </div>
    </section>
  );
}
