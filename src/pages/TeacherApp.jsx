import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import AppShell from '../components/AppShell.jsx'
import Toast from '../components/Toast.jsx'
import { CardIcon, CheckIcon, DashboardIcon, GroupsIcon, UsersIcon } from '../components/icons.jsx'
import DashboardPage from './DashboardPage.jsx'
import StudentsPage from './StudentsPage.jsx'
import AttendancePage from './AttendancePage.jsx'
import PaymentsPage from './PaymentsPage.jsx'
import GroupsPage from './GroupsPage.jsx'

const NAV = [
  { id: 'dashboard', label: 'الرئيسية', Icon: DashboardIcon },
  { id: 'students', label: 'الطلاب', Icon: UsersIcon },
  { id: 'attendance', label: 'الحضور', Icon: CheckIcon },
  { id: 'payments', label: 'المدفوعات', Icon: CardIcon },
  { id: 'groups', label: 'المجموعات', Icon: GroupsIcon }
]

export default function TeacherApp({ user, onLogout }) {
  const [page, setPage] = useState('dashboard')
  const [data, setData] = useState(null)
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const timer = useRef(null)

  const load = useCallback(async () => {
    try {
      const [overview, resetList] = await Promise.all([api.teacherOverview(), api.resetRequests()])
      setData(overview)
      setRequests(resetList.requests)
      setError('')
    } catch (loadError) {
      setError(loadError.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => () => clearTimeout(timer.current), [])

  const notify = (message) => {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2400)
  }

  const titles = {
    dashboard: ['أهلاً ' + user.name, 'دي صورة سريعة لشغل الشهر'],
    students: ['الطلاب', data ? data.summary.students + ' طالب مسجل عندك' : ''],
    attendance: ['الحضور', 'سجّل حضور الحصة في نص دقيقة'],
    payments: ['المدفوعات', 'التحصيل الشهري لكل طالب'],
    groups: ['المجموعات', 'كل مجموعة ليها كود يدخل بيه الطلاب']
  }
  const [title, subtitle] = titles[page]
  const shared = { data, reload: load, notify, requests }

  return (
    <AppShell
      nav={NAV}
      page={page}
      onNavigate={setPage}
      user={user}
      onLogout={onLogout}
      title={title}
      subtitle={subtitle}
    >
      {error ? <div className="alert">{error}</div> : null}
      {!data ? (
        <div className="loading-block">
          <span className="spinner" />
        </div>
      ) : page === 'dashboard' ? (
        <DashboardPage {...shared} onNavigate={setPage} />
      ) : page === 'students' ? (
        <StudentsPage {...shared} />
      ) : page === 'attendance' ? (
        <AttendancePage {...shared} />
      ) : page === 'payments' ? (
        <PaymentsPage {...shared} />
      ) : (
        <GroupsPage {...shared} />
      )}
      <Toast message={toast} />
    </AppShell>
  )
}
