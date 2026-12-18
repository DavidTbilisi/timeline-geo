<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTimelineStore } from '@/stores/timeline'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { placesForPeriod } from '@/utils/places'

/** Figma 31:260 "Places and map" — schematic place preview for the active period. */
const { t, locale } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
const { name: periodName } = usePeriodCopy()

const data = computed(() => placesForPeriod(tl.activePeriod))
const pick = (en: string, ka?: string) => (locale.value === 'ka' && ka ? ka : en)
const heading = computed(() =>
  data.value ? pick(data.value.titleEn, data.value.titleKa) : periodName(tl.activePeriodData.slug))

// Select the "debated" place by default, like the Figma frame.
watch(data, (d) => {
  if (!d) { tl.selectedPlace = null; return }
  if (!d.places.some(p => p.id === tl.selectedPlace)) tl.selectedPlace = (d.places.find(p => p.role === 'debated') ?? d.places[0]).id
}, { immediate: true })

function backToTimeline() {
  router.push(`/period/${tl.activePeriodData.slug}`)
}
</script>

<template>
  <section class="pv" data-testid="places-view">
    <p class="pv-eb">{{ t('explorer.placesView.label', { period: periodName(tl.activePeriodData.slug) }) }}</p>
    <h2 class="pv-title">{{ t('explorer.placesView.title', { period: heading }) }}</h2>
    <p class="pv-sub">{{ t('explorer.placesView.sub') }}</p>

    <div class="pv-chips">
      <button type="button" @click="backToTimeline">{{ t('explorer.placesView.timeline') }}</button>
      <button type="button" class="on" aria-pressed="true">{{ t('explorer.placesView.map') }}</button>
      <template v-if="data">
        <button type="button" :class="{ on: !tl.selectedPlace }" @click="tl.selectedPlace = null">{{ t('explorer.placesView.all') }}</button>
        <button
          v-for="p in data.places.filter(x => x.role !== 'debated')"
          :key="p.id"
          type="button"
          :class="{ on: tl.selectedPlace === p.id }"
          @click="tl.selectedPlace = p.id"
        >{{ pick(p.nameEn, p.nameKa) }}</button>
      </template>
    </div>

    <div class="pv-map">
      <p class="pv-map-eb">{{ t('explorer.placesView.preview') }}</p>
      <p class="pv-map-note">{{ t('explorer.placesView.previewNote') }}</p>
      <div v-if="data" class="pv-canvas">
        <button
          v-for="p in data.places"
          :key="p.id"
          type="button"
          class="pv-place"
          :class="{ on: tl.selectedPlace === p.id }"
          :style="{ left: p.x * 100 + '%', top: p.y * 100 + '%' }"
          :aria-pressed="tl.selectedPlace === p.id"
          :data-place="p.id"
          @click="tl.selectedPlace = p.id"
        >
          <span class="pv-place-name">{{ pick(p.nameEn, p.nameKa) }}</span>
          <span class="pv-place-role">{{ t(`explorer.placesView.role.${p.role}`) }}</span>
        </button>
      </div>
      <p v-else class="pv-empty">{{ t('explorer.placesView.empty') }}</p>
      <p class="pv-hint">{{ t('explorer.placesView.selectHint') }}</p>
    </div>

    <p class="pv-foot">{{ t('explorer.placesView.mapNote') }}</p>
  </section>
</template>

<style scoped>
.pv { flex: 1; min-height: 0; overflow-y: auto; padding: 23px 20px 20px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: #f6eee2; box-shadow: 0 3px 12px #45301f14; display: flex; flex-direction: column; }
.pv-eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: #755235; text-transform: uppercase; }
.pv-title { margin: 22px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.pv-sub { margin: 4px 0 0; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.pv-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 18px; }
.pv-chips button { height: 27px; min-width: 64px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; text-align: left; }
.pv-chips button.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.pv-map { position: relative; flex: 1; min-height: 340px; margin-top: 20px; padding: 18px 17px; border: 1px solid #d8c4a6; border-radius: 8px; background: #ecdfc9; display: flex; flex-direction: column; }
.pv-map-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: #a0623a; text-transform: uppercase; }
.pv-map-note { margin: 6px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.pv-canvas { position: relative; flex: 1; min-height: 220px; margin-top: 20px; }
.pv-place { position: absolute; width: 30%; max-width: 200px; min-height: 58px; padding: 10px 11px; display: flex; flex-direction: column; gap: 6px; text-align: left; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); cursor: pointer; transition: border-color 150ms ease; }
.pv-place:hover { border-color: var(--tl-color-border-accent); }
.pv-place.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); }
.pv-place-name { font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.pv-place-role { font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
.pv-empty { margin: 40px 0; font: 400 12px/18px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.pv-hint { margin: auto 0 0; padding-top: 16px; font: 500 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.pv-foot { margin: 16px 0 0; padding: 16px 14px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-primary); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
