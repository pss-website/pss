// Address of the current page for sharing. In Khmer or French it carries the language, so the
// preview on Facebook, Telegram, etc. is in that language too (see server/share.js).
export function shareUrlOf(locale) {
  const url = window.location.href.split(/[?#]/)[0]
  return ['kh', 'fr'].includes(locale) ? `${url}?lang=${locale}` : url
}
