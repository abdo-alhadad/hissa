import { useAuth } from './lib/auth.jsx'
import AuthPage from './pages/AuthPage.jsx'
import TeacherApp from './pages/TeacherApp.jsx'
import StudentApp from './pages/StudentApp.jsx'

export default function App() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return (
      <div className="boot">
        <span className="spinner" />
      </div>
    )
  }

  if (!user) return <AuthPage />

  return user.role === 'teacher' ? (
    <TeacherApp user={user} onLogout={logout} />
  ) : (
    <StudentApp user={user} onLogout={logout} />
  )
}
