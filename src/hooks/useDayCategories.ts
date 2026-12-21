import { useMemo } from 'react';
import type { Expense } from '../db';
import type { Money } from './useMoney';
import type { CategoryId } from '../lib/categories';
import type { CategoryTotals } from '../components/CategorySplit';

/** Display-currency totals and counts per category for a list of expenses. */
export function useDayCategories(expenses: Expense[] | undefined, money: Money) {
  return useMemo(() => {
    const totals: CategoryTotals = {};
    const counts: Partial<Record<CategoryId, number>> = {};
    for (const e of expenses ?? []) {
      totals[e.category] = (totals[e.category] ?? 0) + (money.toDisplay(e) ?? 0);
      counts[e.category] = (counts[e.category] ?? 0) + 1;
    }
    return { totals, counts };
  }, [expenses, money]);
}
