import { useEffect, useState } from 'react';
import { addExpense } from '../db';
import { useExpensesBetween } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import { dayLabel, parseISODate } from '../lib/dates';
import { Composer } from './Composer';
import { DayBreakdown } from './DayBreakdown';
import { useDayCategories } from '../hooks/useDayCategories';
import { ExpenseList } from './ExpenseList';
import { RateBanner } from './RateBanner';
import { Sheet } from './Sheet';

/** Backfill sheet: add, edit and delete expenses for any day. */
export function DaySheet({ date, onClose }: { date: string | null; onClose: () => void }) {
  const [current, setCurrent] = useState(date);
  useEffect(() => {
    if (date) setCurrent(date);
  }, [date]);
  const d = current ?? '0000-00-00';
  const expenses = useExpensesBetween(d, d);
  const money = useMoney();
  const total = money.sumDisplay(expenses);
  const missing = (expenses ?? []).filter((e) => money.toDisplay(e) === null).length;
  const byCat = useDayCategories(expenses, money);
  const short = current ? parseISODate(current).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

  return (
    <Sheet
      open={!!date}
      onClose={onClose}
      title={current ? dayLabel(current) : ''}
      right={
        <button type="button" className="text-button is-bold" onClick={onClose}>
          Done
        </button>
      }
    >
      {current ? (
        <>
          <div className="day-summary">
            <span className="day-summary-total tnum">{money.fmt(total)}</span>
            <span className="day-summary-meta">
              {expenses?.length ?? 0} {expenses?.length === 1 ? 'expense' : 'expenses'}
            </span>
          </div>
          {expenses && expenses.length > 1 ? (
            <section className="group">
              <div className="group-header">By Category</div>
              <div className="group-body">
                <DayBreakdown totals={byCat.totals} counts={byCat.counts} fmt={money.fmt} />
              </div>
            </section>
          ) : null}
          <Composer
            key={current}
            date={current}
            submitLabel={`Add to ${short}`}
            onSubmit={(v) => void addExpense({ ...v, date: current })}
          />
          {expenses && expenses.length > 0 ? (
            <section className="group">
              <div className="group-header">Expenses</div>
              <RateBanner count={missing} />
              <ExpenseList expenses={expenses} />
            </section>
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}
