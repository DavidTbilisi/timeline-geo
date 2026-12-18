<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useTimelineStore } from '@/stores/timeline'

/** Figma 36:329 right panel — "Explore at any scale". */
const { t } = useI18n()
const tl = useTimelineStore()
const layers = ['civilizations', 'rulers', 'archaeology'] as const
</script>

<template>
  <aside class="sl" :aria-label="t('explorer.scale.panelTitle')" data-testid="scale-panel">
    <p class="sl-eb accent">{{ t('explorer.scale.panelEyebrow') }}</p>
    <h2 class="sl-title">{{ t('explorer.scale.panelTitle') }}</h2>

    <p class="sl-eb accent">{{ t('explorer.scale.overview') }}</p>
    <p class="sl-b">{{ t('explorer.scale.overviewNote') }}</p>
    <div class="sl-rule" />
    <button type="button" class="sl-row" @click="tl.stepZoom(1)">
      <span class="sl-eb">{{ t('explorer.scale.detail') }}</span>
      <span class="sl-b">{{ t('explorer.scale.detailNote') }}</span>
    </button>
    <div class="sl-rule" />
    <p class="sl-eb">{{ t('explorer.scale.focus') }}</p>
    <p class="sl-b">{{ t('explorer.scale.focusNote') }}</p>

    <p class="sl-eb sec">{{ t('explorer.scale.layers') }}</p>
    <div class="sl-layers">
      <button
        v-for="l in layers"
        :key="l"
        type="button"
        :class="{ on: tl.scaleLayers[l] }"
        :aria-pressed="tl.scaleLayers[l]"
        @click="tl.scaleLayers[l] = !tl.scaleLayers[l]"
      >{{ t(`explorer.scale.${l}`) }} &nbsp;{{ tl.scaleLayers[l] ? t('explorer.scale.on') : t('explorer.scale.off') }}</button>
    </div>
    <p class="sl-c">{{ t('explorer.scale.layersNote') }}</p>
  </aside>
</template>

<style scoped>
.sl { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 33px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.sl-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.sl-eb.accent { color: var(--tl-color-text-accent); }
.sl-eb.sec { margin-top: 36px; }
.sl-title { margin: 24px 0 34px; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sl-b { margin: 12px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); display: block; }
.sl-row { padding: 0; border: 0; background: none; text-align: left; cursor: pointer; }
.sl-row:hover .sl-eb { color: var(--tl-color-text-accent); }
.sl-rule { height: 1px; background: var(--tl-color-border-default); margin: 22px 0; }
.sl-layers { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 14px; }
.sl-layers button { height: 28px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sl-layers button.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.sl-c { margin: 36px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
