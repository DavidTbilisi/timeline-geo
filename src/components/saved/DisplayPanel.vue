<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useDisplayPrefs } from '@/composables/useDisplayPrefs'

/** Figma 36:695 right panel — "Display & accessibility". */
const { t } = useI18n()
const prefs = useDisplayPrefs()
</script>

<template>
  <aside class="dpn" :aria-label="t('explorer.a11y.eyebrow')" data-testid="display-panel">
    <p class="dpn-eb accent">{{ t('explorer.a11y.eyebrow') }}</p>
    <h2 class="dpn-title">{{ t('explorer.a11y.title') }}</h2>

    <p class="dpn-eb sec">{{ t('explorer.a11y.textSize') }}</p>
    <div class="dpn-row" role="radiogroup" :aria-label="t('explorer.a11y.textSize')">
      <button type="button" role="radio" :aria-checked="prefs.textSize === 'small'" :class="{ on: prefs.textSize === 'small' }" @click="prefs.textSize = 'small'">{{ t('explorer.a11y.smaller') }}</button>
      <button type="button" role="radio" :aria-checked="prefs.textSize === 'default'" :class="{ on: prefs.textSize === 'default' }" class="wide" @click="prefs.textSize = 'default'">{{ t('explorer.a11y.default') }}</button>
      <button type="button" role="radio" :aria-checked="prefs.textSize === 'large'" :class="{ on: prefs.textSize === 'large' }" @click="prefs.textSize = 'large'">{{ t('explorer.a11y.larger') }}</button>
    </div>

    <p class="dpn-eb sec">{{ t('explorer.a11y.display') }}</p>
    <div class="dpn-row">
      <button type="button" class="wide" :aria-pressed="prefs.highContrast" :class="{ on: prefs.highContrast }" data-testid="pref-contrast" @click="prefs.highContrast = !prefs.highContrast">{{ t('explorer.a11y.highContrast') }}</button>
      <button type="button" class="wide" :aria-pressed="prefs.reducedMotion" :class="{ on: prefs.reducedMotion }" @click="prefs.reducedMotion = !prefs.reducedMotion">{{ t('explorer.a11y.reducedMotion') }}</button>
    </div>

    <p class="dpn-eb sec">{{ t('explorer.a11y.keyboard') }}</p>
    <ul class="dpn-keys">
      <li>{{ t('explorer.a11y.kTab') }}</li>
      <li>{{ t('explorer.a11y.kArrows') }}</li>
      <li>{{ t('explorer.a11y.kEnter') }}</li>
      <li>{{ t('explorer.a11y.kEsc') }}</li>
    </ul>
    <p class="dpn-note">{{ t('explorer.a11y.note') }}</p>
  </aside>
</template>

<style scoped>
.dpn { width: 342px; flex: none; background: var(--tl-color-surface-card); border-left: 1px solid var(--tl-color-border-default); box-shadow: -3px 0 16px #45301f17; padding: 33px 28px; overflow-y: auto; display: flex; flex-direction: column; }
.dpn-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.dpn-eb.accent { color: var(--tl-color-text-accent); }
.dpn-eb.sec { margin-top: 32px; }
.dpn-title { margin: 24px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.dpn-row { display: flex; gap: 8px; margin-top: 12px; }
.dpn-row button { min-width: 54px; height: 30px; padding: 0 10px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; text-align: left; }
.dpn-row button.wide { flex: 1; }
.dpn-row button.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.dpn-keys { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 12px; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
.dpn-note { margin: 40px 0 0; font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
