export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers
    }
  })

export const monthOf = (date = new Date()) => date.toISOString().slice(0, 7)

export const notFound = (path) => json({ error: 'not found', path }, 404)

export const badRequest = (message) => json({ error: message }, 400)

export const unauthorized = () => json({ error: 'لازم تسجل دخول الأول' }, 401)

export const forbidden = () => json({ error: 'مش مسموح لك بالإجراء ده' }, 403)

export const readCookie = (request, name) => {
  const header = request.headers.get('cookie') || ''
  const match = header.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return match ? decodeURIComponent(match[1]) : null
}

export const SESSION_COOKIE = 'hissa_session'

export const sessionCookie = (token, maxAgeSeconds) =>
  `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}; Secure`

export const clearedCookie = () =>
  `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`
