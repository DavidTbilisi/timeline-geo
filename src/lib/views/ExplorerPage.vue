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
import ExplorerSearch from '../components/explorer/ExplorerSearch.vue'
import ExplorerSaved from '../components/explorer/ExplorerSaved.vue'
import ExplorerFamily from '../components/explorer/ExplorerFamily.vue'
import ExplorerGenealogy from '../components/explorer/ExplorerGenealogy.vue'
import ExplorerFilters, { type ExplorerFilterState } from '../components/explorer/ExplorerFilters.vue'
import EventDetail from '../components/detail/EventDetail.vue'
import type { LaidOutEvent, ResolvedPeriod } from '../types'
import { useTimelineConfig } from '../config'
import { persistLocale, useLocalized } from '../i18n'
import { useEventDates } from '../composables/useEventDates'
import { familyOf } from '../layout'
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

/** Reactive choices kept in localStorage under `key`; a stored value of the wrong type is ignored. */
function persisted<T extends Record<string, boolean | number>>(key: string, defaults: T): T {
  const state = reactive({ ...defaults }) as T
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}')
    for (const k of Object.keys(defaults) as (keyof T)[]) if (typeof stored?.[k] === typeof defaults[k]) state[k] = stored[k]
  } catch { /* unreadable or blocked storage: start from the defaults */ }
  watch(state, (now) => {
    try {
      localStorage.setItem(key, JSON.stringify(now))
    } catch { /* storage blocked: the choice still holds for this visit */ }
  })
  return state
}
// Either side panel can be folded away to give the canvas its width.
const folded = persisted<{ sidebar: boolean; details: boolean }>(`${config.id}:explorer-folded`, { sidebar: false, details: false })
// Display & accessibility: text size (an index into TEXT_SIZES), stronger contrast, no motion.
// shortcut: text size is CSS zoom on the frame, so the layout grows with the text; switch to rem-based sizes if only text should scale.
const TEXT_SIZES = [0.9, 1, 1.15]
const display = persisted<{ size: number; contrast: boolean; calm: boolean }>(`${config.id}:explorer-display`, {
  size: 1,
  contrast: false,
  calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
})

const period = computed(() => config.bySlug[String(route.params.slug)] ?? config.periods[0])
const events = computed(() => eventsStore.byPeriod[period.value.id] ?? [])

// What the canvas shows: one band or both, within a year range and a region. Both belong to their period.
// A shared link carries the selection, zoom and filters (?sel, ?zoom, ?show, ?from, ?to, ?region): they apply once, then leave the URL.
const shared = route.query
const sharedNumber = (v: unknown) => (typeof v === 'string' && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null)
const filter = ref<'all' | 'people' | 'events'>((['people', 'events'] as const).find((f) => f === shared.show) ?? 'all')
const range = reactive<{ from: number | null; to: number | null }>({ from: null, to: null })
const region = ref<string | null>(null)
// The filter offers only the regions this period's entries are tagged with.
const regions = computed(() => config.regions.filter((r) => events.value.some((e) => e.region === r.id)))
const filtersOpen = ref(false)
const shown = computed(() =>
  events.value.filter((e) =>
    (range.to == null || e.start <= range.to)
    && (range.from == null || e.end >= range.from)
    && (region.value == null || e.region === region.value)),
)
function applyFilters(state: ExplorerFilterState) {
  range.from = state.from
  range.to = state.to
  region.value = state.region
  filter.value = state.people && state.events ? 'all' : state.people ? 'people' : 'events'
  filtersOpen.value = false
}

// On a phone the period navigation is a drawer, opened from the header.
const menuOpen = ref(false)
const main = ref<HTMLElement | null>(null)
watch(period, (p) => {
  menuOpen.value = false
  main.value?.scrollTo({ top: 0 }) // a new period starts at its heading
  range.from = range.to = null
  region.value = null
  void eventsStore.loadPeriod(p.id)
}, { immediate: true })
range.from = sharedNumber(shared.from)
range.to = sharedNumber(shared.to)
region.value = config.regions.find((r) => r.id === shared.region)?.id ?? null

// The panel always shows something: the picked entry, else the period's first major event.
// The genealogy view keeps its person in the URL (?q=<slug>), so a reload or a link picks them again.
const pickedSlug = ref([shared.sel, shared.view === 'genealogy' && shared.q].find((v) => typeof v === 'string') ?? null)
const selected = computed(() =>
  events.value.find((e) => e.slug === pickedSlug.value)
  ?? events.value.find((e) => e.type === 'major' && e.kind !== 'person')
  ?? events.value[0]
  ?? null,
)
// The main area shows the timeline canvas or another view of the period; the URL carries which (?view=…).
const VIEWS = ['statistics', 'compare', 'periods', 'search', 'saved', 'genealogy'] as const
type View = 'timeline' | (typeof VIEWS)[number]
const view = computed<View>(() => VIEWS.find((v) => v === route.query.view) ?? 'timeline')
/** `q` is the search view's query (the genealogy view's person is set by `openGenealogy`); every other view drops it. */
const show = (next: View, q?: string) => router.replace({ query: { ...route.query, view: next === 'timeline' ? undefined : next, q } })
// Search: the query lives in the URL (?q=…), the highlighted result fills the details panel.
const searchQuery = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const found = ref<LaidOutEvent | null>(null)
// Beside the canvas: the selected entry's details, its family tree, or notes on how dates are shown.
const panel = ref<'details' | 'dating' | 'family'>(view.value === 'genealogy' ? 'family' : 'details')

// A person's relatives can sit in other periods, so every period is loaded once a person is selected.
watch(() => selected.value?.kind, (kind) => { if (kind === 'person') void eventsStore.loadAll() }, { immediate: true })
const family = computed(() => {
  const person = selected.value
  if (person?.kind !== 'person') return null
  const found = familyOf(person, eventsStore.allEvents.length ? eventsStore.allEvents : events.value)
  return found.parents.length + found.siblings.length + found.children.length ? found : null
})
const familySlugs = computed(() => Object.values(family.value ?? {}).flat().map((e) => e.slug))

/** Selecting an entry always lands on the timeline, in the entry's own period. */
function select(slug: string, periodId: number = period.value.id) {
  pickedSlug.value = slug
  panel.value = 'details'
  const target = config.byId[periodId] ?? period.value
  if (target.id !== period.value.id) void router.push({ params: { slug: target.slug }, query: { ...route.query, view: undefined, q: undefined } })
  else if (view.value !== 'timeline') void show('timeline')
}

/** The genealogy view of one person, in their own period, with the family tree beside it. */
function openGenealogy(slug: string, periodId: number = period.value.id) {
  pickedSlug.value = slug
  panel.value = 'family'
  void router.push({ params: { slug: (config.byId[periodId] ?? period.value).slug }, query: { view: 'genealogy', q: slug } })
}

/** A relative picked in the family tree: the tree follows them, and so does the genealogy view when it is open. */
function pickRelative(slug: string, periodId: number) {
  if (view.value === 'genealogy') return openGenealogy(slug, periodId)
  select(slug, periodId)
  panel.value = 'family'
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
const connection = computed(() => {
  const a = compareA.value
  const b = compareB.value
  if (!a || !b) return null
  if (a.parents?.includes(b.slug) || b.parents?.includes(a.slug)) return 'parentChild'
  return a.parents?.some((p) => b.parents?.includes(p)) ? 'siblings' : null
})
/** Start with whoever shared the most years with the selected person. */
function pairUp() {
  const a = compareA.value
  const partner = a && lives.value.filter((e) => e !== a).sort((x, y) => overlap(a, y) - overlap(a, x))[0]
  compareSlug.value = partner?.slug ?? null
}
function openCompare() {
  pairUp()
  void show('compare')
}
/** Compare from a search result: the person may belong to another period, whose people load after the move. */
function compareFound() {
  const e = found.value
  if (!e) return
  pickedSlug.value = e.slug
  if (e.period === period.value.id) return openCompare()
  compareSlug.value = null
  void router.push({ params: { slug: config.byId[e.period].slug }, query: { view: 'compare' } })
}
/** A person picked in the compare view: the one to compare with, or the first one when the view opened without a person. */
function pickCompared(slug: string) {
  if (compareA.value) return void (compareSlug.value = slug)
  pickedSlug.value = slug
  pairUp()
}
function removeCompared(which: 'a' | 'b') {
  // Dropping the selected person leaves the other one selected.
  if (which === 'a' && compareB.value) pickedSlug.value = compareB.value.slug
  compareSlug.value = null
}

// Zooming out past the smallest canvas scale shows every period instead (labelled 25%).
const ZOOM_MIN = 0.5
const ZOOM_MAX = 2
const zoom = ref(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, (sharedNumber(shared.zoom) ?? 100) / 100)))
function zoomBy(delta: number) {
  if (view.value === 'periods') void show('timeline')
  else if (delta < 0 && zoom.value <= ZOOM_MIN) void show('periods')
  else zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom.value + delta))
}

// The link the saved view offers: this period with the current selection, zoom and filters.
const shareLink = computed(() => new URL(router.resolve({
  params: { slug: period.value.slug },
  query: {
    sel: selected.value?.slug,
    zoom: zoom.value === 1 ? undefined : zoom.value * 100,
    show: filter.value === 'all' ? undefined : filter.value,
    from: range.from ?? undefined,
    to: range.to ?? undefined,
    region: region.value ?? undefined,
  },
}).href, window.location.href).href)
if (['sel', 'zoom', 'show', 'from', 'to', 'region'].some((k) => k in shared)) {
  void router.replace({ query: { ...shared, sel: undefined, zoom: undefined, show: undefined, from: undefined, to: undefined, region: undefined } })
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
  <div ref="root" class="tlx" :class="{ 'is-contrast': display.contrast, 'is-calm': display.calm }">
    <div
      class="tlx-frame"
      :class="{ 'is-sidebar-folded': folded.sidebar, 'is-details-folded': folded.details, 'is-fullscreen': fullscreen }"
      :style="{ zoom: TEXT_SIZES[display.size] ?? 1 }"
    >
      <header v-if="fullscreen" class="tlx-fs-head">
        <strong>{{ l(config.title) }}</strong>
        <span>/&nbsp;&nbsp;{{ l(period.name) }}</span>
        <em>{{ t('explorer.fullscreenMode') }}</em>
        <button type="button" class="tlx-button tlx-button--secondary" data-testid="explorer-fullscreen-exit" @click="toggleFullscreen">
          {{ t('explorer.exitFullscreen') }}
        </button>
      </header>
      <ExplorerHeader
        v-else
        :menu-open="menuOpen"
        :period-id="period.id"
        @select="select"
        @locale="setLocale"
        @search="show('search', $event)"
        @saved="show('saved')"
        @menu="menuOpen = !menuOpen"
      />
      <div v-if="menuOpen" class="tlx-drawer-backdrop" @click="menuOpen = false" />
      <ExplorerSidebar v-show="!folded.sidebar || menuOpen" id="tlx-sidebar" :class="{ 'is-open': menuOpen }" @locale="setLocale" />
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

      <main ref="main" class="tlx-main">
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

        <!-- The canvas's controls leave with it: another view keeps the way back, and the period overview its zoom. -->
        <div class="tlx-controls" :class="{ 'is-away': view !== 'timeline' }">
          <span class="tlx-label tlx-controls-label">{{ t('explorer.view') }}</span>
          <button type="button" class="tlx-chip tlx-chip--view" :aria-pressed="view === 'timeline'" data-testid="explorer-timeline" @click="show('timeline')">
            <template v-if="view === 'timeline'">{{ t('explorer.timeline') }}</template>
            <template v-else>←&nbsp;&nbsp;{{ t('explorer.backToTimeline') }}</template>
          </button>
          <template v-if="view === 'timeline'">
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
          <div class="tlx-filters-anchor">
            <button
              type="button"
              class="tlx-chip"
              :class="{ 'is-active': range.from != null || range.to != null || region != null }"
              :aria-expanded="filtersOpen"
              data-testid="explorer-filters-open"
              @click="filtersOpen = !filtersOpen"
            >
              <img :src="iconFilter" width="15" height="15" alt="" />{{ t('explorer.filters') }}
            </button>
            <template v-if="filtersOpen">
              <div class="tlx-backdrop" @click="filtersOpen = false" />
              <ExplorerFilters
                :state="{ ...range, region, people: filter !== 'events', events: filter !== 'people' }"
                :bc-by-default="period.startYear < 0"
                :regions="regions"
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
            data-testid="explorer-fullscreen"
            @click="toggleFullscreen"
          >
            <img :src="iconFullscreen" width="18" height="18" alt="" />
          </button>
          </template>
          <div v-if="view === 'timeline' || view === 'periods'" class="tlx-chip tlx-zoom">
            <button type="button" :aria-label="t('timeline.zoomOut')" :disabled="view === 'periods'" data-testid="explorer-zoom-out" @click="zoomBy(-0.25)">−</button>
            <span data-testid="explorer-zoom">{{ view === 'periods' ? 25 : Math.round(zoom * 100) }}%</span>
            <button
              type="button"
              :aria-label="t('timeline.zoomIn')"
              :disabled="view === 'timeline' && zoom >= ZOOM_MAX"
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
              :family-slugs="familySlugs"
              :zoom="zoom"
              :picked="selected?.slug === pickedSlug"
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
          @pick="pickCompared"
          @remove="removeCompared"
        />
        <ExplorerPeriods v-else-if="view === 'periods'" :period="period" @zoom-in="show('timeline')" />
        <ExplorerSearch
          v-else-if="view === 'search'"
          :query="searchQuery"
          :picked="found"
          :period-id="period.id"
          @search="show('search', $event)"
          @pick="found = $event"
          @view="select"
        />
        <ExplorerGenealogy v-else-if="view === 'genealogy'" :person="selected" @pick="openGenealogy" />
        <ExplorerSaved v-else :link="shareLink" :selected-slug="selected?.slug ?? null" @select="select" />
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
        <section v-if="connection">
          <p class="tlx-label">{{ t('explorer.family.connection') }}</p>
          <strong data-testid="explorer-compare-connection">{{ t(`explorer.family.${connection}`) }}</strong>
        </section>
      </ExplorerNotes>
      <ExplorerNotes v-else-if="view === 'periods'" v-show="!folded.details" id="tlx-details" name="scale" @action="show('timeline')" />
      <ExplorerDetails
        v-else-if="view === 'search'"
        v-show="!folded.details"
        id="tlx-details"
        :event="found"
        :period="config.byId[found?.period ?? period.id] ?? period"
        @select="select"
        @open="tlStore.openEvent"
        @compare="compareFound"
      />
      <ExplorerNotes v-else-if="view === 'saved'" v-show="!folded.details" id="tlx-details" name="display" @action="show('timeline')">
        <section>
          <p class="tlx-label">{{ t('explorer.settings.textSize') }}</p>
          <div class="tlx-pills">
            <button
              v-for="(name, i) in (['smaller', 'default', 'larger'] as const)"
              :key="name"
              type="button"
              class="tlx-pill"
              :aria-pressed="display.size === i"
              :aria-label="t(`explorer.settings.${name}`)"
              :data-testid="`explorer-text-${name}`"
              @click="display.size = i"
            >
              {{ ['A−', t('explorer.settings.default'), 'A+'][i] }}
            </button>
          </div>
        </section>
        <section>
          <p class="tlx-label">{{ t('explorer.display') }}</p>
          <div class="tlx-pills">
            <button type="button" class="tlx-pill" :aria-pressed="display.contrast" data-testid="explorer-contrast" @click="display.contrast = !display.contrast">
              {{ t('explorer.settings.contrast') }}
            </button>
            <button type="button" class="tlx-pill" :aria-pressed="display.calm" data-testid="explorer-calm" @click="display.calm = !display.calm">
              {{ t('explorer.settings.calm') }}
            </button>
          </div>
        </section>
      </ExplorerNotes>
      <ExplorerNotes v-else-if="panel === 'dating'" v-show="!folded.details" id="tlx-details" name="dating" @action="panel = 'details'" />
      <ExplorerNotes v-else-if="panel === 'family' && selected && family" v-show="!folded.details" id="tlx-details" name="family" @action="select(selected.slug)">
        <ExplorerFamily :person="selected" :family="family" @select="pickRelative" />
        <button v-if="view === 'timeline'" type="button" class="tlx-family-open" data-testid="explorer-genealogy-open" @click="openGenealogy(selected.slug)">
          {{ t('explorer.genealogy.open') }}&nbsp;&nbsp;→
        </button>
      </ExplorerNotes>
      <ExplorerDetails
        v-else
        v-show="!folded.details"
        id="tlx-details"
        :event="selected"
        :period="period"
        :family="family"
        @select="select"
        @open="tlStore.openEvent"
        @compare="openCompare"
        @family="panel = 'family'"
      />
    </div>

    <Transition name="detail">
      <EventDetail v-if="tlStore.detailOpen" />
    </Transition>
  </div>
</template>
