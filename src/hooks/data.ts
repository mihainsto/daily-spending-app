import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { db, DEFAULT_PREFS, type Expense, type Prefs } from '../db';
import { monthEnd, monthStart, todayISO } from '../lib/dates';
import type { MonthSetting, SettingsMap } from '../lib/fx';

export function usePrefs(): Prefs {
  const row = useLiveQuery(() => db.prefs.get('prefs'), []);
  return useMemo(() => ({ ...DEFAULT_PREFS, ...(row ?? {}) }), [row]);
}

export function useSettings(): { map: SettingsMap; list: MonthSetting[] } {
  const list = useLiveQuery(() => db.monthSettings.toArray(), []);
  return useMemo(() => {
    const sorted = [...(list ?? [])].sort((a, b) => b.month.localeCompare(a.month));
    return { list: sorted, map: new Map(sorted.map((s) => [s.month, s])) };
  }, [list]);
}

/** Expenses between two dates inclusive, newest first. undefined while loading. */
export function useExpensesBetween(start: string, end: string): Expense[] | undefined {
  return useLiveQuery(
    async () => {
      const rows = await db.expenses.where('date').between(start, end, true, true).toArray();
      return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    },
    [start, end],
  );
}

export function useMonthExpenses(month: string): Expense[] | undefined {
  return useExpensesBetween(monthStart(month), monthEnd(month));
}

/** Today's date; updates when the day rolls over or the app returns to the foreground. */
export function useToday(): string {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const check = () => setToday((prev) => (todayISO() === prev ? prev : todayISO()));
    const id = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  return today;
}
