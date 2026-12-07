import { monthOf } from './http.js'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

const randomCode = (length = 6) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)))
    .map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length])
    .join('')

export const findUserByEmail = (db, email) =>
  db.prepare('SELECT * FROM users WHERE email = ?').bind(email.toLowerCase()).first()

export async function createUser(db, { name, email, passwordHash, role }) {
  const info = await db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .bind(name, email.toLowerCase(), passwordHash, role)
    .run()
  return db
    .prepare('SELECT id, name, email, role, must_change FROM users WHERE id = ?')
    .bind(info.meta.last_row_id)
    .first()
}

/* ---------- password recovery ---------- */

export const findUserById = (db, id) =>
  db
    .prepare('SELECT id, name, email, role, must_change, recovery_hash FROM users WHERE id = ?')
    .bind(id)
    .first()

export async function setPassword(db, userId, passwordHash, { mustChange = 0 } = {}) {
  await db
    .prepare('UPDATE users SET password_hash = ?, must_change = ? WHERE id = ?')
    .bind(passwordHash, mustChange, userId)
    .run()
}

export const setRecoveryHash = (db, userId, hash) =>
  db.prepare('UPDATE users SET recovery_hash = ? WHERE id = ?').bind(hash, userId).run()

export async function createResetRequest(db, userId) {
  const membership = await db
    .prepare(
      `SELECT g.teacher_id
         FROM students s JOIN groups g ON g.id = s.group_id
        WHERE s.user_id = ? AND s.archived = 0
        ORDER BY s.id LIMIT 1`
    )
    .bind(userId)
    .first()
  if (!membership) return null

  const pending = await db
    .prepare("SELECT id FROM reset_requests WHERE user_id = ? AND status = 'pending'")
    .bind(userId)
    .first()
  if (pending) return { teacherId: membership.teacher_id }

  await db
    .prepare('INSERT INTO reset_requests (user_id, teacher_id) VALUES (?, ?)')
    .bind(userId, membership.teacher_id)
    .run()
  return { teacherId: membership.teacher_id }
}

export async function listResetRequests(db, teacherId) {
  const { results } = await db
    .prepare(
      `SELECT r.id, r.created_at, u.name AS student_name, u.email AS student_email
         FROM reset_requests r JOIN users u ON u.id = r.user_id
        WHERE r.teacher_id = ? AND r.status = 'pending'
        ORDER BY r.id DESC`
    )
    .bind(teacherId)
    .all()
  return results
}

export async function resolveResetRequest(db, teacherId, requestId, passwordHash) {
  const request = await db
    .prepare(
      "SELECT id, user_id FROM reset_requests WHERE id = ? AND teacher_id = ? AND status = 'pending'"
    )
    .bind(requestId, teacherId)
    .first()
  if (!request) return null

  await db
    .prepare('UPDATE users SET password_hash = ?, must_change = 1 WHERE id = ?')
    .bind(passwordHash, request.user_id)
    .run()
  await db
    .prepare(
      "UPDATE reset_requests SET status = 'done', resolved_at = datetime('now') WHERE user_id = ? AND status = 'pending'"
    )
    .bind(request.user_id)
    .run()
  return { userId: request.user_id }
}

/* ---------- grades ---------- */

export async function listGrades(db, teacherId) {
  const { results } = await db
    .prepare(
      `SELECT id, teacher_id, stage, name, position
         FROM grades
        WHERE teacher_id IS NULL OR teacher_id = ?
        ORDER BY position, id`
    )
    .bind(teacherId)
    .all()
  return results
}

export async function createGrade(db, teacherId, { stage, name }) {
  const info = await db
    .prepare('INSERT INTO grades (teacher_id, stage, name, position) VALUES (?, ?, ?, 99)')
    .bind(teacherId, stage, name)
    .run()
  return db.prepare('SELECT * FROM grades WHERE id = ?').bind(info.meta.last_row_id).first()
}

/* ---------- groups ---------- */

export async function listGroups(db, teacherId) {
  const { results } = await db
    .prepare(
      `SELECT g.id, g.name, g.join_code, g.fee, g.grade_id, gr.name AS grade_name, gr.stage,
              (SELECT COUNT(*) FROM students s WHERE s.group_id = g.id AND s.archived = 0) AS student_count
         FROM groups g
         LEFT JOIN grades gr ON gr.id = g.grade_id
        WHERE g.teacher_id = ?
        ORDER BY g.id`
    )
    .bind(teacherId)
    .all()
  return results
}

export async function createGroup(db, teacherId, { name, gradeId, fee }) {
  let code = randomCode(6)
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existing = await db
      .prepare('SELECT id FROM groups WHERE join_code = ?')
      .bind(code)
      .first()
    if (!existing) break
    code = randomCode(6)
  }

  const info = await db
    .prepare(
      'INSERT INTO groups (teacher_id, grade_id, name, join_code, fee) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(teacherId, gradeId || null, name, code, fee)
    .run()

  return db.prepare('SELECT * FROM groups WHERE id = ?').bind(info.meta.last_row_id).first()
}

/* ---------- students ---------- */

const studentColumns = `
  s.id, s.name, s.phone, s.age, s.code, s.fee, s.group_id, s.grade_id, s.archived,
  s.user_id IS NOT NULL AS joined,
  g.name AS group_name, gr.name AS grade_name, gr.stage,
  (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.present = 1) AS present,
  (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id) AS total,
  CASE WHEN p.paid_at IS NOT NULL THEN p.amount ELSE 0 END AS paid_amount,
  CASE WHEN p.paid_at IS NOT NULL THEN 1 ELSE 0 END AS paid
`

export async function listStudents(
  db,
  teacherId,
  { groupId = null, gradeId = null, month = monthOf() } = {}
) {
  const { results } = await db
    .prepare(
      `SELECT ${studentColumns}
         FROM students s
         JOIN groups g ON g.id = s.group_id
         LEFT JOIN grades gr ON gr.id = s.grade_id
         LEFT JOIN payments p ON p.student_id = s.id AND p.month = ?
        WHERE s.teacher_id = ? AND s.archived = 0
          AND (? IS NULL OR s.group_id = ?)
          AND (? IS NULL OR s.grade_id = ?)
        ORDER BY gr.position, s.name`
    )
    .bind(month, teacherId, groupId, groupId, gradeId, gradeId)
    .all()
  return results
}

async function nextStudentCode(db) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomCode(6)
    const existing = await db.prepare('SELECT id FROM students WHERE code = ?').bind(code).first()
    if (!existing) return code
  }
  return randomCode(8)
}

export async function addStudent(db, teacherId, { name, phone, age, groupId, fee }) {
  const group = await db
    .prepare('SELECT id, grade_id, fee FROM groups WHERE id = ? AND teacher_id = ?')
    .bind(groupId, teacherId)
    .first()
  if (!group) return null

  const info = await db
    .prepare(
      `INSERT INTO students (teacher_id, group_id, grade_id, name, phone, age, code, fee)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      teacherId,
      group.id,
      group.grade_id,
      name,
      phone || '',
      age || null,
      await nextStudentCode(db),
      fee || group.fee
    )
    .run()

  return db.prepare('SELECT * FROM students WHERE id = ?').bind(info.meta.last_row_id).first()
}

export async function updateStudent(db, teacherId, studentId, fields) {
  const student = await db
    .prepare('SELECT id, group_id FROM students WHERE id = ? AND teacher_id = ?')
    .bind(studentId, teacherId)
    .first()
  if (!student) return null

  let groupId = student.group_id
  let gradeId = null
  if (fields.groupId) {
    const group = await db
      .prepare('SELECT id, grade_id FROM groups WHERE id = ? AND teacher_id = ?')
      .bind(fields.groupId, teacherId)
      .first()
    if (!group) return null
    groupId = group.id
    gradeId = group.grade_id
  }

  await db
    .prepare(
      `UPDATE students
          SET name = COALESCE(?, name),
              phone = COALESCE(?, phone),
              age = COALESCE(?, age),
              fee = COALESCE(?, fee),
              group_id = ?,
              grade_id = COALESCE(?, grade_id),
              archived = COALESCE(?, archived)
        WHERE id = ? AND teacher_id = ?`
    )
    .bind(
      fields.name ?? null,
      fields.phone ?? null,
      fields.age ?? null,
      fields.fee ?? null,
      groupId,
      gradeId,
      fields.archived ?? null,
      studentId,
      teacherId
    )
    .run()

  return db.prepare('SELECT * FROM students WHERE id = ?').bind(studentId).first()
}

/* ---------- sessions & payments ---------- */

export async function listSessions(db, teacherId) {
  const { results } = await db
    .prepare(
      `SELECT se.id, se.date, se.present_count, se.total_count, g.name AS group_name
         FROM sessions se
         JOIN groups g ON g.id = se.group_id
        WHERE se.teacher_id = ?
        ORDER BY se.date DESC, se.id DESC
        LIMIT 8`
    )
    .bind(teacherId)
    .all()
  return results
}

export async function saveAttendance(db, teacherId, { groupId, date, presentIds }) {
  const group = await db
    .prepare('SELECT id FROM groups WHERE id = ? AND teacher_id = ?')
    .bind(groupId, teacherId)
    .first()
  if (!group) return null

  const { results: roster } = await db
    .prepare('SELECT id FROM students WHERE group_id = ? AND teacher_id = ? AND archived = 0')
    .bind(groupId, teacherId)
    .all()

  const session = await db
    .prepare(
      'INSERT INTO sessions (teacher_id, group_id, date, present_count, total_count) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(teacherId, groupId, date, presentIds.length, roster.length)
    .run()

  const sessionId = session.meta.last_row_id
  if (roster.length) {
    await db.batch(
      roster.map((student) =>
        db
          .prepare('INSERT INTO attendance (session_id, student_id, present) VALUES (?, ?, ?)')
          .bind(sessionId, student.id, presentIds.includes(student.id) ? 1 : 0)
      )
    )
  }

  return { id: sessionId, present: presentIds.length, total: roster.length }
}

export async function collectPayment(db, teacherId, { studentId, month = monthOf() }) {
  const student = await db
    .prepare('SELECT id, fee, group_id FROM students WHERE id = ? AND teacher_id = ?')
    .bind(studentId, teacherId)
    .first()
  if (!student) return null

  await db
    .prepare(
      `INSERT INTO payments (student_id, group_id, month, amount, paid_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT (student_id, month) DO UPDATE SET paid_at = datetime('now'), amount = excluded.amount`
    )
    .bind(student.id, student.group_id, month, student.fee)
    .run()

  return { ok: true, studentId: student.id, month, amount: student.fee }
}

export async function teacherSummary(db, teacherId, month = monthOf()) {
  return db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM students WHERE teacher_id = ?1 AND archived = 0) AS students,
         (SELECT COUNT(*) FROM groups WHERE teacher_id = ?1) AS groups,
         (SELECT COUNT(*) FROM sessions WHERE teacher_id = ?1) AS sessions,
         (SELECT COALESCE(SUM(p.amount), 0) FROM payments p
            JOIN students s ON s.id = p.student_id
           WHERE s.teacher_id = ?1 AND p.month = ?2) AS income,
         (SELECT COUNT(*) FROM payments p
            JOIN students s ON s.id = p.student_id
           WHERE s.teacher_id = ?1 AND p.month = ?2) AS paid,
         (SELECT COALESCE(SUM(s.fee), 0) FROM students s
           WHERE s.teacher_id = ?1 AND s.archived = 0) AS expected,
         (SELECT COALESCE(SUM(present_count), 0) FROM sessions WHERE teacher_id = ?1) AS present_total,
         (SELECT COALESCE(SUM(total_count), 0) FROM sessions WHERE teacher_id = ?1) AS attendance_total`
    )
    .bind(teacherId, month)
    .first()
}

/* ---------- student side ---------- */

export async function studentMemberships(db, userId, month = monthOf()) {
  const { results } = await db
    .prepare(
      `SELECT s.id AS student_id, s.fee, s.code, g.id AS group_id, g.name AS group_name,
              gr.name AS grade_name, g.join_code, u.name AS teacher_name,
              (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.present = 1) AS present,
              (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id) AS total,
              CASE WHEN p.paid_at IS NOT NULL THEN 1 ELSE 0 END AS paid
         FROM students s
         JOIN groups g ON g.id = s.group_id
         JOIN users u ON u.id = g.teacher_id
         LEFT JOIN grades gr ON gr.id = s.grade_id
         LEFT JOIN payments p ON p.student_id = s.id AND p.month = ?
        WHERE s.user_id = ? AND s.archived = 0
        ORDER BY g.id`
    )
    .bind(month, userId)
    .all()
  return results
}

export async function joinGroup(db, user, code) {
  const value = code.trim().toUpperCase()

  const personal = await db
    .prepare(
      `SELECT s.id, s.group_id, s.user_id, s.archived, g.name AS group_name, g.teacher_id
         FROM students s JOIN groups g ON g.id = s.group_id
        WHERE s.code = ?`
    )
    .bind(value)
    .first()

  if (personal) {
    if (personal.archived) return { error: 'الكود ده مش شغال' }
    if (personal.user_id === user.id) return { error: 'انت مسجل في المجموعة دي بالفعل' }
    if (personal.user_id) return { error: 'الكود ده مستخدم بالفعل، كلم المدرّس' }

    const claimed = await db
      .prepare('UPDATE students SET user_id = ? WHERE id = ? AND user_id IS NULL')
      .bind(user.id, personal.id)
      .run()
    if (!claimed.meta || claimed.meta.changes === 0)
      return { error: 'الكود ده مستخدم بالفعل، كلم المدرّس' }
    return { group: { id: personal.group_id, name: personal.group_name } }
  }

  const group = await db
    .prepare('SELECT id, teacher_id, name, join_code FROM groups WHERE join_code = ?')
    .bind(value)
    .first()
  if (!group) return { error: 'الكود غلط، اتأكد منه وجرب تاني' }

  const existing = await db
    .prepare('SELECT id FROM students WHERE user_id = ? AND group_id = ?')
    .bind(user.id, group.id)
    .first()
  if (existing) return { error: 'انت مسجل في المجموعة دي بالفعل' }

  const unclaimed = await db
    .prepare(
      `SELECT id FROM students
        WHERE group_id = ? AND user_id IS NULL AND lower(name) = lower(?)
        ORDER BY id LIMIT 1`
    )
    .bind(group.id, user.name)
    .first()

  if (unclaimed) {
    await db
      .prepare('UPDATE students SET user_id = ? WHERE id = ?')
      .bind(user.id, unclaimed.id)
      .run()
  } else {
    await db
      .prepare(
        'INSERT INTO students (teacher_id, group_id, user_id, name, phone, code, fee) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        group.teacher_id,
        group.id,
        user.id,
        user.name,
        '',
        await nextStudentCode(db),
        (await db.prepare('SELECT fee FROM groups WHERE id = ?').bind(group.id).first()).fee
      )
      .run()
  }

  return { group: { id: group.id, name: group.name, join_code: group.join_code } }
}
