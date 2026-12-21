import { useEffect, useMemo, useState } from 'react';
import type { Expense } from '../db';
import { useMoney } from '../hooks/useMoney';
import { CATEGORY_BY_ID, type CategoryId } from '../lib/categories';
import { monthEnd, monthName, parseISODate } from '../lib/dates';
import { change, weekdayAverages, type MonthStats } from '../lib/stats';
import { BarChart } from './BarChart';
import { CategoryIcon } from './CategoryIcon';
import { ExpenseList } from './ExpenseList';
import { Sheet } from './Sheet';
import { budgetTone, StatCard } from './StatCard';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface Props {
  category: CategoryId | null;
  stats: MonthStats;
  expenses: Expense[];
  onClose: () => void;
}

/** Everything about one category in the selected month. */
export function CategorySheet({ category, stats: s, expenses, onClose }: Props) {
  // Keep showing the last category while the sheet animates closed.
  const [id, setId] = useState(category);
  useEffect(() => {
    if (category) setId(category);
  }, [category]);
  const money = useMoney();
  const fmt = money.fmt;

  const largest = useMemo(
    () =>
      expenses
        .filter((e) => e.category === id)
        .map((e) => ({ e, v: money.toDisplay(e) ?? 0 }))
        .sort((a, b) => b.v - a.v)
        .slice(0, 5)
        .map((x) => x.e),
    [expenses, id, money],
  );

  const c = id ? s.categories[id] : null;
  const cat = id ? CATEGORY_BY_ID[id] : null;
  const weekdays = useMemo(() => (c ? weekdayAverages(c.byDay, s.month, s.daysElapsed) : []), [c, s.month, s.daysElapsed]);

  let body = null;
  if (c && cat) {
    const b = c.budget;
    const current = s.phase === 'current';
    const tone = b ? budgetTone(b, s.phase === 'past') : null;
    const ch = change(c.amount, c.previous);
    const wdMax = Math.max(...weekdays, 1);
    const topWd = weekdays.indexOf(Math.max(...weekdays));
    const endLabel = parseISODate(monthEnd(s.month)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    body = (
      <>
        <div className="hero-card">
          <div className="hero-top">
            <div className="stat-label">{current ? 'Spent So Far' : `Spent in ${monthName(s.month)}`}</div>
            {tone ? <span className={`pill is-${tone.tone}`}>{tone.text}</span> : null}
          </div>
          <div className="hero-value tnum">{fmt(c.amount)}</div>
          {b ? (
            <>
              <div className="progress">
                <div
                  className={`progress-fill${b.remaining < 0 ? ' is-over' : ''}`}
                  style={{ width: `${Math.min(100, b.usedShare * 100)}%`, background: b.remaining < 0 ? undefined : cat.color }}
                />
                {current ? <div className="progress-marker" style={{ left: `${(s.daysElapsed / s.daysInMonth) * 100}%` }} /> : null}
              </div>
              <div className="hero-sub tnum">
                {b.remaining >= 0 ? `${fmt(b.remaining)} left of ${fmt(b.amount)}` : `${fmt(-b.remaining)} over ${fmt(b.amount)} budget`}
              </div>
            </>
          ) : (
            <div className="hero-sub tnum">
              {Math.round(c.share * 100)}% of {fmt(s.spent)} total
            </div>
          )}
        </div>

        <div className="stat-grid">
          <StatCard label="Daily Average" value={fmt(c.dailyAverage)} sub={`over ${s.daysElapsed} ${s.daysElapsed === 1 ? 'day' : 'days'}`} />
          <StatCard
            label={current ? 'Forecast' : 'Total'}
            value={fmt(c.forecast)}
            sub={current ? `by ${endLabel}` : 'final'}
            tone={b && current ? (c.forecast > b.amount ? 'bad' : 'good') : undefined}
          />
          {b && current ? (
            <StatCard
              label="Left per Day"
              value={fmt(Math.max(0, b.perDayLeft ?? b.remaining))}
              sub={b.perDayLeft !== null ? `for ${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'}` : 'last day'}
              tone={b.remaining < 0 ? 'bad' : undefined}
            />
          ) : (
            <StatCard label="Share" value={`${Math.round(c.share * 100)}%`} sub="of all spending" />
          )}
          <StatCard label="Per Expense" value={fmt(c.count ? c.amount / c.count : 0)} sub={`${c.count} ${c.count === 1 ? 'expense' : 'expenses'}`} />
          <StatCard
            label="Active Days"
            value={`${c.activeDays} of ${s.daysElapsed}`}
            sub={s.daysElapsed ? `${Math.round((c.activeDays / s.daysElapsed) * 100)}% of days` : undefined}
          />
          <StatCard
            label="vs Last Month"
            value={ch === null ? '—' : `${ch > 0 ? '+' : '−'}${Math.round(Math.abs(ch) * 100)}%`}
            sub={c.previous ? `${fmt(c.previous)} ${current ? 'by this day' : 'in total'}` : 'nothing to compare'}
            tone={ch === null ? undefined : ch > 0 ? 'bad' : 'good'}
          />
        </div>

        {c.count > 0 ? (
          <>
            <section className="card">
              <div className="card-title">Daily {cat.label}</div>
              <BarChart
                values={c.byDay}
                stacks={[{ key: cat.id, color: cat.color, values: c.byDay }]}
                todayIndex={current ? s.daysElapsed - 1 : -1}
                average={c.dailyAverage}
                averageLabel={`avg ${fmt(c.dailyAverage, { compact: true })}`}
                target={b ? { value: b.amount / s.daysInMonth, label: `budget ${fmt(b.amount / s.daysInMonth, { compact: true })}/day` } : undefined}
              />
            </section>

            <section className="card">
              <div className="card-title">
                By Weekday
                <span className="card-title-sub">{weekdays[topWd] > 0 ? `most on ${['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][topWd]}` : ''}</span>
              </div>
              <div className="weekday-chart">
                {weekdays.map((v, i) => (
                  <div key={i} className="weekday-col">
                    <span className="weekday-value tnum">{v > 0 ? fmt(v, { compact: true, bare: true }) : ''}</span>
                    <span className="weekday-track">
                      <span style={{ height: `${(v / wdMax) * 100}%`, background: cat.color }} />
                    </span>
                    <span className={`weekday-label${i >= 5 ? ' is-weekend' : ''}`}>{WEEKDAYS[i]}</span>
                  </div>
                ))}
              </div>
              <div className="card-foot">Average per weekday, counting days with no {cat.label.toLowerCase()} spending.</div>
            </section>

            <section className="group">
              <div className="group-header">Largest Expenses</div>
              <ExpenseList
                expenses={largest}
                detail={(e) => parseISODate(e.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              />
            </section>
          </>
        ) : (
          <p className="empty">No {cat.label.toLowerCase()} expenses in {monthName(s.month)} yet.</p>
        )}
      </>
    );
  }

  return (
    <Sheet
      open={!!category}
      onClose={onClose}
      title={
        cat ? (
          <span className="sheet-title-cat">
            <CategoryIcon id={cat.id} size={22} /> {cat.label}
          </span>
        ) : null
      }
      right={
        <button type="button" className="text-button is-bold" onClick={onClose}>
          Done
        </button>
      }
    >
      {body}
    </Sheet>
  );
}
