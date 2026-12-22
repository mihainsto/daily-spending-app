import { useMemo, useState } from 'react';
import { CategoryDots, CategorySplit, type CategoryTotals } from '../components/CategorySplit';
import { CurrencyToggle } from '../components/CurrencyToggle';
import { DaySheet } from '../components/DaySheet';
import { Group, Row } from '../components/Group';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Page } from '../components/Page';
import { useMonthExpenses, useToday } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import { rateForMonth } from '../lib/fx';
import { FOREIGN_CURRENCIES } from '../lib/money';
import { dateInMonth, dayLabel, daysInMonth, firstWeekdayMondayFirst, monthName, monthOf } from '../lib/dates';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Month() {
  const today = useToday();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const money = useMoney();
  const expenses = useMonthExpenses(month);
  const rateText = FOREIGN_CURRENCIES.map((c) => {
    const r = rateForMonth(month, money.settings, c);
    if (!r) return null;
    const v = r.rate.toLocaleString(undefined, { maximumFractionDigits: 4 });
    return `1 ${c} = ${v} ฿${r.exact ? '' : ` (${monthName(r.sourceMonth)}'s rate)`}`;
  })
    .filter(Boolean)
    .join(', ');

  const days = useMemo(() => {
    const totals = new Map<string, { total: number; count: number; cats: CategoryTotals }>();
    for (const e of expenses ?? []) {
      const t = totals.get(e.date) ?? { total: 0, count: 0, cats: {} };
      const v = money.toDisplay(e) ?? 0;
      t.total += v;
      t.count++;
      t.cats[e.category] = (t.cats[e.category] ?? 0) + v;
      totals.set(e.date, t);
    }
    return totals;
  }, [expenses, money]);

  const monthTotal = [...days.values()].reduce((a, d) => a + d.total, 0);
  const max = Math.max(0, ...[...days.values()].map((d) => d.total));
  const dim = daysInMonth(month);
  const offset = firstWeekdayMondayFirst(month);

  return (
    <Page title="Calendar" accessory={<CurrencyToggle />}>
      <MonthSwitcher
        month={month}
        max={thisMonth}
        onChange={setMonth}
        sub={`${money.fmt(monthTotal)} · ${days.size} ${days.size === 1 ? 'day' : 'days'} logged`}
      />

      <div className="calendar">
        {WEEKDAYS.map((w, i) => (
          <div key={i} className={`calendar-weekday${i >= 5 ? ' is-weekend' : ''}`}>
            {w}
          </div>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <div key={`b${i}`} />
        ))}
        {Array.from({ length: dim }, (_, i) => {
          const date = dateInMonth(month, i + 1);
          const d = days.get(date);
          const future = date > today;
          const intensity = d && max > 0 ? 0.12 + 0.5 * (d.total / max) : 0;
          return (
            <button
              key={date}
              type="button"
              className={`calendar-day${date === today ? ' is-today' : ''}${d ? ' has-spend' : ''}`}
              disabled={future}
              style={{ ['--k' as string]: `${Math.round(intensity * 100)}%` }}
              onClick={() => setOpenDay(date)}
              aria-label={`${dayLabel(date)}${d ? `, ${money.fmt(d.total)}` : ''}`}
            >
              <span className="calendar-num">{i + 1}</span>
              <span className="calendar-amount tnum">{d ? money.fmt(d.total, { compact: true, bare: true }) : ''}</span>
              {d ? <CategoryDots totals={d.cats} /> : null}
            </button>
          );
        })}
      </div>
      <p className="hint">
        Tap a day to add or edit its expenses.
        {rateText ? ` Rates: ${rateText}.` : ' No exchange rate set yet.'}
      </p>

      {days.size > 0 ? (
        <Group header="Days">
          {[...days.entries()]
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([date, d]) => (
              <Row
                key={date}
                label={dayLabel(date)}
                detail={<CategorySplit totals={d.cats} fmt={(m) => money.fmt(m, { compact: true })} />}
                value={<span className="tnum">{money.fmt(d.total)}</span>}
                chevron
                onClick={() => setOpenDay(date)}
              />
            ))}
        </Group>
      ) : null}

      <DaySheet date={openDay} onClose={() => setOpenDay(null)} />
    </Page>
  );
}
