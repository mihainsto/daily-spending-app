import type { CategoryId } from './categories';
import { CATEGORIES, CATEGORY_BY_ID } from './categories';
import { addMonths, daysInMonth, monthOf, parseISODate } from './dates';
import { budgetForMonth, convert, rateForMonth, type SettingsMap } from './fx';
import type { Currency } from './money';

export interface ExpenseLike {
  date: string;
  amountMinor: number;
  currency: Currency;
  category: CategoryId;
}

export type MonthPhase = 'past' | 'current' | 'future';

export interface BudgetStatus {
  amount: number;
  remaining: number;
  /** remaining spread over the days after today; null on the last day or for past months. */
  perDayLeft: number | null;
  onTrack: boolean;
  usedShare: number;
  /** What can be spent today and still stay on budget (current month only). */
  todayAllowance: number | null;
}

export interface CategoryStats {
  id: CategoryId;
  amount: number;
  count: number;
  share: number;
  dailyAverage: number;
  forecast: number;
  todaySpent: number;
  /** Total per day of month, index 0 = day 1. */
  byDay: number[];
  /** Days of the month with at least one expense in this category. */
  activeDays: number;
  largest: number;
  budget: BudgetStatus | null;
  /** Same-period total last month; null when the previous month wasn't provided. */
  previous: number | null;
}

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
  /** Categories with spending or a budget, largest first. */
  byCategory: CategoryStats[];
  /** Every category, including empty ones. */
  categories: Record<CategoryId, CategoryStats>;
  count: number;
  /** Expenses that could not be converted for lack of an exchange rate. */
  unconverted: number;
  budget: BudgetStatus | null;
  /** Where the budget came from, when it was carried over from an earlier month. */
  budgetSourceMonth: string | null;
  /** Same-period total last month; null when the previous month wasn't provided. */
  previousSpent: number | null;
}

function budgetStatus(
  amount: number,
  spent: number,
  todaySpent: number,
  forecast: number,
  phase: MonthPhase,
  daysLeft: number,
): BudgetStatus {
  const remaining = amount - spent;
  return {
    amount,
    remaining,
    perDayLeft: daysLeft > 0 && phase !== 'past' ? remaining / daysLeft : null,
    onTrack: phase === 'past' ? spent <= amount : forecast <= amount,
    usedShare: amount > 0 ? spent / amount : 0,
    todayAllowance: phase === 'current' ? (amount - (spent - todaySpent)) / (daysLeft + 1) : null,
  };
}

export function monthStats(params: {
  expenses: ExpenseLike[];
  month: string;
  today: string;
  display: Currency;
  settings: SettingsMap;
  /** Expenses of the previous month, for the "vs last month" comparison. */
  previous?: ExpenseLike[];
}): MonthStats {
  const { expenses, month, today, display, settings, previous } = params;
  const dim = daysInMonth(month);
  const todayMonth = monthOf(today);
  const phase: MonthPhase = month < todayMonth ? 'past' : month > todayMonth ? 'future' : 'current';
  const todayDay = Number(today.slice(8, 10));
  const daysElapsed = phase === 'past' ? dim : phase === 'current' ? todayDay : 0;
  const daysLeft = phase === 'current' ? dim - todayDay : phase === 'future' ? dim : 0;

  const rate = rateForMonth(month, settings)?.rate ?? null;
  const byDay = new Array<number>(dim).fill(0);
  const cats = {} as Record<CategoryId, CategoryStats>;
  for (const c of CATEGORIES) {
    cats[c.id] = {
      id: c.id,
      amount: 0,
      count: 0,
      share: 0,
      dailyAverage: 0,
      forecast: 0,
      todaySpent: 0,
      byDay: new Array<number>(dim).fill(0),
      activeDays: 0,
      largest: 0,
      budget: null,
      previous: previous ? 0 : null,
    };
  }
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
    const day = Number(e.date.slice(8, 10)) - 1;
    const c = cats[e.category];
    count++;
    spent += v;
    byDay[day] += v;
    c.amount += v;
    c.count++;
    c.byDay[day] += v;
    c.largest = Math.max(c.largest, v);
    if (e.date === today) {
      todaySpent += v;
      c.todaySpent += v;
    }
  }

  let previousSpent: number | null = null;
  if (previous) {
    const prevMonth = addMonths(month, -1);
    const prevRate = rateForMonth(prevMonth, settings)?.rate ?? null;
    // Compare like with like: this month so far against the same days of last month.
    const lastDay = phase === 'current' ? todayDay : 31;
    previousSpent = 0;
    for (const e of previous) {
      if (monthOf(e.date) !== prevMonth || Number(e.date.slice(8, 10)) > lastDay) continue;
      const v = convert(e.amountMinor, e.currency, display, prevRate);
      if (v === null) continue;
      previousSpent += v;
      cats[e.category].previous! += v;
    }
  }

  const avgOver = (total: number) => (daysElapsed > 0 ? total / daysElapsed : 0);
  const forecastOf = (total: number) => (phase === 'past' ? total : phase === 'current' ? avgOver(total) * dim : 0);
  const dailyAverage = avgOver(spent);
  const forecast = forecastOf(spent);

  const plan = budgetForMonth(month, settings);
  const toDisplay = (minor: number) => (plan ? convert(minor, plan.currency, display, rate) : null);

  for (const c of Object.values(cats)) {
    c.share = spent > 0 ? c.amount / spent : 0;
    c.dailyAverage = avgOver(c.amount);
    c.forecast = forecastOf(c.amount);
    c.activeDays = c.byDay.filter((v) => v > 0).length;
    const raw = plan?.categories[c.id];
    const amount = raw ? toDisplay(raw) : null;
    if (amount !== null) c.budget = budgetStatus(amount, c.amount, c.todaySpent, c.forecast, phase, daysLeft);
  }

  const byCategory = Object.values(cats)
    .filter((c) => c.count > 0 || c.budget)
    .sort((a, b) => b.amount - a.amount || (b.budget?.amount ?? 0) - (a.budget?.amount ?? 0));

  const total = plan && plan.total > 0 ? toDisplay(plan.total) : null;
  const budget = total !== null ? budgetStatus(total, spent, todaySpent, forecast, phase, daysLeft) : null;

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
    categories: cats,
    count,
    unconverted,
    budget,
    budgetSourceMonth: plan && !plan.exact ? plan.sourceMonth : null,
    previousSpent,
  };
}

/** Average spend per weekday (Monday first) over the days counted so far. */
export function weekdayAverages(byDay: number[], month: string, daysElapsed: number): number[] {
  const sums = new Array<number>(7).fill(0);
  const counts = new Array<number>(7).fill(0);
  for (let d = 0; d < daysElapsed; d++) {
    const wd = (parseISODate(`${month}-${String(d + 1).padStart(2, '0')}`).getDay() + 6) % 7;
    sums[wd] += byDay[d];
    counts[wd]++;
  }
  return sums.map((s, i) => (counts[i] ? s / counts[i] : 0));
}

/** Relative change, or null when there's nothing to compare with. */
export function change(now: number, before: number | null): number | null {
  if (before === null || before <= 0) return null;
  return (now - before) / before;
}

export interface Insight {
  key: string;
  tone: 'good' | 'bad' | 'neutral';
  category?: CategoryId;
  text: string;
}

/** Short, plain-language observations about the month's categories, most important first. */
export function categoryInsights(s: MonthStats, fmt: (minor: number) => string, max = 4): Insight[] {
  if (s.phase === 'future' || s.count === 0) return [];
  const bad: Insight[] = [];
  const good: Insight[] = [];
  const neutral: Insight[] = [];
  const label = (id: CategoryId) => CATEGORY_BY_ID[id].label;
  const current = s.phase === 'current';

  for (const c of s.byCategory) {
    const b = c.budget;
    if (!b) continue;
    if (b.remaining < 0) {
      bad.push({ key: `over-${c.id}`, tone: 'bad', category: c.id, text: `${label(c.id)} is ${fmt(-b.remaining)} over its budget.` });
    } else if (current && !b.onTrack) {
      bad.push({
        key: `pace-${c.id}`,
        tone: 'bad',
        category: c.id,
        text: `${label(c.id)} is on pace for ${fmt(c.forecast)}, ${fmt(c.forecast - b.amount)} over its budget.`,
      });
    } else if (current && b.perDayLeft !== null && c.count > 0) {
      good.push({
        key: `ok-${c.id}`,
        tone: 'good',
        category: c.id,
        text: `${label(c.id)} is on track: ${fmt(b.remaining)} left, about ${fmt(b.perDayLeft)} a day.`,
      });
    } else if (!current) {
      good.push({ key: `ok-${c.id}`, tone: 'good', category: c.id, text: `${label(c.id)} stayed within its budget.` });
    }
  }

  // Biggest move against the same period last month.
  const moves = s.byCategory
    .map((c) => ({ c, ch: change(c.amount, c.previous) }))
    .filter((m): m is { c: CategoryStats; ch: number } => m.ch !== null && Math.abs(m.ch) >= 0.15)
    .sort((a, b) => Math.abs(b.c.amount - (b.c.previous ?? 0)) - Math.abs(a.c.amount - (a.c.previous ?? 0)));
  const period = current ? 'last month at this point' : 'the month before';
  for (const { c, ch } of moves.slice(0, 2)) {
    const up = ch > 0;
    (up ? bad : good).push({
      key: `move-${c.id}`,
      tone: up ? 'bad' : 'good',
      category: c.id,
      text: `${label(c.id)} is ${up ? 'up' : 'down'} ${Math.round(Math.abs(ch) * 100)}% on ${period}.`,
    });
  }

  const top = s.byCategory.find((c) => c.count > 0);
  if (top && s.count >= 3 && top.share >= 0.4) {
    neutral.push({
      key: `top-${top.id}`,
      tone: 'neutral',
      category: top.id,
      text: `${label(top.id)} is ${Math.round(top.share * 100)}% of your spending.`,
    });
  }

  const frequent = [...s.byCategory].sort((a, b) => b.count - a.count)[0];
  if (frequent && frequent.count >= 5 && frequent.id !== top?.id) {
    neutral.push({
      key: `freq-${frequent.id}`,
      tone: 'neutral',
      category: frequent.id,
      text: `${label(frequent.id)} is your most frequent expense: ${frequent.count} times, ${fmt(frequent.amount / frequent.count)} on average.`,
    });
  }

  // One observation per category keeps the list varied.
  const seen = new Set<CategoryId>();
  return [...bad, ...good, ...neutral]
    .filter((i) => !i.category || (!seen.has(i.category) && (seen.add(i.category), true)))
    .slice(0, max);
}
