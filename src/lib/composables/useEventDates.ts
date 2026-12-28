import { useI18n } from 'vue-i18n'
import type { TimelineEventInput } from '../types'
import { useLocalized, localizeEraTokens } from '../i18n'
import { formatDateRange } from '../layout'

/**
 * Returns a function giving an event's date label for the active locale.
 * A label authored in the active locale is used as-is; one borrowed from a
 * fallback locale gets its BC/AD tokens localized (issue #47); without an
 * authored label it is derived from the years. May contain HTML.
 */
export function useEventDates() {
  const { locale, t } = useI18n()
  const { pick } = useLocalized()
  return (event: Pick<TimelineEventInput, 'start' | 'end' | 'type' | 'dates'>): string => {
    const labels = { bc: t('timeline.bc'), ad: t('timeline.ad') }
    const entry = pick(event.dates)
    if (!entry) return formatDateRange(event.start, event.end, labels, { showDuration: event.type === 'major' })
    return entry.locale === locale.value ? entry.text : localizeEraTokens(entry.text, labels)
  }
}
