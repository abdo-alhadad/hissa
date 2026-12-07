import { useState } from 'react'
import EmptyState from '../components/EmptyState.jsx'
import Money from '../components/Money.jsx'
import { CopyIcon, KeyIcon, PlusIcon, UsersIcon } from '../components/icons.jsx'
import { api } from '../lib/api.js'

export default function GroupsPage({ data, reload, notify }) {
  const [form, setForm] = useState({ name: '', gradeId: '', fee: '400' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const grades = data.grades || []

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.createGroup({
        name: form.name.trim(),
        gradeId: form.gradeId ? Number(form.gradeId) : null,
        fee: Number(form.fee) || 400
      })
      setForm({ name: '', gradeId: '', fee: '400' })
      await reload()
      notify('تم إنشاء المجموعة')
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code)
      notify('تم نسخ الكود')
    } catch {
      setError('مش قادر ينسخ، اكتب الكود بإيدك')
    }
  }

  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>مجموعة جديدة</h2>
            <span className="muted">اختار الصف وحدد سعر الحصة للمجموعة</span>
          </div>
        </div>
        <form className="inline-form" onSubmit={submit}>
          <div className="field">
            <span>اسم المجموعة</span>
            <input value={form.name} onChange={update('name')} placeholder="مثال: مجموعة السبت" />
          </div>
          <div className="field">
            <span>الصف</span>
            <select value={form.gradeId} onChange={update('gradeId')}>
              <option value="">بدون صف</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>
                  {grade.stage} — {grade.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <span>سعر الحصة</span>
            <input value={form.fee} onChange={update('fee')} inputMode="numeric" dir="ltr" />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <PlusIcon />
            {busy ? 'بيتعمل…' : 'إنشاء'}
          </button>
        </form>
        {error ? <div className="alert">{error}</div> : null}
      </section>

      {data.groups.length ? (
        <div className="grid-cards">
          {data.groups.map((group) => (
            <section key={group.id} className="card group-card">
              <div className="card-head">
                <div>
                  <h2>{group.name}</h2>
                  <span className="muted">
                    {group.grade_name ? group.grade_name + ' · ' : ''}
                    <UsersIcon /> {group.student_count} طالب
                  </span>
                </div>
                <span className="amount">
                  <Money value={group.fee} />
                </span>
              </div>
              <div className="join-code">
                <span>
                  <KeyIcon /> كود المجموعة
                </span>
                <div className="code-row">
                  <code dir="ltr">{group.join_code}</code>
                  <button type="button" className="icon-btn" onClick={() => copy(group.join_code)}>
                    <CopyIcon />
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="card">
          <EmptyState title="مفيش مجموعات" hint="اعمل أول مجموعة وابعت الكود للطلاب" />
        </section>
      )}
    </>
  )
}
