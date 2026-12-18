<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { TimelineEvent } from '@/types/event'
import { useEventsStore } from '@/stores/events'
import { useFavoritesStore } from '@/stores/favorites'
import { useTimelineStore } from '@/stores/timeline'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { PERIODS } from '@/data/periods'
import { shareUrl } from '@/utils/shareUrl'

/**
 * Figma 36:695 "Saved collections and share". Collections are the saved
 * favorites grouped by period, so there's no separate collection model.
 */
const { t, locale } = useI18n()
const router = useRouter()
const eventsStore = useEventsStore()
const fav = useFavoritesStore()
const tl = useTimelineStore()
const { name: periodName } = usePeriodCopy()

const items = ref<TimelineEvent[]>([])
onMounted(async () => {
  await eventsStore.loadAll()
  items.value = fav.slugs
    .map(s => eventsStore.allEvents.find(e => e.slug === s))
    .filter((e): e is TimelineEvent => !!e)
})
const collections = computed(() => {
  const by = new Map<number, TimelineEvent[]>()
  for (const e of items.value) by.set(e.period, [...(by.get(e.period) ?? []), e])
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([period, list]) => ({ period, list }))
})
const nm = (e: TimelineEvent) => (locale.value === 'ka' && e.titleKa ? e.titleKa : e.titleEn)

function open(e: TimelineEvent) {
  tl.selectEvent(e.slug)
  router.push(`/event/${e.slug}`)
}

// ── Share this view ──────────────────────────────────────────────────────
const link = ref('')
const copied = ref(false)
function shareCollection(period: number) {
  link.value = shareUrl({ period: PERIODS[period - 1].slug })
}
function makeLink() {
  link.value = shareUrl({
    period: tl.activePeriodData.slug,
    event: tl.selectedSlug,
    zoom: tl.zoom,
    lanes: tl.laneFilter,
  })
}
async function copy() {
  if (!link.value) makeLink()
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch { /* clipboard blocked: the link stays selectable in the field */ }
}
</script>

<template>
  <section class="sd" data-testid="saved-view">
    <p class="sd-eb">{{ t('explorer.collections.label') }}</p>
    <h2 class="sd-title">{{ t('explorer.collections.title') }}</h2>
    <p class="sd-sub">{{ t('explorer.collections.sub') }}</p>

    <p v-if="!collections.length" class="sd-empty">{{ t('explorer.collections.empty') }}</p>

    <div v-for="c in collections" :key="c.period" class="sd-card" data-testid="saved-collection">
      <div class="sd-row">
        <div>
          <p class="sd-eb">{{ t('explorer.collections.collection') }}</p>
          <h3 class="sd-ctitle">{{ periodName(c.period) }}</h3>
          <p class="sd-meta">{{ t('explorer.collections.items', { n: c.list.length }) }} &nbsp;·&nbsp; {{ periodName(c.period) }}</p>
        </div>
        <button type="button" class="sd-primary" @click="shareCollection(c.period)">{{ t('explorer.collections.shareView') }}</button>
      </div>
      <div class="sd-chips">
        <button v-for="(e, i) in c.list" :key="e.slug" type="button" class="sd-chip" :class="{ on: i === 0 }" @click="open(e)">{{ nm(e) }}</button>
      </div>
    </div>

    <div class="sd-card">
      <p class="sd-eb">{{ t('explorer.collections.shareView') }}</p>
      <h3 class="sd-h">{{ t('explorer.collections.shareTitle') }}</h3>
      <p class="sd-meta">{{ t('explorer.collections.shareSub') }}</p>
      <div class="sd-share">
        <input
          :value="link"
          readonly
          class="sd-link"
          :placeholder="t('explorer.collections.linkPlaceholder')"
          :aria-label="t('explorer.collections.shareView')"
          data-testid="share-link"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <button type="button" class="sd-primary" data-testid="copy-link" @click="copy">{{ copied ? t('explorer.collections.copied') : t('explorer.collections.copy') }}</button>
      </div>
      <p class="sd-note">{{ t('explorer.collections.shareNote') }}</p>
    </div>
  </section>
</template>

<style scoped>
.sd { flex: 1; min-height: 0; overflow-y: auto; padding: 23px 20px 28px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: #f6eee2; box-shadow: 0 3px 12px #45301f14; }
.sd-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.sd-title { margin: 22px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sd-sub { margin: 4px 0 0; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sd-empty { margin: 24px 0 0; font: 400 12px/18px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sd-card { margin-top: 20px; padding: 18px 16px 18px; border: 1px solid var(--tl-color-border-default); border-radius: 10px; background: var(--tl-color-surface-card); box-shadow: 0 3px 12px #45301f14; }
.sd-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.sd-ctitle { margin: 12px 0 0; font: 700 21px/28px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sd-h { margin: 12px 0 0; font: 600 15px/20px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sd-meta { margin: 6px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sd-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.sd-chip { height: 28px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sd-chip.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.sd-primary { flex: none; height: 37px; padding: 0 30px; border: 0; border-radius: 6px; background: var(--tl-color-surface-accent); color: #fff; font: 600 11px/14px var(--tl-font-body); cursor: pointer; }
.sd-primary:hover { background: var(--tl-color-surface-accent-hover); }
.sd-share { display: flex; gap: 12px; margin-top: 22px; }
.sd-link { flex: 1; max-width: 354px; height: 37px; padding: 0 10px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: #fffdf8; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sd-link::placeholder { color: var(--tl-color-text-primary); }
.sd-note { margin: 14px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
button:focus-visible, input:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
