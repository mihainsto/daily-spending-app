import { useId } from 'react';

export interface BarStack {
  key: string;
  color: string;
  values: number[];
}

interface Props {
  values: number[];
  /** Optional split of each bar into coloured segments (bottom to top). Must sum to values. */
  stacks?: BarStack[];
  /** 0-based index of today, or -1. Days after it are drawn as placeholders. */
  todayIndex: number;
  average: number;
  averageLabel: string;
  /** Optional horizontal target line, e.g. a daily budget. */
  target?: { value: number; label: string };
}

const H = 120;
const SLOT = 10;

/** Daily bars with an average line. Bars are SVG (stretched to width); labels are HTML so text never distorts. */
export function BarChart({ values, stacks, todayIndex, average, averageLabel, target }: Props) {
  const uid = useId().replace(/:/g, '');
  const n = values.length;
  const W = n * SLOT;
  const max = Math.max(average * 1.15, (target?.value ?? 0) * 1.1, ...values, 1);
  const pct = (v: number) => (v / max) * 100;
  const ticks = [1, 8, 15, 22, 29].filter((d) => d <= n);
  const x = (i: number) => i * SLOT + 1.8;
  const bw = SLOT - 3.6;

  return (
    <div className="bar-chart">
      <div className="bar-chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Spending per day">
          {values.map((v, i) => {
            const future = todayIndex >= 0 && i > todayIndex;
            if (future || v <= 0 || !stacks) {
              const h = future ? 2 : Math.max(v > 0 ? 3 : 1.5, (v / max) * H);
              const cls = future ? 'bar is-future' : v <= 0 ? 'bar is-zero' : i === todayIndex ? 'bar is-today' : 'bar';
              return <rect key={i} x={x(i)} width={bw} y={H - h} height={h} rx={1.6} className={cls} />;
            }
            // Stacked bar, clipped to one rounded shape.
            const h = Math.max(3, (v / max) * H);
            let y = H;
            return (
              <g key={i} clipPath={`url(#${uid}-${i})`} className={i === todayIndex ? 'bar-stack is-today' : 'bar-stack'}>
                <clipPath id={`${uid}-${i}`}>
                  <rect x={x(i)} width={bw} y={H - h} height={h} rx={1.6} />
                </clipPath>
                {stacks.map((s) => {
                  const sv = s.values[i];
                  if (!sv) return null;
                  const sh = (sv / v) * h;
                  y -= sh;
                  return <rect key={s.key} x={x(i)} width={bw} y={y} height={sh + 0.3} fill={s.color} />;
                })}
              </g>
            );
          })}
        </svg>
        {target && target.value > 0 ? (
          <div className="target-line" style={{ bottom: `${pct(target.value)}%` }}>
            <span className="target-label tnum">{target.label}</span>
          </div>
        ) : null}
        {average > 0 ? (
          <div className="avg-line" style={{ bottom: `${pct(average)}%` }}>
            <span className="avg-label tnum">{averageLabel}</span>
          </div>
        ) : null}
      </div>
      <div className="bar-chart-ticks">
        {ticks.map((d) => (
          <span key={d} style={{ left: `${((d - 0.5) / n) * 100}%` }}>
            {d}
          </span>
        ))}
        {todayIndex >= 0 && todayIndex < n ? (
          <i className="bar-chart-today" style={{ left: `${((todayIndex + 0.5) / n) * 100}%` }} title="Today" />
        ) : null}
      </div>
    </div>
  );
}
