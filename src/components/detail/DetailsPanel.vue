<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTimelineStore } from '@/stores/timeline'
import { useEventsStore } from '@/stores/events'
import { useFavoritesStore } from '@/stores/favorites'
import { PERIODS } from '@/data/periods'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { htmlToPlainText } from '@/utils/htmlText'
import type { TimelineEvent } from '@/types/event'
import type { EventDetail } from '@/types/detail'
import PersonPanel from './PersonPanel.vue'

/**
 * Figma 62:770 "Event details" — the right-hand panel that replaces the
 * old full-screen modal as the first stop for a selection. The full
 * article (scriptures, images, video) still opens in EventDetail.vue via
 * "Explore event details".
 */
const { t, locale } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
const eventsStore = useEventsStore()
const fav = useFavoritesStore()
const { name: periodName } = usePeriodCopy()

const entry = ref<TimelineEvent | null>(null)
const detail = ref<EventDetail | null>(null)
const relatedEntries = ref<TimelineEvent[]>([])

async function load(slug: string | null) {
  entry.value = null; detail.value = null; relatedEntries.value = []
  if (!slug) return
  const [e, d] = await Promise.all([eventsStore.findBySlug(slug), eventsStore.loadDetail(slug)])
  if (tl.selectedSlug !== slug) return // a newer selection won the race
  entry.value = e
  detail.value = d
  const rel = await Promise.all((d?.related ?? []).slice(0, 4).map(r => eventsStore.findBySlug(r.slug)))
  if (tl.selectedSlug === slug) relatedEntries.value = rel.filter((r): r is TimelineEvent => !!r)
}
watch(() => tl.selectedSlug, load, { immediate: true })

const pick = <T,>(en: T, ka: T | null | undefined) => (locale.value === 'ka' && ka ? ka : en)
const plainDates = (en: string, ka: string | null) => {
  let s = htmlToPlainText(pick(en, ka) ?? '').replace(/\s*\([^)]*\)\s*$/, '')
  if (locale.value === 'ka' && !ka) s = s.replace(/\bBC\b/g, t('timeline.bc')).replace(/\bAD\b/g, t('timeline.ad'))
  return s
}

const title = computed(() => entry.value ? pick(entry.value.titleEn, entry.value.titleKa) : '')
const dates = computed(() => entry.value ? plainDates(entry.value.datesEn, entry.value.datesKa) : '')
const kind = computed(() => entry.value?.kind ?? 'event')
const eyebrow = computed(() =>
  kind.value === 'person' ? t('explorer.selectedPerson') : kind.value === 'era' ? t('explorer.selectedEra') : t('explorer.selectedEvent'),
)
const overview = computed(() => {
  const d = detail.value
  const raw = d ? pick(d.descriptionEn ?? '', d.descriptionKa) : ''
  return raw ? htmlToPlainText(raw) : ''
})
const period = computed(() => (entry.value ? PERIODS[entry.value.period - 1] : null))
const isSaved = computed(() => !!entry.value && fav.isFavorite(entry.value.slug))

function toggleSave() {
  const e = entry.value
  if (!e) return
  fav.toggle(e.slug, { slug: e.slug, titleEn: e.titleEn, titleKa: e.titleKa, period: e.period })
}
function exploreDetails() {
  if (entry.value) tl.openEvent(entry.value.slug)
}
function selectRelated(slug: string) {
  tl.selectEvent(slug)
  router.replace(`/event/${slug}`)
}
function close() {
  tl.clearSelection()
  router.replace(`/period/${PERIODS[tl.activePeriod - 1].slug}`)
}
</script>

<template>
  <aside class="dp-panel" :aria-label="eyebrow" data-testid="details-panel">
    <PersonPanel
      v-if="entry && entry.kind === 'person'"
      :entry="entry"
      :detail="detail"
      :dates="dates"
      :related="relatedEntries"
      :pick="pick"
      :plain-dates="plainDates"
      @close="close"
      @select="selectRelated"
      @open-article="exploreDetails"
    />
    <template v-else-if="entry">
      <div class="dp-head">
        <p class="eyebrow accent">{{ eyebrow }}</p>
        <div class="head-actions">
          <button type="button" class="dp-save" :aria-pressed="isSaved" data-testid="details-save" @click="toggleSave">
            {{ isSaved ? t('explorer.saved') : t('explorer.save') }}
          </button>
          <button type="button" class="dp-close" :aria-label="t('explorer.closePanel')" @click="close">×</button>
        </div>
      </div>

      <h2 class="dp-title">{{ title }}</h2>
      <p class="dp-date">{{ dates }}</p>
      <span class="kind-chip">{{ t(`explorer.kind.${kind}`) }}</span>

      <template v-if="overview">
        <p class="eyebrow section">{{ t('explorer.overview') }}</p>
        <p class="body">{{ overview }}</p>
      </template>

      <div class="dp-rule" />

      <p class="eyebrow">{{ t('explorer.period') }}</p>
      <p class="dp-value">{{ periodName(period?.slug) }}</p>
      <p class="eyebrow mt">{{ t('explorer.dateInTimeline') }}</p>
      <p class="dp-value">{{ dates }}</p>

      <button type="button" class="dp-primary" data-testid="explore-details" @click="exploreDetails">
        {{ t('explorer.exploreDetails') }}
      </button>

      <template v-if="relatedEntries.length">
        <p class="eyebrow section">{{ t('explorer.related') }}</p>
        <ul class="dp-related">
          <li v-for="r in relatedEntries" :key="r.slug">
            <button type="button" @click="selectRelated(r.slug)">
              <span class="r-title">{{ pick(r.titleEn, r.titleKa) }}</span>
              <span class="r-date">{{ plainDates(r.datesEn, r.datesKa) }}</span>
            </button>
          </li>
        </ul>
      </template>

      <p class="dp-note">{{ t('explorer.datesNote') }}</p>
    </template>
    <p v-else class="dp-empty">{{ t('explorer.noSelection') }}</p>
  </aside>
</template>

<style scoped>
.dp-panel {
  width: 342px; flex: none; position: relative;
  background: var(--tl-color-surface-card);
  border-left: 1px solid var(--tl-color-border-default);
  box-shadow: -3px 0 16px #45301f17;
  padding: 27px 28px 28px;
  overflow-y: auto;
  display: flex; flex-direction: column;
}
.dp-head { display: flex; align-items: center; justify-content: space-between; min-height: 28px; }
.head-actions { display: flex; gap: 6px; align-items: center; }
.eyebrow { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; letter-spacing: 0.02em; }
.eyebrow.accent { color: var(--tl-color-text-accent); }
.eyebrow.section { margin-top: 40px; }
.eyebrow.mt { margin-top: 26px; }
.dp-save {
  height: 28px; min-width: 58px; padding: 0 12px; border: 0; border-radius: 7px;
  background: #f2e8d9; color: #755235; font: 600 10px/14px var(--tl-font-body); text-transform: uppercase; cursor: pointer;
}
.dp-save[aria-pressed='true'] { background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.dp-close { width: 28px; height: 28px; border: 0; border-radius: 7px; background: none; color: var(--tl-color-text-secondary); font-size: 20px; line-height: 1; cursor: pointer; }
.dp-close:hover { background: #f2e8d9; }
.dp-title { margin: 24px 0 0; font: 700 25px/33px var(--tl-font-display); color: var(--tl-color-text-primary); }
.dp-date { margin: 12px 0 0; font: 600 14px/18px var(--tl-font-body); color: #755235; }
.kind-chip {
  align-self: flex-start; margin-top: 16px; height: 27px; padding: 0 16px;
  display: inline-flex; align-items: center; border-radius: 7px;
  background: #efe1cb; color: #755235; font: 700 10px/14px var(--tl-font-body); text-transform: uppercase;
}
.body { margin: 12px 0 0; font: 400 14px/22px var(--tl-font-body); color: var(--tl-color-text-primary); }
.dp-rule { height: 1px; background: var(--tl-color-border-default); margin: 26px 0; }
.dp-value { margin: 8px 0 0; font: 600 14px/18px var(--tl-font-body); color: var(--tl-color-text-primary); }
.dp-primary {
  margin-top: 36px; height: 45px; border: 0; border-radius: 8px;
  background: var(--tl-color-surface-accent); color: #fff;
  font: 600 13px/16px var(--tl-font-body); cursor: pointer; transition: background-color 150ms ease;
}
.dp-primary:hover { background: var(--tl-color-surface-accent-hover); }
.dp-primary:focus-visible, .dp-save:focus-visible, .dp-close:focus-visible, .dp-related button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
.dp-related { list-style: none; margin: 14px 0 0; padding: 0; }
.dp-related li + li { border-top: 1px solid var(--tl-color-border-default); }
.dp-related button {
  width: 100%; padding: 14px 0; border: 0; background: none; text-align: left; cursor: pointer;
  display: flex; flex-direction: column; gap: 4px;
}
.r-title { font: 600 13px/17px var(--tl-font-body); color: var(--tl-color-text-primary); }
.dp-related button:hover .r-title { color: var(--tl-color-text-accent); }
.r-date { font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.dp-note { margin: auto 0 0; padding-top: 32px; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.dp-empty { margin: 40px 0 0; font: 400 14px/22px var(--tl-font-body); color: var(--tl-color-text-secondary); }
</style>
