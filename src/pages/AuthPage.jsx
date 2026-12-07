import { useState } from 'react'
import { useAuth } from '../lib/auth.jsx'
import { api } from '../lib/api.js'
import { AlertIcon, LogoMark } from '../components/icons.jsx'

export default function AuthPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('teacher')
  const [resetRole, setResetRole] = useState('student')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [reset, setReset] = useState({ email: '', code: '', password: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  const isRegister = mode === 'register'
  const isForgot = mode === 'forgot'

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })
  const updateReset = (field) => (event) => setReset({ ...reset, [field]: event.target.value })

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setDone('')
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

  const submitForgot = async (event) => {
    event.preventDefault()
    setError('')
    setDone('')
    setBusy(true)
    try {
      if (resetRole === 'student') {
        await api.forgot(reset.email.trim())
        setDone('وصل طلبك للمدرّس بتاعك. لما يعملك باسورد مؤقت هتقدر تدخل بيه وتغيّره.')
        setReset({ email: '', code: '', password: '' })
      } else {
        await api.resetWithCode({
          email: reset.email.trim(),
          code: reset.code.trim().toUpperCase(),
          newPassword: reset.password
        })
        setDone('الباسورد اتغيّر. ادخل بيه دلوقتي.')
        setReset({ email: '', code: '', password: '' })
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

        <h1>{isForgot ? 'استرجاع الباسورد' : isRegister ? 'اعمل حساب جديد' : 'تسجيل الدخول'}</h1>
        <p className="auth-hint">
          {isForgot
            ? 'اختار انت طالب ولا مدرّس وكمّل.'
            : isRegister
              ? 'اختار نوع الحساب وابدأ في دقيقة.'
              : 'ادخل بإيميلك والباسورد بتوعك.'}
        </p>

        {isForgot ? null : (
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
        )}

        {isForgot ? (
          <form onSubmit={submitForgot} noValidate>
            <div className="field">
              <span>نوع الحساب</span>
              <div className="segmented segmented-role">
                <button
                  type="button"
                  className={resetRole === 'student' ? 'is-active' : ''}
                  onClick={() => {
                    setResetRole('student')
                    setError('')
                    setDone('')
                  }}
                >
                  طالب
                </button>
                <button
                  type="button"
                  className={resetRole === 'teacher' ? 'is-active' : ''}
                  onClick={() => {
                    setResetRole('teacher')
                    setError('')
                    setDone('')
                  }}
                >
                  مدرّس
                </button>
              </div>
            </div>

            <div className="field">
              <span>الإيميل</span>
              <input
                type="email"
                value={reset.email}
                onChange={updateReset('email')}
                placeholder="name@example.com"
                dir="ltr"
                autoComplete="email"
              />
            </div>

            {resetRole === 'student' ? (
              <p className="auth-note">
                طالب؟ الطلب بيروح للمدرّس بتاعك وهو اللي بيعملك باسورد مؤقت، وبعد ما تدخل بيه هتغيّره.
              </p>
            ) : (
              <>
                <div className="field">
                  <span>كود الاسترجاع</span>
                  <input
                    type="text"
                    value={reset.code}
                    onChange={updateReset('code')}
                    placeholder="الكود اللي ظهرلك وقت التسجيل"
                    dir="ltr"
                  />
                </div>
                <div className="field">
                  <span>الباسورد الجديد</span>
                  <input
                    type="password"
                    value={reset.password}
                    onChange={updateReset('password')}
                    placeholder="8 حروف على الأقل"
                    dir="ltr"
                    autoComplete="new-password"
                  />
                </div>
              </>
            )}

            {error ? (
              <div className="auth-error">
                <AlertIcon />
                {error}
              </div>
            ) : null}

            {done ? <div className="auth-done">{done}</div> : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'لحظة…' : resetRole === 'student' ? 'ابعت طلب للمدرّس' : 'غيّر الباسورد'}
            </button>
          </form>
        ) : (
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

            {done ? <div className="auth-done">{done}</div> : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'لحظة…' : isRegister ? 'إنشاء الحساب' : 'دخول'}
            </button>

            {isRegister ? null : (
              <button
                type="button"
                className="link link-center"
                onClick={() => switchMode('forgot')}
              >
                نسيت الباسورد؟
              </button>
            )}
          </form>
        )}

        <p className="auth-foot">
          {isForgot ? (
            <>
              فاكر الباسورد؟{' '}
              <button type="button" className="link" onClick={() => switchMode('login')}>
                سجّل دخول
              </button>
            </>
          ) : (
            <>
              {isRegister ? 'عندك حساب بالفعل؟' : 'أول مرة معانا؟'}{' '}
              <button
                type="button"
                className="link"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
              >
                {isRegister ? 'سجّل دخول' : 'اعمل حساب'}
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
