import { useCallback, useMemo } from 'react';
import type { Expense } from '../db';
import { monthOf } from '../lib/dates';
import { convert, rateForMonth, type RateInfo, type SettingsMap } from '../lib/fx';
import { formatMoney, type Currency, type FormatOptions } from '../lib/money';
import { usePrefs, useSettings } from './data';

export interface Money {
  display: Currency;
  settings: SettingsMap;
  rate: (month: string) => RateInfo | null;
  /** An expense's amount in the display currency (minor units), or null if no rate. */
  toDisplay: (e: Pick<Expense, 'amountMinor' | 'currency' | 'date'>) => number | null;
  sumDisplay: (list: Expense[] | undefined) => number;
  fmt: (minor: number, opts?: FormatOptions) => string;
}

export function useMoney(): Money {
  const prefs = usePrefs();
  const { map } = useSettings();
  const display = prefs.displayCurrency;

  const rate = useCallback((month: string) => rateForMonth(month, map), [map]);

  const toDisplay = useCallback<Money['toDisplay']>(
    (e) => convert(e.amountMinor, e.currency, display, rate(monthOf(e.date))?.rate),
    [display, rate],
  );

  const sumDisplay = useCallback(
    (list: Expense[] | undefined) => (list ?? []).reduce((acc, e) => acc + (toDisplay(e) ?? 0), 0),
    [toDisplay],
  );

  const fmt = useCallback(
    (minor: number, opts?: FormatOptions) => formatMoney(minor, display, opts),
    [display],
  );

  return useMemo(
    () => ({ display, settings: map, rate, toDisplay, sumDisplay, fmt }),
    [display, map, rate, toDisplay, sumDisplay, fmt],
  );
}
