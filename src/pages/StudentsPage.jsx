import { useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Money from '../components/Money.jsx'
import { CloseIcon, PlusIcon } from '../components/icons.jsx'
import { api } from '../lib/api.js'
import { percent } from '../lib/format.js'

const emptyForm = { name: '', phone: '', age: '', groupId: '', fee: '' }

export default function StudentsPage({ data, reload, notify }) {
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [gradeId, setGradeId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const groups = data.groups
  const selectedGroupId = form.groupId || groups[0]?.id || ''
  const selectedGroup = groups.find((group) => String(group.id) === String(selectedGroupId))

  const grades = useMemo(() => {
    const seen = new Map()
    data.students.forEach((student) => {
      if (student.grade_id) seen.set(student.grade_id, student.grade_name)
    })
    return [...seen.entries()]
  }, [data.students])

  const visible = gradeId
    ? data.students.filter((student) => String(student.grade_id) === String(gradeId))
    : data.students

  const startAdd = () => {
    setEditingId(null)
    setForm({ ...emptyForm, groupId: String(selectedGroupId), fee: String(selectedGroup?.fee || '') })
    setError('')
    setOpen(true)
  }

  const startEdit = (student) => {
    setEditingId(student.id)
    setForm({
      name: student.name,
      phone: student.phone || '',
      age: student.age ? String(student.age) : '',
      groupId: String(student.group_id),
      fee: String(student.fee)
    })
    setError('')
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        age: form.age ? Number(form.age) : null,
        groupId: Number(selectedGroupId),
        fee: form.fee ? Number(form.fee) : null
      }
      if (editingId) await api.updateStudent(editingId, payload)
      else await api.addStudent(payload)
      await reload()
      notify(editingId ? 'تم تعديل بيانات الطالب' : 'تم إضافة الطالب')
      close()
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setBusy(false)
    }
  }

  const archive = async (student) => {
    setBusy(true)
    try {
      await api.updateStudent(student.id, { archived: 1 })
      await reload()
      notify('تم أرشفة ' + student.name)
    } catch (archiveError) {
      setError(archiveError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <h2>كل الطلاب</h2>
        <button type="button" className="btn btn-primary btn-sm" onClick={startAdd}>
          <PlusIcon />
          طالب جديد
        </button>
      </div>

      {grades.length ? (
        <div className="chips">
          <button
            type="button"
            className={'chip' + (gradeId === '' ? ' is-active' : '')}
            onClick={() => setGradeId('')}
          >
            كل الصفوف
          </button>
          {grades.map(([id, name]) => (
            <button
              key={id}
              type="button"
              className={'chip' + (String(gradeId) === String(id) ? ' is-active' : '')}
              onClick={() => setGradeId(String(id))}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}

      {open ? (
        <form className="inline-form" onSubmit={submit}>
          <div className="field">
            <span>اسم الطالب</span>
            <input value={form.name} onChange={update('name')} placeholder="اسم الطالب" />
          </div>
          <div className="field">
            <span>الموبايل</span>
            <input value={form.phone} onChange={update('phone')} placeholder="01xxxxxxxxx" dir="ltr" />
          </div>
          <div className="field">
            <span>السن</span>
            <input value={form.age} onChange={update('age')} placeholder="15" inputMode="numeric" dir="ltr" />
          </div>
          <div className="field">
            <span>المجموعة</span>
            <select value={selectedGroupId} onChange={update('groupId')}>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name} — {group.grade_name || 'بدون صف'}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <span>الاشتراك الشهري</span>
            <input
              value={form.fee}
              onChange={update('fee')}
              placeholder={selectedGroup ? String(selectedGroup.fee) : '400'}
              inputMode="numeric"
              dir="ltr"
            />
          </div>
          {error ? <div className="alert">{error}</div> : null}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'بيتحفظ…' : editingId ? 'حفظ التعديل' : 'إضافة'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={close}>
              <CloseIcon />
              إلغاء
            </button>
          </div>
        </form>
      ) : null}

      {visible.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>الطالب</th>
                <th>الصف</th>
                <th>المجموعة</th>
                <th>السن</th>
                <th>الحضور</th>
                <th>الاشتراك</th>
                <th>الدفع</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((student) => (
                <tr key={student.id}>
                  <td data-label="الطالب">
                    <div className="cell-main">
                      <b>
                        {student.name}
                        {student.joined ? <span className="new-badge">جديد</span> : null}
                      </b>
                      <span className="student-code">{student.code}</span>
                    </div>
                  </td>
                  <td data-label="الصف">{student.grade_name || '—'}</td>
                  <td data-label="المجموعة">{student.group_name}</td>
                  <td data-label="السن">{student.age || '—'}</td>
                  <td data-label="الحضور">
                    {student.total ? (
                      <span className="attendance-cell">
                        <b>{percent(student.present, student.total)}%</b>
                        <span className="inline-num">
                          حضر {student.present} · غاب {student.total - student.present}
                        </span>
                      </span>
                    ) : (
                      'لسه'
                    )}
                  </td>
                  <td className="num" data-label="الاشتراك">
                    <Money value={student.fee} />
                  </td>
                  <td data-label="الدفع">
                    <StatusBadge tone={student.paid ? 'ok' : 'warn'} dot>
                      {student.paid ? 'دفع' : 'مستحق'}
                    </StatusBadge>
                  </td>
                  <td className="cell-actions">
                    <button type="button" className="link" onClick={() => startEdit(student)}>
                      تعديل
                    </button>
                    <button type="button" className="link muted-link" onClick={() => archive(student)}>
                      أرشفة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="مفيش طلاب" hint="ضيف أول طالب بالزرار فوق" />
      )}
    </section>
  )
}
