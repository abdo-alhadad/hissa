const DATE_LOCALE = 'ar-EG-u-nu-latn'

export const money = (value) => Number(value || 0).toLocaleString('en-US')

export const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')

export const longDate = (date) =>
  new Date(date).toLocaleDateString(DATE_LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })

export const shortDate = (isoDate) =>
  new Date(isoDate + 'T00:00:00').toLocaleDateString(DATE_LOCALE, {
    day: 'numeric',
    month: 'short'
  })

export const monthName = () =>
  new Date().toLocaleDateString(DATE_LOCALE, { month: 'long', year: 'numeric' })

export const percent = (part, total) => Math.round((part / Math.max(1, total)) * 100)
