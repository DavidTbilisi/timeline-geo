<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CompareView from '@/components/compare/CompareView.vue'
import ChronologyMenu from '@/components/timeline/ChronologyMenu.vue'
import DatingPanel from '@/components/detail/DatingPanel.vue'
import SearchView from '@/components/search/SearchView.vue'
import SourcePanel from '@/components/search/SourcePanel.vue'
import SavedView from '@/components/saved/SavedView.vue'
import DisplayPanel from '@/components/saved/DisplayPanel.vue'
import { useDisplayPrefs } from '@/composables/useDisplayPrefs'
import PlacesView from '@/components/places/PlacesView.vue'
import PlacePanel from '@/components/places/PlacePanel.vue'
import StatsView from '@/components/stats/StatsView.vue'
import StatsPanel from '@/components/stats/StatsPanel.vue'
import ScaleView from '@/components/timeline/ScaleView.vue'
import ScalePanel from '@/components/timeline/ScalePanel.vue'
import { useRouter } from 'vue-router'
import ComparePanel from '@/components/compare/ComparePanel.vue'
import { useEventsStore } from '@/stores/events'
import { useI18n } from 'vue-i18n'
import TimelineView from '@/components/timeline/TimelineView.vue'
import TimelineToolbar from '@/components/timeline/TimelineToolbar.vue'
import PeriodSidebar from '@/components/timeline/PeriodSidebar.vue'
import PeriodStrip from '@/components/timeline/PeriodStrip.vue'
import AppMenu from '@/components/layout/AppMenu.vue'
import EventDetail from '@/components/detail/EventDetail.vue'
import DetailsPanel from '@/components/detail/DetailsPanel.vue'
import { useTimelineStore } from '@/stores/timeline'
import { useKeyboard } from '@/composables/useKeyboard'
import { useRouteSync } from '@/composables/useRouteSync'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { pxToYear } from '@/utils/geometry'
import { formatYearRange } from '@/utils/yearFormat'
import statisticsIcon from '@/assets/icons/statistics.svg'

/**
 * Figma "Timeline Explorer / Desktop" (1:2) and "Timeline / Full screen" (24:78).
 * Header · period sidebar · heading + toolbar · framed canvas · period strip ·
 * details panel. Full-screen mode keeps only the header, toolbar and canvas.
 */
const tl = useTimelineStore()
const { t } = useI18n()
const { name: periodName, description: periodDescription } = usePeriodCopy()
useKeyboard()
// Sync the route slug into the store synchronously during setup — see
// useRouteSync's JSDoc for why this MUST NOT move into onMounted.
useRouteSync()

const route = useRoute()
const eventsStore = useEventsStore()
const compare = computed(() =>
  route.path.startsWith('/compare/')
    ? { a: route.params.a as string, b: (route.params.b as string) || undefined }
    : null,
)
const router = useRouter()
type Mode = 'timeline' | 'compare' | 'search' | 'saved' | 'places' | 'stats'
const ROUTE_MODES: Record<string, Mode> = { '/search': 'search', '/saved': 'saved', '/places': 'places', '/stats': 'stats' }
const mode = computed<Mode>(() => (compare.value ? 'compare' : ROUTE_MODES[route.path] ?? 'timeline'))
// Figma 36:329: at minimum zoom the canvas gives way to the period overview.
const zoomedOut = computed(() => mode.value === 'timeline' && tl.zoom <= tl.ZOOM_MIN)
const mobileQuery = ref('')
function mobileSearch() {
  const q = mobileQuery.value.trim()
  if (q.length >= 2) router.push({ path: '/search', query: { q } })
}
const searchQuery = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
useDisplayPrefs()

// Shared links (SavedView "Share view") carry zoom / lane filter.
const qZoom = parseFloat(String(route.query.zoom ?? ''))
if (qZoom > 0) tl.setZoom(qZoom)
if (route.query.lanes === 'people' || route.query.lanes === 'events') tl.laneFilter = route.query.lanes

// Comparing someone puts the sidebar on their period.
watch(() => compare.value?.a, async (a) => {
  if (!a) return
  tl.clearSelection()
  const e = await eventsStore.findBySlug(a)
  if (e) tl.activePeriod = e.period
}, { immediate: true })

const period = computed(() => tl.activePeriodData)
const eraName = computed(() => t(`eras.${period.value.era}`))

// Years currently in view, for the canvas header ("1550–1375 BC").
const visibleRange = computed(() => {
  const w = tl.viewportWidth / tl.zoom
  if (!w) return ''
  const p = period.value
  return formatYearRange(pxToYear(tl.scrollLeft, p), pxToYear(tl.scrollLeft + w, p), t)
})

</script>

<template>
  <div class="explorer" :class="{ 'is-fullscreen': tl.fullscreen }">
    <AppMenu v-if="!tl.fullscreen" />
    <AppMenu v-else :breadcrumb="periodName(period.slug)" hide-search>
      <template #right>
        <span class="fs-mode">{{ t('explorer.fullscreenMode') }}</span>
        <button type="button" class="fs-exit" data-testid="fullscreen-exit" @click="tl.fullscreen = false">
          {{ t('explorer.exitFullscreen') }}
        </button>
      </template>
    </AppMenu>

    <div class="tp-body">
      <PeriodSidebar v-if="!tl.fullscreen" class="hidden md:flex" />

      <main class="tp-main">
        <header v-if="!tl.fullscreen" class="tp-heading">
          <div class="heading-row">
            <div>
              <p class="crumbs">{{ t('nav.title') }} &nbsp; / &nbsp; {{ eraName }}</p>
              <h1 class="period-title" data-testid="period-title">{{ periodName(period.slug) }}</h1>
              <p class="period-desc">{{ periodDescription(period.slug) }}</p>
            </div>
            <button type="button" class="stats-btn hidden md:inline-flex" data-testid="stats-btn" @click="router.push('/stats')">
              <img :src="statisticsIcon" width="16" height="16" alt="" />{{ t('explorer.viewStats') }}
            </button>
          </div>
          <form class="m-search md:hidden" role="search" @submit.prevent="mobileSearch">
            <input v-model="mobileQuery" :placeholder="t('nav.searchPlaceholder')" :aria-label="t('nav.search')" />
          </form>
          <TimelineToolbar class="mt-6" @places="router.push('/places')" @timeline="router.push('/period/' + period.slug)" />
        </header>
        <div v-else class="fs-toolbar">
          <TimelineToolbar compact @places="router.push('/places')" @timeline="router.push('/period/' + period.slug)" />
        </div>

        <CompareView v-if="compare" :a="compare.a" :b="compare.b" />
        <SearchView v-else-if="mode === 'search'" :q="searchQuery" />
        <SavedView v-else-if="mode === 'saved'" />
        <PlacesView v-else-if="mode === 'places'" />
        <StatsView v-else-if="mode === 'stats'" />
        <ScaleView v-else-if="zoomedOut" />

        <!-- Framed parchment canvas (Figma 62:772) -->
        <section v-else class="tp-frame">
          <div class="frame-inner">
            <div class="frame-head">
              <span class="frame-label">{{ t('explorer.canvasLabel') }}</span>
              <div class="frame-head-right">
                <ChronologyMenu />
                <span class="frame-range" data-testid="visible-range">{{ visibleRange }}</span>
              </div>
            </div>
            <div class="frame-canvas">
              <TimelineView />
            </div>
            <div class="frame-foot">
              <span>{{ t('explorer.dragHint') }}</span>
              <span>{{ t('explorer.chronologyNote') }}</span>
            </div>
          </div>
        </section>

        <PeriodStrip v-if="mode === 'timeline' && !zoomedOut" class="tp-strip" />
      </main>

      <Transition name="panel">
        <DatingPanel v-if="tl.infoPanel === 'dating' && !tl.fullscreen" class="side-panel" />
        <PlacePanel v-else-if="mode === 'places'" class="side-panel" />
        <StatsPanel v-else-if="mode === 'stats'" class="side-panel" />
        <ScalePanel v-else-if="zoomedOut" class="side-panel" />
        <SourcePanel v-else-if="mode === 'search'" class="side-panel" />
        <DisplayPanel v-else-if="mode === 'saved'" class="side-panel" />
        <ComparePanel v-else-if="compare" :a="compare.a" :b="compare.b" class="side-panel" />
        <DetailsPanel v-else-if="!tl.fullscreen && tl.selectedSlug" class="side-panel" />
      </Transition>
    </div>

    <Transition name="detail">
      <EventDetail v-if="tl.detailOpen" />
    </Transition>
  </div>
</template>

<style scoped>
.explorer {
  position: relative; width: 100%; height: 100%;
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--tl-color-surface-page);
}
.tp-body { flex: 1; min-height: 0; display: flex; }
.tp-main {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  padding: 33px 32px 24px;
  gap: 24px;
}
.is-fullscreen .tp-main { padding: 0; gap: 0; }

.heading-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
.crumbs { margin: 0; font: 700 10px/14px var(--tl-font-body); color: #755235; text-transform: uppercase; letter-spacing: 0.02em; }
.period-title { margin: 10px 0 0; font: 700 31px/40px var(--tl-font-display); color: var(--tl-color-text-primary); }
.period-desc { margin: 6px 0 0; max-width: 640px; font: 400 14px/20px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.stats-btn {
  flex: none; margin-top: 61px; height: 31px; padding: 0 14px;
  display: inline-flex; align-items: center; gap: 6px;
  border: 1px solid #dcccb7; border-radius: 6px; background: var(--tl-color-surface-card);
  font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); cursor: pointer;
}
.stats-btn:hover { background: var(--tl-color-surface-selected); }

.fs-toolbar { padding: 12px 24px; background: var(--tl-color-surface-card); border-bottom: 1px solid var(--tl-color-border-default); }

.tp-frame {
  flex: 1; min-height: 320px; display: flex;
  border: 1px solid #cbb18b; border-radius: 14px;
  background: linear-gradient(to top, #fbf5e9, #eee0c7);
  box-shadow: 0 3px 12px #45301f14;
  padding: 7px;
}
.is-fullscreen .tp-frame { margin: 16px 24px 0; }
.frame-inner {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  border: 1px solid #cbb18b75; border-radius: 9px; overflow: hidden;
}
.frame-head, .frame-foot { display: flex; justify-content: space-between; align-items: center; padding: 0 12px; flex: none; }
.frame-head { height: 44px; }
.frame-head-right { display: flex; align-items: center; gap: 16px; }
.frame-foot { height: 30px; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.frame-label { font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.frame-range { font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.frame-canvas { flex: 1; min-height: 0; position: relative; border-radius: 4px; overflow: hidden; }

.tp-strip { flex: none; }
.is-fullscreen .tp-strip { margin: 16px 24px 16px; }

.fs-mode { font: 600 11px/14px var(--tl-font-body); color: #e6d9c7; text-transform: uppercase; }
.fs-exit {
  height: 40px; padding: 0 20px; border: 0; border-radius: 8px;
  background: var(--tl-color-surface-card); color: var(--tl-color-text-primary);
  font: 600 12px/16px var(--tl-font-body); cursor: pointer;
}

/* Mobile search (Figma 36:871) */
.m-search { margin-top: 16px; }
.m-search input { width: 100%; height: 44px; padding: 0 14px; border: 1px solid var(--tl-color-border-default); border-radius: 8px; background: var(--tl-color-surface-card); font: 400 13px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }

/* Side panels become a bottom sheet below 1024px (Figma 36:871). */
@media (max-width: 1023px) {
  .side-panel {
    position: fixed !important; left: 0; right: 0; bottom: 0; z-index: 60;
    width: auto !important; max-height: 58vh;
    border-left: 0 !important; border-radius: 18px 18px 0 0;
    box-shadow: 0 -8px 28px #2a211c33 !important;
    padding-top: 30px !important;
  }
  .side-panel::before {
    content: ''; position: absolute; top: 10px; left: 50%; width: 44px; height: 4px; margin-left: -22px;
    border-radius: 2px; background: var(--tl-color-border-default);
  }
}
@media (max-width: 767px) {
  .tp-main { padding: 20px 16px 16px; gap: 16px; }
  .period-title { font-size: 26px; line-height: 34px; }
  .frame-foot span:last-child { display: none; }
  .stats-btn { display: none; }
  .period-desc, .frame-label { display: none; }
  .tp-frame { min-height: 380px; }
}

.panel-enter-active, .panel-leave-active { transition: transform 200ms ease, opacity 200ms ease; }
.panel-enter-from, .panel-leave-to { transform: translateX(24px); opacity: 0; }
</style>
