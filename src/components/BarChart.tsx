interface Props {
  values: number[];
  /** 0-based index of today, or -1. Days after it are drawn as placeholders. */
  todayIndex: number;
  average: number;
  averageLabel: string;
}

const H = 120;

/** Daily bars with an average line. Bars are SVG (stretched to width); labels are HTML so text never distorts. */
export function BarChart({ values, todayIndex, average, averageLabel }: Props) {
  const n = values.length;
  const slot = 10;
  const W = n * slot;
  const max = Math.max(average * 1.15, ...values, 1);
  const avgPct = (average / max) * 100;
  const ticks = [1, 8, 15, 22, 29].filter((d) => d <= n);

  return (
    <div className="bar-chart">
      <div className="bar-chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Spending per day">
          {values.map((v, i) => {
            const future = todayIndex >= 0 && i > todayIndex;
            const h = future ? 2 : Math.max(v > 0 ? 3 : 1.5, (v / max) * H);
            return (
              <rect
                key={i}
                x={i * slot + 1.8}
                width={slot - 3.6}
                y={H - h}
                height={h}
                rx={1.6}
                className={future ? 'bar is-future' : i === todayIndex ? 'bar is-today' : v > 0 ? 'bar' : 'bar is-zero'}
              />
            );
          })}
        </svg>
        {average > 0 ? (
          <div className="avg-line" style={{ bottom: `${avgPct}%` }}>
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
      </div>
    </div>
  );
}
