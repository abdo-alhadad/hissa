import { useState } from 'react'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import Money from '../components/Money.jsx'
import { api } from '../lib/api.js'
import { monthName } from '../lib/format.js'

export default function PaymentsPage({ data, reload, notify }) {
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  const expected = data.students.reduce((total, student) => total + Number(student.fee), 0)
  const collected = data.students.reduce((total, student) => total + Number(student.paid_amount || 0), 0)
  const remaining = Math.max(0, expected - collected)

  const collect = async (student) => {
    setBusyId(student.id)
    setError('')
    try {
      await api.collectPayment(student.id)
      await reload()
      notify('تم تسجيل دفع ' + student.name)
    } catch (collectError) {
      setError(collectError.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>تحصيل {monthName()}</h2>
          <span className="muted">
            المطلوب <Money value={expected} /> · اتجمع <Money value={collected} /> · الباقي{' '}
            <Money value={remaining} />
          </span>
        </div>
        <StatusBadge tone={remaining === 0 && expected > 0 ? 'ok' : 'warn'}>
          {data.summary.paid} مدفوع
        </StatusBadge>
      </div>

      {error ? <div className="alert">{error}</div> : null}

      {data.students.length ? (
        <ul className="list">
          {data.students.map((student) => (
            <li key={student.id} className="list-row">
              <div className="list-main">
                <b>{student.name}</b>
                <span>
                  {student.grade_name || student.group_name} · المطلوب{' '}
                  <Money value={student.fee} />
                </span>
              </div>
              <div className="pay-cell">
                {student.paid ? (
                  <StatusBadge tone="ok" dot>
                    دفع <Money value={student.paid_amount} />
                  </StatusBadge>
                ) : (
                  <>
                    <span className="amount muted-text">
                      الباقي <Money value={student.fee} />
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => collect(student)}
                      disabled={busyId === student.id}
                    >
                      {busyId === student.id ? '…' : 'تسجيل دفع'}
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="مفيش طلاب" hint="ضيف طلاب الأول من صفحة الطلاب" />
      )}
    </section>
  )
}
