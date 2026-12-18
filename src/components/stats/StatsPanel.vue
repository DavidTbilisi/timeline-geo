<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTimelineStore } from '@/stores/timeline'

/** Figma 53:276 right panel — "About this view". */
const { t } = useI18n()
const router = useRouter()
const tl = useTimelineStore()
</script>

<template>
  <aside class="sa" :aria-label="t('explorer.stats.panelTitle')" data-testid="stats-panel">
    <p class="sa-eb accent">{{ t('explorer.stats.panelEyebrow') }}</p>
    <h2 class="sa-title">{{ t('explorer.stats.panelTitle') }}</h2>

    <p class="sa-eb">{{ t('explorer.stats.scope') }}</p>
    <p class="sa-h">{{ t('explorer.stats.scopeValue') }}</p>
    <p class="sa-c">{{ t('explorer.stats.scopeNote') }}</p>
    <div class="sa-rule" />
    <p class="sa-eb">{{ t('explorer.stats.peopleEvents') }}</p>
    <p class="sa-b">{{ t('explorer.stats.peopleEventsNote') }}</p>
    <div class="sa-rule" />
    <p class="sa-eb">{{ t('explorer.stats.lifespan') }}</p>
    <p class="sa-b">{{ t('explorer.stats.lifespanNote') }}</p>
    <div class="sa-rule" />
    <p class="sa-eb">{{ t('explorer.stats.missing') }}</p>
    <p class="sa-b">{{ t('explorer.stats.missingNote') }}</p>

    <button type="button" class="sa-primary" @click="router.push(`/period/${tl.activePeriodData.slug}`)">{{ t('explorer.stats.back') }}</button>
  </aside>
</template>

<style scoped>
.sa { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 33px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.sa-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.sa-eb.accent { color: var(--tl-color-text-accent); }
.sa-title { margin: 24px 0 34px; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sa-h { margin: 14px 0 0; font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sa-c { margin: 8px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sa-b { margin: 14px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sa-rule { height: 1px; background: var(--tl-color-border-default); margin: 24px 0; }
.sa-primary { margin-top: 44px; height: 43px; border: 0; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 600 12px/16px var(--tl-font-body); cursor: pointer; }
.sa-primary:hover { background: var(--tl-color-surface-accent-hover); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
