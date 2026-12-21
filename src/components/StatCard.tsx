export function StatCard({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value tnum${tone ? ` is-${tone}` : ''}`}>{value}</div>
      {sub ? <div className="stat-sub">{sub}</div> : null}
    </div>
  );
}

export type BudgetTone = { text: string; tone: 'good' | 'bad' };

/** Status pill text for a budget. */
export function budgetTone(b: { remaining: number; onTrack: boolean }, past: boolean): BudgetTone {
  if (b.remaining < 0) return { text: 'Over Budget', tone: 'bad' };
  if (past) return { text: 'Within Budget', tone: 'good' };
  return b.onTrack ? { text: 'On Track', tone: 'good' } : { text: 'Over Pace', tone: 'bad' };
}
