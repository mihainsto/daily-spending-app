import { AlertCircle, CheckCircle2, ChevronRight, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BarChart } from '../components/BarChart';
import { CategoryIcon } from '../components/CategoryIcon';
import { CategorySheet } from '../components/CategorySheet';
import { CurrencyToggle } from '../components/CurrencyToggle';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { Page } from '../components/Page';
import { RateBanner } from '../components/RateBanner';
import { budgetTone, StatCard } from '../components/StatCard';
import { useMonthExpenses, useToday } from '../hooks/data';
import { useMoney } from '../hooks/useMoney';
import { CATEGORIES, CATEGORY_BY_ID, type CategoryId } from '../lib/categories';
import { addMonths, monthEnd, monthName, monthOf, parseISODate } from '../lib/dates';
import { categoryInsights, change, monthStats } from '../lib/stats';

const INSIGHT_ICON = { bad: AlertCircle, good: CheckCircle2, neutral: Info };

export function Stats() {
  const today = useToday();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  const [openCat, setOpenCat] = useState<CategoryId | null>(null);
  const money = useMoney();
  const expenses = useMonthExpenses(month);
  const previous = useMonthExpenses(addMonths(month, -1));

  const s = useMemo(
    () =>
      monthStats({
        expenses: expenses ?? [],
        previous: previous ?? [],
        month,
        today,
        display: money.display,
        settings: money.settings,
      }),
    [expenses, previous, month, today, money.display, money.settings],
  );

  const fmt = money.fmt;
  const insights = useMemo(() => categoryInsights(s, (m) => fmt(m)), [s, fmt]);
  const endLabel = parseISODate(monthEnd(month)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const vsAvg = s.todaySpent - s.dailyAverage;
  const highest = Math.max(0, ...s.byDay);
  const highestDay = s.byDay.indexOf(highest) + 1;
  const b = s.budget;
  const budgetStatus = b ? budgetTone(b, s.phase === 'past') : null;
  const overall = change(s.spent, s.previousSpent);
  const usedCats = CATEGORIES.filter((c) => s.categories[c.id].count > 0);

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
              {s.budgetSourceMonth ? ` · ${monthName(s.budgetSourceMonth)}'s budget` : ''}
            </div>
          </>
        ) : (
          <div className="hero-sub">
            {s.phase === 'current' ? `${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'} left in ${monthName(month)}` : `${s.daysInMonth} days`}
          </div>
        )}
        {overall !== null && s.phase !== 'future' ? (
          <div className={`hero-compare ${overall > 0 ? 'is-bad' : 'is-good'}`}>
            {overall > 0 ? '▲' : '▼'} {Math.round(Math.abs(overall) * 100)}% {overall > 0 ? 'more' : 'less'} than{' '}
            {s.phase === 'current' ? 'last month at this point' : `${monthName(addMonths(month, -1))}`}
          </div>
        ) : null}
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

      {insights.length > 0 ? (
        <section className="card">
          <div className="card-title">Insights</div>
          <div className="insights">
            {insights.map((i) => {
              const Icon = INSIGHT_ICON[i.tone];
              return (
                <button
                  key={i.key}
                  type="button"
                  className={`insight is-${i.tone}`}
                  onClick={() => i.category && setOpenCat(i.category)}
                >
                  <Icon size={18} strokeWidth={2.2} className="insight-icon" />
                  <span>{i.text}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {s.phase !== 'future' ? (
        <section className="card">
          <div className="card-title">Daily Spending</div>
          <BarChart
            values={s.byDay}
            stacks={CATEGORIES.map((c) => ({ key: c.id, color: c.color, values: s.categories[c.id].byDay }))}
            todayIndex={s.phase === 'current' ? s.daysElapsed - 1 : -1}
            average={s.dailyAverage}
            averageLabel={`avg ${fmt(s.dailyAverage, { compact: true })}`}
          />
          {usedCats.length > 1 ? (
            <div className="legend">
              {usedCats.map((c) => (
                <span key={c.id}>
                  <i style={{ background: c.color }} />
                  {c.label}
                </span>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {s.byCategory.length > 0 ? (
        <section className="card">
          <div className="card-title">Categories</div>
          {s.spent > 0 ? (
            <div className="stack-bar">
              {s.byCategory
                .filter((c) => c.amount > 0)
                .map((c) => (
                  <span key={c.id} style={{ flexGrow: c.share, background: CATEGORY_BY_ID[c.id].color }} />
                ))}
            </div>
          ) : null}
          <div className="cat-list">
            {s.byCategory.map((c) => {
              const cb = c.budget;
              const tone = cb ? budgetTone(cb, s.phase === 'past') : null;
              const ch = change(c.amount, c.previous);
              return (
                <button key={c.id} type="button" className="cat-list-row is-button" onClick={() => setOpenCat(c.id)}>
                  <CategoryIcon id={c.id} size={28} />
                  <div className="cat-list-text">
                    <span className="cat-list-label">{CATEGORY_BY_ID[c.id].label}</span>
                    <span className="cat-list-detail">
                      {cb
                        ? cb.remaining >= 0
                          ? `${fmt(cb.remaining)} left of ${fmt(cb.amount)}`
                          : `${fmt(-cb.remaining)} over ${fmt(cb.amount)}`
                        : `${c.count} ${c.count === 1 ? 'expense' : 'expenses'} · ${fmt(c.dailyAverage)}/day`}
                    </span>
                    {cb ? (
                      <div className="mini-progress">
                        <span
                          className={cb.remaining < 0 ? 'is-over' : !cb.onTrack ? 'is-warn' : ''}
                          style={{ width: `${Math.min(100, cb.usedShare * 100)}%`, background: cb.remaining < 0 || !cb.onTrack ? undefined : CATEGORY_BY_ID[c.id].color }}
                        />
                        {s.phase === 'current' ? <i style={{ left: `${(s.daysElapsed / s.daysInMonth) * 100}%` }} /> : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="cat-list-amounts tnum">
                    <span>{fmt(c.amount)}</span>
                    {tone && s.phase === 'current' ? (
                      <span className={`cat-list-status is-${tone.tone}`}>{tone.text}</span>
                    ) : (
                      <span className="cat-list-detail">
                        {Math.round(c.share * 100)}%
                        {ch !== null ? (
                          <span className={ch > 0 ? 'is-up' : 'is-down'}>
                            {' '}
                            {ch > 0 ? '▲' : '▼'}
                            {Math.round(Math.abs(ch) * 100)}%
                          </span>
                        ) : null}
                      </span>
                    )}
                  </div>
                  <ChevronRight className="row-chevron" size={16} strokeWidth={2.4} aria-hidden />
                </button>
              );
            })}
          </div>
        </section>
      ) : s.phase !== 'future' ? (
        <p className="empty">No expenses in {monthName(month)} yet.</p>
      ) : (
        <p className="empty">{monthName(month)} hasn't started yet.</p>
      )}

      <CategorySheet category={openCat} stats={s} expenses={expenses ?? []} onClose={() => setOpenCat(null)} />
    </Page>
  );
}
