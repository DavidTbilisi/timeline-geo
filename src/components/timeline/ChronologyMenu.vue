<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTimelineStore } from '@/stores/timeline'

/**
 * Figma 36:115 "Chronology selection and evidence" — the dating-system
 * picker in the canvas header. Only the current timeline exists today;
 * other chronologies are shown as unavailable until sourced datasets land.
 */
const { t } = useI18n()
const tl = useTimelineStore()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

function onDoc(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) { open.value = false; e.stopPropagation() }
}
onMounted(() => { document.addEventListener('mousedown', onDoc); window.addEventListener('keydown', onKey, true) })
onUnmounted(() => { document.removeEventListener('mousedown', onDoc); window.removeEventListener('keydown', onKey, true) })

function about() {
  open.value = false
  tl.infoPanel = 'dating'
}
</script>

<template>
  <div ref="root" class="cm">
    <button
      type="button"
      class="cm-btn"
      :aria-expanded="open"
      aria-haspopup="dialog"
      data-testid="chronology-toggle"
      @click="open = !open"
    >
      {{ t('explorer.chronology.button', { name: t('explorer.chronology.current') }) }} <span aria-hidden="true">▾</span>
    </button>
    <div v-if="open" class="cm-pop" role="dialog" :aria-label="t('explorer.chronology.title')" data-testid="chronology-menu">
      <p class="cm-eb">{{ t('explorer.chronology.label') }}</p>
      <h3 class="cm-title">{{ t('explorer.chronology.title') }}</h3>
      <p class="cm-sub">{{ t('explorer.chronology.sub') }}</p>
      <button type="button" class="cm-opt on" aria-pressed="true" @click="open = false">
        <span class="cm-opt-t">{{ t('explorer.chronology.current') }}</span>
        <span class="cm-opt-m">{{ t('explorer.chronology.currentMeta') }}</span>
      </button>
      <button type="button" class="cm-opt" disabled>
        <span class="cm-opt-t">{{ t('explorer.chronology.others') }}</span>
        <span class="cm-opt-m">{{ t('explorer.chronology.othersMeta') }}</span>
      </button>
      <button type="button" class="cm-link" @click="about">{{ t('explorer.chronology.about') }} &nbsp;→</button>
    </div>
  </div>
</template>

<style scoped>
.cm { position: relative; }
.cm-btn { height: 30px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.cm-btn:hover { border-color: var(--tl-color-border-accent); }
.cm-pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 40; width: 284px; padding: 16px 14px 18px; border: 1px solid var(--tl-color-border-default); border-radius: 10px; background: var(--tl-color-surface-card); box-shadow: 0 10px 28px #2a211c2e; }
.cm-eb { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.cm-title { margin: 10px 0 0; font: 700 19px/26px var(--tl-font-display); color: var(--tl-color-text-primary); }
.cm-sub { margin: 6px 0 14px; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.cm-opt { width: 100%; margin-top: 8px; padding: 12px 11px; display: flex; flex-direction: column; gap: 6px; text-align: left; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: #f6efe4; cursor: pointer; }
.cm-opt.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); }
.cm-opt:disabled { cursor: not-allowed; }
.cm-opt-t { font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); }
.cm-opt-m { font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.cm-opt.on .cm-opt-m { color: var(--tl-color-text-accent); }
.cm-link { margin-top: 18px; padding: 0; border: 0; background: none; cursor: pointer; font: 600 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
button:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
