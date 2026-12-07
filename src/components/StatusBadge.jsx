const TONES = {
  ok: 'badge badge-ok',
  warn: 'badge badge-warn',
  neutral: 'badge badge-neutral'
}

export default function StatusBadge({ tone = 'neutral', dot = false, children }) {
  return (
    <span className={TONES[tone] || TONES.neutral}>
      {dot ? <span className="badge-dot" /> : null}
      {children}
    </span>
  )
}
