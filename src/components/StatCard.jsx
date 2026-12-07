export default function StatCard({ icon: Icon, label, value, unit, note, tone }) {
  return (
    <div className="stat">
      <div className="stat-label">
        <Icon />
        {label}
      </div>
      <div className="stat-value">
        {value}
        {unit ? <small>{unit}</small> : null}
      </div>
      <div className={'stat-note' + (tone ? ' is-' + tone : '')}>{note}</div>
    </div>
  )
}
