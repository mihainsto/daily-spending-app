import { describe, expect, it } from 'vitest';
import { rateForMonth, convert, type MonthSetting } from './fx';
import { monthStats, type ExpenseLike } from './stats';

const map = (...s: MonthSetting[]) => new Map(s.map((x) => [x.month, x]));
const e = (date: string, amount: number, currency: 'THB' | 'RON' = 'THB', category: ExpenseLike['category'] = 'food'): ExpenseLike => ({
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
  it('THB to RON divides', () => expect(convert(800, 'THB', 'RON', 8)).toBe(100));
  it('RON to THB multiplies', () => expect(convert(100, 'RON', 'THB', 8)).toBe(800));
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
