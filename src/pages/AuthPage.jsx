import { useState } from 'react'
import { useAuth } from '../lib/auth.jsx'
import { AlertIcon, LogoMark } from '../components/icons.jsx'

export default function AuthPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('teacher')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const switchMode = (next) => {
    setMode(next)
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role
        })
      } else {
        await login(form.email.trim(), form.password)
      }
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-brand">
          <LogoMark className="brand-logo" />
          <div>
            <b>حِصّة</b>
            <span>إدارة الدروس والطلاب</span>
          </div>
        </div>

        <h1>{isRegister ? 'اعمل حساب جديد' : 'تسجيل الدخول'}</h1>
        <p className="auth-hint">
          {isRegister
            ? 'اختار نوع الحساب وابدأ في دقيقة.'
            : 'ادخل بإيميلك والباسورد بتوعك.'}
        </p>

        <div className="segmented">
          <button
            type="button"
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => switchMode('login')}
          >
            دخول
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'is-active' : ''}
            onClick={() => switchMode('register')}
          >
            حساب جديد
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          {isRegister ? (
            <div className="field">
              <span>الاسم</span>
              <input
                type="text"
                value={form.name}
                onChange={update('name')}
                placeholder="اسمك الكامل"
                autoComplete="name"
              />
            </div>
          ) : null}

          <div className="field">
            <span>الإيميل</span>
            <input
              type="email"
              value={form.email}
              onChange={update('email')}
              placeholder="name@example.com"
              dir="ltr"
              autoComplete="email"
            />
          </div>

          <div className="field">
            <span>الباسورد</span>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              placeholder="8 حروف على الأقل"
              dir="ltr"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </div>

          {isRegister ? (
            <div className="field">
              <span>نوع الحساب</span>
              <div className="segmented segmented-role">
                <button
                  type="button"
                  className={role === 'teacher' ? 'is-active' : ''}
                  onClick={() => setRole('teacher')}
                >
                  مدرّس
                </button>
                <button
                  type="button"
                  className={role === 'student' ? 'is-active' : ''}
                  onClick={() => setRole('student')}
                >
                  طالب
                </button>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="auth-error">
              <AlertIcon />
              {error}
            </div>
          ) : null}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'لحظة…' : isRegister ? 'إنشاء الحساب' : 'دخول'}
          </button>
        </form>

        <p className="auth-foot">
          {isRegister ? 'عندك حساب بالفعل؟' : 'أول مرة معانا؟'}{' '}
          <button type="button" className="link" onClick={() => switchMode(isRegister ? 'login' : 'register')}>
            {isRegister ? 'سجّل دخول' : 'اعمل حساب'}
          </button>
        </p>
      </div>
    </div>
  )
}
