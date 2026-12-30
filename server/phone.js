// Cambodian mobile numbers (Cellcard, Smart, Metfone, Seatel). The same rules are in src/services/phone.js:
// keep both files in step.
//
// Accepted: 012 345 678, 012-345-678, +855 12 345 678, 855 97 123 4567, 12 345 678 (no first 0).
// Saved as the local form with spaces: "012 345 678" or "097 123 4567".

export const OPERATORS = {
  Cellcard: ['011', '012', '014', '017', '061', '076', '077', '078', '079', '085', '089', '092', '095', '099'],
  Smart: ['010', '015', '016', '069', '070', '081', '086', '087', '093', '096', '098'],
  Metfone: ['031', '060', '066', '067', '068', '071', '088', '090', '097'],
  Seatel: ['018'],
}
const OPERATOR_OF = new Map(Object.entries(OPERATORS).flatMap(([name, list]) => list.map((p) => [p, name])))

/** { ok, phone (formatted), operator } for a Cambodian mobile number, or { ok: false }. */
export function khMobile(input) {
  let s = String(input ?? '').trim().replace(/[\s().-]/g, '')
  if (/^(\+|00)?855/.test(s)) s = `0${s.replace(/^(\+|00)?855/, '').replace(/^0/, '')}`
  else if (/^[1-9]\d{7,8}$/.test(s)) s = `0${s}`
  if (!/^0\d{8,9}$/.test(s)) return { ok: false }
  const operator = OPERATOR_OF.get(s.slice(0, 3))
  if (!operator) return { ok: false }
  const phone = `${s.slice(0, 3)} ${s.slice(3, 6)} ${s.slice(6)}`
  return { ok: true, phone, operator }
}
