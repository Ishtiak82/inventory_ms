
/** Vertical bar chart */
export function BarChart({
  data = [],
  color = '#2563eb',
  format = v => v
}) {
  if (!data.length) {
    return <p className="muted">No data yet.</p>;
  }

  const max = Math.max(...data.map(d => d.value), 1);

  return (
    <div className="bars">
      {data.map((d, i) => {
        const pct = Math.max(0, (d.value / max) * 100);

        return (
          <div
            key={`${d.label}-${i}`}
            className="bar-col"
            title={`${d.label}: ${format(d.value)}`}
          >
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  height: `${pct}%`,
                  background: color
                }}
              />
            </div>

            <span className="bar-label">
              {d.label.slice(-2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal ranked chart */
export function RankedBars({
  data = [],
  color = '#16a34a',
  format = v => v
}) {
  if (!data.length) {
    return <p className="muted">No data yet.</p>;
  }

  const max = Math.max(...data.map(d => d.value), 1);

  return (
    <div className="ranked-bars">
      {data.map(d => (
        <div
          key={d.label}
          className="rb-row"
          title={`${d.label}: ${format(d.value)}`}
        >
          <span className="rb-label">
            {d.label}
          </span>

          <div className="rb-track">
            <div
              className="rb-fill"
              style={{
                width: `${Math.max(0, (d.value / max) * 100)}%`,
                background: color
              }}
            />
          </div>

          <span className="rb-value">
            {format(d.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Donut chart */
export function Donut({
  data = [],
  format = v => v
}) {
  const total = data.reduce(
    (s, d) => s + d.value,
    0
  );

  if (!total) {
    return <p className="muted">No data yet.</p>;
  }

  const colors = [
    '#2563eb',
    '#16a34a',
    '#f59e0b',
    '#ef4444',
    '#8b5cf6',
    '#06b6d4',
    '#84cc16',
    '#ec4899'
  ];

  let acc = 0;

  const r = 42;
  const cx = 60;
  const cy = 60;
  const stroke = 16;
  const C = 2 * Math.PI * r;

  return (
    <div className="donut-wrap">

      <div className="donut-chart-container">
        <svg
          viewBox="0 0 120 120"
          role="img"
          aria-label="Category revenue distribution"
          className="donut-svg"
        >
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth={stroke}
          />

          {data.map((d, i) => {
            const frac = d.value / total;
            const dash = frac * C;
            const off = -acc * C;

            acc += frac;

            return (
              <circle
                key={d.label}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={colors[i % colors.length]}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={off}
                transform={`rotate(-90 ${cx} ${cy})`}
              >
                <title>
                  {`${d.label}: ${format(d.value)} (${(frac * 100).toFixed(1)}%)`}
                </title>
              </circle>
            );
          })}
        </svg>

        <div className="donut-center">
          <strong>{format(total)}</strong>
          <span>Total Revenue</span>
        </div>
      </div>

      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.label}>
            <span
              className="dot"
              style={{
                background: colors[i % colors.length]
              }}
            />

            <span className="legend-name">
              {d.label}
            </span>

            <b>{format(d.value)}</b>
          </li>
        ))}
      </ul>

    </div>
  );
}
