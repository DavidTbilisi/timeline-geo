<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useEventsStore } from '@/stores/events'
import { useTimelineStore } from '@/stores/timeline'
import type { EventDetail } from '@/types/detail'
import sourcesIcon from '@/assets/icons/sources.svg'

/** Figma 36:507 right panel — "Source & evidence" for the focused search result. */
const { t, locale } = useI18n()
const eventsStore = useEventsStore()
const tl = useTimelineStore()

const tab = ref<'text' | 'interp'>('text')
const detail = ref<EventDetail | null>(null)
watch(() => tl.searchFocus, async (slug) => {
  detail.value = slug ? await eventsStore.loadDetail(slug) : null
}, { immediate: true })

const title = computed(() => (detail.value ? (locale.value === 'ka' && detail.value.titleKa ? detail.value.titleKa : detail.value.titleEn) : ''))
const scripture = computed(() => detail.value?.scriptures?.[0] ?? null)
const firstLine = computed(() => scripture.value?.verses?.[0]?.line ?? '')

function openPassage() {
  if (tl.searchFocus) tl.openEvent(tl.searchFocus)
}
</script>

<template>
  <aside class="sp" :aria-label="t('explorer.search.sourcePanel')" data-testid="source-panel">
    <p class="sp-eb accent">{{ t('explorer.search.sourcePanel') }}</p>
    <template v-if="detail">
      <h2 class="sp-title">{{ title }}</h2>
      <div class="sp-tabs">
        <button type="button" :class="{ on: tab === 'text' }" :aria-pressed="tab === 'text'" @click="tab = 'text'">{{ t('explorer.search.biblicalText') }}</button>
        <button type="button" :class="{ on: tab === 'interp' }" :aria-pressed="tab === 'interp'" @click="tab = 'interp'">{{ t('explorer.search.interpretation') }}</button>
      </div>

      <template v-if="tab === 'text'">
        <p class="sp-eb sec icon"><img :src="sourcesIcon" width="14" height="14" alt="" />{{ t('explorer.search.scripture') }}</p>
        <template v-if="scripture">
          <p class="sp-ref">{{ scripture.reference }}</p>
          <p v-if="firstLine" class="sp-quote">“{{ firstLine }}”</p>
        </template>
        <p v-else class="sp-c">{{ t('explorer.search.noScripture') }}</p>
        <div class="sp-rule" />
        <p class="sp-eb">{{ t('explorer.search.historical') }}</p>
        <p class="sp-h">{{ t('explorer.search.noSources') }}</p>
        <p class="sp-c">{{ t('explorer.search.noSourcesNote') }}</p>
      </template>
      <template v-else>
        <p class="sp-eb sec">{{ t('explorer.search.interpretation') }}</p>
        <p class="sp-h">{{ t('explorer.search.interpretationNote') }}</p>
        <p class="sp-c">{{ t('explorer.search.chronologyCurrent') }}</p>
      </template>

      <button type="button" class="sp-primary" @click="openPassage">{{ t('explorer.search.openPassage') }}</button>
    </template>
  </aside>
</template>

<style scoped>
.sp { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 33px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.sp-eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.sp-eb.accent { color: var(--tl-color-text-accent); }
.sp-eb.sec { margin-top: 32px; }
.sp-eb.icon { display: flex; align-items: center; gap: 6px; }
.sp-title { margin: 24px 0 0; font: 700 22px/30px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sp-tabs { display: flex; gap: 8px; margin-top: 16px; }
.sp-tabs button { height: 30px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sp-tabs button.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.sp-ref { margin: 12px 0 0; font: 700 13px/18px var(--tl-font-body); color: var(--tl-color-text-accent); }
.sp-quote { margin: 8px 0 0; font: 400 11px/16px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sp-rule { height: 1px; background: var(--tl-color-border-default); margin: 26px 0; }
.sp-h { margin: 12px 0 0; font: 500 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sp-c { margin: 8px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sp-primary { margin-top: 40px; height: 43px; border: 0; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 600 12px/16px var(--tl-font-body); cursor: pointer; }
.sp-primary:hover { background: var(--tl-color-surface-accent-hover); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
