// Structure of a job's text (Responsibilities, Requirements...), so nested content is easy to scan.
// The input must already be clean HTML (renderRichText).
import { iconForTitle } from './jobIcons'

const isList = (el) => !!el && /^(UL|OL)$/.test(el.tagName)
const textOf = (el) => el.textContent.replace(/\s+/g, ' ').trim()

/** A paragraph written only in bold, e.g. <p><strong>Training</strong></p>. */
function isBoldLine(el) {
  if (el.tagName !== 'P') return false
  const text = textOf(el)
  const bold = [...el.querySelectorAll('strong, b')].filter((b) => !b.parentElement.closest('strong, b')).map((b) => b.textContent).join('')
  return !!text && text.length <= 120 && bold.replace(/\s+/g, '') === text.replace(/\s+/g, '')
}

/**
 * Splits the text in groups: each heading (or bold line above a list) with what follows it. Text
 * before the first heading is a group without a title. List items that have their own list are
 * marked. Returns [{ title, icon, html }]. Styles: .job-content in CareerDetailView.vue.
 */
export function jobGroups(html) {
  if (!html) return []
  const { body } = new DOMParser().parseFromString(html, 'text/html')

  // Empty lines typed between the parts: the design has its own spacing.
  for (const p of [...body.children]) if (p.tagName === 'P' && !textOf(p)) p.remove()

  for (const li of body.querySelectorAll('li')) {
    if (![...li.children].some(isList)) continue
    // A short line above its own points reads as a small title; a long sentence stays normal text.
    const lead = li.firstElementChild
    if (lead?.tagName === 'P' && textOf(lead).length <= 80) lead.className = 'job-lead'
  }

  const groups = []
  for (const el of body.children) {
    if (/^H[2-4]$/.test(el.tagName) || (isBoldLine(el) && isList(el.nextElementSibling))) {
      const title = textOf(el)
      if (title) groups.push({ title, icon: iconForTitle(title), html: '' })
    } else {
      if (!groups.length) groups.push({ title: '', icon: null, html: '' })
      groups.at(-1).html += el.outerHTML
    }
  }
  return groups
}
