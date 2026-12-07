const qs = (params) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') search.set(key, value)
  })
  const query = search.toString()
  return query ? '?' + query : ''
}

async function request(path, options = {}) {
  const response = await fetch('/api' + path, {
    headers: { 'content-type': 'application/json' },
    ...options
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || 'حصلت مشكلة، جرب تاني')
  }
  return data
}

export const api = {
  me: () => request('/auth/me'),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  forgot: (email) => request('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
  resetWithCode: (payload) =>
    request('/auth/reset-with-code', { method: 'POST', body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  recoveryCode: () => request('/auth/recovery-code', { method: 'POST' }),
  resetRequests: () => request('/teacher/reset-requests'),
  resolveReset: (id) => request('/teacher/reset-requests/' + id + '/resolve', { method: 'POST' }),

  teacherOverview: (params = {}) => request('/teacher/overview' + qs(params)),
  createGrade: (grade) =>
    request('/teacher/grades', { method: 'POST', body: JSON.stringify(grade) }),
  createGroup: (group) =>
    request('/teacher/groups', { method: 'POST', body: JSON.stringify(group) }),
  addStudent: (student) =>
    request('/teacher/students', { method: 'POST', body: JSON.stringify(student) }),
  updateStudent: (id, patch) =>
    request('/teacher/students/' + id, { method: 'PATCH', body: JSON.stringify(patch) }),
  saveAttendance: (payload) =>
    request('/teacher/attendance', { method: 'POST', body: JSON.stringify(payload) }),
  collectPayment: (studentId) =>
    request('/teacher/payments/collect', { method: 'POST', body: JSON.stringify({ studentId }) }),

  studentOverview: () => request('/student/overview'),
  joinGroup: (code) => request('/student/join', { method: 'POST', body: JSON.stringify({ code }) })
}
