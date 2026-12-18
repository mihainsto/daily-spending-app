import type { Currency } from './money';

export interface MonthSetting {
  month: string; // 'YYYY-MM'
  /** 1 RON = ronToThb THB */
  ronToThb?: number;
  budgetMinor?: number;
  budgetCurrency?: Currency;
}

export type SettingsMap = Map<string, MonthSetting>;

export interface RateInfo {
  rate: number;
  /** The month the rate was actually taken from. */
  sourceMonth: string;
  exact: boolean;
}

/**
 * The RON→THB rate for a month: that month's own rate, else the most recent
 * earlier month's, else the nearest later month's. null if no rate is set anywhere.
 */
export function rateForMonth(month: string, settings: SettingsMap): RateInfo | null {
  const own = settings.get(month)?.ronToThb;
  if (own && own > 0) return { rate: own, sourceMonth: month, exact: true };
  const withRates = [...settings.values()]
    .filter((s) => s.ronToThb && s.ronToThb > 0)
    .map((s) => s.month)
    .sort();
  if (withRates.length === 0) return null;
  const earlier = withRates.filter((m) => m < month);
  const source = earlier.length ? earlier[earlier.length - 1] : withRates.find((m) => m > month)!;
  return { rate: settings.get(source)!.ronToThb!, sourceMonth: source, exact: false };
}

/** Convert minor units between currencies. Returns null when a rate is needed but missing. */
export function convert(
  minor: number,
  from: Currency,
  to: Currency,
  rate: number | null | undefined,
): number | null {
  if (from === to) return minor;
  if (!rate || rate <= 0) return null;
  return from === 'THB' ? minor / rate : minor * rate;
}
