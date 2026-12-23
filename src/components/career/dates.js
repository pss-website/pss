// Date helpers for the Careers pages.

export const DATE_LOCALES = { en: 'en-GB', fr: 'fr-FR', kh: 'km-KH' }

/** "2027-01-05" -> "5 January 2027" in the site language. */
export function formatDay(ymd, locale) {
  return new Date(`${ymd}T00:00:00`).toLocaleDateString(DATE_LOCALES[locale] || 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** SQLite UTC timestamp "YYYY-MM-DD HH:MM:SS" -> formatted day. */
export function formatTimestamp(ts, locale) {
  if (!ts) return ''
  return new Date(`${ts.replace(' ', 'T')}Z`).toLocaleDateString(DATE_LOCALES[locale] || 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Whole days from today (local time) until the deadline; null without a deadline. */
export function daysLeft(deadline) {
  if (!deadline) return null
  const today = new Date(new Date().toLocaleDateString('en-CA'))
  return Math.round((new Date(deadline) - today) / 86400000)
}
