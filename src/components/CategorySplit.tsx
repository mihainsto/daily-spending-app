import { CATEGORIES, CATEGORY_BY_ID, type CategoryId } from '../lib/categories';

export type CategoryTotals = Partial<Record<CategoryId, number>>;

/** Inline "● 120 ● 40" split of a day's total by category, largest first. */
export function CategorySplit({ totals, fmt }: { totals: CategoryTotals; fmt: (minor: number) => string }) {
  const items = CATEGORIES.filter((c) => (totals[c.id] ?? 0) > 0).sort((a, b) => totals[b.id]! - totals[a.id]!);
  return (
    <span className="cat-split">
      {items.map((c) => (
        <span key={c.id} className="cat-split-item" aria-label={`${c.label} ${fmt(totals[c.id]!)}`}>
          <i style={{ background: c.color }} />
          {c.label} {fmt(totals[c.id]!)}
        </span>
      ))}
    </span>
  );
}

/** Tiny coloured dots for the categories present on a day (calendar cells). */
export function CategoryDots({ totals }: { totals: CategoryTotals }) {
  const ids = CATEGORIES.filter((c) => (totals[c.id] ?? 0) > 0).map((c) => c.id);
  if (!ids.length) return null;
  return (
    <span className="cat-dots" aria-hidden>
      {ids.map((id) => (
        <i key={id} style={{ background: CATEGORY_BY_ID[id].color }} />
      ))}
    </span>
  );
}
