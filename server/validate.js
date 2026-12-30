import { khMobile } from './phone.js'
import { cleanRichText } from './richtext.js'

export const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'contract', 'internship', 'volunteer']
export const JOB_STATUSES = ['draft', 'published', 'closed']
export const APPLICATION_STATUSES = ['new', 'reviewed', 'shortlisted', 'rejected', 'hired']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function text(body, field, { max, required = false }, errors) {
  const raw = body?.[field]
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (required && !value) errors[field] = 'required'
  else if (value.length > max) errors[field] = `max ${max} characters`
  return value
}

const RICH_MAX = 50000

function richText(body, field, asList, errors) {
  const raw = typeof body?.[field] === 'string' ? body[field] : ''
  if (raw.length > RICH_MAX) {
    errors[field] = `max ${RICH_MAX} characters`
    return ''
  }
  return cleanRichText(raw, { asList })
}

function oneOf(body, field, allowed, fallback, errors) {
  const value = body?.[field] ?? fallback
  if (!allowed.includes(value)) errors[field] = `must be one of: ${allowed.join(', ')}`
  return value
}

export function parseJob(body) {
  const errors = {}
  const job = {
    title: text(body, 'title', { max: 150, required: true }, errors),
    department: text(body, 'department', { max: 100 }, errors),
    location: text(body, 'location', { max: 150 }, errors),
    reports_to: text(body, 'reports_to', { max: 100 }, errors), // e.g. "Finance Manager"
    employment_type: oneOf(body, 'employment_type', EMPLOYMENT_TYPES, 'full_time', errors),
    summary: text(body, 'summary', { max: 500 }, errors),
    // Formatted text (HTML from the admin editor), cleaned before saving.
    announcement: richText(body, 'announcement', false, errors),
    description: richText(body, 'description', false, errors),
    responsibilities: richText(body, 'responsibilities', true, errors),
    requirements: richText(body, 'requirements', true, errors),
    deadline: text(body, 'deadline', { max: 10 }, errors) || null,
    status: oneOf(body, 'status', JOB_STATUSES, 'draft', errors),
  }
  if (job.deadline && (!DATE_RE.test(job.deadline) || Number.isNaN(Date.parse(job.deadline)))) {
    errors.deadline = 'must be a date (YYYY-MM-DD)'
  }
  return { job, errors }
}

export function parseApplication(body) {
  const errors = {}
  const application = {
    full_name: text(body, 'full_name', { max: 120, required: true }, errors),
    email: text(body, 'email', { max: 200, required: true }, errors),
    phone: text(body, 'phone', { max: 40, required: true }, errors),
    cover_letter: text(body, 'cover_letter', { max: 5000, required: true }, errors),
    expected_salary: text(body, 'expected_salary', { max: 100, required: true }, errors),
  }
  if (application.email && !errors.email && !EMAIL_RE.test(application.email)) {
    errors.email = 'invalid email'
  }
  if (application.phone && !errors.phone) {
    const mobile = khMobile(application.phone)
    if (mobile.ok) application.phone = mobile.phone
    else errors.phone = 'invalid phone'
  }
  // An amount is needed: a digit in any script (Khmer digits too).
  if (application.expected_salary && !errors.expected_salary && !/\p{Nd}/u.test(application.expected_salary)) {
    errors.expected_salary = 'must include an amount'
  }
  return { application, errors }
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}
