import { useState } from 'react'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'

export default function ChangePasswordPage({ user }) {
  const { refresh, logout } = useAuth()
  const [form, setForm] = useState({ current: '', next: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.changePassword({ currentPassword: form.current, newPassword: form.next })
      await refresh()
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <h1>غيّر الباسورد</h1>
        <p className="auth-hint">
          الباسورد اللي دخلت بيه مؤقت. اختار باسورد جديد لنفسك قبل ما تكمل.
        </p>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <span>الباسورد المؤقت</span>
            <input
              type="password"
              value={form.current}
              onChange={update('current')}
              dir="ltr"
              autoComplete="current-password"
            />
          </div>
          <div className="field">
            <span>الباسورد الجديد</span>
            <input
              type="password"
              value={form.next}
              onChange={update('next')}
              placeholder="8 حروف على الأقل"
              dir="ltr"
              autoComplete="new-password"
            />
          </div>

          {error ? <div className="auth-error">{error}</div> : null}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'لحظة…' : 'حفظ الباسورد'}
          </button>
        </form>

        <p className="auth-foot">
          <button type="button" className="link" onClick={logout}>
            خروج من {user.email}
          </button>
        </p>
      </div>
    </div>
  )
}
