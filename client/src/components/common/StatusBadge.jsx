const STATUS_STYLE = {
  Open: { variant: 'open', symbol: '●' },
  Investigating: { variant: 'investigating', symbol: '◷' },
  Resolved: { variant: 'resolved', symbol: '✓' },
  Closed: { variant: 'closed', symbol: '■' },
};

export default function StatusBadge({ status }) {
  const { variant, symbol } = STATUS_STYLE[status] || { variant: 'neutral', symbol: '•' };
  return (
    <span className={`badge status-badge status-badge--${variant}`}>
      <span className="status-badge__symbol" aria-hidden="true">
        {symbol}
      </span>
      {status}
    </span>
  );
}
