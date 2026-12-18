<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTimelineStore } from '@/stores/timeline'
import { parseYear } from '@/utils/parseYear'
import { formatYear } from '@/utils/yearFormat'

/**
 * Figma 22:71 "Expanded filters". Edits a draft copy of the store's
 * filters; nothing changes on the canvas until "Apply filters".
 */
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const tl = useTimelineStore()
const root = ref<HTMLElement | null>(null)

const fmt = (y: number | null) => (y === null ? '' : formatYear(y, t))
const draft = reactive({
  from: fmt(tl.filters.from),
  to: fmt(tl.filters.to),
  people: tl.filters.people,
  events: tl.filters.events,
})
const error = ref<'' | 'from' | 'to'>('')
// Default era for bare numbers follows the period being viewed.
const defaultBC = () => tl.activePeriodData.startYear < 0

function apply() {
  const from = parseYear(draft.from, defaultBC())
  const to = parseYear(draft.to, defaultBC())
  if (Number.isNaN(from)) { error.value = 'from'; return }
  if (Number.isNaN(to)) { error.value = 'to'; return }
  error.value = ''
  const [lo, hi] = from !== null && to !== null && from > to ? [to, from] : [from, to]
  Object.assign(tl.filters, { from: lo, to: hi, people: draft.people, events: draft.events })
  emit('close')
}
function clear() {
  tl.clearFilters()
  Object.assign(draft, { from: '', to: '', people: true, events: true })
  error.value = ''
}

function onDoc(e: MouseEvent) {
  const el = root.value
  if (el && !el.contains(e.target as Node) && !(e.target as HTMLElement).closest('[data-filters-toggle]')) emit('close')
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') { e.stopPropagation(); emit('close') }
}
onMounted(() => {
  document.addEventListener('mousedown', onDoc)
  window.addEventListener('keydown', onKey, true)
  root.value?.querySelector<HTMLElement>('select, input')?.focus()
})
onUnmounted(() => {
  document.removeEventListener('mousedown', onDoc)
  window.removeEventListener('keydown', onKey, true)
})
</script>

<template>
  <div ref="root" class="fp" role="dialog" :aria-label="t('explorer.filter.title')" data-testid="filter-popover">
    <div class="fp-head">
      <h3 class="fp-title">{{ t('explorer.filter.title') }}</h3>
      <button type="button" class="fp-clear" @click="clear">{{ t('explorer.filter.clear') }}</button>
    </div>

    <label class="fp-lbl" for="fp-loc">{{ t('explorer.filter.location') }}</label>
    <select id="fp-loc" class="fp-select" :title="t('explorer.filter.locationsSoon')">
      <option>{{ t('explorer.filter.allLocations') }}</option>
    </select>

    <p class="fp-lbl">{{ t('explorer.filter.yearRange') }}</p>
    <div class="fp-years">
      <input
        v-model="draft.from"
        class="fp-input"
        :class="{ bad: error === 'from' }"
        :placeholder="t('explorer.filter.startYear')"
        :aria-label="t('explorer.filter.startYear')"
        :aria-invalid="error === 'from'"
        :title="t('explorer.filter.yearHint')"
        data-testid="filter-from"
        @keydown.enter="apply"
      />
      <input
        v-model="draft.to"
        class="fp-input"
        :class="{ bad: error === 'to' }"
        :placeholder="t('explorer.filter.endYear')"
        :aria-label="t('explorer.filter.endYear')"
        :aria-invalid="error === 'to'"
        :title="t('explorer.filter.yearHint')"
        data-testid="filter-to"
        @keydown.enter="apply"
      />
    </div>
    <p v-if="error" class="fp-err" role="alert">{{ t('explorer.filter.invalidYear') }}</p>

    <p class="fp-lbl">{{ t('explorer.filter.contentTypes') }}</p>
    <div class="fp-types">
      <button type="button" class="fp-type" :aria-pressed="draft.people" @click="draft.people = !draft.people">
        <span v-if="draft.people" aria-hidden="true">✓</span>{{ t('explorer.people') }}
      </button>
      <button type="button" class="fp-type" :aria-pressed="draft.events" @click="draft.events = !draft.events">
        <span v-if="draft.events" aria-hidden="true">✓</span>{{ t('explorer.events') }}
      </button>
      <button type="button" class="fp-type" aria-pressed="false" disabled :title="t('explorer.filter.locationsSoon')">
        {{ t('explorer.places') }}
      </button>
    </div>

    <div class="fp-foot">
      <button type="button" class="fp-cancel" @click="emit('close')">{{ t('explorer.filter.cancel') }}</button>
      <button type="button" class="fp-apply" data-testid="filter-apply" @click="apply">{{ t('explorer.filter.apply') }}</button>
    </div>
  </div>
</template>

<style scoped>
.fp { position: absolute; z-index: 45; top: calc(100% + 8px); left: 0; width: 330px; padding: 18px 20px 18px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: var(--tl-color-surface-card); box-shadow: 0 12px 32px #2a211c33; }
.fp-head { display: flex; justify-content: space-between; align-items: center; }
.fp-title { margin: 0; font: 700 20px/26px var(--tl-font-display); color: var(--tl-color-text-primary); }
.fp-clear { border: 0; background: none; cursor: pointer; font: 700 10px/14px var(--tl-font-body); color: #755235; text-transform: uppercase; }
.fp-lbl { display: block; margin: 20px 0 8px; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; }
.fp-select, .fp-input { width: 100%; height: 38px; padding: 0 12px; border: 1px solid var(--tl-color-border-default); border-radius: 8px; background: #fffdf8; font: 400 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.fp-years { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.fp-input::placeholder { color: #a39383; }
.fp-input.bad { border-color: #b4532a; }
.fp-err { margin: 6px 0 0; font: 400 10px/14px var(--tl-font-body); color: #b4532a; }
.fp-types { display: flex; gap: 6px; }
.fp-type { flex: 1; height: 30px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; border: 1px solid #ccb291; border-radius: 6px; background: #f2e8d9; font: 500 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.fp-type[aria-pressed='false'] { background: var(--tl-color-surface-card); border-color: var(--tl-color-border-default); }
.fp-type:disabled { opacity: 0.5; cursor: not-allowed; }
.fp-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 26px; }
.fp-cancel { border: 0; background: none; cursor: pointer; font: 500 12px/16px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.fp-apply { height: 42px; padding: 0 34px; border: 0; border-radius: 8px; background: var(--tl-color-surface-accent); color: #fff; font: 600 12px/16px var(--tl-font-body); cursor: pointer; }
.fp-apply:hover { background: var(--tl-color-surface-accent-hover); }
.fp button:focus-visible, .fp select:focus-visible, .fp input:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 1px; }
</style>
