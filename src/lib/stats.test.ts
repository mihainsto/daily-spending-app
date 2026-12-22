import { describe, expect, it } from 'vitest';
import { budgetForMonth, rateForMonth, ratesForMonth, convert, usableCurrencies, type MonthSetting } from './fx';
import { categoryInsights, change, monthStats, weekdayAverages, type ExpenseLike } from './stats';

const map = (...s: MonthSetting[]) => new Map(s.map((x) => [x.month, x]));
const e = (date: string, amount: number, currency: ExpenseLike['currency'] = 'THB', category: ExpenseLike['category'] = 'food'): ExpenseLike => ({
  date,
  amountMinor: amount * 100,
  currency,
  category,
});

describe('rateForMonth', () => {
  const s = map({ month: '2026-10', ronToThb: 7 }, { month: '2026-12', ronToThb: 8 });
  it('uses the exact month', () => expect(rateForMonth('2026-12', s)).toEqual({ rate: 8, sourceMonth: '2026-12', exact: true }));
  it('falls back to the earlier month', () => expect(rateForMonth('2026-11', s)?.sourceMonth).toBe('2026-10'));
  it('falls back to a later month when nothing earlier', () => expect(rateForMonth('2026-01', s)?.sourceMonth).toBe('2026-10'));
  it('null when none', () => expect(rateForMonth('2026-01', map())).toBeNull());
  it('ignores months without a rate', () =>
    expect(rateForMonth('2026-12', map({ month: '2026-12', budgetMinor: 100 }))).toBeNull());
});

describe('convert', () => {
  it('THB to RON divides', () => expect(convert(800, 'THB', 'RON', { RON: 8 })).toBe(100));
  it('RON to THB multiplies', () => expect(convert(100, 'RON', 'THB', { RON: 8 })).toBe(800));
  it('same currency needs no rate', () => expect(convert(5, 'RON', 'RON', null)).toBe(5));
  it('null without rate', () => expect(convert(5, 'RON', 'THB', null)).toBeNull());
});

describe('monthStats', () => {
  const settings = map({ month: '2026-12', ronToThb: 8 });

  it('current month: average over elapsed days incl. zero days, forecast over the month', () => {
    const s = monthStats({
      expenses: [e('2026-12-01', 100), e('2026-12-05', 200), e('2026-12-10', 300), e('2026-11-30', 999)],
      month: '2026-12',
      today: '2026-12-10',
      display: 'THB',
      settings,
    });
    expect(s.phase).toBe('current');
    expect(s.spent).toBe(60000);
    expect(s.daysElapsed).toBe(10);
    expect(s.daysLeft).toBe(21);
    expect(s.dailyAverage).toBe(6000);
    expect(s.forecast).toBe(6000 * 31);
    expect(s.todaySpent).toBe(30000);
    expect(s.byDay[4]).toBe(20000);
    expect(s.count).toBe(3);
  });

  it('first day of the month', () => {
    const s = monthStats({ expenses: [e('2026-12-01', 50)], month: '2026-12', today: '2026-12-01', display: 'THB', settings });
    expect(s.dailyAverage).toBe(5000);
    expect(s.forecast).toBe(5000 * 31);
  });

  it('past month: forecast equals actual, average over all days', () => {
    const s = monthStats({ expenses: [e('2026-11-03', 300)], month: '2026-11', today: '2026-12-10', display: 'THB', settings });
    expect(s.phase).toBe('past');
    expect(s.forecast).toBe(30000);
    expect(s.dailyAverage).toBe(1000);
    expect(s.daysLeft).toBe(0);
  });

  it('future month is empty', () => {
    const s = monthStats({ expenses: [], month: '2027-01', today: '2026-12-10', display: 'THB', settings });
    expect(s.phase).toBe('future');
    expect(s.dailyAverage).toBe(0);
    expect(s.forecast).toBe(0);
  });

  it('mixes currencies using the month rate', () => {
    const s = monthStats({
      expenses: [e('2026-12-01', 80, 'THB'), e('2026-12-02', 10, 'RON')],
      month: '2026-12',
      today: '2026-12-31',
      display: 'RON',
      settings,
    });
    expect(s.spent).toBe(2000); // 10 + 10 RON
  });

  it('counts unconverted expenses when no rate exists', () => {
    const s = monthStats({
      expenses: [e('2026-12-01', 80, 'THB'), e('2026-12-02', 10, 'RON')],
      month: '2026-12',
      today: '2026-12-31',
      display: 'THB',
      settings: map(),
    });
    expect(s.spent).toBe(8000);
    expect(s.unconverted).toBe(1);
  });

  it('category breakdown sorted by amount with shares', () => {
    const s = monthStats({
      expenses: [e('2026-12-01', 100, 'THB', 'food'), e('2026-12-02', 300, 'THB', 'transport')],
      month: '2026-12',
      today: '2026-12-31',
      display: 'THB',
      settings,
    });
    expect(s.byCategory.map((c) => c.id)).toEqual(['transport', 'food']);
    expect(s.byCategory[0].share).toBe(0.75);
  });

  it('budget pace and remaining, budget in another currency', () => {
    const s = monthStats({
      expenses: [e('2026-12-01', 1000)],
      month: '2026-12',
      today: '2026-12-10',
      display: 'THB',
      settings: map({ month: '2026-12', ronToThb: 8, budgetMinor: 500 * 100, budgetCurrency: 'RON' }),
    });
    expect(s.budget?.amount).toBe(400000); // 500 RON = 4000 THB
    expect(s.budget?.remaining).toBe(300000);
    expect(s.budget?.perDayLeft).toBeCloseTo(300000 / 21);
    expect(s.budget?.onTrack).toBe(true); // forecast 3100 <= 4000
    const over = monthStats({
      expenses: [e('2026-12-01', 2000)],
      month: '2026-12',
      today: '2026-12-10',
      display: 'THB',
      settings: map({ month: '2026-12', ronToThb: 8, budgetMinor: 4000 * 100, budgetCurrency: 'THB' }),
    });
    expect(over.budget?.onTrack).toBe(false); // forecast 6200 > 4000
  });
});

describe('budgetForMonth', () => {
  it('uses the month own budget', () => {
    const b = budgetForMonth('2026-12', map({ month: '2026-12', budgetMinor: 1000, budgetCurrency: 'RON' }));
    expect(b).toMatchObject({ total: 1000, currency: 'RON', exact: true, totalIsSum: false });
  });
  it('carries forward from the most recent earlier month, never backward', () => {
    const s = map(
      { month: '2026-10', budgetMinor: 100 },
      { month: '2026-11', ronToThb: 8 },
      { month: '2026-12', categoryBudgets: { food: 300 } },
    );
    expect(budgetForMonth('2026-11', s)?.sourceMonth).toBe('2026-10');
    expect(budgetForMonth('2027-02', s)?.sourceMonth).toBe('2026-12');
    expect(budgetForMonth('2026-09', s)).toBeNull();
  });
  it('totals category budgets when no total is set, ignoring zeros', () => {
    const b = budgetForMonth('2026-12', map({ month: '2026-12', categoryBudgets: { food: 300, transport: 200, other: 0 } }));
    expect(b).toMatchObject({ total: 500, totalIsSum: true, categories: { food: 300, transport: 200 } });
  });
});

describe('category stats', () => {
  const settings = map({
    month: '2026-12',
    ronToThb: 8,
    budgetCurrency: 'THB',
    categoryBudgets: { food: 3100 * 100, transport: 1000 * 100 },
  });
  const expenses = [
    e('2026-12-01', 100, 'THB', 'food'),
    e('2026-12-10', 200, 'THB', 'food'),
    e('2026-12-10', 50, 'THB', 'transport'),
    e('2026-12-03', 600, 'THB', 'transport'),
    e('2026-12-04', 40, 'THB', 'groceries'),
  ];
  const s = monthStats({ expenses, month: '2026-12', today: '2026-12-10', display: 'THB', settings });

  it('per-category average, forecast, active days and largest', () => {
    const food = s.categories.food;
    expect(food.amount).toBe(30000);
    expect(food.dailyAverage).toBe(3000);
    expect(food.forecast).toBe(3000 * 31);
    expect(food.activeDays).toBe(2);
    expect(food.largest).toBe(20000);
    expect(food.todaySpent).toBe(20000);
    expect(food.byDay[9]).toBe(20000);
  });

  it('total budget is the sum of category budgets', () => {
    expect(s.budget?.amount).toBe(4100 * 100);
  });

  it('category budget status and today allowance', () => {
    const food = s.categories.food.budget!;
    expect(food.remaining).toBe(280000);
    expect(food.onTrack).toBe(true); // forecast 930 <= 3100
    // (3100 - 100 spent before today) / (21 days left + today)
    expect(food.todayAllowance).toBeCloseTo(300000 / 22);
    const transport = s.categories.transport.budget!;
    expect(transport.onTrack).toBe(false); // 650 / 10 * 31 = 2015 > 1000
    expect(s.categories.groceries.budget).toBeNull();
  });

  it('lists categories with spending or a budget, largest first', () => {
    expect(s.byCategory.map((c) => c.id)).toEqual(['transport', 'food', 'groceries']);
    const withBudgetOnly = monthStats({ expenses: [], month: '2026-12', today: '2026-12-10', display: 'THB', settings });
    expect(withBudgetOnly.byCategory.map((c) => c.id)).toEqual(['food', 'transport']);
  });

  it('compares with the same days of the previous month', () => {
    const withPrev = monthStats({
      expenses,
      month: '2026-12',
      today: '2026-12-10',
      display: 'THB',
      settings,
      previous: [e('2026-11-05', 100, 'THB', 'food'), e('2026-11-20', 900, 'THB', 'food'), e('2026-11-02', 10, 'RON', 'transport')],
    });
    expect(withPrev.categories.food.previous).toBe(10000); // the 20th is after "today"
    expect(withPrev.categories.transport.previous).toBe(8000); // 10 RON at the fallback rate
    expect(withPrev.previousSpent).toBe(18000);
    expect(s.previousSpent).toBeNull();
  });

  it('insights put problems first', () => {
    const fmt = (m: number) => String(Math.round(m / 100));
    const list = categoryInsights(s, fmt);
    expect(list[0]).toMatchObject({ tone: 'bad', category: 'transport' });
    expect(list[0].text).toBe('Transport is on pace for 2015, 1015 over its budget.');
    expect(list.some((i) => i.key === 'ok-food')).toBe(true);
  });
});

describe('helpers', () => {
  it('change', () => {
    expect(change(150, 100)).toBe(0.5);
    expect(change(150, 0)).toBeNull();
    expect(change(150, null)).toBeNull();
  });
  it('weekdayAverages, Monday first', () => {
    // 2026-12-01 is a Tuesday.
    const byDay = new Array(31).fill(0);
    byDay[0] = 100; // Tue 1
    byDay[7] = 300; // Tue 8
    const avg = weekdayAverages(byDay, '2026-12', 8);
    expect(avg[1]).toBe(200);
    expect(avg[0]).toBe(0); // Monday the 7th
  });
});

describe('USD', () => {
  it('converts across currencies via THB', () => {
    const rates = { RON: 8, USD: 32 };
    expect(convert(100, 'USD', 'THB', rates)).toBe(3200);
    expect(convert(3200, 'THB', 'USD', rates)).toBe(100);
    expect(convert(100, 'USD', 'RON', rates)).toBe(400); // 1 USD = 4 RON
    expect(convert(100, 'USD', 'RON', { RON: 8 })).toBeNull();
  });
  it('each currency falls back to its own most recent rate', () => {
    const s = map({ month: '2026-10', ronToThb: 7, usdToThb: 33 }, { month: '2026-12', ronToThb: 8 });
    expect(ratesForMonth('2026-12', s)).toEqual({ THB: 1, RON: 8, USD: 33 });
    expect(rateForMonth('2026-12', s, 'USD')).toEqual({ rate: 33, sourceMonth: '2026-10', exact: false });
  });
  it('usable currencies only include ones with a rate', () => {
    expect(usableCurrencies(map({ month: '2026-12', ronToThb: 8 }))).toEqual(['THB', 'RON']);
    expect(usableCurrencies(map({ month: '2026-12', ronToThb: 8 }, { month: '2026-11', usdToThb: 33 }))).toEqual(['THB', 'RON', 'USD']);
  });
  it('stats mix USD, RON and THB expenses', () => {
    const s = monthStats({
      expenses: [e('2026-12-01', 10, 'USD'), e('2026-12-01', 10, 'RON'), e('2026-12-01', 100, 'THB')],
      month: '2026-12',
      today: '2026-12-31',
      display: 'USD',
      settings: map({ month: '2026-12', ronToThb: 8, usdToThb: 32 }),
    });
    // 10 USD + 80 THB (2.5 USD) + 100 THB (3.125 USD)
    expect(s.spent).toBeCloseTo(1562.5);
  });
});
