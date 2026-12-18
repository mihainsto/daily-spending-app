import { useMemo, useState } from 'react';
import { BarChart } from '../components/BarChart';
import { CategoryIcon } from '../components/CategoryIcon';
import { CurrencyToggle } from '../components/CurrencyToggle';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Page } from '../components/Page';
import { RateBanner } from '../components/RateBanner';
import { useMonthExpenses, useToday } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import { CATEGORY_BY_ID } from '../lib/categories';
import { monthEnd, monthName, monthOf, parseISODate } from '../lib/dates';
import { monthStats } from '../lib/stats';

function StatCard({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value tnum${tone ? ` is-${tone}` : ''}`}>{value}</div>
      {sub ? <div className="stat-sub">{sub}</div> : null}
    </div>
  );
}

export function Stats() {
  const today = useToday();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  const money = useMoney();
  const expenses = useMonthExpenses(month);

  const s = useMemo(
    () => monthStats({ expenses: expenses ?? [], month, today, display: money.display, settings: money.settings }),
    [expenses, month, today, money.display, money.settings],
  );

  const fmt = money.fmt;
  const endLabel = parseISODate(monthEnd(month)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const vsAvg = s.todaySpent - s.dailyAverage;
  const highest = Math.max(0, ...s.byDay);
  const highestDay = s.byDay.indexOf(highest) + 1;
  const b = s.budget;

  let budgetStatus: { text: string; tone: 'good' | 'bad' } | null = null;
  if (b) {
    if (b.remaining < 0) budgetStatus = { text: 'Over Budget', tone: 'bad' };
    else if (s.phase === 'past') budgetStatus = { text: 'Within Budget', tone: 'good' };
    else budgetStatus = b.onTrack ? { text: 'On Track', tone: 'good' } : { text: 'Over Pace', tone: 'bad' };
  }

  return (
    <Page title="Stats" accessory={<CurrencyToggle />}>
      <MonthSwitcher month={month} max={thisMonth} onChange={setMonth} sub={`${s.count} ${s.count === 1 ? 'expense' : 'expenses'}`} />
      <RateBanner count={s.unconverted} />

      <div className="hero-card">
        <div className="hero-top">
          <div className="stat-label">{s.phase === 'current' ? 'Spent So Far' : `Spent in ${monthName(month)}`}</div>
          {budgetStatus ? <span className={`pill is-${budgetStatus.tone}`}>{budgetStatus.text}</span> : null}
        </div>
        <div className="hero-value tnum">{fmt(s.spent)}</div>
        {b ? (
          <>
            <div className="progress" role="progressbar" aria-valuenow={Math.round(b.usedShare * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div
                className={`progress-fill${b.remaining < 0 ? ' is-over' : ''}`}
                style={{ width: `${Math.min(100, b.usedShare * 100)}%` }}
              />
              {s.phase === 'current' ? (
                <div className="progress-marker" style={{ left: `${(s.daysElapsed / s.daysInMonth) * 100}%` }} title="Today" />
              ) : null}
            </div>
            <div className="hero-sub tnum">
              {b.remaining >= 0 ? `${fmt(b.remaining)} left of ${fmt(b.amount)}` : `${fmt(-b.remaining)} over ${fmt(b.amount)} budget`}
            </div>
          </>
        ) : (
          <div className="hero-sub">
            {s.phase === 'current' ? `${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'} left in ${monthName(month)}` : `${s.daysInMonth} days`}
          </div>
        )}
      </div>

      {s.phase === 'future' ? null : (
        <div className="stat-grid">
          <StatCard label="Daily Average" value={fmt(s.dailyAverage)} sub={`over ${s.daysElapsed} ${s.daysElapsed === 1 ? 'day' : 'days'}`} />
          <StatCard
            label={s.phase === 'current' ? 'Forecast' : 'Total'}
            value={fmt(s.forecast)}
            sub={s.phase === 'current' ? `by ${endLabel}` : 'final'}
            tone={b && s.phase === 'current' ? (s.forecast > b.amount ? 'bad' : 'good') : undefined}
          />
          {s.phase === 'current' ? (
            <StatCard
              label="Today"
              value={fmt(s.todaySpent)}
              sub={s.dailyAverage > 0 ? `${fmt(Math.abs(vsAvg))} ${vsAvg > 0 ? 'above' : 'below'} average` : undefined}
            />
          ) : (
            <StatCard label="Highest Day" value={fmt(highest)} sub={highest > 0 ? `${monthName(month)} ${highestDay}` : undefined} />
          )}
          {b && s.phase === 'current' ? (
            <StatCard
              label="Left per Day"
              value={b.perDayLeft !== null ? fmt(Math.max(0, b.perDayLeft)) : fmt(Math.max(0, b.remaining))}
              sub={b.perDayLeft !== null ? `for ${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'}` : 'last day'}
              tone={b.remaining < 0 ? 'bad' : undefined}
            />
          ) : (
            <StatCard
              label="Per Expense"
              value={fmt(s.count ? s.spent / s.count : 0)}
              sub={`${s.count} ${s.count === 1 ? 'expense' : 'expenses'}`}
            />
          )}
        </div>
      )}

      {s.phase !== 'future' ? (
        <section className="card">
          <div className="card-title">Daily Spending</div>
          <BarChart
            values={s.byDay}
            todayIndex={s.phase === 'current' ? s.daysElapsed - 1 : -1}
            average={s.dailyAverage}
            averageLabel={`avg ${fmt(s.dailyAverage, { compact: true })}`}
          />
        </section>
      ) : null}

      {s.byCategory.length > 0 ? (
        <section className="card">
          <div className="card-title">Categories</div>
          <div className="stack-bar">
            {s.byCategory.map((c) => (
              <span key={c.id} style={{ flexGrow: c.share, background: CATEGORY_BY_ID[c.id].color }} />
            ))}
          </div>
          <div className="cat-list">
            {s.byCategory.map((c) => (
              <div key={c.id} className="cat-list-row">
                <CategoryIcon id={c.id} size={28} />
                <div className="cat-list-text">
                  <span className="cat-list-label">{CATEGORY_BY_ID[c.id].label}</span>
                  <span className="cat-list-detail">
                    {c.count} {c.count === 1 ? 'expense' : 'expenses'}
                  </span>
                </div>
                <div className="cat-list-amounts tnum">
                  <span>{fmt(c.amount)}</span>
                  <span className="cat-list-detail">{Math.round(c.share * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : s.phase !== 'future' ? (
        <p className="empty">No expenses in {monthName(month)} yet.</p>
      ) : (
        <p className="empty">{monthName(month)} hasn't started yet.</p>
      )}
    </Page>
  );
}
