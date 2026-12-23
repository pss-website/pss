// Helpers shared by the blog pages and the blog admin.

/** The text in the site language, English when that language has none. */
export function pick(field, locale) {
  if (!field) return ''
  return field[locale] || field.en || ''
}

// Category colours (the server accepts these names). Full class names so Tailwind keeps them.
export const CATEGORY_COLORS = {
  sky: { text: 'text-sky-600', chip: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500', active: 'bg-sky-500 border-sky-500 text-white shadow-sky-100' },
  orange: { text: 'text-orange-600', chip: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500', active: 'bg-orange-500 border-orange-500 text-white shadow-orange-100' },
  green: { text: 'text-green-600', chip: 'bg-green-50 text-green-700', dot: 'bg-green-500', active: 'bg-green-600 border-green-600 text-white shadow-green-100' },
  violet: { text: 'text-violet-600', chip: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500', active: 'bg-violet-500 border-violet-500 text-white shadow-violet-100' },
  rose: { text: 'text-rose-600', chip: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500', active: 'bg-rose-500 border-rose-500 text-white shadow-rose-100' },
  amber: { text: 'text-amber-600', chip: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500', active: 'bg-amber-500 border-amber-500 text-white shadow-amber-100' },
  teal: { text: 'text-teal-600', chip: 'bg-teal-50 text-teal-700', dot: 'bg-teal-500', active: 'bg-teal-600 border-teal-600 text-white shadow-teal-100' },
  slate: { text: 'text-slate-600', chip: 'bg-slate-100 text-slate-700', dot: 'bg-slate-500', active: 'bg-slate-700 border-slate-700 text-white shadow-slate-200' },
}
export const colorOf = (category) => CATEGORY_COLORS[category?.color] || CATEGORY_COLORS.sky

/** Today in local time as YYYY-MM-DD. */
export const todayYmd = () => new Date().toLocaleDateString('en-CA')
