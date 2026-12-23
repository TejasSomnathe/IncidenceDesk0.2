const ROWS = [
  { key: 'SEV1', label: 'SEV1 · Critical', className: 'sev1' },
  { key: 'SEV2', label: 'SEV2 · High', className: 'sev2' },
  { key: 'SEV3', label: 'SEV3 · Normal', className: 'sev3' },
];

/** Simple CSS bar chart for the severity distribution. Data comes from the API. */
export default function SeverityChart({ bySeverity = {} }) {
  const values = ROWS.map((row) => bySeverity[row.key] || 0);
  const total = values.reduce((sum, count) => sum + count, 0);
  const max = Math.max(...values, 1);

  return (
    <div className="bar-chart" role="img" aria-label="Incident count by severity">
      {ROWS.map((row) => {
        const count = bySeverity[row.key] || 0;
        const percentOfTotal = total === 0 ? 0 : Math.round((count / total) * 100);
        const width = Math.round((count / max) * 100);
        return (
          <div className="bar-chart__row" key={row.key}>
            <div className="bar-chart__label">
              <span>{row.label}</span>
              <span className="bar-chart__count">
                {count} {total > 0 && <span className="muted">({percentOfTotal}%)</span>}
              </span>
            </div>
            <div className="bar-chart__track" aria-hidden="true">
              <div className={`bar-chart__fill bar-chart__fill--${row.className}`} style={{ width: `${width}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
