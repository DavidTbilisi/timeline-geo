<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { TimelineEvent } from '@/types/event'
import { useEventsStore } from '@/stores/events'
import { useRelations } from '@/composables/useRelations'
import { formatYear, formatYearRange } from '@/utils/yearFormat'

/** Figma 31:433 "Compare people" — main column. */
const props = defineProps<{ a: string; b?: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const eventsStore = useEventsStore()
const rel = useRelations()

const people = ref<TimelineEvent[]>([])
const A = ref<TimelineEvent | null>(null)
const B = ref<TimelineEvent | null>(null)

async function load() {
  await eventsStore.loadAll()
  people.value = eventsStore.allEvents.filter(e => e.kind === 'person').sort((x, y) => x.start - y.start)
  A.value = people.value.find(p => p.slug === props.a) ?? null
  B.value = props.b ? people.value.find(p => p.slug === props.b) ?? null : null
}
watch(() => [props.a, props.b], load, { immediate: true })

const nm = (e: TimelineEvent | null) => (e ? (locale.value === 'ka' && e.titleKa ? e.titleKa : e.titleEn) : '')
const span = (e: TimelineEvent) => [Math.min(e.start, e.end), Math.max(e.start, e.end)] as const

const domain = computed(() => {
  const list = [A.value, B.value].filter((x): x is TimelineEvent => !!x)
  if (!list.length) return null
  const lo = Math.min(...list.map(e => span(e)[0]))
  const hi = Math.max(...list.map(e => span(e)[1]))
  const pad = Math.max(4, (hi - lo) * 0.06)
  return [lo - pad, hi + pad] as const
})
const ticks = computed(() => {
  const d = domain.value
  if (!d) return []
  return [d[0], (d[0] + d[1]) / 2, d[1]].map(y => ({ y, label: formatYear(Math.round(y / 10) * 10, t) }))
})
function pct(y: number) {
  const d = domain.value!
  return ((y - d[0]) / (d[1] - d[0])) * 100
}
function bar(e: TimelineEvent) {
  const [s, en] = span(e)
  return { left: pct(s) + '%', width: pct(en) - pct(s) + '%' }
}
const relation = computed(() => (A.value && B.value ? rel.relationBetween(A.value.slug, B.value.slug) : null))
const overlap = computed(() => {
  if (!A.value || !B.value) return 0
  const [a0, a1] = span(A.value)
  const [b0, b1] = span(B.value)
  return Math.max(0, Math.round(Math.min(a1, b1) - Math.max(a0, b0)))
})
const relationSource = computed(() => relation.value?.source ?? (A.value ? rel.source(A.value.slug) : undefined))

function setPeople(a: string, b?: string) {
  router.replace(b ? `/compare/${a}/${b}` : `/compare/${a}`)
}
function remove(which: 'a' | 'b') {
  if (which === 'b' || !B.value) return setPeople(props.a)
  setPeople(B.value.slug)
}
function onPick(e: Event) {
  const sel = e.target as HTMLSelectElement
  const slug = sel.value
  sel.value = ''
  if (!slug || slug === props.a) return
  setPeople(props.a, slug)
}
</script>

<template>
  <section class="cv" data-testid="compare-view">
    <p class="cv-eb">{{ t('explorer.compare.label') }}</p>
    <h2 class="cv-title">
      {{ B ? t('explorer.compare.and', { a: nm(A), b: nm(B) }) : nm(A) }}
    </h2>
    <p class="cv-sub">{{ t('explorer.compare.sub') }}</p>

    <div class="cv-chips">
      <span v-if="A" class="cv-chip">
        {{ nm(A) }}
        <button type="button" :aria-label="t('explorer.compare.remove', { name: nm(A) })" @click="remove('a')">×</button>
      </span>
      <span v-if="B" class="cv-chip">
        {{ nm(B) }}
        <button type="button" :aria-label="t('explorer.compare.remove', { name: nm(B) })" @click="remove('b')">×</button>
      </span>
      <label class="cv-change">
        <span class="sr-only">{{ t('explorer.compare.choose') }}</span>
        <select data-testid="compare-pick" @change="onPick">
          <option value="" selected disabled>{{ t('explorer.compare.change') }}</option>
          <option v-for="p in people" :key="p.slug" :value="p.slug">{{ nm(p) }} ({{ formatYearRange(p.start, p.end, t) }})</option>
        </select>
      </label>
    </div>

    <div v-if="domain && A" class="cv-card">
      <p class="cv-eb dark">{{ t('explorer.compare.overlap') }}</p>
      <div class="chart">
        <div class="axis">
          <span v-for="(tk, i) in ticks" :key="i" :style="{ left: pct(tk.y) + '%' }">{{ tk.label }}</span>
        </div>
        <div class="lane">
          <span class="lane-name">{{ nm(A) }}</span>
          <div class="lane-track"><div class="bar a" :style="bar(A)">{{ formatYearRange(A.start, A.end, t) }}</div></div>
        </div>
        <div v-if="B" class="lane">
          <span class="lane-name">{{ nm(B) }}</span>
          <div class="lane-track"><div class="bar b" :style="bar(B)">{{ formatYearRange(B.start, B.end, t) }}</div></div>
        </div>
      </div>
      <p class="cv-note">{{ t('explorer.compare.overlapNote') }}</p>
    </div>

    <div v-if="A && B" class="cv-card">
      <p class="cv-eb dark">{{ t('explorer.compare.sharedContext') }}</p>
      <div class="ctx-grid">
        <div>
          <p class="ctx-v">{{ relation ? t(`explorer.relation.${relation.relation}`) : t('explorer.compare.noRelationship') }}</p>
          <p class="ctx-c">{{ t('explorer.compare.relationship') }}</p>
        </div>
        <div>
          <p class="ctx-v accent">{{ overlap ? t('explorer.compare.overlapYears', { n: overlap }) : t('explorer.compare.noOverlap') }}</p>
          <p class="ctx-c">{{ t('explorer.compare.overlapCaption') }}</p>
        </div>
        <div>
          <p class="ctx-v sm">{{ relationSource ?? '—' }}</p>
          <p class="ctx-c">{{ t('explorer.compare.relationSource') }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cv { flex: 1; min-height: 0; overflow-y: auto; padding: 23px 20px 28px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: #f6eee2; box-shadow: 0 3px 12px #45301f14; }
.cv-eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: #755235; text-transform: uppercase; }
.cv-eb.dark { color: var(--tl-color-text-secondary); }
.cv-title { margin: 22px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.cv-sub { margin: 4px 0 0; font: 400 12px/16px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.cv-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px; }
.cv-chip { height: 28px; padding: 0 10px 0 12px; display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--tl-color-border-accent); border-radius: 6px; background: var(--tl-color-surface-selected); font: 500 11px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.cv-chip button { border: 0; background: none; padding: 0 2px; cursor: pointer; color: inherit; font-size: 13px; line-height: 1; }
.cv-change select { height: 28px; padding: 0 10px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; max-width: 220px; }
.cv-card { margin-top: 16px; padding: 18px 16px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: var(--tl-color-surface-card); box-shadow: 0 3px 12px #45301f14; }
.chart { margin-top: 20px; }
.axis { position: relative; height: 16px; margin-left: 70px; }
.axis span { position: absolute; transform: translateX(-50%); font: 400 9px/12px var(--tl-font-body); color: var(--tl-color-text-secondary); white-space: nowrap; }
.lane { display: flex; align-items: center; margin-top: 18px; }
.lane-name { width: 70px; flex: none; font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lane-track { position: relative; flex: 1; height: 17px; }
.bar { position: absolute; top: 0; bottom: 0; min-width: 60px; display: grid; place-items: center; border-radius: 3px; border: 1px dashed; font: 700 9px/1 var(--tl-font-body); white-space: nowrap; }
.bar.a { background: var(--tl-color-surface-selected); border-color: #3c8a83; color: var(--tl-color-text-accent); }
.bar.b { background: #eadbc5; border-color: #a58866; color: var(--tl-color-text-primary); }
.cv-note { margin: 34px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.ctx-grid { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 16px; }
.ctx-grid > div { padding: 4px 16px 12px 0; }
.ctx-grid > div + div { padding-left: 20px; border-left: 1px solid var(--tl-color-border-default); }
.ctx-v { margin: 0; font: 700 18px/24px var(--tl-font-body); color: var(--tl-color-text-primary); }
.ctx-v.accent { color: var(--tl-color-text-accent); }
.ctx-v.sm { font-size: 14px; }
.ctx-c { margin: 8px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
button:focus-visible, select:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
