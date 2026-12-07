import { useCallback, useEffect, useRef, useState } from 'react'

const money = (n) => Number(n || 0).toLocaleString('en-US')
const initials = (name) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('')
const longDate = (d) =>
  new Date(d).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = (d) =>
  new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })
const monthName = () =>
  new Date().toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })

async function req(path, options = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'content-type': 'application/json' },
    ...options
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'السيرفر مش راضي ينفذ الطلب')
  return data
}

const TITLES = {
  dashboard: ['لوحة التحكم', 'نظرة سريعة على شغل النهاردة'],
  students: ['الطلاب', 'كل طالب وبياناته في مكان واحد'],
  attendance: ['الحضور', 'علّم اللي حاضر في ثانية'],
  payments: ['المدفوعات', 'مين دفع الشهر ده ومين لسه']
}

/* ---------------- sidebar ---------------- */
function Sidebar({ page, go }) {
  const items = [
    ['dashboard', '▤', 'لوحة التحكم'],
    ['students', '◍', 'الطلاب'],
    ['attendance', '✓', 'الحضور'],
    ['payments', '﷼', 'المدفوعات']
  ]
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">ح</span>
        <div className="brand-text">
          <strong>حِصّة</strong>
          <small>إدارة الدروس</small>
        </div>
      </div>
      <nav className="nav">
        {items.map(([id, ic, label]) => (
          <button
            key={id}
            className={'nav-btn' + (page === id ? ' active' : '')}
            onClick={() => go(id)}
          >
            <span className="ic">{ic}</span> {label}
          </button>
        ))}
      </nav>
      <div className="side-foot">
        <div className="term">الترم الأول · 2026</div>
        <div className="srv">
          <span className="dot2" /> البيانات محفوظة على السيرفر
        </div>
      </div>
    </aside>
  )
}

/* ---------------- chart ---------------- */
function Chart({ weeks }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const W = canvas.width
    const H = canvas.height
    ctx.clearRect(0, 0, W, H)
    if (!weeks.length) return

    const pad = { top: 20, bottom: 30, left: 10, right: 10 }
    const innerW = W - pad.left - pad.right
    const innerH = H - pad.top - pad.bottom
    const max = Math.max(4, ...weeks.map((w) => w.total_count))
    const barW = Math.min(62, (innerW - 40) / weeks.length - 12)
    const gap = (innerW - barW * weeks.length) / Math.max(1, weeks.length - 1)

    ctx.strokeStyle = '#eef1f8'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (innerH / 4) * i
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }

    weeks.forEach((week, i) => {
      const x = pad.left + i * (barW + gap)
      const h = Math.max(6, (week.present_count / max) * innerH)
      const y = pad.top + innerH - h

      const grad = ctx.createLinearGradient(0, y, 0, y + h)
      grad.addColorStop(0, '#6366f1')
      grad.addColorStop(1, '#a5b4fc')
      ctx.fillStyle = grad
      roundRect(ctx, x, y, barW, h, 10)
      ctx.fill()

      ctx.fillStyle = '#6b7a90'
      ctx.font = '13px "Segoe UI", Tahoma, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(shortDate(week.date), x + barW / 2, H - 8)

      ctx.fillStyle = '#0e1729'
      ctx.font = 'bold 12.5px "Segoe UI", Tahoma, sans-serif'
      ctx.fillText(String(week.present_count), x + barW / 2, y - 7)
    })
  }, [weeks])

  return <canvas ref={ref} width={760} height={230} />
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

/* ---------------- dashboard ---------------- */
function Dashboard({ summary, sessions }) {
  if (!summary) return null
  const weeks = summary.weeks || []
  const avg = weeks.length
    ? Math.round(
        (weeks.reduce((s, w) => s + w.present_count, 0) /
          Math.max(1, weeks.reduce((s, w) => s + w.total_count, 0))) *
          100
      )
    : 0
  const late = (summary.students || 0) - (summary.paid || 0)

  return (
    <>
      <div className="stats">
        <div className="stat">
          <div className="label">عدد الطلاب</div>
          <div className="value">{summary.students}</div>
          <div className="trend">مسجلين على السيرفر</div>
        </div>
        <div className="stat">
          <div className="label">المجموعات</div>
          <div className="value">{summary.groups}</div>
          <div className="trend">{summary.sessions} حصة متسجلة</div>
        </div>
        <div className="stat">
          <div className="label">إيراد الشهر</div>
          <div className="value">
            {money(summary.income)}
            <span>ج.م</span>
          </div>
          <div className={'trend' + (late > 0 ? ' warn' : '')}>
            {late > 0 ? `${late} لسه ما دفعوش` : 'الكل دفع'}
          </div>
        </div>
        <div className="stat">
          <div className="label">نسبة الحضور</div>
          <div className="value">
            {summary.attendance}
            <span>%</span>
          </div>
          <div className="trend">{summary.present_total} حضور من {summary.attendance_total}</div>
        </div>
      </div>

      <div className="cols">
        <div className="card chart-card">
          <div className="card-head">
            <h2>الحضور آخر 6 حصص</h2>
            <span className="pill soft" id="avgPill">متوسط {avg}%</span>
          </div>
          <Chart weeks={weeks} />
        </div>
        <div className="card">
          <div className="card-head">
            <h2>آخر الحصص</h2>
            <span className="pill soft">من الداتابيز</span>
          </div>
          <ul className="today">
            {(sessions || []).slice(0, 5).map((s) => (
              <li key={s.id}>
                <div className="t-main">
                  <b>{s.group_name}</b>
                  <small>
                    {shortDate(s.date)} · {s.present_count} من {s.total_count} حاضر
                  </small>
                </div>
                <span className="dot" />
              </li>
            ))}
            {!sessions || !sessions.length ? <li className="muted">لسه مفيش حصص متسجلة</li> : null}
          </ul>
        </div>
      </div>
    </>
  )
}

/* ---------------- students ---------------- */
function Students({ students, onAdd }) {
  const [term, setTerm] = useState('')
  const rows = students.filter(
    (s) => !term.trim() || s.name.includes(term.trim()) || (s.phone || '').includes(term.trim())
  )

  return (
    <div className="card">
      <div className="card-head">
        <h2>كل الطلاب</h2>
        <input
          className="search"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="دوّر على طالب بالاسم أو الموبايل…"
        />
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>الطالب</th>
            <th>المجموعة</th>
            <th>الموبايل</th>
            <th>الحضور</th>
            <th>الشهر</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const pct = Math.round((s.present / Math.max(1, s.total)) * 100)
            return (
              <tr key={s.id}>
                <td>
                  <div className="who">
                    <span className="avatar">{initials(s.name)}</span>
                    <div>
                      <div>{s.name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        حضر {s.present} من {s.total}
                      </div>
                    </div>
                  </div>
                </td>
                <td>{s.group_name}</td>
                <td dir="ltr" style={{ textAlign: 'right' }}>{s.phone}</td>
                <td>
                  <div className="att-cell">
                    <div className="bar">
                      <i style={{ width: pct + '%' }} />
                    </div>
                    <span>{pct}%</span>
                  </div>
                </td>
                <td>
                  <span className={'pill ' + (s.paid ? 'ok' : 'late')}>
                    {s.paid ? 'مدفوع' : 'متأخر'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {!rows.length ? <div className="empty">مفيش طالب بالاسم ده</div> : null}
      <div className="card-foot">
        <span className="muted">{rows.length} طالب على السيرفر</span>
        <span className="muted">آخر تحديث من الداتابيز</span>
      </div>
    </div>
  )
}

/* ---------------- attendance ---------------- */
function Attendance({ groups, students, sessions, onSaved, toast }) {
  const [group, setGroup] = useState(groups[0] || '')
  const [marked, setMarked] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (groups.length && !groups.includes(group)) setGroup(groups[0])
  }, [groups, group])

  const list = students.filter((s) => s.group_name === group)
  const presentCount = list.filter((s) => marked[s.id]).length

  const toggle = (id) => setMarked((m) => ({ ...m, [id]: !m[id] }))
  const allPresent = () =>
    setMarked(Object.fromEntries(list.map((s) => [s.id, true])))

  const save = async () => {
    if (!presentCount) {
      toast('علّم الطلاب اللي حضروا الأول')
      return
    }
    setSaving(true)
    try {
      await req('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          group,
          date: new Date().toISOString().slice(0, 10),
          presentIds: list.filter((s) => marked[s.id]).map((s) => s.id)
        })
      })
      setMarked({})
      await onSaved()
      toast(`تم تسجيل حضور ${presentCount} طالب على السيرفر`)
    } catch (err) {
      toast(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="att-cols">
      <div className="card">
        <div className="card-head">
          <h2>تسجيل الحضور</h2>
          <div className="head-tools">
            <button className="btn small ghost" onClick={allPresent}>الكل حاضر</button>
            <select className="select" value={group} onChange={(e) => { setGroup(e.target.value); setMarked({}) }}>
              {groups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="att-stats">
          <div className="att-stat"><b>{list.length}</b><span>طالب في المجموعة</span></div>
          <div className="att-stat ok"><b>{presentCount}</b><span>حاضر</span></div>
          <div className="att-stat late"><b>{list.length - presentCount}</b><span>غايب</span></div>
        </div>
        <div className="att-list">
          {list.map((s) => (
            <div key={s.id} className={'att-row' + (marked[s.id] ? ' on' : '')}>
              <div className="who">
                <span className="avatar">{initials(s.name)}</span>
                <div>{s.name}</div>
              </div>
              <button className="toggle" onClick={() => toggle(s.id)}>
                {marked[s.id] ? 'حاضر' : 'غايب'}
              </button>
            </div>
          ))}
        </div>
        <div className="card-foot">
          <span className="muted">{presentCount} حاضر · {list.length - presentCount} غايب</span>
          <button className="btn primary" onClick={save} disabled={saving}>
            {saving ? 'بيتحفظ…' : 'حفظ الحضور'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>آخر الحصص</h2>
          <span className="pill soft">من السيرفر</span>
        </div>
        <div className="log">
          {sessions.slice(0, 6).map((s) => (
            <div className="log-row" key={s.id}>
              <div>
                <div className="lg-group">{s.group_name}</div>
                <div className="lg-date">{shortDate(s.date)}</div>
              </div>
              <div className="lg-count">{s.present_count} من {s.total_count} حاضر</div>
              <span className={'pill ' + (s.present_count === s.total_count ? 'ok' : 'late')}>
                {s.present_count === s.total_count ? 'حضور كامل' : 'غياب'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- payments ---------------- */
function Payments({ payments, onCollect, toast }) {
  const rows = payments.students || []
  const paid = rows.filter((s) => s.paid).length

  const collect = async (id) => {
    try {
      await onCollect(id)
    } catch (err) {
      toast(err.message)
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <h2>مدفوعات الشهر</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="month-chip">{monthName()}</span>
          <span className="pill soft">{paid} من {rows.length} مدفوع</span>
        </div>
      </div>
      <div className="pay-list">
        {rows.map((s) => (
          <div className="pay-row" key={s.id}>
            <div className="who">
              <span className="avatar">{initials(s.name)}</span>
              <div>
                <div>{s.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>{s.group_name}</div>
              </div>
            </div>
            <div className="amount">{money(s.fee)}<small>ج.م</small></div>
            <span className={'pill ' + (s.paid ? 'ok' : 'late')}>{s.paid ? 'مدفوع' : 'متأخر'}</span>
            <button
              className={'btn small ' + (s.paid ? 'ghost' : 'primary')}
              disabled={!!s.paid}
              onClick={() => collect(s.id)}
            >
              {s.paid ? 'تم' : 'تحصيل'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- add student ---------------- */
function AddStudent({ groups, onClose, onSaved, toast }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [group, setGroup] = useState(groups[0] || '')
  const [fee, setFee] = useState('400')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!name.trim()) {
      toast('اكتب اسم الطالب الأول')
      return
    }
    setSaving(true)
    try {
      await req('/students', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), phone: phone.trim(), group, fee: Number(fee) || 400 })
      })
      await onSaved()
      toast(`تم إضافة ${name.trim()}`)
      onClose()
    } catch (err) {
      toast(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h3>طالب جديد</h3>
          <button className="icon-btn" onClick={onClose}>×</button>
        </div>
        <label className="field">
          <span>الاسم</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم الطالب" />
        </label>
        <label className="field">
          <span>الموبايل</span>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" />
        </label>
        <div className="row">
          <label className="field">
            <span>المجموعة</span>
            <select value={group} onChange={(e) => setGroup(e.target.value)}>
              {groups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>الاشتراك الشهري</span>
            <input type="number" value={fee} onChange={(e) => setFee(e.target.value)} />
          </label>
        </div>
        <div className="modal-foot">
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
          <button className="btn primary" onClick={save} disabled={saving}>
            {saving ? 'بيتحفظ…' : 'حفظ الطالب'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------------- app ---------------- */
export default function App() {
  const [page, setPage] = useState('dashboard')
  const [students, setStudents] = useState([])
  const [groups, setGroups] = useState([])
  const [summary, setSummary] = useState(null)
  const [sessions, setSessions] = useState([])
  const [payments, setPayments] = useState({ students: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef(null)

  const toast = useCallback((msg) => {
    setToastMsg(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2400)
  }, [])

  const load = useCallback(async () => {
    try {
      const [st, gr, su, se, pa] = await Promise.all([
        req('/students'),
        req('/groups'),
        req('/summary'),
        req('/sessions'),
        req('/payments')
      ])
      setStudents(st)
      setGroups(gr)
      setSummary(su)
      setSessions(se)
      setPayments(pa)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const collect = async (id) => {
    const student = payments.students.find((s) => s.id === id)
    await req('/payments/collect', { method: 'POST', body: JSON.stringify({ studentId: id }) })
    await load()
    if (student) toast(`تم تحصيل ${money(student.fee)} ج.م من ${student.name}`)
  }

  const [title, sub] = TITLES[page]

  return (
    <div className="app">
      <Sidebar page={page} go={setPage} />
      <main className="main">
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <p>{sub}</p>
          </div>
          <div className="top-actions">
            <div className="date-chip">{longDate(new Date())}</div>
            <button className="btn primary" onClick={() => setAdding(true)}>+ طالب جديد</button>
          </div>
        </header>

        {error ? <div className="banner">مشكلة في الاتصال بالسيرفر: {error}</div> : null}
        {loading ? <div className="loading">بيتم تحميل البيانات من السيرفر…</div> : null}

        {!loading && (
          <section className={'page' + (page === 'dashboard' ? ' active' : '')}>
            {page === 'dashboard' && <Dashboard summary={summary} sessions={sessions} />}
          </section>
        )}

        {!loading && page === 'students' && (
          <section className="page active">
            <Students students={students} onAdd={() => setAdding(true)} />
          </section>
        )}

        {!loading && page === 'attendance' && (
          <section className="page active">
            <Attendance groups={groups} students={students} sessions={sessions} onSaved={load} toast={toast} />
          </section>
        )}

        {!loading && page === 'payments' && (
          <section className="page active">
            <Payments payments={payments} onCollect={collect} toast={toast} />
          </section>
        )}
      </main>

      {adding && (
        <AddStudent
          groups={groups}
          onClose={() => setAdding(false)}
          onSaved={load}
          toast={toast}
        />
      )}

      <div className={'toast' + (toastMsg ? ' show' : '')}>{toastMsg}</div>
    </div>
  )
}
