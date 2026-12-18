<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { TimelineEvent } from '@/types/event'
import { useTimelineStore } from '@/stores/timeline'
import { useEventsStore } from '@/stores/events'
import { placesForPeriod } from '@/utils/places'
import { htmlToPlainText } from '@/utils/htmlText'

/** Figma 31:260 right panel — "Selected place". */
const { t, locale } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
const eventsStore = useEventsStore()

const place = computed(() => placesForPeriod(tl.activePeriod)?.places.find(p => p.id === tl.selectedPlace) ?? null)
const event = ref<TimelineEvent | null>(null)
watch(place, async (p) => { event.value = p?.event ? await eventsStore.findBySlug(p.event) : null }, { immediate: true })

const pick = (en: string, ka?: string | null) => (locale.value === 'ka' && ka ? ka : en)
const eventDate = computed(() => (event.value ? htmlToPlainText(pick(event.value.datesEn, event.value.datesKa)) : ''))

function viewEvent() {
  if (!event.value) return
  tl.selectEvent(event.value.slug)
  router.push(`/event/${event.value.slug}`)
}
</script>

<template>
  <aside class="pl" :aria-label="t('explorer.placesView.selected')" data-testid="place-panel">
    <p class="pl-eb accent">{{ t('explorer.placesView.selected') }}</p>
    <template v-if="place">
      <h2 class="pl-title">{{ pick(place.nameEn, place.nameKa) }}</h2>
      <p class="pl-meta">{{ t('explorer.placesView.location') }} &nbsp;·&nbsp; {{ t(`explorer.placesView.role.${place.role}`) }}</p>

      <p class="pl-eb sec">{{ t('explorer.placesView.about') }}</p>
      <p class="pl-body">{{ pick(place.aboutEn, place.aboutKa) }}</p>

      <template v-if="place.scripture">
        <p class="pl-eb sec">{{ t('explorer.placesView.scripture') }}</p>
        <p class="pl-ref">{{ place.scripture }}</p>
      </template>

      <template v-if="event">
        <p class="pl-eb sec">{{ t('explorer.placesView.relatedEvent') }}</p>
        <p class="pl-ev">{{ pick(event.titleEn, event.titleKa) }}</p>
        <p class="pl-c">{{ eventDate }} &nbsp;·&nbsp; {{ t('explorer.placesView.selectedChronology') }}</p>
        <button type="button" class="pl-primary" @click="viewEvent">{{ t('explorer.placesView.viewEvent') }}</button>
      </template>
    </template>
    <p v-else class="pl-c mt">{{ t('explorer.placesView.selectHint') }}</p>
  </aside>
</template>

<style scoped>
.pl { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 33px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.pl-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.pl-eb.accent { color: var(--tl-color-text-accent); }
.pl-eb.sec { margin-top: 34px; }
.pl-title { margin: 24px 0 0; font: 700 26px/34px var(--tl-font-display); color: var(--tl-color-text-primary); }
.pl-meta { margin: 8px 0 0; font: 600 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.pl-body { margin: 12px 0 0; font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-primary); }
.pl-ref { margin: 12px 0 0; font: 700 12px/16px var(--tl-font-body); color: var(--tl-color-text-accent); }
.pl-ev { margin: 12px 0 0; font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.pl-c { margin: 8px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.pl-c.mt { margin-top: 24px; font-size: 11px; line-height: 16px; }
.pl-primary { margin-top: 44px; height: 43px; border: 0; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 600 12px/16px var(--tl-font-body); cursor: pointer; }
.pl-primary:hover { background: var(--tl-color-surface-accent-hover); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
