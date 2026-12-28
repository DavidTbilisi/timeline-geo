<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent, ResolvedPeriod } from '../../types'
import { useLocalized } from '../../i18n'
import { formatDateRange, median } from '../../layout'
import iconPeople from '../../assets/explorer/icon-people.svg'
import iconEvents from '../../assets/explorer/icon-events.svg'
import iconStatistics from '../../assets/explorer/icon-statistics.svg'

/** Figures for one period (Figma "Timeline / Period statistics"), computed from every entry of the period. */
const props = defineProps<{ period: ResolvedPeriod; events: LaidOutEvent[]; selectedSlug: string | null }>()

const { t } = useI18n()
const { l } = useLocalized()

const people = computed(() => props.events.filter((e) => e.kind === 'person'))
const happenings = computed(() => props.events.filter((e) => e.kind !== 'person'))
const major = computed(() => happenings.value.filter((e) => e.type === 'major').length)

// People with both dates, longest life first. An unknown lifespan is left out, not counted as zero.
const lifespans = computed(() =>
  people.value
    .filter((e) => e.end > e.start)
    .map((e) => ({ slug: e.slug, name: l(e.title), years: e.end - e.start }))
    .sort((a, b) => b.years - a.years),
)
const years = computed(() => lifespans.value.map((p) => p.years))
const approx = (n: number) => (years.value.length ? t('explorer.stats.approxYears', { n: Math.round(n) }) : '–')
const mean = computed(() => years.value.reduce((sum, y) => sum + y, 0) / years.value.length)
// The chart's scale ends on the next round 50 years above the longest life.
const axisMax = computed(() => Math.ceil((years.value[0] ?? 0) / 50) * 50)

// From the earliest entry to the latest. An event counts at its start year, as on the canvas.
const span = computed(() => {
  if (!props.events.length) return null
  const start = Math.min(...props.events.map((e) => e.start))
  const end = Math.max(...props.events.map((e) => (e.kind === 'person' ? e.end : e.start)))
  return { years: end - start, label: formatDateRange(start, end, { bc: t('timeline.bc'), ad: t('timeline.ad') }) }
})
</script>

<template>
  <section class="tlx-insights" data-testid="explorer-stats" :aria-label="t('explorer.stats.title')">
    <p class="tlx-label">{{ t('explorer.stats.insights') }}&nbsp;&nbsp;/&nbsp;&nbsp;{{ l(period.name) }}</p>
    <h2 class="tlx-serif">{{ t('explorer.stats.title') }}</h2>
    <p class="tlx-insights-hint">{{ t('explorer.stats.subtitle') }}</p>
    <p class="tlx-insights-scope">
      <template v-if="span">{{ span.label }}&nbsp;&nbsp;·&nbsp;&nbsp;</template>{{ t('explorer.stats.chronology') }}&nbsp;&nbsp;·&nbsp;&nbsp;{{ t('explorer.stats.wholePeriod') }}
    </p>

    <div class="tlx-insights-tiles">
      <div class="tlx-tile">
        <p class="tlx-label">{{ t('explorer.people') }}</p>
        <p class="tlx-tile-value" data-testid="explorer-stats-people">{{ people.length }}</p>
        <p>{{ t('explorer.stats.inPeriod') }}</p>
        <img :src="iconPeople" width="20" height="20" alt="" />
      </div>
      <div class="tlx-tile">
        <p class="tlx-label">{{ t('explorer.events') }}</p>
        <p class="tlx-tile-value" data-testid="explorer-stats-events">{{ happenings.length }}</p>
        <p>{{ t('explorer.stats.inPeriod') }}</p>
        <img :src="iconEvents" width="20" height="20" alt="" />
      </div>
      <div class="tlx-tile">
        <p class="tlx-label">{{ t('explorer.stats.averageLifespan') }}</p>
        <p class="tlx-tile-value">{{ approx(mean) }}</p>
        <p>{{ t('explorer.stats.lifespans', { n: years.length }) }}</p>
        <img :src="iconStatistics" width="20" height="20" alt="" />
      </div>
    </div>

    <div class="tlx-insights-card">
      <p class="tlx-label">{{ t('explorer.stats.comparison') }}</p>
      <p class="tlx-insights-hint">{{ t(years.length ? 'explorer.stats.comparisonHint' : 'explorer.stats.noLifespans') }}</p>
      <ul v-if="years.length" class="tlx-bars">
        <li v-for="p in lifespans" :key="p.slug" :class="{ 'is-selected': p.slug === selectedSlug }">
          <strong :title="p.name">{{ p.name }}</strong>
          <span class="tlx-bar" aria-hidden="true"><span :style="{ width: (p.years / axisMax) * 100 + '%' }" /></span>
          <em>{{ approx(p.years) }}</em>
        </li>
        <li class="tlx-bars-axis" aria-hidden="true">
          <span />
          <span><span>{{ t('explorer.stats.axisYears', { n: 0 }) }}</span><span>{{ t('explorer.stats.axisYears', { n: axisMax }) }}</span></span>
          <span />
        </li>
      </ul>
    </div>

    <div class="tlx-insights-card">
      <p class="tlx-label">{{ t('explorer.stats.more') }}</p>
      <div class="tlx-aggregates">
        <div>
          <strong>{{ approx(median(years)) }}</strong>
          {{ t('explorer.stats.median') }}
          <small>{{ t('explorer.stats.estimates', { n: years.length }) }}</small>
        </div>
        <div>
          <strong>{{ span ? t('explorer.stats.years', { n: span.years }) : '–' }}</strong>
          {{ t('explorer.stats.window') }}
          <small>{{ span?.label }}</small>
        </div>
        <div>
          <strong>{{ major }} + {{ happenings.length - major }}</strong>
          {{ t('explorer.stats.eventTypes') }}
          <small>{{ t('explorer.stats.eventTypesNote') }}</small>
        </div>
      </div>
    </div>
  </section>
</template>
