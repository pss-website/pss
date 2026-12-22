import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const DEFAULT_URL = 'https://www.facebook.com/pss.cam'

/**
 * The PSS Facebook page, from the editable text "common.footer.contact.facebook_url"
 * (Page text → Navigation & footer). Only http(s) links are used.
 */
export function useFacebook() {
  const { t } = useI18n()
  const url = computed(() => {
    const value = t('common.footer.contact.facebook_url').trim()
    return /^https?:\/\//i.test(value) ? value : DEFAULT_URL
  })
  // Short form for display, e.g. "facebook.com/pss.cam".
  const label = computed(() => url.value.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''))
  return { url, label }
}
