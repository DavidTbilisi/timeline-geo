<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ExplorerHeader from '../components/explorer/ExplorerHeader.vue'
import ExplorerSidebar from '../components/explorer/ExplorerSidebar.vue'
import ExplorerCanvas from '../components/explorer/ExplorerCanvas.vue'
import ExplorerDetails from '../components/explorer/ExplorerDetails.vue'
import ExplorerStats from '../components/explorer/ExplorerStats.vue'
import ExplorerNotes from '../components/explorer/ExplorerNotes.vue'
import ExplorerCompare from '../components/explorer/ExplorerCompare.vue'
import ExplorerPeriods from '../components/explorer/ExplorerPeriods.vue'
import ExplorerFilters, { type ExplorerFilterState } from '../components/explorer/ExplorerFilters.vue'
import EventDetail from '../components/detail/EventDetail.vue'
import type { LaidOutEvent, ResolvedPeriod } from '../types'
import { useTimelineConfig } from '../config'
import { persistLocale, useLocalized } from '../i18n'
import { useEventDates } from '../composables/useEventDates'
import { htmlToPlainText } from '../utils/htmlText'
import { useEventsStore } from '../stores/events'
import { useTimelineStore } from '../stores/timeline'
import iconStatistics from '../assets/explorer/icon-statistics.svg'
import iconPeople from '../assets/explorer/icon-people.svg'
import iconEvents from '../assets/explorer/icon-events.svg'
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

// What the canvas shows: one band or both, within a year range. The range belongs to its period.
const filter = ref<'all' | 'people' | 'events'>('all')
const range = reactive<{ from: number | null; to: number | null }>({ from: null, to: null })
const filtersOpen = ref(false)
const shown = computed(() =>
  events.value.filter((e) => (range.to == null || e.start <= range.to) && (range.from == null || e.end >= range.from)),
)
function applyFilters(state: ExplorerFilterState) {
  range.from = state.from
  range.to = state.to
  filter.value = state.people && state.events ? 'all' : state.people ? 'people' : 'events'
  filtersOpen.value = false
}

watch(period, (p) => {
  range.from = range.to = null
  void eventsStore.loadPeriod(p.id)
}, { immediate: true })

// The panel always shows something: the picked entry, else the period's first major event.
const pickedSlug = ref<string | null>(null)
const selected = computed(() =>
  events.value.find((e) => e.slug === pickedSlug.value)
  ?? events.value.find((e) => e.type === 'major' && e.kind !== 'person')
  ?? events.value[0]
  ?? null,
)
// The main area shows the timeline canvas or another view of the period; the URL carries which (?view=…).
const VIEWS = ['statistics', 'compare', 'periods'] as const
type View = 'timeline' | (typeof VIEWS)[number]
const view = computed<View>(() => VIEWS.find((v) => v === route.query.view) ?? 'timeline')
const show = (next: View) => router.replace({ query: { ...route.query, view: next === 'timeline' ? undefined : next } })
// Beside the canvas: the selected entry's details, or notes on how dates are shown.
const panel = ref<'details' | 'dating'>('details')

/** Selecting an entry always lands on the timeline, in the entry's own period. */
function select(slug: string, periodId: number = period.value.id) {
  pickedSlug.value = slug
  panel.value = 'details'
  const target = config.byId[periodId] ?? period.value
  if (target.id !== period.value.id) void router.push({ params: { slug: target.slug }, query: { ...route.query, view: undefined } })
  else if (view.value !== 'timeline') void show('timeline')
}

const filters = [
  { id: 'all', label: 'explorer.all', icon: null },
  { id: 'people', label: 'explorer.people', icon: iconPeople },
  { id: 'events', label: 'explorer.events', icon: iconEvents },
] as const

// Compare: the selected person against one other of the period, both with a recorded lifespan.
const dateLabel = useEventDates()
const lives = computed(() => events.value.filter((e) => e.kind === 'person' && e.end > e.start))
const compareSlug = ref<string | null>(null)
const compareA = computed(() => lives.value.find((e) => e === selected.value) ?? null)
const compareB = computed(() => lives.value.find((e) => e.slug === compareSlug.value && e !== compareA.value) ?? null)
const overlap = (a: LaidOutEvent, b: LaidOutEvent) => Math.min(a.end, b.end) - Math.max(a.start, b.start)
function openCompare() {
  const a = compareA.value
  // Start with whoever shared the most years with the selected person.
  const partner = a && lives.value.filter((e) => e !== a).sort((x, y) => overlap(a, y) - overlap(a, x))[0]
  compareSlug.value = partner?.slug ?? null
  void show('compare')
}
function removeCompared(which: 'a' | 'b') {
  // Dropping the selected person leaves the other one selected.
  if (which === 'a' && compareB.value) pickedSlug.value = compareB.value.slug
  compareSlug.value = null
}

// Zooming out past the smallest canvas scale shows every period instead (labelled 25%).
const ZOOM_MIN = 0.5
const ZOOM_MAX = 2
const zoom = ref(1)
function zoomBy(delta: number) {
  if (view.value === 'periods') void show('timeline')
  else if (delta < 0 && zoom.value <= ZOOM_MIN) void show('periods')
  else zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom.value + delta))
}

// Full screen takes the whole view (the detail overlay included) and strips it down to the canvas.
const root = ref<HTMLElement | null>(null)
const fullscreen = ref(false)
const onFullscreenChange = () => { fullscreen.value = !!root.value && document.fullscreenElement === root.value }
onMounted(() => document.addEventListener('fullscreenchange', onFullscreenChange))
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', onFullscreenChange))
function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  // Fullscreen can be refused (e.g. inside an iframe); the view simply stays as it is.
  else root.value?.requestFullscreen().catch(() => {})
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
  <div ref="root" class="tlx">
    <div class="tlx-frame" :class="{ 'is-sidebar-folded': folded.sidebar, 'is-details-folded': folded.details, 'is-fullscreen': fullscreen }">
      <header v-if="fullscreen" class="tlx-fs-head">
        <strong>{{ l(config.title) }}</strong>
        <span>/&nbsp;&nbsp;{{ l(period.name) }}</span>
        <em>{{ t('explorer.fullscreenMode') }}</em>
        <button type="button" class="tlx-button tlx-button--secondary" data-testid="explorer-fullscreen-exit" @click="toggleFullscreen">
          {{ t('explorer.exitFullscreen') }}
        </button>
      </header>
      <ExplorerHeader v-else @select="select" @locale="setLocale" />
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
          <button v-if="view === 'timeline'" type="button" class="tlx-stats" data-testid="explorer-stats-open" @click="show('statistics')">
            <img :src="iconStatistics" width="16" height="16" alt="" />{{ t('explorer.viewStatistics') }}
          </button>
        </div>

        <div class="tlx-controls">
          <span class="tlx-label tlx-controls-label">{{ t('explorer.view') }}</span>
          <button type="button" class="tlx-chip tlx-chip--view" :aria-pressed="view === 'timeline'" @click="show('timeline')">{{ t('explorer.timeline') }}</button>
          <button
            v-for="f in filters"
            :key="f.id"
            type="button"
            class="tlx-chip"
            :aria-pressed="filter === f.id"
            :aria-label="t(f.label)"
            :title="t(f.label)"
            :data-testid="`explorer-filter-${f.id}`"
            :disabled="view !== 'timeline'"
            @click="filter = f.id"
          >
            <img v-if="f.icon" :src="f.icon" width="18" height="18" alt="" />
            <template v-else>{{ t(f.label) }}</template>
          </button>
          <div class="tlx-filters-anchor">
            <button
              type="button"
              class="tlx-chip"
              :class="{ 'is-active': range.from != null || range.to != null }"
              :aria-expanded="filtersOpen"
              :disabled="view !== 'timeline'"
              data-testid="explorer-filters-open"
              @click="filtersOpen = !filtersOpen"
            >
              <img :src="iconFilter" width="15" height="15" alt="" />{{ t('explorer.filters') }}
            </button>
            <template v-if="filtersOpen">
              <div class="tlx-backdrop" @click="filtersOpen = false" />
              <ExplorerFilters
                :state="{ ...range, people: filter !== 'events', events: filter !== 'people' }"
                :bc-by-default="period.startYear < 0"
                @apply="applyFilters"
                @close="filtersOpen = false"
              />
            </template>
          </div>
          <button
            type="button"
            class="tlx-chip tlx-chip--fullscreen"
            :aria-label="t('explorer.fullscreen')"
            :title="t('explorer.fullscreen')"
            :disabled="view !== 'timeline'"
            data-testid="explorer-fullscreen"
            @click="toggleFullscreen"
          >
            <img :src="iconFullscreen" width="18" height="18" alt="" />
          </button>
          <div class="tlx-chip tlx-zoom">
            <button type="button" :aria-label="t('timeline.zoomOut')" :disabled="view !== 'timeline'" data-testid="explorer-zoom-out" @click="zoomBy(-0.25)">−</button>
            <span data-testid="explorer-zoom">{{ view === 'periods' ? 25 : Math.round(zoom * 100) }}%</span>
            <button
              type="button"
              :aria-label="t('timeline.zoomIn')"
              :disabled="view === 'periods' ? false : view !== 'timeline' || zoom >= ZOOM_MAX"
              data-testid="explorer-zoom-in"
              @click="zoomBy(0.25)"
            >
              +
            </button>
          </div>
        </div>

        <template v-if="view === 'timeline'">
          <div class="tlx-stage">
            <ExplorerCanvas
              :period="period"
              :events="shown"
              :filter="filter"
              :selected-slug="selected?.slug ?? null"
              :zoom="zoom"
              @select="select"
              @dating="panel = 'dating'"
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
        </template>
        <ExplorerStats v-else-if="view === 'statistics'" :period="period" :events="events" :selected-slug="selected?.slug ?? null" />
        <ExplorerCompare
          v-else-if="view === 'compare'"
          :people="lives"
          :a="compareA"
          :b="compareB"
          @pick="compareSlug = $event"
          @remove="removeCompared"
        />
        <ExplorerPeriods v-else :period="period" @zoom-in="show('timeline')" />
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
      <ExplorerNotes v-if="view === 'statistics'" v-show="!folded.details" id="tlx-details" name="stats" @action="show('timeline')" />
      <ExplorerNotes v-else-if="view === 'compare'" v-show="!folded.details" id="tlx-details" name="compare" @action="show('timeline')">
        <section v-for="p in [compareA, compareB].filter((x) => !!x)" :key="p.slug" :class="p === compareA ? 'tlx-notes-a' : 'tlx-notes-b'">
          <p class="tlx-label">{{ l(p.title) }}</p>
          <strong>{{ htmlToPlainText(dateLabel(p)) }}</strong>
        </section>
      </ExplorerNotes>
      <ExplorerNotes v-else-if="view === 'periods'" v-show="!folded.details" id="tlx-details" name="scale" @action="show('timeline')" />
      <ExplorerNotes v-else-if="panel === 'dating'" v-show="!folded.details" id="tlx-details" name="dating" @action="panel = 'details'" />
      <ExplorerDetails
        v-else
        v-show="!folded.details"
        id="tlx-details"
        :event="selected"
        :period="period"
        @select="select"
        @open="tlStore.openEvent"
        @compare="openCompare"
      />
    </div>

    <Transition name="detail">
      <EventDetail v-if="tlStore.detailOpen" />
    </Transition>
  </div>
</template>
