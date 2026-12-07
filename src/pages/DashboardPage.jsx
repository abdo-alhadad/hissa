import { useState } from 'react'
import { api } from '../lib/api.js'
import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { CardIcon, CheckIcon, ClockIcon, UsersIcon } from '../components/icons.jsx'
import { percent, shortDate } from '../lib/format.js'
import Money from '../components/Money.jsx'

export default function DashboardPage({ data, onNavigate, requests = [], reload }) {
  const { summary, sessions, students } = data
  const attendance = percent(summary.present_total, summary.attendance_total)
  const unpaid = students.filter((student) => !student.paid)
  const [temp, setTemp] = useState(null)
  const [resetError, setResetError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const resolve = async (request) => {
    setResetError('')
    setBusyId(request.id)
    try {
      const data = await api.resolveReset(request.id)
      setTemp({ name: request.student_name, password: data.tempPassword })
      await reload()
    } catch (resolveError) {
      setResetError(resolveError.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      {requests.length ? (
        <section className="card">
          <div className="card-head">
            <div>
              <h2>طلبات استرجاع باسورد</h2>
              <span className="muted">طلابك اللي نسوا الباسورد</span>
            </div>
          </div>
          <ul className="list">
            {requests.map((request) => (
              <li key={request.id} className="list-row">
                <div className="list-main">
                  <b>{request.student_name}</b>
                  <span dir="ltr">{request.student_email}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => resolve(request)}
                  disabled={busyId === request.id}
                >
                  {busyId === request.id ? 'لحظة…' : 'باسورد مؤقت'}
                </button>
              </li>
            ))}
          </ul>
          {resetError ? <div className="alert">{resetError}</div> : null}
        </section>
      ) : null}

      {temp ? (
        <section className="card">
          <div className="card-head">
            <div>
              <h2>باسورد مؤقت</h2>
              <span className="muted">قوله للطالب، وهيتطلب يغيّره بعد الدخول</span>
            </div>
          </div>
          <div className="temp-pass">
            <span>
              باسورد مؤقت لـ <b>{temp.name}</b>
            </span>
            <code dir="ltr">{temp.password}</code>
          </div>
        </section>
      ) : null}

      <section className="stats">
        <StatCard
          icon={UsersIcon}
          label="الطلاب"
          value={summary.students}
          note={summary.groups + ' مجموعة'}
        />
        <StatCard
          icon={CheckIcon}
          label="نسبة الحضور"
          value={attendance + '%'}
          note={
            <span className="inline-num">
              {summary.present_total} / {summary.attendance_total}
            </span>
          }
          tone={attendance >= 75 ? 'ok' : 'warn'}
        />
        <StatCard
          icon={CardIcon}
          label="تحصيل الشهر"
          value={<Money value={summary.income} />}
          note={<span className="inline-num">{summary.paid} طلاب دفعوا</span>}
        />
        <StatCard
          icon={ClockIcon}
          label="متبقي الشهر"
          value={<Money value={Math.max(0, summary.expected - summary.income)} />}
          note={summary.expected - summary.income > 0 ? 'لسه متحصل' : 'اتحصل بالكامل'}
          tone={summary.expected - summary.income > 0 ? 'warn' : 'ok'}
        />
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>آخر الحصص</h2>
            <button type="button" className="link" onClick={() => onNavigate('attendance')}>
              تسجيل حضور
            </button>
          </div>
          {sessions.length ? (
            <ul className="list">
              {sessions.map((session) => (
                <li key={session.id} className="list-row">
                  <div className="list-main">
                    <b>{session.group_name}</b>
                    <span>{shortDate(session.date)}</span>
                  </div>
                  <StatusBadge tone={session.present_count === session.total_count ? 'ok' : 'warn'}>
                    {session.present_count} من {session.total_count}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="مفيش حصص لسه" hint="سجّل أول حصة من صفحة الحضور" />
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>لسه ما دفعوش</h2>
            <button type="button" className="link" onClick={() => onNavigate('payments')}>
              كل المدفوعات
            </button>
          </div>
          {unpaid.length ? (
            <ul className="list">
              {unpaid.slice(0, 6).map((student) => (
                <li key={student.id} className="list-row">
                  <div className="list-main">
                    <b>{student.name}</b>
                    <span>{student.group_name}</span>
                  </div>
                  <span className="amount">
                    <Money value={student.fee} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="الكل دفع" hint="مفيش مستحقات متأخرة الشهر ده" />
          )}
        </section>
      </div>
    </>
  )
}
