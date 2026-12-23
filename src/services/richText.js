// Formatted text (jobs, blog posts: HTML from the admin editor). The server already cleans it on save;
// it is cleaned again here before it is shown, and plain text from older jobs is converted.
import DOMPurify from 'dompurify'

const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'hr', 'a',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col',
]
const ALLOWED_ATTR = ['href', 'target', 'rel', 'colspan', 'rowspan', 'start']

// Blog posts may contain images uploaded to the blog, and no others.
const BLOG_IMAGE_SRC = /^(?:https?:\/\/[^/\s]+)?\/api\/blog\/images\/[a-f0-9-]+\.(?:png|jpe?g|webp|gif)$/i

let hooked = false
function purify(html, allowImages = false) {
  if (!hooked) {
    // Links open in a new tab, safely.
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A' && node.getAttribute('href')) {
        node.setAttribute('target', '_blank')
        node.setAttribute('rel', 'noopener noreferrer')
      }
      if (node.tagName === 'IMG') {
        if (!BLOG_IMAGE_SRC.test(node.getAttribute('src') || '')) node.remove()
        else node.setAttribute('loading', 'lazy')
      }
    })
    hooked = true
  }
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: allowImages ? [...ALLOWED_TAGS, 'img'] : ALLOWED_TAGS,
    ALLOWED_ATTR: allowImages ? [...ALLOWED_ATTR, 'src', 'alt', 'title', 'loading'] : ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|\/api\/blog\/images\/)/i,
  })
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const looksLikeHtml = (value) => /<([a-z][a-z0-9]*)\b[^>]*>/i.test(value || '')

/** Plain text -> HTML: lines become a bullet list (asList) or paragraphs. */
export function plainToHtml(text, asList = false) {
  if (!text) return ''
  if (asList) {
    const items = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    return items.length ? `<ul>${items.map((l) => `<li><p>${escapeHtml(l)}</p></li>`).join('')}</ul>` : ''
  }
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => `<p>${b.split(/\r?\n/).map((l) => escapeHtml(l.trim())).join('<br>')}</p>`)
    .join('')
}

/** HTML for the editor or the page, from stored text (HTML or older plain text). */
export function toRichHtml(value, asList = false) {
  return looksLikeHtml(value) ? value : plainToHtml(value, asList)
}

/** Clean HTML ready for v-html; '' when there is nothing visible. */
export function renderRichText(value, asList = false, { allowImages = false } = {}) {
  const html = purify(toRichHtml(value, asList), allowImages)
  const visible = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
  return visible || /<(table|hr|img)\b/i.test(html) ? html : ''
}
