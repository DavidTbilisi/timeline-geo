<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useTimelineStore } from '@/stores/timeline'

/** Figma 36:115 right panel — "How dates are shown". */
const { t } = useI18n()
const tl = useTimelineStore()
</script>

<template>
  <aside class="dg" :aria-label="t('explorer.chronology.panelTitle')" data-testid="dating-panel">
    <div class="dg-head">
      <p class="dg-eb accent">{{ t('explorer.chronology.panelEyebrow') }}</p>
      <button type="button" class="dg-close" :aria-label="t('explorer.closePanel')" @click="tl.infoPanel = null">×</button>
    </div>
    <h2 class="dg-title">{{ t('explorer.chronology.panelTitle') }}</h2>
    <p class="dg-body">{{ t('explorer.chronology.panelIntro') }}</p>

    <p class="dg-eb sec">{{ t('explorer.chronology.currentHeading') }}</p>
    <p class="dg-h">{{ t('explorer.chronology.current') }}</p>
    <p class="dg-c">{{ t('explorer.chronology.currentNote') }}</p>
    <div class="dg-rule" />

    <p class="dg-eb">{{ t('explorer.chronology.howToRead') }}</p>
    <p class="dg-h">{{ t('explorer.chronology.dashed') }}</p>
    <p class="dg-c">{{ t('explorer.chronology.dashedNote') }}</p>
    <p class="dg-h mt">{{ t('explorer.chronology.range') }}</p>
    <p class="dg-c">{{ t('explorer.chronology.rangeNote') }}</p>

    <p class="dg-eb sec">{{ t('explorer.chronology.sources') }}</p>
    <p class="dg-h">{{ t('explorer.chronology.biblicalText') }}</p>
    <p class="dg-c accent">{{ t('explorer.chronology.narrativeRef') }}</p>

    <div class="dg-box">
      <p class="dg-box-h">{{ t('explorer.chronology.vary') }}</p>
      <p class="dg-box-b">{{ t('explorer.chronology.varyBody') }}</p>
    </div>
  </aside>
</template>

<style scoped>
.dg { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 30px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.dg-head { display: flex; justify-content: space-between; align-items: center; }
.dg-eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.dg-eb.accent { color: var(--tl-color-text-accent); }
.dg-eb.sec { margin-top: 36px; }
.dg-close { width: 28px; height: 28px; border: 0; border-radius: 7px; background: none; color: var(--tl-color-text-secondary); font-size: 20px; line-height: 1; cursor: pointer; }
.dg-close:hover { background: #f2e8d9; }
.dg-title { margin: 24px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.dg-body { margin: 14px 0 0; font: 400 11px/15px var(--tl-font-body); color: var(--tl-color-text-primary); }
.dg-h { margin: 14px 0 0; font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.dg-h.mt { margin-top: 24px; }
.dg-c { margin: 6px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.dg-c.accent { color: var(--tl-color-text-accent); }
.dg-rule { height: 1px; background: var(--tl-color-border-default); margin: 26px 0; }
.dg-box { margin-top: 30px; padding: 14px; border: 1px solid #e2cdb0; border-radius: 6px; background: #f6ecdc; }
.dg-box-h { margin: 0; font: 600 10px/14px var(--tl-font-body); color: #a0623a; }
.dg-box-b { margin: 6px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
