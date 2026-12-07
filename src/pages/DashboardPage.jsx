import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { CardIcon, CheckIcon, ClockIcon, UsersIcon } from '../components/icons.jsx'
import { percent, shortDate } from '../lib/format.js'
import Money from '../components/Money.jsx'

export default function DashboardPage({ data, onNavigate }) {
  const { summary, sessions, students } = data
  const attendance = percent(summary.present_total, summary.attendance_total)
  const unpaid = students.filter((student) => !student.paid)

  return (
    <>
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
