import { CurrencyToggle } from '../components/CurrencyToggle';
import { Composer } from '../components/Composer';
import { ExpenseList } from '../components/ExpenseList';
import { Page } from '../components/Page';
import { RateBanner } from '../components/RateBanner';
import { addExpense } from '../db';
import { useExpensesBetween, useToday } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import { parseISODate } from '../lib/dates';

export function Today() {
  const today = useToday();
  const money = useMoney();
  const expenses = useExpensesBetween(today, today);
  const total = money.sumDisplay(expenses);
  const missing = (expenses ?? []).filter((e) => money.toDisplay(e) === null).length;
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
