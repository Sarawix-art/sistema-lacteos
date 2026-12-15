export default function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'blue',
}) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className={`stat-icon ${tone}`}>
          <Icon />
        </span>
      </div>
      <div>
        <span className="stat-label">{label}</span>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </article>
  )
}
