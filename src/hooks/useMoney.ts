import { useCallback, useMemo } from 'react';
import type { Expense } from '../db';
import { monthOf } from '../lib/dates';
import { convert, ratesForMonth, usableCurrencies, type Rates, type SettingsMap } from '../lib/fx';
import { formatMoney, type Currency, type FormatOptions } from '../lib/money';
import { usePrefs, useSettings } from './data';

export interface Money {
  display: Currency;
  settings: SettingsMap;
  /** THB-per-unit rates for a month. */
  rates: (month: string) => Rates;
  /** Currencies that can be displayed (THB plus those with a rate). */
  usable: Currency[];
  /** An expense's amount in the display currency (minor units), or null if no rate. */
  toDisplay: (e: Pick<Expense, 'amountMinor' | 'currency' | 'date'>) => number | null;
  sumDisplay: (list: Expense[] | undefined) => number;
  fmt: (minor: number, opts?: FormatOptions) => string;
}

export function useMoney(): Money {
  const prefs = usePrefs();
  const { map } = useSettings();
  const display = prefs.displayCurrency;

  const rates = useCallback((month: string) => ratesForMonth(month, map), [map]);
  const usable = useMemo(() => usableCurrencies(map), [map]);

  const toDisplay = useCallback<Money['toDisplay']>(
    (e) => convert(e.amountMinor, e.currency, display, rates(monthOf(e.date))),
    [display, rates],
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
    () => ({ display, settings: map, rates, usable, toDisplay, sumDisplay, fmt }),
    [display, map, rates, usable, toDisplay, sumDisplay, fmt],
  );
}
