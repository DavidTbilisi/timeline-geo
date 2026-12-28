<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ExplorerHeader from '../components/explorer/ExplorerHeader.vue'
import ExplorerSidebar from '../components/explorer/ExplorerSidebar.vue'
import ExplorerCanvas from '../components/explorer/ExplorerCanvas.vue'
import ExplorerDetails from '../components/explorer/ExplorerDetails.vue'
import EventDetail from '../components/detail/EventDetail.vue'
import type { ResolvedPeriod } from '../types'
import { useTimelineConfig } from '../config'
import { persistLocale, useLocalized } from '../i18n'
import { useEventsStore } from '../stores/events'
import { useTimelineStore } from '../stores/timeline'
import iconStatistics from '../assets/explorer/icon-statistics.svg'
import iconPeople from '../assets/explorer/icon-people.svg'
import iconEvents from '../assets/explorer/icon-events.svg'
import iconPlaces from '../assets/explorer/icon-places.svg'
import iconFilter from '../assets/explorer/icon-filter.svg'
import iconFullscreen from '../assets/explorer/icon-fullscreen.svg'
import '../styles/explorer.css'

/**
 * The Explorer: period navigation, a people-and-events canvas and a details
 * panel for the selected entry. Mount it on any route with a `:slug` param
 * holding a period slug; it navigates by swapping that param.
 */
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const eventsStore = useEventsStore()
const tlStore = useTimelineStore()

// Either side panel can be folded away to give the canvas its width; the choice survives a reload.
const FOLD_KEY = `${config.id}:explorer-folded`
const folded = reactive({ sidebar: false, details: false })
try {
  const stored = JSON.parse(localStorage.getItem(FOLD_KEY) ?? '{}')
  folded.sidebar = stored.sidebar === true
  folded.details = stored.details === true
} catch { /* unreadable or blocked storage: start with both panels open */ }
watch(folded, (state) => {
  try {
    localStorage.setItem(FOLD_KEY, JSON.stringify(state))
  } catch { /* storage blocked: folding still works for this visit */ }
})

const period = computed(() => config.bySlug[String(route.params.slug)] ?? config.periods[0])
const events = computed(() => eventsStore.byPeriod[period.value.id] ?? [])
watch(period, (p) => { void eventsStore.loadPeriod(p.id) }, { immediate: true })

// The panel always shows something: the picked entry, else the period's first major event.
const pickedSlug = ref<string | null>(null)
const selected = computed(() =>
  events.value.find((e) => e.slug === pickedSlug.value)
  ?? events.value.find((e) => e.type === 'major' && e.kind !== 'person')
  ?? events.value[0]
  ?? null,
)
function select(slug: string, periodId: number = period.value.id) {
  pickedSlug.value = slug
  const target = config.byId[periodId]
  if (target && target.id !== period.value.id) void router.push({ params: { slug: target.slug } })
}

const filter = ref<'all' | 'people' | 'events'>('all')
const filters = [
  { id: 'all', label: 'explorer.all', icon: null },
  { id: 'people', label: 'explorer.people', icon: iconPeople },
  { id: 'events', label: 'explorer.events', icon: iconEvents },
] as const

const ZOOM_MIN = 0.5
const ZOOM_MAX = 2
const zoom = ref(1)
const zoomBy = (delta: number) => { zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom.value + delta)) }

const stage = ref<HTMLElement | null>(null)
function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  // Fullscreen can be refused (e.g. inside an iframe); the view simply stays as it is.
  else stage.value?.requestFullscreen().catch(() => {})
}

function setLocale(code: string) {
  locale.value = code
  persistLocale(config, code)
}
watch(locale, (code) => { document.documentElement.lang = code }, { immediate: true })

// Previous, current and next period, each as wide as the years it covers.
const neighbours = computed(() => config.periods.slice(Math.max(0, period.value.index - 1), period.value.index + 2))
const years = (p: ResolvedPeriod) => (config.periods[p.index + 1]?.startYear ?? config.layout.endYear) - p.startYear
</script>

<template>
  <div class="tlx">
    <div class="tlx-frame" :class="{ 'is-sidebar-folded': folded.sidebar, 'is-details-folded': folded.details }">
      <ExplorerHeader @select="select" @locale="setLocale" />
      <ExplorerSidebar v-show="!folded.sidebar" id="tlx-sidebar" @locale="setLocale" />
      <button
        type="button"
        class="tlx-fold tlx-fold--sidebar"
        aria-controls="tlx-sidebar"
        :aria-expanded="!folded.sidebar"
        :aria-label="t(`explorer.fold.${folded.sidebar ? 'show' : 'hide'}Nav`)"
        :title="t(`explorer.fold.${folded.sidebar ? 'show' : 'hide'}Nav`)"
        data-testid="explorer-fold-sidebar"
        @click="folded.sidebar = !folded.sidebar"
      />

      <main class="tlx-main">
        <div class="tlx-heading">
          <div>
            <p class="tlx-label">{{ l(config.title) }}<span>/</span>{{ l(config.eraById[period.era]?.name) }}</p>
            <h1 class="tlx-serif">{{ l(period.name) }}</h1>
            <p>{{ l(period.description) }}</p>
          </div>
          <!-- Shown in the design; the statistics screen does not exist yet. -->
          <button type="button" class="tlx-stats" aria-disabled="true" :title="t('explorer.unavailable')">
            <img :src="iconStatistics" width="16" height="16" alt="" />{{ t('explorer.viewStatistics') }}
          </button>
        </div>

        <div class="tlx-controls">
          <button type="button" class="tlx-chip tlx-chip--view" aria-pressed="true">{{ t('explorer.timeline') }}</button>
          <button
            v-for="f in filters"
            :key="f.id"
            type="button"
            class="tlx-chip"
            :aria-pressed="filter === f.id"
            :aria-label="t(f.label)"
            :title="t(f.label)"
            :data-testid="`explorer-filter-${f.id}`"
            @click="filter = f.id"
          >
            <img v-if="f.icon" :src="f.icon" width="18" height="18" alt="" />
            <template v-else>{{ t(f.label) }}</template>
          </button>
          <!-- Shown in the design; there is no place data or filter panel yet. -->
          <button type="button" class="tlx-chip" aria-disabled="true" :aria-label="t('explorer.places')" :title="t('explorer.unavailable')">
            <img :src="iconPlaces" width="18" height="18" alt="" />
          </button>
          <button type="button" class="tlx-chip" aria-disabled="true" :title="t('explorer.unavailable')">
            <img :src="iconFilter" width="15" height="15" alt="" />{{ t('explorer.filters') }}
          </button>
          <button type="button" class="tlx-chip" :aria-label="t('explorer.fullscreen')" :title="t('explorer.fullscreen')" @click="toggleFullscreen">
            <img :src="iconFullscreen" width="18" height="18" alt="" />
          </button>
          <div class="tlx-chip tlx-zoom">
            <button type="button" :aria-label="t('timeline.zoomOut')" :disabled="zoom <= ZOOM_MIN" @click="zoomBy(-0.25)">−</button>
            <span data-testid="explorer-zoom">{{ Math.round(zoom * 100) }}%</span>
            <button type="button" :aria-label="t('timeline.zoomIn')" :disabled="zoom >= ZOOM_MAX" @click="zoomBy(0.25)">+</button>
          </div>
        </div>

        <div ref="stage" class="tlx-stage">
          <ExplorerCanvas
            :period="period"
            :events="events"
            :filter="filter"
            :selected-slug="selected?.slug ?? null"
            :zoom="zoom"
            @select="select"
          />
        </div>

        <nav class="tlx-overview" :aria-label="t('explorer.periodOverview')">
          <p class="tlx-label">{{ t('explorer.periodOverview') }}</p>
          <div
            class="tlx-overview-periods"
            :style="{ gridTemplateColumns: neighbours.map((p) => `minmax(max-content, ${years(p)}fr)`).join(' ') }"
          >
            <RouterLink v-for="p in neighbours" :key="p.id" :to="{ params: { slug: p.slug } }">{{ l(p.name) }}</RouterLink>
          </div>
        </nav>
      </main>

      <button
        type="button"
        class="tlx-fold tlx-fold--details"
        aria-controls="tlx-details"
        :aria-expanded="!folded.details"
        :aria-label="t(`explorer.fold.${folded.details ? 'show' : 'hide'}Details`)"
        :title="t(`explorer.fold.${folded.details ? 'show' : 'hide'}Details`)"
        data-testid="explorer-fold-details"
        @click="folded.details = !folded.details"
      />
      <ExplorerDetails v-show="!folded.details" id="tlx-details" :event="selected" :period="period" @select="select" @open="tlStore.openEvent" />
    </div>

    <Transition name="detail">
      <EventDetail v-if="tlStore.detailOpen" />
    </Transition>
  </div>
</template>
