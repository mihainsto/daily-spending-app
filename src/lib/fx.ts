import type { CategoryId } from './categories';
import { FOREIGN_CURRENCIES, type Currency, type ForeignCurrency } from './money';

export type CategoryBudgets = Partial<Record<CategoryId, number>>;

export interface MonthSetting {
  month: string; // 'YYYY-MM'
  /** 1 RON = ronToThb THB */
  ronToThb?: number;
  /** 1 USD = usdToThb THB */
  usdToThb?: number;
  /** Monthly total budget, in budgetCurrency minor units. */
  budgetMinor?: number;
  budgetCurrency?: Currency;
  /** Per-category budgets, in budgetCurrency minor units. */
  categoryBudgets?: CategoryBudgets;
}

export type SettingsMap = Map<string, MonthSetting>;

/** Where each foreign currency's THB rate is stored on a MonthSetting. */
export const RATE_FIELD: Record<ForeignCurrency, 'ronToThb' | 'usdToThb'> = {
  RON: 'ronToThb',
  USD: 'usdToThb',
};

export interface RateInfo {
  /** THB per one unit of the currency. */
  rate: number;
  /** The month the rate was actually taken from. */
  sourceMonth: string;
  exact: boolean;
}

/**
 * A currency's THB rate for a month: that month's own rate, else the most recent
 * earlier month's, else the nearest later month's. null if no rate is set anywhere.
 */
export function rateForMonth(month: string, settings: SettingsMap, currency: ForeignCurrency = 'RON'): RateInfo | null {
  const field = RATE_FIELD[currency];
  const own = settings.get(month)?.[field];
  if (own && own > 0) return { rate: own, sourceMonth: month, exact: true };
  const withRates = [...settings.values()]
    .filter((s) => (s[field] ?? 0) > 0)
    .map((s) => s.month)
    .sort();
  if (withRates.length === 0) return null;
  const earlier = withRates.filter((m) => m < month);
  const source = earlier.length ? earlier[earlier.length - 1] : withRates.find((m) => m > month)!;
  return { rate: settings.get(source)![field]!, sourceMonth: source, exact: false };
}

/** THB per unit for every currency that has a rate (THB is always 1). */
export type Rates = Partial<Record<Currency, number>>;

export function ratesForMonth(month: string, settings: SettingsMap): Rates {
  const rates: Rates = { THB: 1 };
  for (const c of FOREIGN_CURRENCIES) {
    const r = rateForMonth(month, settings, c);
    if (r) rates[c] = r.rate;
  }
  return rates;
}

/** Convert minor units between currencies via THB. Returns null when a needed rate is missing. */
export function convert(minor: number, from: Currency, to: Currency, rates: Rates | null | undefined): number | null {
  if (from === to) return minor;
  const f = from === 'THB' ? 1 : rates?.[from];
  const t = to === 'THB' ? 1 : rates?.[to];
  if (!f || !t || f <= 0 || t <= 0) return null;
  return (minor * f) / t;
}

/** Currencies that can be shown: THB plus any with a rate set in some month. */
export function usableCurrencies(settings: SettingsMap): Currency[] {
  const out: Currency[] = ['THB'];
  for (const c of FOREIGN_CURRENCIES) {
    if ([...settings.values()].some((s) => (s[RATE_FIELD[c]] ?? 0) > 0)) out.push(c);
  }
  return out;
}

export interface BudgetPlan {
  currency: Currency;
  /** The month's total: the set budget, else the sum of its category budgets. */
  total: number;
  /** True when no total was set and total is the sum of the category budgets. */
  totalIsSum: boolean;
  categories: CategoryBudgets;
  /** The month the budget was actually taken from. */
  sourceMonth: string;
  exact: boolean;
}

const positive = (n: number | undefined): n is number => typeof n === 'number' && n > 0;

/** Category budgets with empty or zero entries removed. */
export function cleanCategoryBudgets(b: CategoryBudgets | undefined): CategoryBudgets {
  const out: CategoryBudgets = {};
  for (const [k, v] of Object.entries(b ?? {})) if (positive(v)) out[k as CategoryId] = v;
  return out;
}

export function hasBudget(s: MonthSetting | undefined): boolean {
  return !!s && (positive(s.budgetMinor) || Object.keys(cleanCategoryBudgets(s.categoryBudgets)).length > 0);
}

/**
 * The budget that applies to a month: its own, else the most recent earlier
 * month's (budgets carry forward). null if no budget applies.
 */
export function budgetForMonth(month: string, settings: SettingsMap): BudgetPlan | null {
  let source: string | undefined = hasBudget(settings.get(month)) ? month : undefined;
  if (!source) {
    source = [...settings.values()]
      .filter((s) => s.month < month && hasBudget(s))
      .map((s) => s.month)
      .sort()
      .at(-1);
  }
  if (!source) return null;
  const s = settings.get(source)!;
  const categories = cleanCategoryBudgets(s.categoryBudgets);
  const sum = Object.values(categories).reduce((a, v) => a + (v ?? 0), 0);
  const ownTotal = positive(s.budgetMinor);
  return {
    currency: s.budgetCurrency ?? 'THB',
    total: ownTotal ? s.budgetMinor! : sum,
    totalIsSum: !ownTotal,
    categories,
    sourceMonth: source,
    exact: source === month,
  };
}
