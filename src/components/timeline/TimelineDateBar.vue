<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { getDateTicks, type DateTick } from '@/composables/useDateTicks'
import { STAGE_WIDTH } from '@/data/periods'
import { useTimelineStore } from '@/stores/timeline'

// flip = true: ticks at top of bar, label below (used for bottom bar)
// flip = false (default): ticks at bottom of bar, label above (used for top bar)
const props = defineProps<{ flip?: boolean }>()

const { t } = useI18n()
const tlStore = useTimelineStore()
const allTicks = getDateTicks()

// Quantize the visible window in canonical px so smooth frame-by-frame drags
// don't re-filter the tick list on every single pixel.
const BUCKET_PX = 400
const OVERSCAN_PX = 800

function lowerBound(ticks: DateTick[], x: number): number {
  let lo = 0, hi = ticks.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (ticks[mid].x < x) lo = mid + 1
    else hi = mid
  }
  return lo
}

const windowBounds = computed(() => {
  const viewW = (tlStore.viewportWidth || 1440) / (tlStore.zoom || 1)
  const start = Math.floor((tlStore.scrollLeft - OVERSCAN_PX) / BUCKET_PX) * BUCKET_PX
  const end = Math.ceil((tlStore.scrollLeft + viewW + OVERSCAN_PX) / BUCKET_PX) * BUCKET_PX
  return { start: Math.max(0, start), end: Math.min(STAGE_WIDTH, end) }
})

const visibleTicks = computed(() => {
  const { start, end } = windowBounds.value
  const first = lowerBound(allTicks, start)
  const last = lowerBound(allTicks, end + 1)
  return allTicks.slice(first, last)
})

const minorTicks = computed(() => visibleTicks.value.filter(t => !t.major))
const majorTicks = computed(() => visibleTicks.value.filter(t => t.major))

// Hovered event range (px on the stage). When set, labels/ticks inside this
// slice render darker so the event's date span pops against the period
// color overlay drawn behind them.
function inHoverRange(x: number): boolean {
  const r = tlStore.hoverRange
  return !!r && x >= r.startPx && x < r.endPx
}

function formatYear(year: number): string {
  if (year < 0) return `${Math.abs(year)} ${t('timeline.bc')}`
  if (year === 0) return `1 ${t('timeline.ad')}`
  return `${year} ${t('timeline.ad')}`
}

// Bottom datebar: year labels at the TOP of the cream strip with tick marks
// descending below them, pointing down toward the dark period footer band.
// `flip` is accepted for backwards compatibility but no longer alters
// positioning; only one datebar (the bottom one) is rendered.
void props
function minorTickStyle(x: number) {
  return { left: x + 'px', top: '0px' }
}
function majorTickStyle(x: number) {
  return { left: x + 'px', top: '0px' }
}
function labelStyle(x: number) {
  return { left: x + 'px', top: '24px', transform: 'translateX(-50%)' }
}
</script>

<template>
  <div class="relative" :style="{ width: STAGE_WIDTH + 'px', height: '100%' }">
    <!-- Minor ticks -->
    <div
      v-for="tick in minorTicks"
      :key="'m' + tick.x"
      class="absolute w-px tl-tick-minor"
      :class="{ 'in-hover': inHoverRange(tick.x) }"
      style="height: 8px;"
      :style="minorTickStyle(tick.x)"
    />

    <!-- Major ticks -->
    <div
      v-for="tick in majorTicks"
      :key="'M' + tick.x"
      class="absolute w-px tl-tick-major"
      :class="{ 'in-hover': inHoverRange(tick.x) }"
      style="height: 16px;"
      :style="majorTickStyle(tick.x)"
    />

    <!-- Major labels -->
    <span
      v-for="tick in majorTicks"
      :key="'L' + tick.x"
      class="absolute whitespace-nowrap pointer-events-none select-none tl-label"
      :class="{ 'in-hover': inHoverRange(tick.x) }"
      :style="labelStyle(tick.x)"
    >
      {{ formatYear(tick.year) }}
    </span>
  </div>
</template>

<style scoped>
/* Sit above the .tl-datebar-color overlay (z-index 1 in TimelineView.vue) so
   the year labels stay readable when the hover tint is painted behind them. */
.tl-tick-minor, .tl-tick-major, .tl-label { z-index: 2; }

.tl-tick-minor          { background: #dccdb8; }
.tl-tick-minor.in-hover { background: var(--tl-color-text-secondary); }

.tl-tick-major          { background: #bfa17a; }
.tl-tick-major.in-hover { background: var(--tl-color-text-primary); }

.tl-label          { font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.tl-label.in-hover { color: var(--tl-color-text-primary); font-weight: 700; }
</style>
