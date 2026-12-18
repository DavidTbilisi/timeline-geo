<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { PERIODS, ERAS } from '@/data/periods'
import { useEventsStore } from '@/stores/events'
import { LANDSCAPE_ARTWORK } from '@/utils/artwork'
import { withBase } from '@/utils/assetUrl'
import PeriodCard from './PeriodCard.vue'
import peopleIcon from '@/assets/icons/people.svg'
import eventsIcon from '@/assets/icons/events.svg'
import placesIcon from '@/assets/icons/places.svg'
import sourcesIcon from '@/assets/icons/sources.svg'

/** Figma 3:14 "Timeline / Period overview" — the redesigned landing page. */
const { t } = useI18n()
const router = useRouter()
const eventsStore = useEventsStore()

// ── Data overview: real counts where the dataset has them ───────────────
const counts = ref<{ people: number; events: number } | null>(null)
onMounted(async () => {
  await eventsStore.loadAll()
  const all = eventsStore.allEvents
  counts.value = {
    people: all.filter(e => e.kind === 'person').length,
    events: all.filter(e => e.kind !== 'person').length,
  }
})
const metrics = computed(() => [
  { key: 'people', icon: peopleIcon, value: counts.value?.people },
  { key: 'events', icon: eventsIcon, value: counts.value?.events },
  { key: 'places', icon: placesIcon, value: undefined },
  { key: 'sources', icon: sourcesIcon, value: undefined },
])

// ── Period card row ──────────────────────────────────────────────────────
const rowRef = ref<HTMLElement | null>(null)
function scrollCards() {
  const el = rowRef.value
  if (!el) return
  const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
  el.scrollTo({ left: atEnd ? 0 : el.scrollLeft + 261 * 3, behavior: 'smooth' })
}

// Pointer drag-to-scroll; a drag > 5 px suppresses the card click.
let dragX = 0, dragStart = 0, moved = 0, dragging = false
function onDown(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || !rowRef.value) return
  dragging = true; moved = 0; dragX = e.clientX; dragStart = rowRef.value.scrollLeft
}
function onMove(e: PointerEvent) {
  if (!dragging || !rowRef.value) return
  moved = Math.max(moved, Math.abs(e.clientX - dragX))
  rowRef.value.scrollLeft = dragStart - (e.clientX - dragX)
}
function onUp() { dragging = false }
function onClickCapture(e: MouseEvent) { if (moved > 5) { e.stopPropagation(); e.preventDefault(); moved = 0 } }

// ── Era navigation bar ───────────────────────────────────────────────────
const eraStarts = computed(() =>
  ERAS.map(era => ({ id: era.id, at: (era.periods[0] - 1) / PERIODS.length })),
)
function goPeriod(slug: string) { router.push(`/period/${slug}`) }
</script>

<template>
  <div class="lp-root" data-testid="landing-view">
    <!-- Hero (Figma 62:763) -->
    <section class="lp-hero">
      <img class="hero-art" :src="withBase(LANDSCAPE_ARTWORK)" alt="" @error="($event.target as HTMLImageElement).style.display = 'none'" />
      <div class="hero-shade" />
      <div class="hero-inner">
        <div>
          <p class="hero-eyebrow">{{ t('explorer.landing.eyebrow') }}</p>
          <h1 class="hero-title">{{ t('explorer.landing.heroTitle') }}</h1>
          <p class="hero-sub">{{ t('explorer.landing.heroSub') }}</p>
        </div>
        <div class="facts" data-testid="quick-facts">
          <p class="facts-label">{{ t('explorer.landing.quickFacts') }}</p>
          <div class="facts-row">
            <div><p class="facts-num">{{ PERIODS.length }}</p><p class="facts-cap">{{ t('explorer.landing.periods') }}</p></div>
            <div><p class="facts-num">2</p><p class="facts-cap">{{ t('explorer.landing.languages') }}</p></div>
          </div>
        </div>
      </div>
    </section>

    <div class="lp-content">
      <!-- Period introduction (62:762) -->
      <section class="lp-intro">
        <span class="intro-rule" />
        <p class="lp-eyebrow accent">{{ t('explorer.landing.byPeriod') }}</p>
        <div class="intro-row">
          <div>
            <h2 class="section-title">{{ t('explorer.landing.chooseTitle') }}</h2>
            <p class="section-sub">{{ t('explorer.landing.chooseSub') }}</p>
          </div>
          <button type="button" class="scroll-btn" @click="scrollCards">{{ t('explorer.landing.scrollToExplore') }} &nbsp;→</button>
        </div>
      </section>

      <!-- Data overview (62:751–62:755) -->
      <section class="metrics" :aria-label="t('explorer.landing.dataOverview')">
        <p class="metrics-head">
          <span class="lp-eyebrow accent small">{{ t('explorer.landing.dataOverview') }}</span>
          <span class="metrics-note">{{ t('explorer.landing.dataNote') }}</span>
        </p>
        <div class="metric-grid">
          <div v-for="m in metrics" :key="m.key" class="metric" :data-testid="`metric-${m.key}`">
            <p class="metric-label">{{ t(`explorer.landing.${m.key}`) }}</p>
            <img class="metric-icon" :src="m.icon" width="20" height="20" alt="" />
            <p class="metric-value">{{ m.value ?? '—' }}</p>
            <p class="metric-cap">{{ m.value == null ? t('explorer.landing.awaiting') : t('explorer.landing.inDataset') }}</p>
          </div>
        </div>
      </section>

      <!-- Period cards -->
      <div
        ref="rowRef"
        class="lp-cards"
        data-testid="landing-periods"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointerleave="onUp"
        @click.capture="onClickCapture"
        @dragstart.prevent
      >
        <PeriodCard v-for="p in PERIODS" :key="p.id" :period="p" />
      </div>

      <!-- Period navigation & footer (62:756) -->
      <section class="lp-nav">
        <div class="nav-labels">
          <span class="lp-eyebrow">{{ t('explorer.landing.periodNavigation') }}</span>
        </div>
        <div class="nav-track">
          <span v-for="era in eraStarts" :key="era.id" class="era-label" :style="{ left: era.at * 100 + '%' }">{{ t(`eras.${era.id}`) }}</span>
          <button
            v-for="p in PERIODS"
            :key="p.id"
            type="button"
            class="nav-seg"
            :style="{ background: p.color }"
            :title="t(`periods.${p.slug}.name`)"
            :aria-label="t(`periods.${p.slug}.name`)"
            @click="goPeriod(p.slug)"
          />
        </div>
        <p class="foot-note">{{ t('explorer.landing.notToScale') }}</p>
        <div class="foot-row">
          <span>{{ t('explorer.landing.approxDates') }}</span>
          <span>{{ t('explorer.landing.tagline') }}</span>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.lp-root { flex: 1; min-height: 0; overflow-y: auto; background: var(--tl-color-surface-page); }

.lp-hero { position: relative; height: 240px; overflow: hidden; background: linear-gradient(120deg, #2a211c, #5b3d28); }
.hero-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.hero-shade { position: absolute; inset: 0; background: #2a211c8c; }
.hero-inner { position: relative; height: 100%; max-width: 1440px; margin: 0 auto; padding: 39px 55px 0 64px; display: flex; justify-content: space-between; gap: 32px; }
.hero-eyebrow { margin: 0; font: 700 11px/14px var(--tl-font-body); color: #f2ddc6; text-transform: uppercase; }
.hero-title { margin: 14px 0 0; max-width: 520px; font: 700 40px/48px var(--tl-font-display); color: #fff; }
.hero-sub { margin: 16px 0 0 2px; font: 400 14px/18px var(--tl-font-body); color: #f2ebe3; }
.facts { flex: none; align-self: flex-start; margin-top: 6px; width: 305px; height: 140px; padding: 16px 19px; border: 1px solid #ccbfe547; border-radius: 18px; background: #2a211cc7; }
.facts-label { margin: 0; font: 700 10px/12px var(--tl-font-body); color: #ead9bf; text-transform: uppercase; }
.facts-row { display: flex; gap: 0; margin-top: 21px; }
.facts-row > div { width: 151px; }
.facts-num { margin: 0; font: 700 30px/36px var(--tl-font-body); color: #fff; }
.facts-cap { margin: 4px 0 0; font: 600 10px/12px var(--tl-font-body); color: #ead9bf; text-transform: uppercase; }

.lp-content { max-width: 1440px; margin: 0 auto; padding: 16px 65px 40px; }
.intro-rule { display: block; width: 48px; height: 3px; border-radius: 1px; background: #a67c4f; }
.lp-eyebrow { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.lp-eyebrow.accent { color: var(--tl-color-text-accent); font-size: 11px; margin-top: 17px; }
.lp-eyebrow.small { font-size: 9px; margin: 0; }
.intro-row { display: flex; justify-content: space-between; align-items: flex-end; }
.section-title { margin: 8px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.section-sub { margin: 4px 0 0 1px; font: 400 13px/16px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.scroll-btn { border: 0; background: none; cursor: pointer; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; padding: 6px 0; margin-bottom: 14px; }
.scroll-btn:hover { color: var(--tl-color-text-accent); }

.metrics { margin-top: 13px; }
.metrics-head { margin: 0; display: flex; gap: 0; align-items: baseline; }
.metrics-head .lp-eyebrow { width: 160px; }
.metrics-note { font: 400 10px/12px var(--tl-font-body); color: #806e5d; }
.metric-grid { margin-top: 5px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.metric { position: relative; height: 100px; padding: 15px 17px; border: 1px solid #dcccb7; border-radius: 8px; background: var(--tl-color-surface-card); box-shadow: 0 3px 12px #45301f14; }
.metric-label { margin: 0; font: 700 9px/11px var(--tl-font-body); color: #806e5d; text-transform: uppercase; }
.metric-icon { position: absolute; right: 18px; top: 13px; }
.metric-value { margin: 8px 0 0; font: 700 22px/27px var(--tl-font-body); color: #30241f; }
.metric-cap { margin: 10px 0 0; font: 400 10px/12px var(--tl-font-body); color: #806e5d; }

.lp-cards {
  margin: 37px -65px 0; padding: 0 65px 12px;
  display: flex; gap: 17px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 65px;
  scrollbar-width: thin; cursor: grab;
}
.lp-cards:active { cursor: grabbing; }

.lp-nav { margin-top: 25px; padding-top: 23px; border-top: 1px solid var(--tl-color-border-default); }
.nav-track { position: relative; margin-top: 28px; display: flex; gap: 9px; height: 4px; }
.era-label { position: absolute; top: -37px; font: 600 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; white-space: nowrap; margin-left: 200px; }
.era-label:first-child { margin-left: 200px; }
.nav-seg { flex: 1; height: 4px; padding: 0; border: 0; border-radius: 2px; cursor: pointer; transition: transform 150ms ease; }
.nav-seg:hover, .nav-seg:focus-visible { transform: scaleY(2.5); outline: none; }
.foot-note { margin: 26px 0 0; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.foot-row { margin-top: 47px; display: flex; justify-content: space-between; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
</style>
