// Severity is shown as a text badge with a shape marker, not color alone.
export default function SeverityBadge({ severity }) {
  const variant = severity === 'SEV1' ? 'sev1' : severity === 'SEV2' ? 'sev2' : 'sev3';
  const marker = severity === 'SEV1' ? '▲' : severity === 'SEV2' ? '◆' : '●';
  return (
    <span className={`badge severity-badge severity-badge--${variant}`}>
      <span className="severity-badge__marker" aria-hidden="true">
        {marker}
      </span>
      {severity}
    </span>
  );
}
