<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Period } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { formatDateRange } from '../../layout'
import { resolveAsset } from '../../theme'
import { useTimelineNav } from '../../router/useTimelineNav'
import { log } from '../../utils/log'

const props = defineProps<{ period: Period }>()
const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const nav = useTimelineNav()

const cardImage = computed(() =>
  props.period.cardImage ? `url('${resolveAsset(config, props.period.cardImage)}')` : undefined,
)

/**
 * Periods only store a start year, so a period runs until the next one
 * begins; the last period shows its start year alone.
 */
const dates = computed(() => {
  const i = config.periods.findIndex(p => p.id === props.period.id)
  const next = config.periods[i + 1]
  const start = props.period.startYear
  return formatDateRange(start, next ? next.startYear : start, { bc: t('timeline.bc'), ad: t('timeline.ad') })
})

function goToPeriod() {
  log.ui('PeriodCard click', { id: props.period.id, slug: props.period.slug })
  nav.toPeriod(props.period.slug)
}
</script>

<template>
  <div
    class="landing-period hoverable"
    :style="{ '--period-color': period.color }"
    :data-id="period.id"
    :data-testid="`period-card-${period.id}`"
    @click="goToPeriod"
  >
    <div class="image" :style="{ backgroundImage: cardImage }" />
    <div class="info">
      <h3>{{ l(period.name) }}</h3>
      <!-- Date and call to action: shown by the explorer look only. -->
      <p class="card-dates">{{ dates }}</p>
      <div class="dash-line" />
      <h4>{{ l(period.description) }}</h4>
      <p class="card-explore">{{ t('landing.explorePeriod') }} <span aria-hidden="true">→</span></p>
    </div>
  </div>
</template>
