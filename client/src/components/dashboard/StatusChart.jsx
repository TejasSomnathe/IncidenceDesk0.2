const SEGMENTS = [
  { key: 'Open', countKey: 'openCount', className: 'open', symbol: '●' },
  { key: 'Investigating', countKey: 'investigatingCount', className: 'investigating', symbol: '◷' },
  { key: 'Resolved', countKey: 'resolvedCount', className: 'resolved', symbol: '✓' },
  { key: 'Closed', countKey: 'closedCount', className: 'closed', symbol: '■' },
];

/** Stacked status distribution bar with a labelled legend. */
export default function StatusChart({ summary }) {
  const total = SEGMENTS.reduce((sum, segment) => sum + (summary[segment.countKey] || 0), 0);

  return (
    <div className="status-chart">
      <div className="status-chart__bar" role="img" aria-label="Incident status distribution">
        {total === 0 ? (
          <span className="status-chart__empty">No incidents yet</span>
        ) : (
          SEGMENTS.map((segment) => {
            const count = summary[segment.countKey] || 0;
            if (count === 0) return null;
            return (
              <span
                key={segment.key}
                className={`status-chart__segment status-chart__segment--${segment.className}`}
                style={{ width: `${(count / total) * 100}%` }}
                title={`${segment.key}: ${count}`}
              >
                {count}
              </span>
            );
          })
        )}
      </div>
      <ul className="status-chart__legend">
        {SEGMENTS.map((segment) => (
          <li key={segment.key}>
            <span className={`legend-dot legend-dot--${segment.className}`} aria-hidden="true">
              {segment.symbol}
            </span>
            <span className="status-chart__legend-label">{segment.key}</span>
            <span className="status-chart__legend-count">{summary[segment.countKey] || 0}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
