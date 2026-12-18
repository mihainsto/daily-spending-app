import type { CategoryId } from './categories';
import { CATEGORIES } from './categories';
import { daysInMonth, monthOf } from './dates';
import { convert, rateForMonth, type SettingsMap } from './fx';
import type { Currency } from './money';

export interface ExpenseLike {
  date: string;
  amountMinor: number;
  currency: Currency;
  category: CategoryId;
}

export type MonthPhase = 'past' | 'current' | 'future';

export interface MonthStats {
  month: string;
  phase: MonthPhase;
  daysInMonth: number;
  /** Days counted for the average (includes today for the current month). */
  daysElapsed: number;
  /** Days after today left in the month (0 for past months). */
  daysLeft: number;
  spent: number;
  todaySpent: number;
  dailyAverage: number;
  forecast: number;
  /** Total per day of month, index 0 = day 1. */
  byDay: number[];
  byCategory: { id: CategoryId; amount: number; share: number; count: number }[];
  count: number;
  /** Expenses that could not be converted for lack of an exchange rate. */
  unconverted: number;
  budget: null | {
    amount: number;
    remaining: number;
    perDayLeft: number | null;
    onTrack: boolean;
    usedShare: number;
  };
}

export function monthStats(params: {
  expenses: ExpenseLike[];
  month: string;
  today: string;
  display: Currency;
  settings: SettingsMap;
}): MonthStats {
  const { expenses, month, today, display, settings } = params;
  const dim = daysInMonth(month);
  const todayMonth = monthOf(today);
  const phase: MonthPhase = month < todayMonth ? 'past' : month > todayMonth ? 'future' : 'current';
  const todayDay = Number(today.slice(8, 10));
  const daysElapsed = phase === 'past' ? dim : phase === 'current' ? todayDay : 0;
  const daysLeft = phase === 'current' ? dim - todayDay : phase === 'future' ? dim : 0;

  const rate = rateForMonth(month, settings)?.rate ?? null;
  const byDay = new Array<number>(dim).fill(0);
  const catTotals = new Map<CategoryId, { amount: number; count: number }>();
  let spent = 0;
  let todaySpent = 0;
  let unconverted = 0;
  let count = 0;

  for (const e of expenses) {
    if (monthOf(e.date) !== month) continue;
    const v = convert(e.amountMinor, e.currency, display, rate);
    if (v === null) {
      unconverted++;
      continue;
    }
    count++;
    spent += v;
    byDay[Number(e.date.slice(8, 10)) - 1] += v;
    if (e.date === today) todaySpent += v;
    const c = catTotals.get(e.category) ?? { amount: 0, count: 0 };
    c.amount += v;
    c.count++;
    catTotals.set(e.category, c);
  }

  const dailyAverage = daysElapsed > 0 ? spent / daysElapsed : 0;
  const forecast = phase === 'past' ? spent : phase === 'current' ? dailyAverage * dim : 0;

  const byCategory = CATEGORIES.map((c) => {
    const t = catTotals.get(c.id) ?? { amount: 0, count: 0 };
    return { id: c.id, amount: t.amount, count: t.count, share: spent > 0 ? t.amount / spent : 0 };
  })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.amount - a.amount);

  let budget: MonthStats['budget'] = null;
  const s = settings.get(month);
  if (s?.budgetMinor && s.budgetMinor > 0) {
    const amount = convert(s.budgetMinor, s.budgetCurrency ?? display, display, rate);
    if (amount !== null) {
      const remaining = amount - spent;
      budget = {
        amount,
        remaining,
        perDayLeft: daysLeft > 0 ? remaining / daysLeft : null,
        onTrack: phase === 'past' ? spent <= amount : forecast <= amount,
        usedShare: amount > 0 ? spent / amount : 0,
      };
    }
  }

  return {
    month,
    phase,
    daysInMonth: dim,
    daysElapsed,
    daysLeft,
    spent,
    todaySpent,
    dailyAverage,
    forecast,
    byDay,
    byCategory,
    count,
    unconverted,
    budget,
  };
}
