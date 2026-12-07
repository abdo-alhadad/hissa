import { useState } from 'react'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { CheckIcon, CloseIcon } from '../components/icons.jsx'
import { api } from '../lib/api.js'
import { longDate } from '../lib/format.js'

export default function AttendancePage({ data, reload, notify }) {
  const [groupId, setGroupId] = useState(data.groups[0]?.id ?? null)
  const [present, setPresent] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const roster = data.students.filter((student) => student.group_id === groupId)
  const today = new Date().toISOString().slice(0, 10)

  const toggle = (id) =>
    setPresent(present.includes(id) ? present.filter((item) => item !== id) : [...present, id])

  const pickGroup = (id) => {
    setGroupId(id)
    setPresent([])
    setError('')
  }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await api.saveAttendance({ groupId, date: today, presentIds: present })
      await reload()
      setPresent([])
      notify('تم تسجيل الحضور')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>حصة النهاردة</h2>
          <span className="muted">{longDate(today)}</span>
        </div>
        <StatusBadge tone={present.length ? 'ok' : 'neutral'}>
          {present.length} حاضر من {roster.length}
        </StatusBadge>
      </div>

      <div className="chips">
        {data.groups.map((group) => (
          <button
            key={group.id}
            type="button"
            className={'chip' + (group.id === groupId ? ' is-active' : '')}
            onClick={() => pickGroup(group.id)}
          >
            {group.name}
          </button>
        ))}
      </div>

      {roster.length ? (
        <>
          <ul className="roster">
            {roster.map((student) => {
              const isPresent = present.includes(student.id)
              return (
                <li key={student.id} className={'roster-row' + (isPresent ? ' is-present' : '')}>
                  <div className="list-main">
                    <b>{student.name}</b>
                    <span>{student.phone || student.group_name}</span>
                  </div>
                  <button
                    type="button"
                    className={'toggle' + (isPresent ? ' is-on' : '')}
                    onClick={() => toggle(student.id)}
                  >
                    {isPresent ? <CheckIcon /> : <CloseIcon />}
                    {isPresent ? 'حاضر' : 'غايب'}
                  </button>
                </li>
              )
            })}
          </ul>
          {error ? <div className="alert">{error}</div> : null}
          <button type="button" className="btn btn-primary btn-block" onClick={save} disabled={busy}>
            {busy ? 'بيتحفظ…' : 'حفظ الحضور'}
          </button>
        </>
      ) : (
        <EmptyState title="المجموعة فاضية" hint="ضيف طلاب للمجموعة الأول" />
      )}
    </section>
  )
}
