<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { TimelineEvent } from '@/types/event'
import { useTimelineStore } from '@/stores/timeline'
import { useEventsStore } from '@/stores/events'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { PERIODS } from '@/data/periods'
import { formatYearRange } from '@/utils/yearFormat'
import peopleIcon from '@/assets/icons/people.svg'
import eventsIcon from '@/assets/icons/events.svg'
import statisticsIcon from '@/assets/icons/statistics.svg'

/**
 * Figma 53:276 "Period statistics and aggregations". Real numbers for the
 * active period (after filters) — not the illustrative sample in the mockup.
 */
const emit = defineEmits<{ filters: [] }>()
const { t, locale } = useI18n()
const tl = useTimelineStore()
const eventsStore = useEventsStore()
const { name: periodName } = usePeriodCopy()

const entries = ref<TimelineEvent[]>([])
watch(() => tl.activePeriod, async (p) => { entries.value = await eventsStore.loadPeriod(p) }, { immediate: true })

const filtered = computed(() => {
  const { from, to, people, events } = tl.filters
  return entries.value.filter(e => {
    const isP = e.kind === 'person'
    if (isP ? !people : !events) return false
    const lo = Math.min(e.start, e.end), hi = Math.max(e.start, e.end)
    return !(from !== null && hi < from) && !(to !== null && lo > to)
  })
})
const people = computed(() => filtered.value.filter(e => e.kind === 'person'))
const events = computed(() => filtered.value.filter(e => e.kind !== 'person'))
const spans = computed(() =>
  people.value
    .map(p => ({ p, years: Math.round(Math.abs(p.end - p.start)) }))
    .filter(x => x.years > 0)
    .sort((a, b) => b.years - a.years))
const mean = computed(() => spans.value.length ? Math.round(spans.value.reduce((s, x) => s + x.years, 0) / spans.value.length) : null)
const median = computed(() => {
  const v = spans.value.map(x => x.years).sort((a, b) => a - b)
  if (!v.length) return null
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2)
})
const maxYears = computed(() => Math.max(150, ...spans.value.map(x => x.years)))
const major = computed(() => events.value.filter(e => e.type === 'major').length)
const minor = computed(() => events.value.length - major.value)

const period = computed(() => tl.activePeriodData)
const windowRange = computed(() => {
  const next = PERIODS[period.value.id]
  return { start: period.value.startYear, end: next ? next.startYear : new Date().getFullYear() }
})
const windowYears = computed(() => Math.abs(windowRange.value.end - windowRange.value.start))
const nm = (e: TimelineEvent) => (locale.value === 'ka' && e.titleKa ? e.titleKa : e.titleEn)
const approx = (n: number | null) => (n === null ? '—' : `~${n}`)
</script>

<template>
  <section class="st" data-testid="stats-view">
    <p class="st-eb">{{ t('explorer.stats.label', { period: periodName(period.slug) }) }}</p>
    <h2 class="st-title">{{ t('explorer.stats.title') }}</h2>
    <p class="st-sub">{{ t('explorer.stats.sub') }}</p>

    <div class="st-scope">
      <span>{{ t('explorer.stats.scopeLine', {
        range: formatYearRange(windowRange.start, windowRange.end, t),
        filters: tl.activeFilterCount ? t('explorer.stats.filtered') : t('explorer.stats.noFilters'),
      }) }}</span>
      <button type="button" @click="emit('filters')">{{ t('explorer.stats.changeFilters') }} ▾</button>
    </div>

    <div class="st-metrics">
      <div class="st-metric" data-testid="stat-people">
        <p class="st-m-l">{{ t('explorer.stats.people') }}</p><img :src="peopleIcon" width="20" height="20" alt="" />
        <p class="st-m-v">{{ people.length }}</p>
        <p class="st-m-c">{{ t('explorer.stats.inPeriod') }}</p>
      </div>
      <div class="st-metric" data-testid="stat-events">
        <p class="st-m-l">{{ t('explorer.stats.events') }}</p><img :src="eventsIcon" width="20" height="20" alt="" />
        <p class="st-m-v">{{ events.length }}</p>
        <p class="st-m-c">{{ t('explorer.stats.inPeriod') }}</p>
      </div>
      <div class="st-metric" data-testid="stat-lifespan">
        <p class="st-m-l">{{ t('explorer.stats.avgLifespan') }}</p><img :src="statisticsIcon" width="20" height="20" alt="" />
        <p class="st-m-v">{{ mean === null ? '—' : t('explorer.years', { n: mean }) }}</p>
        <p class="st-m-c">{{ t('explorer.stats.estimated', { n: spans.length }) }}</p>
      </div>
    </div>

    <div v-if="spans.length" class="st-card">
      <p class="st-eb">{{ t('explorer.stats.comparison') }}</p>
      <p class="st-c">{{ t('explorer.stats.comparisonSub') }}</p>
      <ul class="st-bars">
        <li v-for="(x, i) in spans.slice(0, 8)" :key="x.p.slug">
          <span class="st-bar-name">{{ nm(x.p) }}</span>
          <span class="st-bar-track"><span class="st-bar" :class="{ top: i === 0 }" :style="{ width: (x.years / maxYears) * 100 + '%' }" /></span>
          <span class="st-bar-v">{{ approx(x.years) }}</span>
        </li>
      </ul>
      <div class="st-axis"><span>0</span><span>{{ t('explorer.stats.years', { n: maxYears }) }}</span></div>
    </div>

    <div class="st-card">
      <p class="st-eb">{{ t('explorer.stats.more') }}</p>
      <div class="st-agg">
        <div><p class="st-a-v">{{ median === null ? '—' : t('explorer.years', { n: median }) }}</p><p class="st-a-l">{{ t('explorer.stats.median') }}</p><p class="st-a-c">{{ t('explorer.stats.estimated', { n: spans.length }) }}</p></div>
        <div><p class="st-a-v">{{ t('explorer.stats.years', { n: windowYears }) }}</p><p class="st-a-l">{{ t('explorer.stats.window') }}</p><p class="st-a-c">{{ formatYearRange(windowRange.start, windowRange.end, t) }}</p></div>
        <div><p class="st-a-v">{{ major }} + {{ minor }}</p><p class="st-a-l">{{ t('explorer.stats.categories') }}</p><p class="st-a-c">{{ t('explorer.stats.majorMinor') }}</p></div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.st { flex: 1; min-height: 0; overflow-y: auto; padding: 23px 20px 24px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: #f6eee2; box-shadow: 0 3px 12px #45301f14; }
.st-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.st-title { margin: 22px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.st-sub, .st-c { margin: 4px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.st-scope { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; height: 31px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
.st-scope button { border: 0; background: none; cursor: pointer; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.st-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 16px; }
.st-metric { position: relative; padding: 13px 15px; border: 1px solid var(--tl-color-border-default); border-radius: 8px; background: var(--tl-color-surface-card); box-shadow: 0 3px 12px #45301f14; }
.st-metric img { position: absolute; right: 16px; top: 12px; }
.st-m-l { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.st-m-v { margin: 8px 0 0; font: 700 22px/27px var(--tl-font-body); color: var(--tl-color-text-primary); }
.st-m-c { margin: 8px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.st-card { margin-top: 16px; padding: 16px 14px; border: 1px solid var(--tl-color-border-default); border-radius: 8px; background: var(--tl-color-surface-card); box-shadow: 0 3px 12px #45301f14; }
.st-bars { list-style: none; margin: 18px 0 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.st-bars li { display: flex; align-items: center; gap: 12px; }
.st-bar-name { width: 90px; flex: none; font: 600 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.st-bar-track { flex: 1; height: 13px; border-radius: 3px; background: #eee4d6; overflow: hidden; }
.st-bar { display: block; height: 100%; border-radius: 3px; background: #8fbcb2; }
.st-bar.top { background: var(--tl-color-surface-accent); }
.st-bar-v { width: 56px; flex: none; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); }
.st-axis { display: flex; justify-content: space-between; margin: 14px 68px 0 102px; font: 400 8px/10px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.st-agg { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 16px; }
.st-agg > div { padding-right: 16px; }
.st-agg > div + div { padding-left: 20px; border-left: 1px solid var(--tl-color-border-default); }
.st-a-v { margin: 0; font: 700 17px/22px var(--tl-font-body); color: var(--tl-color-text-primary); }
.st-a-l { margin: 8px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.st-a-c { margin: 4px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
