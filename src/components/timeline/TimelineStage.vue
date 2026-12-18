<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useTimelineStore } from '@/stores/timeline'
import { useEventsStore } from '@/stores/events'
import { PERIODS, STAGE_WIDTH, STAGE_HEIGHT } from '@/data/periods'
import { PEOPLE_BOTTOM } from '@/utils/geometry'
import type { TimelineEvent } from '@/types/event'
import EventItem from './EventItem.vue'
import { useRelations, hasFamily } from '@/composables/useRelations'
import { PERSON_HEIGHT } from '@/utils/geometry'
import TodayMarker from './TodayMarker.vue'

const emit = defineEmits<{ eventClick: [event: TimelineEvent] }>()

const tlStore = useTimelineStore()
const eventsStore = useEventsStore()

const stageEl = ref<HTMLElement | null>(null)
const visibleEvents = ref<TimelineEvent[]>([])

defineExpose({ stageEl })

async function refreshEvents(period: number) {
  const promises = []
  if (period > 1) promises.push(eventsStore.loadPeriod(period - 1))
  promises.push(eventsStore.loadPeriod(period))
  if (period < 13) promises.push(eventsStore.loadPeriod(period + 1))
  await Promise.all(promises)
  visibleEvents.value = eventsStore.getVisibleEvents(period)
}

onMounted(() => refreshEvents(tlStore.activePeriod))
watch(() => tlStore.activePeriod, (period) => { refreshEvents(period) })

// Toolbar chips: All / People / Events (eras travel with events).
const shownEvents = computed(() => {
  const lane = tlStore.laneFilter
  const { from, to, people, events } = tlStore.filters
  return visibleEvents.value.filter(e => {
    const isPerson = e.kind === 'person'
    if (lane !== 'all' && (lane === 'people') !== isPerson) return false
    if (isPerson ? !people : !events) return false
    const lo = Math.min(e.start, e.end), hi = Math.max(e.start, e.end)
    if (from !== null && hi < from) return false
    if (to !== null && lo > to) return false
    return true
  })
})

// ── Family bracket (Figma 31:79): selected person + on-canvas relatives ──
const rel = useRelations()
const familySlugs = computed(() => {
  const slug = tlStore.selectedSlug
  if (!slug || !hasFamily(slug)) return new Set<string>()
  const s = new Set(rel.connections(slug).flatMap(r => (r.slug ? [r.slug] : [])))
  s.add(slug)
  return s
})
const bracket = computed(() => {
  const members = shownEvents.value
    .filter(e => e.kind === 'person' && familySlugs.value.has(e.slug))
    .sort((a, b) => a.laneTop - b.laneTop)
  if (members.length < 2) return null
  const x = Math.min(...members.map(m => m.left)) - 14
  const top = members[0].laneTop + PERSON_HEIGHT / 2
  const bottom = members[members.length - 1].laneTop + PERSON_HEIGHT / 2
  return { x, top, bottom, stubs: members.map(m => ({ y: m.laneTop + PERSON_HEIGHT / 2, w: m.left - x })) }
})

// One People/Events divider per period, at that period's People skyline
// (precomputed by scripts/computeLaneLayout.mjs).
const dividers = computed(() =>
  PERIODS.map((p, i) => ({
    id: p.id,
    left: p.startPx,
    width: (i < PERIODS.length - 1 ? PERIODS[i + 1].startPx : STAGE_WIDTH) - p.startPx,
    top: PEOPLE_BOTTOM[i] + 22,
  })),
)
</script>

<template>
  <div
    ref="stageEl"
    class="tl-stage"
    :style="{ width: STAGE_WIDTH + 'px', height: STAGE_HEIGHT + 'px' }"
  >
    <div
      v-for="d in dividers"
      v-show="tlStore.laneFilter === 'all'"
      :key="d.id"
      class="lane-divider"
      :style="{ left: d.left + 'px', width: d.width + 'px', top: d.top + 'px' }"
      aria-hidden="true"
    />

    <svg
      v-if="bracket"
      class="family-bracket"
      :style="{ left: bracket.x + 'px', top: bracket.top + 'px' }"
      :width="Math.max(...bracket.stubs.map(s => s.w)) + 2"
      :height="bracket.bottom - bracket.top + 2"
      aria-hidden="true"
      data-testid="family-bracket"
    >
      <line x1="1" :y1="0" x2="1" :y2="bracket.bottom - bracket.top" />
      <line v-for="s in bracket.stubs" :key="s.y" x1="1" :y1="s.y - bracket.top" :x2="s.w" :y2="s.y - bracket.top" />
    </svg>

    <EventItem
      v-for="event in shownEvents"
      :key="event.id"
      :event="event"
      :related="familySlugs.has(event.slug) && event.slug !== tlStore.selectedSlug"
      @click="emit('eventClick', event)"
    />

    <TodayMarker />
  </div>
</template>

<style scoped>
.family-bracket { position: absolute; overflow: visible; pointer-events: none; z-index: 0; }
.family-bracket line { stroke: var(--tl-color-surface-accent); stroke-width: 1.5; }
.lane-divider {
  position: absolute;
  height: 1px;
  background: #e2d6c3;
  pointer-events: none;
}
</style>
