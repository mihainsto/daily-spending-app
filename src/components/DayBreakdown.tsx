import { CATEGORIES, type CategoryId } from '../lib/categories';
import { CategoryIcon } from './CategoryIcon';
import type { CategoryTotals } from './CategorySplit';


interface Props {
  totals: CategoryTotals;
  counts?: Partial<Record<CategoryId, number>>;
  fmt: (minor: number) => string;
  /** Per-category budget allowance for the day; categories with one are always shown. */
  allowances?: Partial<Record<CategoryId, number>>;
}

/** A day's spending by category: stacked bar plus one line per category. */
export function DayBreakdown({ totals, counts, fmt, allowances }: Props) {
  const total = CATEGORIES.reduce((a, c) => a + (totals[c.id] ?? 0), 0);
  const rows = CATEGORIES.filter((c) => (totals[c.id] ?? 0) > 0 || allowances?.[c.id] !== undefined).sort(
    (a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0),
  );
  if (!rows.length) return null;

  return (
    <div className="day-breakdown">
      {total > 0 ? (
        <div className="stack-bar is-thin">
          {rows
            .filter((c) => (totals[c.id] ?? 0) > 0)
            .map((c) => (
              <span key={c.id} style={{ flexGrow: totals[c.id]! / total, background: c.color }} />
            ))}
        </div>
      ) : null}
      {rows.map((c) => {
        const spent = totals[c.id] ?? 0;
        const allow = allowances?.[c.id];
        const over = allow !== undefined && spent > Math.max(0, allow);
        const n = counts?.[c.id] ?? 0;
        return (
          <div key={c.id} className="day-breakdown-row">
            <CategoryIcon id={c.id} size={24} />
            <span className="day-breakdown-label">
              {c.label}
              {n > 1 ? <span className="day-breakdown-count"> ×{n}</span> : null}
            </span>
            {allow !== undefined ? (
              <span className={`day-breakdown-allow tnum${over ? ' is-over' : ''}`}>
                {allow >= 100 ? `of ${fmt(Math.floor(allow / 100) * 100)}` : 'no budget left'}
              </span>
            ) : total > 0 ? (
              <span className="day-breakdown-allow tnum">{Math.round((spent / total) * 100)}%</span>
            ) : null}
            <span className={`day-breakdown-amount tnum${over ? ' is-over' : ''}`}>{fmt(spent)}</span>
          </div>
        );
      })}
    </div>
  );
}
