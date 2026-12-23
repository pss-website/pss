// Shared contact details for the Contact page, from the editable texts.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFacebook } from '@/composables/useFacebook'

const PLACE = 'Promoting Skills For Success (PSS), Phnom Penh'
export const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(PLACE)}`
export const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(PLACE)}`

/** "023 99 55 00" -> "tel:+85523995500" (Cambodian numbers starting with 0). */
export function telHref(phone) {
    const plus = phone.trim().startsWith('+')
    let digits = phone.replace(/\D/g, '')
    if (!plus && digits.startsWith('0')) digits = `855${digits.slice(1)}`
    return digits ? `tel:+${digits}` : ''
}

export function useContact() {
    const { t } = useI18n()
    const { url: facebookUrl, label: facebookLabel } = useFacebook()
    const email = computed(() => t('common.footer.contact.email').trim())
    const phone = computed(() => t('common.footer.contact.phone').trim())
    const address = computed(() => t('contact.contact_info.address').trim())
    return { email, phone, address, facebookUrl, facebookLabel }
}
