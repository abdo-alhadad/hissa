import { EmptyIcon } from './icons.jsx'

export default function EmptyState({ title, hint }) {
  return (
    <div className="empty">
      <EmptyIcon />
      <b>{title}</b>
      {hint ? <span>{hint}</span> : null}
    </div>
  )
}
