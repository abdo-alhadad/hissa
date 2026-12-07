import { useState } from 'react'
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
            <div className="account-text">
              <b>{user.name}</b>
              <span>{user.email}</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={onLogout}
              aria-label="تسجيل الخروج"
            >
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
            <button type="button" className="btn btn-secondary btn-block" onClick={onLogout}>
              <LogoutIcon />
              تسجيل الخروج
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
