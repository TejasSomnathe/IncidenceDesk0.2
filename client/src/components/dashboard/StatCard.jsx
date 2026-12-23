export default function StatCard({ label, value, hint, tone = 'neutral', accent }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <p className="stat-card__label">{label}</p>
        {accent && <span className="stat-card__accent" aria-hidden="true" />}
      </div>
      <p className="stat-card__value">{value}</p>
      {hint && <p className="stat-card__hint">{hint}</p>}
    </article>
  );
}
