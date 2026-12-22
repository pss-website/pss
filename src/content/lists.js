// Editable lists: team members, partner logos, stories, programs and impact numbers.
//
// Each list has a built-in version (below), which the website shows until the list is edited in
// /admin/content ("Lists"). Once saved there, the saved list is shown instead.
// The server validates the same fields (server/content.js, SCHEMAS) — keep the two in step.
//
// Team member: { id, name: { en, fr, kh }, role: { en, fr, kh }, image }
// Partner:     { id, name, url, image }
// Record lists (stories, majors, ...): { id, image?, document?, ...fields } — see `fields` of each list.
//   Field types: text / long / lines (one item per line): { en, fr, kh }
//                number: '1800'   select: one of `options`
// image / document: { asset: 'images/...' } (a built-in file) or { file: '<uploaded file>' }
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { LOCALES, defaultTexts, imageUrl, lists, textOverrides } from '@/content'

// ---------- field definitions ----------

const text = (id, label, extra = {}) => ({ id, label, type: 'text', ...extra })
const long = (id, label, extra = {}) => ({ id, label, type: 'long', ...extra })
const select = (id, label, options) => ({ id, label, type: 'select', options })

// Story fields, in display order. `more`: shown after "Read more".
export const STORY_FIELDS = [
  text('name', 'Name', { required: true }),
  text('label', 'Location / position (under the name)'),
  text('title', 'Title (shown in quotes)'),
  long('intro', 'Introduction'),
  long('quote1', 'Quote'),
  long('body1', 'Paragraph 1', { more: true }),
  long('quote2', 'Quote 2', { more: true }),
  long('body2', 'Paragraph 2', { more: true }),
  long('impact', 'Paragraph 3 (impact)', { more: true }),
  long('closing', 'Closing quote', { more: true }),
  text('footer', 'Footer (class or company)'),
]

// Colors and icons offered for life-skills cards and impact numbers (components map them to styles).
export const LIFE_COLORS = [
  { value: 'orange', label: 'Orange' }, { value: 'blue', label: 'Blue' }, { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' }, { value: 'purple', label: 'Purple' },
]
export const LIFE_ICONS = [
  { value: 'smile', label: 'Smile' }, { value: 'home', label: 'House' }, { value: 'shield', label: 'Shield' },
  { value: 'heart', label: 'Heart' }, { value: 'book', label: 'Book' }, { value: 'star', label: 'Star' },
  { value: 'users', label: 'People' }, { value: 'music', label: 'Music' },
]
export const STAT_ICONS = [
  { value: 'graduation', label: 'Graduation cap' }, { value: 'briefcase', label: 'Briefcase' },
  { value: 'clock', label: 'Clock' }, { value: 'users', label: 'People' }, { value: 'heart', label: 'Heart' },
  { value: 'globe', label: 'Globe' }, { value: 'award', label: 'Award' }, { value: 'star', label: 'Star' },
]

// ---------- built-in lists ----------

const member = (id, photo, nameKey, roleKey) => ({ id, photo, nameKey, roleKey })

/** A built-in record: text fields come from translation keys (a list of keys = one per line). */
const record = (id, { image, document, keys = {}, values = {} }) => ({ id, image, document, keys, values })

const prefixed = (prefix, keys) =>
  Object.fromEntries(
    Object.entries(keys).map(([field, key]) => [
      field,
      Array.isArray(key) ? key.map((k) => `${prefix}.${k}`) : `${prefix}.${key}`,
    ]),
  )

const partnerLogos = (folder, prefix, count) =>
  Array.from({ length: count }, (_, i) => `images/partners/${folder}/${prefix} (${i + 1}).png`)

const careers = (major, count) => Array.from({ length: count }, (_, i) => `${major}_career${i + 1}`)

export const LISTS = {
  // --- Our Team page
  board: {
    label: 'Board of Directors', group: 'Our Team', page: '/team', kind: 'team',
    defaults: [
      member('sophorn', 'SOPHORN.png', 'ourTeam.board.member1_name', 'ourTeam.board.member1_role'),
      member('soursdey', 'SOUSDEY.png', 'ourTeam.board.member2_name', 'ourTeam.board.member2_role'),
      member('raksmey', 'RAKSMEY.png', 'ourTeam.board.member3_name', 'ourTeam.board.member3_role'),
      member('omouy', 'OMOUY.png', 'ourTeam.board.member4_name', 'ourTeam.board.member4_role'),
      member('chantha', 'CHANTHA.png', 'ourTeam.board.member5_name', 'ourTeam.board.member5_role'),
    ],
  },
  executive: {
    label: 'Executive Team', group: 'Our Team', page: '/team', kind: 'team',
    defaults: [
      member('bunna', 'BUNNA.png', 'ourTeam.executive_team.director_name', 'ourTeam.executive_team.director_role'),
      member('sros', 'SROS.png', 'ourTeam.executive_team.admin_director_name', 'ourTeam.executive_team.admin_director_role'),
      member('sreynich', 'SREYNICH.png', 'ourTeam.executive_team.ero_director_name', 'ourTeam.executive_team.ero_director_role'),
      member('thaina', 'THAINA.png', 'ourTeam.executive_team.selection_director_name', 'ourTeam.executive_team.selection_director_role'),
      member('lihuy', 'LIHUY.png', 'ourTeam.executive_team.training_director_name', 'ourTeam.executive_team.training_director_role'),
      member('sim', 'SIM.png', 'ourTeam.executive_team.edu_director_name', 'ourTeam.executive_team.edu_director_role'),
    ],
  },
  advisory: {
    label: 'Advisory Team', group: 'Our Team', page: '/team', kind: 'team',
    defaults: [
      member('phuong', 'PHUONG.jpg', 'ourTeam.advisor.member1_name', null),
      member('sarah', 'SARAH.jpg', 'ourTeam.advisor.member2_name', null),
      member('karyn', 'KARYN.JPG', 'ourTeam.advisor.member3_name', null),
    ],
  },

  // --- Home page
  partners: {
    label: 'Partner logos', group: 'Home', page: '/', kind: 'partner',
    defaults: [
      ...partnerLogos('ministries', 'MINISTORY', 2),
      ...partnerLogos('donors', 'DONOR', 3),
      ...partnerLogos('universities', 'UNI', 5),
      ...partnerLogos('banks', 'BANK', 5),
      ...partnerLogos('companies', 'COMPANY', 20),
      ...partnerLogos('ngos', 'NGO', 23),
    ].map((key, i) => ({ id: `p${i + 1}`, logo: key })),
  },

  // --- Impact (numbers are shown on both Home and Impact)
  impactStats: {
    label: 'Impact numbers', group: 'Home & Impact', page: '/impact', kind: 'record', noun: 'number',
    hint: 'The flip cards on the Home and Impact pages. The number counts up when a card is turned over.',
    image: 'required',
    fields: [
      text('value', 'Number', { type: 'number', required: true }),
      select('suffix', 'Symbol after the number', [
        { value: '', label: '(none)' }, { value: '+', label: '+' }, { value: '%', label: '%' },
      ]),
      text('label', 'Label', { required: true }),
      long('description', 'Description (back of the card)'),
      select('icon', 'Icon', STAT_ICONS),
    ],
    defaults: [
      ['graduation', '+', 'IMPACT (1).png'], ['briefcase', '%', 'IMPACT (2).png'],
      ['clock', '%', 'IMPACT (3).png'], ['users', '%', 'IMPACT (4).png'],
    ].map(([icon, suffix, photo], i) =>
      record(`stat${i + 1}`, {
        image: `images/impact/${photo}`,
        keys: prefixed('home.impact', { value: `stat${i + 1}_value`, label: `stat${i + 1}_label`, description: `stat${i + 1}_sub` }),
        values: { suffix, icon },
      }),
    ),
  },
  stories: {
    label: 'Alumni stories', group: 'Home & Impact', page: '/impact', kind: 'record', noun: 'story',
    image: 'required', imageShape: 'round', fields: STORY_FIELDS,
    defaults: [
      record('chanut', {
        image: 'images/students/CHANUT.JPG',
        keys: prefixed('impact.alumini.alumini_1', {
          name: 'name', label: 'location', title: 'title', intro: 'intro', quote1: 'quote_1', body1: 'body_1',
          quote2: 'quote_2', body2: 'body_2', impact: 'impact', closing: 'closing_quote', footer: 'class',
        }),
      }),
      record('piseth', {
        image: 'images/students/PISETH.JPG',
        keys: prefixed('impact.alumini.alumini_2', {
          name: 'name', label: 'location', title: 'title', intro: 'intro', quote1: 'quote_1', body1: 'body_1',
          quote2: 'quote_2', body2: 'body_2', impact: 'impact', closing: 'closing_quote', footer: 'class',
        }),
      }),
      record('kunthea', {
        image: 'images/students/KUNTHEA.jpg',
        keys: prefixed('impact.alumini.alumini_3', {
          name: 'name', label: 'position', intro: 'intro', quote1: 'qoute_1', body1: 'body_1', quote2: 'qoute_2',
          footer: 'class',
        }),
      }),
      record('partner', {
        image: 'images/partners/DL.png',
        keys: prefixed('impact.alumini.partner', {
          name: 'name', label: 'position', intro: 'intro', quote1: 'qoute_1', body1: 'body_1', quote2: 'qoute_2',
          footer: 'work_at',
        }),
      }),
    ],
  },

  // --- Programs page
  majors: {
    label: 'Majors', group: 'Programs', page: '/programs', kind: 'record', noun: 'major',
    hint: 'The two large cards at the top of the Programs page. The button text ("Check Detail Curriculum") is page text.',
    document: 'optional', documentLabel: 'Curriculum (PDF)',
    fields: [
      text('title', 'Title', { required: true }),
      long('description', 'Description'),
      text('careersTitle', 'Career pathways heading'),
      long('careers', 'Career pathways (one per line)', { type: 'lines' }),
      select('style', 'Card style', [{ value: 'light', label: 'White' }, { value: 'blue', label: 'Blue' }]),
    ],
    defaults: [
      record('web', {
        document: 'doc/PSS_2027_Curriculum_WEP.pdf',
        keys: prefixed('programs.majors', {
          title: 'major1_title', description: 'major1_desc', careersTitle: 'major1_career_path', careers: careers('major1', 4),
        }),
        values: { style: 'light' },
      }),
      record('snac', {
        document: 'doc/PSS_2027_Curriculum_SNAC.pdf',
        keys: prefixed('programs.majors', {
          title: 'major2_title', description: 'major2_desc', careersTitle: 'major2_career_path', careers: careers('major2', 6),
        }),
        values: { style: 'blue' },
      }),
    ],
  },
  selection: {
    label: 'Selection steps', group: 'Programs', page: '/programs', kind: 'record', noun: 'step',
    hint: 'Steps are numbered automatically in this order.',
    image: 'required',
    fields: [text('label', 'Step', { required: true })],
    defaults: [1, 2, 3, 4].map((n) =>
      record(`step${n}`, { image: `images/selections/STEP (${n}).png`, keys: { label: `programs.selection.step${n}` } }),
    ),
  },
  lifeSkills: {
    label: 'Life skills & wellbeing', group: 'Programs', page: '/programs', kind: 'record', noun: 'card',
    image: 'required',
    fields: [
      text('title', 'Title', { required: true }),
      long('description', 'Description'),
      select('color', 'Color', LIFE_COLORS),
      select('icon', 'Icon', LIFE_ICONS),
    ],
    defaults: [
      ['extra-course', 'extra_course', 1, 'orange', 'smile'],
      ['subsistence', 'subsistence', 2, 'blue', 'home'],
      ['health', 'health', 3, 'red', 'shield'],
    ].map(([id, key, n, color, icon]) =>
      record(id, {
        image: `images/life_skills/LIFE-SKILL (${n}).png`,
        keys: prefixed('programs.life_support', { title: `${key}_title`, description: `${key}_desc` }),
        values: { color, icon },
      }),
    ),
  },
}

/** Text keys used by the lists. They are edited with the lists, not as page text. */
export const LIST_TEXT_KEYS = new Set(
  Object.values(LISTS).flatMap((l) =>
    l.defaults.flatMap((d) => [d.nameKey, d.roleKey, ...Object.values(d.keys || {}).flat()]).filter(Boolean),
  ),
)

// ---------- reading lists ----------

const text_ = (locale, key) => (key ? (textOverrides[locale]?.[key] ?? defaultTexts[locale]?.[key] ?? '') : '')
const joinLines = (locale, key) =>
  Array.isArray(key) ? key.map((k) => text_(locale, k)).filter(Boolean).join('\n') : text_(locale, key)
const inAllLocales = (key) => Object.fromEntries(LOCALES.map((l) => [l, joinLines(l, key)]))

/** The built-in list as editable items (text in every language). */
export function builtInItems(listId) {
  const list = LISTS[listId]
  if (list.kind === 'partner') {
    return list.defaults.map((d) => ({ id: d.id, name: '', url: '', image: { asset: d.logo } }))
  }
  if (list.kind === 'record') {
    return list.defaults.map((d) => {
      const item = { id: d.id }
      if (list.image && d.image) item.image = { asset: d.image }
      if (list.document && d.document) item.document = { asset: d.document }
      for (const f of list.fields) {
        if (f.type === 'select') item[f.id] = d.values[f.id] ?? f.options[0].value
        else if (f.type === 'number') item[f.id] = d.values[f.id] ?? text_('en', d.keys[f.id])
        else item[f.id] = inAllLocales(d.keys[f.id])
      }
      return item
    })
  }
  return list.defaults.map((d) => ({
    id: d.id,
    name: inAllLocales(d.nameKey),
    role: inAllLocales(d.roleKey),
    image: { asset: `images/staffs/${d.photo}` },
  }))
}

/** The list's current items (saved list, or the built-in one). */
export const currentItems = (listId) => lists[listId] ?? builtInItems(listId)

const pick = (values, locale) => values?.[locale] || values?.en || Object.values(values || {}).find(Boolean) || ''

/**
 * For components: the list ready to display in the current language.
 * Every text field becomes a string; `src` is the image URL and `docUrl` the document URL.
 */
export function useList(listId) {
  const { locale } = useI18n()
  return computed(() =>
    currentItems(listId).map((item) => {
      const out = { id: item.id, name: '', role: '', url: '', src: imageUrl(item.image), docUrl: imageUrl(item.document) }
      for (const [field, value] of Object.entries(item)) {
        if (field === 'id' || field === 'image' || field === 'document') continue
        out[field] = typeof value === 'string' ? value : pick(value, locale.value)
      }
      return out
    }),
  )
}

/** Splits a "one per line" field into items. */
export const toLines = (value) => (value || '').split('\n').map((s) => s.trim()).filter(Boolean)
