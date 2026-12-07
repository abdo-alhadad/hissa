import {
  badRequest,
  clearedCookie,
  json,
  monthOf,
  notFound,
  sessionCookie,
  unauthorized
} from './http.js'
import {
  SESSION_MAX_AGE,
  createSession,
  currentUser,
  destroySession,
  hashPassword,
  verifyPassword
} from './auth.js'
import {
  addStudent,
  collectPayment,
  createGrade,
  createGroup,
  createUser,
  findUserByEmail,
  joinGroup,
  listGrades,
  listGroups,
  listSessions,
  listStudents,
  saveAttendance,
  studentMemberships,
  teacherSummary,
  updateStudent
} from './queries.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const STAGES = ['ابتدائي', 'إعدادي', 'ثانوي']

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '')

    if (!path.startsWith('/api')) {
      return env.ASSETS.fetch(request)
    }

    try {
      const response = await route(request, env, url, path)
      return response || notFound(path)
    } catch (error) {
      return json({ error: error?.message ?? String(error) }, 500)
    }
  }
}

async function route(request, env, url, path) {
  const db = env.DB
  const method = request.method
  const month = url.searchParams.get('month') || monthOf()

  if (path === '/api/auth/register' && method === 'POST') {
    const body = await request.json().catch(() => ({}))
    const name = (body.name || '').trim()
    const email = (body.email || '').trim().toLowerCase()
    const password = body.password || ''
    const role = body.role === 'student' ? 'student' : 'teacher'

    if (name.length < 2) return badRequest('اكتب اسمك كامل')
    if (!EMAIL_PATTERN.test(email)) return badRequest('الإيميل مش صحيح')
    if (password.length < 8) return badRequest('الباسورد لازم 8 حروف على الأقل')
    if (await findUserByEmail(db, email)) return json({ error: 'الإيميل ده مستخدم بالفعل' }, 409)

    const user = await createUser(db, {
      name,
      email,
      passwordHash: await hashPassword(password),
      role
    })
    const token = await createSession(db, user.id)
    return json({ user }, 201, { 'set-cookie': sessionCookie(token, SESSION_MAX_AGE) })
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const body = await request.json().catch(() => ({}))
    const email = (body.email || '').trim().toLowerCase()
    const password = body.password || ''

    const account = await findUserByEmail(db, email)
    if (!account || !(await verifyPassword(password, account.password_hash))) {
      return json({ error: 'الإيميل أو الباسورد مش صح' }, 401)
    }

    const token = await createSession(db, account.id)
    const user = { id: account.id, name: account.name, email: account.email, role: account.role }
    return json({ user }, 200, { 'set-cookie': sessionCookie(token, SESSION_MAX_AGE) })
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    await destroySession(request, db)
    return json({ ok: true }, 200, { 'set-cookie': clearedCookie() })
  }

  if (path === '/api/auth/me' && method === 'GET') {
    const user = await currentUser(request, db)
    return user ? json({ user }) : unauthorized()
  }

  const user = await currentUser(request, db)
  if (!user) return unauthorized()

  if (path === '/api/teacher/overview' && method === 'GET' && user.role === 'teacher') {
    const groupId = url.searchParams.get('groupId')
    const gradeId = url.searchParams.get('gradeId')
    const [grades, groups, students, sessions, summary] = await Promise.all([
      listGrades(db, user.id),
      listGroups(db, user.id),
      listStudents(db, user.id, {
        groupId: groupId ? Number(groupId) : null,
        gradeId: gradeId ? Number(gradeId) : null,
        month
      }),
      listSessions(db, user.id),
      teacherSummary(db, user.id, month)
    ])
    return json({ user, grades, groups, students, sessions, summary, month })
  }

  if (path === '/api/teacher/grades' && method === 'POST' && user.role === 'teacher') {
    const body = await request.json().catch(() => ({}))
    const stage = (body.stage || '').trim()
    const name = (body.name || '').trim()
    if (!STAGES.includes(stage)) return badRequest('اختار المرحلة')
    if (name.length < 2) return badRequest('اكتب اسم الصف')
    return json(await createGrade(db, user.id, { stage, name }), 201)
  }

  if (path === '/api/teacher/groups' && method === 'POST' && user.role === 'teacher') {
    const body = await request.json().catch(() => ({}))
    const name = (body.name || '').trim()
    if (name.length < 2) return badRequest('اكتب اسم المجموعة')
    return json(
      await createGroup(db, user.id, {
        name,
        gradeId: body.gradeId ? Number(body.gradeId) : null,
        fee: Number(body.fee) || 400
      }),
      201
    )
  }

  if (path === '/api/teacher/students' && method === 'POST' && user.role === 'teacher') {
    const body = await request.json().catch(() => ({}))
    const name = (body.name || '').trim()
    if (name.length < 2) return badRequest('اكتب اسم الطالب')
    if (!body.groupId) return badRequest('اختار المجموعة')

    const student = await addStudent(db, user.id, {
      name,
      phone: (body.phone || '').trim(),
      age: body.age ? Number(body.age) : null,
      groupId: Number(body.groupId),
      fee: body.fee ? Number(body.fee) : null
    })
    if (!student) return badRequest('المجموعة مش موجودة')
    return json(student, 201)
  }

  const studentMatch = path.match(/^\/api\/teacher\/students\/(\d+)$/)
  if (studentMatch && method === 'PATCH' && user.role === 'teacher') {
    const body = await request.json().catch(() => ({}))
    const updated = await updateStudent(db, user.id, Number(studentMatch[1]), {
      name: body.name ? String(body.name).trim() : null,
      phone: body.phone !== undefined ? String(body.phone).trim() : null,
      age: body.age ? Number(body.age) : null,
      fee: body.fee ? Number(body.fee) : null,
      groupId: body.groupId ? Number(body.groupId) : null,
      archived: body.archived === undefined ? null : Number(body.archived) ? 1 : 0
    })
    if (!updated) return badRequest('الطالب مش موجود')
    return json(updated)
  }

  if (path === '/api/teacher/attendance' && method === 'POST' && user.role === 'teacher') {
    const body = await request.json().catch(() => ({}))
    if (!body.groupId) return badRequest('اختار المجموعة')

    const saved = await saveAttendance(db, user.id, {
      groupId: Number(body.groupId),
      date: body.date || new Date().toISOString().slice(0, 10),
      presentIds: Array.isArray(body.presentIds) ? body.presentIds.map(Number) : []
    })
    if (!saved) return badRequest('المجموعة مش موجودة')
    return json(saved, 201)
  }

  if (path === '/api/teacher/payments/collect' && method === 'POST' && user.role === 'teacher') {
    const body = await request.json().catch(() => ({}))
    const payment = await collectPayment(db, user.id, {
      studentId: Number(body.studentId),
      month: body.month || month
    })
    if (!payment) return badRequest('الطالب مش موجود')
    return json(payment)
  }

  if (path === '/api/student/overview' && method === 'GET' && user.role === 'student') {
    const memberships = await studentMemberships(db, user.id, month)
    return json({ user, memberships, month })
  }

  if (path === '/api/student/join' && method === 'POST' && user.role === 'student') {
    const body = await request.json().catch(() => ({}))
    const code = (body.code || '').trim()
    if (code.length < 4) return badRequest('اكتب كود المجموعة')

    const result = await joinGroup(db, user, code)
    if (result.error) return badRequest(result.error)
    return json(result, 201)
  }

  return null
}
