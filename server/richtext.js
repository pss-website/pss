// Formatted text (job descriptions, blog posts) is stored as HTML.
// Everything is cleaned here before it is saved, so only safe formatting reaches the website.
import sanitizeHtml from 'sanitize-html'

const OPTIONS = {
  allowedTags: [
    'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'hr', 'a',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    th: ['colspan', 'rowspan'],
    td: ['colspan', 'rowspan'],
    ol: ['start'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }),
  },
}

// Blog posts may also contain images, but only ones uploaded to the blog (no outside images).
export const BLOG_IMAGE_SRC = /^(?:https?:\/\/[^/\s]+)?\/api\/blog\/images\/[a-f0-9-]+\.(?:png|jpe?g|webp|gif)$/i
const IMAGE_OPTIONS = {
  ...OPTIONS,
  allowedTags: [...OPTIONS.allowedTags, 'img'],
  allowedAttributes: { ...OPTIONS.allowedAttributes, img: ['src', 'alt', 'title'] },
  exclusiveFilter: (frame) => frame.tag === 'img' && !BLOG_IMAGE_SRC.test(frame.attribs.src || ''),
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const looksLikeHtml = (value) => /<([a-z][a-z0-9]*)\b[^>]*>/i.test(value)

/** Plain text (older jobs) -> HTML: lines become a bullet list, or paragraphs. */
export function plainToHtml(text, asList) {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  if (asList) {
    const items = lines.filter(Boolean)
    return items.length ? `<ul>${items.map((l) => `<li><p>${escapeHtml(l)}</p></li>`).join('')}</ul>` : ''
  }
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${block.split(/\r?\n/).map((l) => escapeHtml(l.trim())).join('<br>')}</p>`)
    .join('')
}

/** Returns clean HTML, or '' when there is no visible content. */
export function cleanRichText(value, { asList = false, allowImages = false } = {}) {
  if (!value) return ''
  const html = looksLikeHtml(value) ? sanitizeHtml(value, allowImages ? IMAGE_OPTIONS : OPTIONS) : plainToHtml(value, asList)
  const visible = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
  return visible || /<(table|hr|img)\b/i.test(html) ? html : ''
}
