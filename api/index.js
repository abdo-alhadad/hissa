// Hissa API: Cloudflare Worker + D1 (SQLite).
// The same Worker also serves the built React app from the ASSETS binding,
// so the front end and the API live on one origin.

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  })

const monthOf = (date = new Date()) => date.toISOString().slice(0, 7)

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '')

    if (!path.startsWith('/api')) {
      return env.ASSETS.fetch(request)
    }

    const db = env.DB
    const method = request.method

    try {
      if (path === '/api/health') {
        const row = await db.prepare('SELECT COUNT(*) AS students FROM students').first()
        return json({ ok: true, db: 'd1', students: row.students })
      }

      if (path === '/api/students' && method === 'GET') {
        const month = url.searchParams.get('month') || monthOf()
        const { results } = await db
          .prepare(
            `SELECT s.id, s.name, s.phone, s.group_name, s.fee, s.created_at,
                    (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.present = 1) AS present,
                    (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id) AS total,
                    CASE WHEN p.paid_at IS NOT NULL THEN 1 ELSE 0 END AS paid
             FROM students s
             LEFT JOIN payments p ON p.student_id = s.id AND p.month = ?
             ORDER BY s.id`
          )
          .bind(month)
          .all()
        return json(results)
      }

      if (path === '/api/students' && method === 'POST') {
        const body = await request.json().catch(() => ({}))
        const name = (body.name || '').trim()
        if (!name) return json({ error: 'name is required' }, 400)
        const fee = Number(body.fee) || 400
        const info = await db
          .prepare('INSERT INTO students (name, phone, group_name, fee) VALUES (?, ?, ?, ?)')
          .bind(name, (body.phone || '').trim(), body.group || 'مجموعة السبت', fee)
          .run()
        const student = await db
          .prepare('SELECT * FROM students WHERE id = ?')
          .bind(info.meta.last_row_id)
          .first()
        return json(student, 201)
      }

      const studentMatch = path.match(/^\/api\/students\/(\d+)$/)
      if (studentMatch && method === 'DELETE') {
        const id = Number(studentMatch[1])
        await db.batch([
          db.prepare('DELETE FROM attendance WHERE student_id = ?').bind(id),
          db.prepare('DELETE FROM payments WHERE student_id = ?').bind(id),
          db.prepare('DELETE FROM students WHERE id = ?').bind(id)
        ])
        return json({ ok: true, id })
      }

      if (path === '/api/groups' && method === 'GET') {
        const { results } = await db
          .prepare('SELECT DISTINCT group_name FROM students ORDER BY group_name')
          .all()
        return json(results.map((r) => r.group_name))
      }

      if (path === '/api/attendance' && method === 'POST') {
        const body = await request.json().catch(() => ({}))
        const presentIds = Array.isArray(body.presentIds) ? body.presentIds.map(Number) : []
        const group = body.group
        if (!group) return json({ error: 'group is required' }, 400)
        const { results: roster } = await db
          .prepare('SELECT id FROM students WHERE group_name = ?')
          .bind(group)
          .all()
        if (!roster.length) return json({ error: 'no students in this group' }, 400)
        const date = body.date || new Date().toISOString().slice(0, 10)
        const session = await db
          .prepare('INSERT INTO sessions (group_name, date, present_count, total_count) VALUES (?, ?, ?, ?)')
          .bind(group, date, presentIds.length, roster.length)
          .run()
        const sessionId = session.meta.last_row_id
        await db.batch(
          roster.map((s) =>
            db
              .prepare('INSERT INTO attendance (session_id, student_id, present) VALUES (?, ?, ?)')
              .bind(sessionId, s.id, presentIds.includes(s.id) ? 1 : 0)
          )
        )
        return json({ id: sessionId, present: presentIds.length, total: roster.length }, 201)
      }

      if (path === '/api/sessions' && method === 'GET') {
        const { results } = await db
          .prepare('SELECT id, group_name, date, present_count, total_count FROM sessions ORDER BY date DESC, id DESC LIMIT 12')
          .all()
        return json(results)
      }

      if (path === '/api/payments' && method === 'GET') {
        const month = url.searchParams.get('month') || monthOf()
        const { results } = await db
          .prepare(
            `SELECT s.id, s.name, s.group_name, s.fee,
                    CASE WHEN p.paid_at IS NOT NULL THEN 1 ELSE 0 END AS paid,
                    p.paid_at
             FROM students s
             LEFT JOIN payments p ON p.student_id = s.id AND p.month = ?
             ORDER BY s.id`
          )
          .bind(month)
          .all()
        return json({ month, students: results })
      }

      if (path === '/api/payments/collect' && method === 'POST') {
        const body = await request.json().catch(() => ({}))
        const month = body.month || monthOf()
        const student = await db
          .prepare('SELECT id, fee FROM students WHERE id = ?')
          .bind(Number(body.studentId))
          .first()
        if (!student) return json({ error: 'student not found' }, 404)
        await db
          .prepare(
            `INSERT INTO payments (student_id, month, amount, paid_at) VALUES (?, ?, ?, datetime('now'))
             ON CONFLICT (student_id, month) DO UPDATE SET paid_at = datetime('now'), amount = excluded.amount`
          )
          .bind(student.id, month, student.fee)
          .run()
        return json({ ok: true, studentId: student.id, month, amount: student.fee })
      }

      if (path === '/api/summary' && method === 'GET') {
        const month = url.searchParams.get('month') || monthOf()
        const totals = await db
          .prepare(
            `SELECT
               (SELECT COUNT(*) FROM students) AS students,
               (SELECT COUNT(DISTINCT group_name) FROM students) AS groups,
               (SELECT COUNT(*) FROM sessions) AS sessions,
               (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE month = ?) AS income,
               (SELECT COUNT(*) FROM payments WHERE month = ?) AS paid,
               (SELECT COALESCE(SUM(present_count), 0) FROM sessions) AS present_total,
               (SELECT COALESCE(SUM(total_count), 0) FROM sessions) AS attendance_total`
          )
          .bind(month, month)
          .first()
        const { results: weeks } = await db
          .prepare('SELECT id, group_name, date, present_count, total_count FROM sessions ORDER BY date DESC, id DESC LIMIT 6')
          .all()
        return json({
          month,
          ...totals,
          attendance: totals.attendance_total
            ? Math.round((totals.present_total / totals.attendance_total) * 100)
            : 0,
          weeks: weeks.reverse()
        })
      }

      return json({ error: 'not found', path }, 404)
    } catch (err) {
      return json({ error: String(err && err.message ? err.message : err) }, 500)
    }
  }
}
