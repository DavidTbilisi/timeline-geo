<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useTimelineStore } from '@/stores/timeline'
import { useEventsStore } from '@/stores/events'
import { STAGE_WIDTH, STAGE_HEIGHT, DATEBAR_HEIGHT } from '@/data/periods'
import { PEOPLE_BOTTOM, LANE_TOP } from '@/utils/geometry'
import { useFullLabel } from '@/composables/useFullLabel'
import { useTimelineTransforms } from '@/composables/useTimelineTransforms'
import { useHoverOverlay } from '@/composables/useHoverOverlay'
import { isTextTarget } from '@/composables/useKeyboard'
import type { TimelineEvent } from '@/types/event'
import TimelineStage from './TimelineStage.vue'
import TimelineDateBar from './TimelineDateBar.vue'
import YearBubble from './YearBubble.vue'
import CanvasPointer from './CanvasPointer.vue'

/**
 * The parchment canvas (Figma 1:34 "Timeline / parchment canvas"). Hosts the
 * 68 000 px stage and its momentum scroller; sized by its parent instead of
 * the viewport, so the same component serves the Explorer layout and full
 * screen mode.
 */
const tlStore = useTimelineStore()
const eventsStore = useEventsStore()
const router = useRouter()
const { t } = useI18n()

const containerRef = ref<HTMLElement | null>(null)
const stageRef = ref<InstanceType<typeof TimelineStage> | null>(null)
const paperRef = ref<HTMLElement | null>(null)
const gridRef = ref<HTMLElement | null>(null)
const bottomDatebarRef = ref<HTMLElement | null>(null)
const bottomDatebarColorRef = ref<HTMLElement | null>(null)
const laneLabelsRef = ref<HTMLElement | null>(null)

const zoomLevel = computed(() => tlStore.zoom)

const { update: updateLabels } = useFullLabel(() => stageRef.value?.stageEl ?? null)

// Lane-label positions follow the active period's People skyline.
const peopleLabelTop = LANE_TOP - 26
const eventsLabelTop = computed(() => PEOPLE_BOTTOM[tlStore.activePeriod - 1] + 34)

const { setDimensions, scrollTo, scrollBy } = useTimelineTransforms(
  {
    containerRef,
    getStageEl: () => stageRef.value?.stageEl ?? null,
    paperRef,
    gridRef,
    bottomDatebarRef,
    laneLabelsRef,
  },
  zoomLevel,
  (canonicalLeft) => {
    updateLabels(canonicalLeft, zoomLevel.value)
    tlStore.setScroll(canonicalLeft)
  },
)

useHoverOverlay(
  () => stageRef.value?.stageEl ?? null,
  () => bottomDatebarColorRef.value,
)

function measure() {
  const el = containerRef.value
  if (!el) return null
  tlStore.setViewportWidth(el.clientWidth)
  setDimensions(el.clientWidth, el.clientHeight, STAGE_WIDTH * zoomLevel.value, STAGE_HEIGHT)
  return el
}

function init() {
  const setOrigin = (e: HTMLElement | null) => { if (e) e.style.transformOrigin = '0 0' }
  setOrigin(stageRef.value?.stageEl ?? null)
  setOrigin(paperRef.value)
  setOrigin(gridRef.value)
  setOrigin(bottomDatebarRef.value)
  if (!measure()) return
  scrollTo(tlStore.scrollToPeriod(tlStore.activePeriod) * zoomLevel.value, false)
}

// The canvas is sized by layout (sidebar, details panel, full screen), not
// by the window — observe the element itself.
let ro: ResizeObserver | null = null
onMounted(() => {
  init()
  if (containerRef.value) {
    // ResizeObserver always fires once on observe(); init() already measured.
    let first = true
    ro = new ResizeObserver(() => {
      if (first) { first = false; return }
      const left = tlStore.scrollLeft
      if (measure()) scrollTo(left * zoomLevel.value, false)
    })
    ro.observe(containerRef.value)
  }
  window.addEventListener('keydown', onKey)
  if (tlStore.selectedSlug) revealSelected(tlStore.selectedSlug, false)
})
onUnmounted(() => {
  ro?.disconnect()
  window.removeEventListener('keydown', onKey)
  if (scrollTimer) { clearTimeout(scrollTimer); scrollTimer = 0 }
})

function onKey(e: KeyboardEvent) {
  if (isTextTarget(e)) return
  if (e.key === 'ArrowLeft')          { e.preventDefault(); scrollBy(-300) }
  if (e.key === 'ArrowRight')         { e.preventDefault(); scrollBy(300) }
  if (e.key === '+' || e.key === '=') tlStore.stepZoom(1)
  if (e.key === '-' || e.key === '_') tlStore.stepZoom(-1)
}

// Zoom is owned by the store (toolbar control + keyboard). Anchor on the
// viewport center so the year under the center line stays fixed.
watch(() => tlStore.zoom, (z, oldZ) => {
  const w = containerRef.value?.clientWidth ?? 0
  const centerCanonical = tlStore.scrollLeft + (w / 2) / (oldZ || z)
  const targetLeft = Math.max(0, centerCanonical - (w / 2) / z)
  if (measure()) scrollTo(targetLeft * z, false)
})

// ── Period navigation ───────────────────────────────────────────────────
let scrollingToPeriod = false
let scrollTimer = 0
function suppressPeriodWatcher() {
  scrollingToPeriod = true
  if (scrollTimer) clearTimeout(scrollTimer)
  scrollTimer = window.setTimeout(() => { scrollingToPeriod = false; scrollTimer = 0 }, 800)
}
watch(() => tlStore.activePeriod, (p) => {
  if (scrollingToPeriod) return
  const startPx = tlStore.scrollToPeriod(p) * zoomLevel.value
  if (Math.abs(tlStore.scrollLeft * zoomLevel.value - startPx) > 500) {
    suppressPeriodWatcher()
    scrollTo(startPx, true)
  }
})

// ── Selection → bring the entry into view (search, deep links, related) ─
async function revealSelected(slug: string, animate = true) {
  const ev = await eventsStore.findBySlug(slug)
  const el = containerRef.value
  if (!ev || !el) return
  const z = zoomLevel.value
  const visibleLeft = tlStore.scrollLeft
  const visibleRight = visibleLeft + el.clientWidth / z
  if (ev.left >= visibleLeft + 40 && ev.left + Math.min(ev.laneWidth, 300) <= visibleRight - 40) return
  suppressPeriodWatcher()
  tlStore.activePeriod = ev.period
  // Center the entry so the active-period probe (viewport center) lands in its period.
  const targetLeft = Math.max(0, ev.left + Math.min(ev.laneWidth, 240) / 2 - el.clientWidth / z / 2)
  const targetTop = Math.max(0, ev.laneTop - 80)
  scrollTo(targetLeft * z, animate, targetTop)
}
watch(() => tlStore.selectedSlug, (slug) => { if (slug) revealSelected(slug) })

function onEventClick(event: TimelineEvent) {
  tlStore.selectEvent(event.slug)
  router.push(`/event/${event.slug}`)
}

defineExpose({ scrollBy })
</script>

<template>
  <div
    ref="containerRef"
    class="tl-canvas relative h-full w-full overflow-hidden cursor-grab active:cursor-grabbing select-none"
    data-testid="tl-canvas"
  >
    <!-- z=2: paper layer (kept for the transform pipeline; parchment comes
         from .tl-canvas's own background so it doesn't scroll). -->
    <div ref="paperRef" class="tl-paper" :style="{ width: STAGE_WIDTH + 'px', height: STAGE_HEIGHT + 'px' }" />

    <!-- z=3: year grid (parallax) -->
    <div ref="gridRef" class="tl-grid" :style="{ width: STAGE_WIDTH + 'px', height: STAGE_HEIGHT + 'px' }" />

    <!-- Lane labels — pinned left, scroll vertically with the stage -->
    <div ref="laneLabelsRef" class="lane-labels" aria-hidden="true">
      <span class="lane-label" :style="{ top: peopleLabelTop + 'px' }">{{ t('explorer.people') }}</span>
      <span
        v-show="tlStore.laneFilter === 'all'"
        class="lane-label lane-label-events"
        :style="{ top: eventsLabelTop + 'px' }"
      >{{ t('explorer.events') }}</span>
    </div>

    <YearBubble />
    <div class="tl-center-line absolute top-0 pointer-events-none z-[5]" :style="{ left: '50%', bottom: DATEBAR_HEIGHT + 'px' }" />

    <TimelineStage ref="stageRef" @event-click="onEventClick" />

    <CanvasPointer />

    <!-- z=10: bottom date bar -->
    <div
      ref="bottomDatebarRef"
      class="tl-datebar tl-datebar-bottom absolute left-0 z-10 pointer-events-none will-change-transform"
      :style="{ bottom: '0', width: STAGE_WIDTH + 'px', height: DATEBAR_HEIGHT + 'px' }"
    >
      <div ref="bottomDatebarColorRef" class="tl-datebar-color" />
      <TimelineDateBar :flip="true" />
    </div>
  </div>
</template>

<style scoped>
.tl-canvas {
  background: linear-gradient(to top, #fbf5e9, #f3e8d4);
}
.tl-canvas :deep(.tl-paper) { background: none; }

.lane-labels {
  position: absolute; left: 0; top: 0; width: 0; height: 0;
  z-index: 7; pointer-events: none; will-change: transform;
}
.lane-label {
  position: absolute; left: 20px;
  font: 700 10px/14px var(--tl-font-body);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #755235;
  white-space: nowrap;
  padding: 2px 6px;
  margin-left: -6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--tl-color-surface-timeline) 85%, transparent);
}
.lane-label-events { color: var(--tl-color-period-judges); }

/* Solid teal "now" line (Figma 5:34 immersive view) */
.tl-center-line {
  width: 1px;
  background: var(--tl-color-surface-accent);
  opacity: 0.7;
}

.tl-datebar {
  background: var(--tl-color-surface-card);
  border-top: 1px solid var(--tl-color-border-default);
}
.tl-datebar-color {
  position: absolute; top: 0; left: 0; height: 100%; width: 0;
  opacity: 0; pointer-events: none; z-index: 1;
  transition: opacity 200ms ease, background-color 200ms ease;
}
.tl-datebar-color.active { opacity: 0.25; }
</style>
