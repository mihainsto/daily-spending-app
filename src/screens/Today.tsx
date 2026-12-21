import { useMemo } from 'react';
import { CurrencyToggle } from '../components/CurrencyToggle';
import { DayBreakdown } from '../components/DayBreakdown';
import { Composer } from '../components/Composer';
import { ExpenseList } from '../components/ExpenseList';
import { Page } from '../components/Page';
import { RateBanner } from '../components/RateBanner';
import { addExpense } from '../db';
import { useExpensesBetween, useMonthExpenses, useToday } from '../hooks/data';
import { useDayCategories } from '../hooks/useDayCategories';
import { useMoney } from '../hooks/useMoney';
import type { CategoryId } from '../lib/categories';
import { monthOf, parseISODate } from '../lib/dates';
import { monthStats } from '../lib/stats';

export function Today() {
  const today = useToday();
  const money = useMoney();
  const expenses = useExpensesBetween(today, today);
  const total = money.sumDisplay(expenses);
  const missing = (expenses ?? []).filter((e) => money.toDisplay(e) === null).length;
  const byCat = useDayCategories(expenses, money);
  const monthExpenses = useMonthExpenses(monthOf(today));
  const allowances = useMemo(() => {
    const s = monthStats({
      expenses: monthExpenses ?? [],
      month: monthOf(today),
      today,
      display: money.display,
      settings: money.settings,
    });
    const out: Partial<Record<CategoryId, number>> = {};
    for (const c of Object.values(s.categories)) {
      if (c.budget?.todayAllowance != null) out[c.id] = c.budget.todayAllowance;
    }
    return out;
  }, [monthExpenses, today, money.display, money.settings]);
  const hasAllowances = Object.keys(allowances).length > 0;
  const dateText = parseISODate(today).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <Page
      title="Today"
      accessory={<CurrencyToggle />}
      subtitle={
        <>
          <span className="today-total tnum">{money.fmt(total)}</span>
          <span className="today-meta">
            {' '}
            spent · {dateText}
          </span>
        </>
      }
    >
      <Composer date={today} onSubmit={(v) => void addExpense({ ...v, date: today })} />

      {Object.keys(byCat.totals).length > 1 || hasAllowances ? (
        <section className="group">
          <div className="group-header">By Category</div>
          <div className="group-body">
            <DayBreakdown totals={byCat.totals} counts={byCat.counts} fmt={money.fmt} allowances={allowances} />
          </div>
          {hasAllowances ? (
            <div className="group-footer">“of” is what each budgeted category can take today and still stay on budget for the month.</div>
          ) : null}
        </section>
      ) : null}

      {expenses && expenses.length > 0 ? (
        <section className="group">
          <div className="group-header">
            Today's Expenses <span className="group-header-count">{expenses.length}</span>
          </div>
          <RateBanner count={missing} />
          <ExpenseList
            expenses={expenses}
            detail={(e) => new Date(e.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
          />
          <div className="group-footer">Swipe left on an expense to delete it, tap to edit.</div>
        </section>
      ) : null}
    </Page>
  );
}
