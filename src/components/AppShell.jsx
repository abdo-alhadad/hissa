import { useState } from 'react'
import { api } from '../lib/api.js'
import { CloseIcon, LogoMark, LogoutIcon, UserIcon } from './icons.jsx'

function NavButton({ item, active, onClick, compact }) {
  const { label, Icon } = item
  return (
    <button
      type="button"
      className={(compact ? 'tab' : 'nav-item') + (active ? ' is-active' : '')}
      onClick={onClick}
    >
      <Icon />
      <span>{label}</span>
    </button>
  )
}

export default function AppShell({
  nav,
  page,
  onNavigate,
  user,
  onLogout,
  title,
  subtitle,
  action,
  children
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [passwords, setPasswords] = useState({ current: '', next: '' })
  const [settingsError, setSettingsError] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [busy, setBusy] = useState(false)

  const openSettings = () => {
    setMenuOpen(false)
    setSettingsOpen(true)
    setSettingsError('')
    setRecoveryCode('')
  }

  const savePassword = async (event) => {
    event.preventDefault()
    setSettingsError('')
    setBusy(true)
    try {
      await api.changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.next
      })
      setPasswords({ current: '', next: '' })
      setSettingsError('الباسورد اتغيّر')
    } catch (saveError) {
      setSettingsError(saveError.message)
    } finally {
      setBusy(false)
    }
  }

  const makeRecoveryCode = async () => {
    setSettingsError('')
    setBusy(true)
    try {
      const data = await api.recoveryCode()
      setRecoveryCode(data.code)
    } catch (codeError) {
      setSettingsError(codeError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <LogoMark className="brand-logo" />
          <div className="brand-name">
            <b>حِصّة</b>
            <span>{user.role === 'teacher' ? 'حساب مدرّس' : 'حساب طالب'}</span>
          </div>
        </div>

        <nav className="nav">
          <div className="nav-title">القائمة</div>
          {nav.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              active={page === item.id}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </nav>

        <div className="side-foot">
          <div className="account">
            <button type="button" className="account-text account-btn" onClick={openSettings}>
              <b>{user.name}</b>
              <span>{user.email}</span>
            </button>
            <button type="button" className="icon-btn" onClick={onLogout} aria-label="تسجيل الخروج">
              <LogoutIcon />
            </button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="page-head">
          <div>
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <div className="page-actions">
            {action}
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setMenuOpen(true)}
              aria-label="الحساب"
            >
              <UserIcon />
            </button>
          </div>
        </header>

        {children}
      </main>

      {nav.length > 1 ? (
        <nav className="tabbar">
          {nav.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              compact
              active={page === item.id}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </nav>
      ) : null}

      {menuOpen ? (
        <div className="sheet-backdrop" onClick={() => setMenuOpen(false)}>
          <div className="sheet" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-head">
              <div>
                <b>{user.name}</b>
                <span>{user.email}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setMenuOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <button type="button" className="btn btn-secondary btn-block" onClick={openSettings}>
              <UserIcon />
              إعدادات الحساب
            </button>
            <button type="button" className="btn btn-secondary btn-block" onClick={onLogout}>
              <LogoutIcon />
              تسجيل الخروج
            </button>
          </div>
        </div>
      ) : null}

      {settingsOpen ? (
        <div className="sheet-backdrop is-dialog" onClick={() => setSettingsOpen(false)}>
          <div className="sheet" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-head">
              <div>
                <b>إعدادات الحساب</b>
                <span>{user.email}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSettingsOpen(false)}>
                <CloseIcon />
              </button>
            </div>

            <form className="sheet-form" onSubmit={savePassword}>
              <div className="field">
                <span>الباسورد الحالي</span>
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
                  dir="ltr"
                  autoComplete="current-password"
                />
              </div>
              <div className="field">
                <span>الباسورد الجديد</span>
                <input
                  type="password"
                  value={passwords.next}
                  onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                  placeholder="8 حروف على الأقل"
                  dir="ltr"
                  autoComplete="new-password"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'لحظة…' : 'تغيير الباسورد'}
              </button>
            </form>

            {user.role === 'teacher' ? (
              <div className="sheet-form">
                <div className="card-head">
                  <div>
                    <b>كود الاسترجاع</b>
                    <span className="muted">بيظهر مرة واحدة، خليه معاك لو نسيت الباسورد</span>
                  </div>
                </div>
                {recoveryCode ? (
                  <div className="code-box">
                    <code dir="ltr">{recoveryCode}</code>
                  </div>
                ) : null}
                <button
                  type="button"
                  className="btn btn-secondary btn-block"
                  onClick={makeRecoveryCode}
                  disabled={busy}
                >
                  {recoveryCode ? 'اعمل كود جديد' : 'اعمل كود استرجاع'}
                </button>
              </div>
            ) : null}

            {settingsError ? <div className="alert">{settingsError}</div> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
