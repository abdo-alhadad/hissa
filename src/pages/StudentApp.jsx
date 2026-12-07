import { useCallback, useEffect, useRef, useState } from 'react'
import AppShell from '../components/AppShell.jsx'
import Toast from '../components/Toast.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { DashboardIcon, KeyIcon } from '../components/icons.jsx'
import { api } from '../lib/api.js'
import { percent } from '../lib/format.js'
import Money from '../components/Money.jsx'

const NAV = [{ id: 'home', label: 'حصصي', Icon: DashboardIcon }]

export default function StudentApp({ user, onLogout }) {
  const [data, setData] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(null)

  const load = useCallback(async () => {
    try {
      setData(await api.studentOverview())
    } catch (loadError) {
      setError(loadError.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => () => clearTimeout(timer.current), [])

  const notify = (message) => {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2400)
  }

  const join = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.joinGroup(code.trim())
      setCode('')
      await load()
      notify('دخلت المجموعة')
    } catch (joinError) {
      setError(joinError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell
      nav={NAV}
      page="home"
      onNavigate={() => {}}
      user={user}
      onLogout={onLogout}
      title={'أهلاً ' + user.name}
      subtitle="متابعة حضورك ودفعك"
    >
      {!data || data.memberships.length === 0 ? (
      <section className="card">
        <div className="card-head">
          <div>
            <h2>دخول بمجموعة</h2>
            <span className="muted">خد الكود من المدرّس واكتبه هنا</span>
          </div>
        </div>
        <form className="inline-form" onSubmit={join}>
          <div className="field">
            <span>كود المجموعة</span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="ABC123"
              dir="ltr"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <KeyIcon />
            {busy ? 'بيدخل…' : 'دخول'}
          </button>
        </form>
        {error ? <div className="alert">{error}</div> : null}
      </section>
      ) : null}

      {!data ? (
        <div className="loading-block">
          <span className="spinner" />
        </div>
      ) : data.memberships.length ? (
        <div className="grid-cards">
          {data.memberships.map((item) => (
            <section key={item.student_id} className="card group-card">
              <div className="card-head">
                <div>
                  <h2>{item.group_name}</h2>
                  <span className="muted">{item.teacher_name}</span>
                </div>
                <StatusBadge tone={item.paid ? 'ok' : 'warn'} dot>
                  {item.paid ? 'دفعت' : 'مستحق'}
                </StatusBadge>
              </div>
              <div className="student-code-row">
                <span>كودك الشخصي</span>
                <code dir="ltr">{item.code}</code>
              </div>
              <div className="mini-stats">
                <div>
                  <span>نسبة الحضور</span>
                  <b>{item.total ? percent(item.present, item.total) + '%' : 'لسه'}</b>
                </div>
                <div>
                  <span>حضر</span>
                  <b>{item.present}</b>
                </div>
                <div>
                  <span>غاب</span>
                  <b>{item.total - item.present}</b>
                </div>
                <div>
                  <span>الاشتراك</span>
                  <b>
                    <Money value={item.fee} />
                  </b>
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="card">
          <EmptyState title="انت مش في مجموعة" hint="اكتب كود المجموعة فوق" />
        </section>
      )}

      <Toast message={toast} />
    </AppShell>
  )
}
