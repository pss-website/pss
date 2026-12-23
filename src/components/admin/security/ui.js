// Shared styles and helpers for the Security dialog panels.
export const MIN_PASSWORD = 10

export const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5'
export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition'
export const codeInputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center text-xl font-black tracking-[0.4em] placeholder:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition'
export const primaryBtn =
  'px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold shadow-sm shadow-primary/30 hover:bg-primary-light transition disabled:opacity-70'
export const ghostBtn =
  'px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold hover:bg-slate-100 transition disabled:opacity-70'
export const dangerBtn =
  'px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition disabled:opacity-70'

/** Keeps only digits (max 6) and shows them as "123 456". */
export function formatCode(value) {
  const digits = String(value).replace(/\D/g, '').slice(0, 6)
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits
}
export const digitsOf = (value) => String(value).replace(/\D/g, '')

export const othersSignedOut = (n) => (n === 1 ? '1 other browser was signed out.' : n > 1 ? `${n} other browsers were signed out.` : '')
