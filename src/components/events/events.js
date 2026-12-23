// Helpers shared by the event pages and the events admin.
import { DATE_LOCALES } from '@/components/career/dates'

export { pick, colorOf, todayYmd } from '@/components/blog/blog'

const loc = (locale) => DATE_LOCALES[locale] || 'en-GB'
const asDate = (ymd) => new Date(`${ymd}T00:00:00`)

/** Parts for a calendar tile: { day: '17', month: 'Jan', weekday: 'Sat' }. */
export function dateTile(ymd, locale) {
  const d = asDate(ymd)
  return {
    day: String(d.getDate()),
    month: d.toLocaleDateString(loc(locale), { month: 'short' }).replace('.', ''),
    weekday: d.toLocaleDateString(loc(locale), { weekday: 'short' }).replace('.', ''),
  }
}

/** "Saturday 17 January 2027" or "17 – 19 January 2027" for events over several days. */
export function dateRange(ev, locale) {
  const l = loc(locale)
  const full = (ymd) => asDate(ymd).toLocaleDateString(l, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  if (!ev.endDate || ev.endDate === ev.startDate) return full(ev.startDate)
  const a = asDate(ev.startDate)
  const b = asDate(ev.endDate)
  try {
    return new Intl.DateTimeFormat(l, { day: 'numeric', month: 'long', year: 'numeric' }).formatRange(a, b)
  } catch {
    return `${a.toLocaleDateString(l)} – ${b.toLocaleDateString(l)}`
  }
}

/** "09:00 – 12:00", "09:00" or "". */
export const timeRange = (ev) => [ev.startTime, ev.endTime].filter(Boolean).join(' – ')

/** "5 January 2027". */
export const shortDate = (ymd, locale) => asDate(ymd).toLocaleDateString(loc(locale), { day: 'numeric', month: 'long', year: 'numeric' })

// ----- add to calendar -----
// Times are Cambodia time (UTC+7, no daylight saving).

const pad = (n) => String(n).padStart(2, '0')
function utcStamp(ymd, hm) {
  const [y, m, d] = ymd.split('-').map(Number)
  const [h, min] = hm.split(':').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d, h - 7, min))
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00Z`
}
const compact = (ymd) => ymd.replace(/-/g, '')
function nextDay(ymd) {
  const d = asDate(ymd)
  d.setDate(d.getDate() + 1)
  return d.toLocaleDateString('en-CA')
}

/** Start and end in calendar format: timed (UTC) when there is a start time, else whole days. */
function calendarTimes(ev) {
  const last = ev.endDate || ev.startDate
  if (ev.startTime) {
    const endTime = ev.endTime || (ev.endDate ? ev.startTime : `${pad(Math.min(23, Number(ev.startTime.slice(0, 2)) + 2))}${ev.startTime.slice(2)}`)
    return { start: utcStamp(ev.startDate, ev.startTime), end: utcStamp(last, endTime), allDay: false }
  }
  return { start: compact(ev.startDate), end: compact(nextDay(last)), allDay: true }
}

export function googleCalendarUrl(ev, title, details) {
  const { start, end } = calendarTimes(ev)
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${start}/${end}`, details, location: ev.location || '' })
  return `https://calendar.google.com/calendar/render?${q}`
}

const icsText = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n')

/** Downloads an .ics file (Apple Calendar, Outlook, phones). */
export function downloadIcs(ev, title, details, url) {
  const { start, end, allDay } = calendarTimes(ev)
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PSS Cambodia//Events//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:event-${ev.id}@promotingskillsforsuccess.org`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    allDay ? `DTSTART;VALUE=DATE:${start}` : `DTSTART:${start}`,
    allDay ? `DTEND;VALUE=DATE:${end}` : `DTEND:${end}`,
    `SUMMARY:${icsText(title)}`,
    ev.location ? `LOCATION:${icsText(ev.location)}` : '',
    `DESCRIPTION:${icsText(details)}`,
    `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean)
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${ev.slug}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** The registration badge of an event: { label, cls } (cls: Tailwind colours). */
export function regBadge(reg, t) {
  switch (reg?.state) {
    case 'open':
      if (reg.seatsLeft == null) return { label: t('events.list.free'), cls: 'bg-green-50 text-green-700 border-green-100' }
      return {
        label: `${reg.seatsLeft} ${t('events.list.seats_left')}`,
        cls: reg.seatsLeft <= 5 ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-green-50 text-green-700 border-green-100',
      }
    case 'waitlist': return { label: t('events.list.state_waitlist'), cls: 'bg-orange-50 text-orange-700 border-orange-100' }
    case 'full': return { label: t('events.list.state_full'), cls: 'bg-red-50 text-red-700 border-red-100' }
    case 'closed': return { label: t('events.list.state_closed'), cls: 'bg-slate-100 text-slate-600 border-slate-200' }
    case 'past': return { label: t('events.list.state_past'), cls: 'bg-slate-100 text-slate-500 border-slate-200' }
    default: return { label: t('events.list.free_entry'), cls: 'bg-sky-50 text-sky-700 border-sky-100' }
  }
}

/** Share of the seats taken, 0..1 (null without a seat limit). */
export const fillOf = (reg) => (reg?.capacity ? Math.min(1, (reg.capacity - (reg.seatsLeft ?? 0)) / reg.capacity) : null)

// ----- agenda -----

/** Number of days of an event (1 when it has no last day). */
export function dayCount(ev) {
  if (!ev?.startDate || !ev?.endDate) return 1
  return Math.max(1, Math.round((Date.parse(ev.endDate) - Date.parse(ev.startDate)) / 86400000) + 1)
}

/** The date (YYYY-MM-DD) of day n (1 = first day). */
export function dayDate(startDate, n) {
  const d = asDate(startDate)
  d.setDate(d.getDate() + n - 1)
  return d.toLocaleDateString('en-CA')
}

/** "Sat 13 Feb". */
export const dayLabel = (ymd, locale) =>
  asDate(ymd).toLocaleDateString(loc(locale), { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')

/** Morning (before 12:00), afternoon (12:00 to 16:59) or evening (from 17:00). */
export const periodOf = (time) => (!time ? null : time < '12:00' ? 'morning' : time < '17:00' ? 'afternoon' : 'evening')

/**
 * The items of one day, grouped by part of the day:
 * [{ period: 'morning' | 'afternoon' | 'evening' | null, from, to, items }].
 * An item without a time stays with the item before it (or the next one with a time).
 */
export function agendaPeriods(items) {
  const periods = items.map((a) => periodOf(a.time))
  for (let i = 0; i < periods.length; i++) {
    if (periods[i]) continue
    periods[i] = periods.slice(0, i).reverse().find(Boolean) || periods.slice(i + 1).find(Boolean) || null
  }
  const groups = []
  items.forEach((a, i) => {
    const last = groups.at(-1)
    if (last && last.period === periods[i]) last.items.push(a)
    else groups.push({ period: periods[i], items: [a] })
  })
  for (const g of groups) {
    const times = g.items.flatMap((a) => [a.time, a.end]).filter(Boolean).sort()
    g.from = times[0] || ''
    g.to = times.at(-1) || ''
  }
  return groups
}

/** A session's objectives in the language asked for, English when that language has none. */
export function objectivesOf(item, locale) {
  const o = item?.objectives
  if (!o) return []
  return o[locale]?.length ? o[locale] : o.en || []
}
