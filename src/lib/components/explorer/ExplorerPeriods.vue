<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { ResolvedPeriod } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { formatDateRange } from '../../layout'

/** The zoomed-out view (Figma "Timeline / Zoomed-out history and context"): every period, grouped by era. */
defineProps<{ period: ResolvedPeriod }>()
const emit = defineEmits<{ zoomIn: [] }>()

const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()

const end = (p: ResolvedPeriod) => config.periods[p.index + 1]?.startYear ?? config.layout.endYear
const dates = (p: ResolvedPeriod) => formatDateRange(p.startYear, end(p), { bc: t('timeline.bc'), ad: t('timeline.ad') })
const eras = computed(() =>
  config.eras
    .map((era) => ({ era, periods: config.periods.filter((p) => p.era === era.id) }))
    .filter((group) => group.periods.length),
)
</script>

<template>
  <section class="tlx-workspace" data-testid="explorer-periods" :aria-label="t('explorer.scale.periods')">
    <p class="tlx-label">{{ t('explorer.scale.label') }}&nbsp;&nbsp;/&nbsp;&nbsp;{{ t('explorer.scale.periods') }}</p>
    <h2 class="tlx-serif">{{ l(config.title) }}</h2>
    <p class="tlx-hint">{{ t('explorer.scale.subtitle') }}</p>
    <div class="tlx-pills">
      <button type="button" class="tlx-pill" aria-pressed="true">{{ t('explorer.scale.periods') }}</button>
      <button type="button" class="tlx-pill" data-testid="explorer-periods-zoom" @click="emit('zoomIn')">
        {{ t('explorer.people') }} &amp; {{ t('explorer.events') }}
      </button>
    </div>

    <div class="tlx-card tlx-scale">
      <template v-for="group in eras" :key="group.era.id">
        <p class="tlx-label">{{ l(group.era.name) }}</p>
        <!-- Wider for a longer period, but never narrower than its name: widths are not to scale. -->
        <div class="tlx-scale-row">
          <RouterLink
            v-for="p in group.periods"
            :key="p.id"
            :to="{ params: { slug: p.slug } }"
            :style="{ flexGrow: end(p) - p.startYear }"
            :aria-current="p.id === period.id ? 'true' : undefined"
            :title="dates(p)"
          >
            {{ l(p.name) }}
          </RouterLink>
        </div>
      </template>
      <p class="tlx-hint">{{ t('explorer.scale.note') }}</p>
    </div>

    <button type="button" class="tlx-card tlx-scale-guide" @click="emit('zoomIn')">+&nbsp;&nbsp;{{ t('explorer.scale.guidance') }}</button>
  </section>
</template>
