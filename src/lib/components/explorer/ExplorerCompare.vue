<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent } from '../../types'
import { useLocalized } from '../../i18n'
import { formatDateRange, formatYear } from '../../layout'

/**
 * Two lifespans side by side (Figma "Timeline / Compare people").
 * `a` is the selected person, `b` the one compared with; `people` are the
 * period's people with a recorded lifespan, to pick `b` from, or `a` when
 * the view opens with no person selected.
 */
const props = defineProps<{ people: LaidOutEvent[]; a: LaidOutEvent | null; b: LaidOutEvent | null }>()
const emit = defineEmits<{ pick: [slug: string]; remove: [which: 'a' | 'b'] }>()

const { t } = useI18n()
const { l } = useLocalized()
const labels = computed(() => ({ bc: t('timeline.bc'), ad: t('timeline.ad') }))
const range = (p: LaidOutEvent) => formatDateRange(p.start, p.end, labels.value)

const chosen = computed(() => [props.a, props.b].filter((p): p is LaidOutEvent => !!p))
const others = computed(() => props.people.filter((p) => !chosen.value.includes(p)))
const title = computed(() =>
  props.a && props.b
    ? t('explorer.compare.title', { a: l(props.a.title), b: l(props.b.title) })
    : props.a ? l(props.a.title) : t('explorer.compare.label'),
)

// The chart's scale: whole decades around both lives, with a tick at each end and one in the middle.
const domain = computed(() => {
  const lo = Math.floor(Math.min(...chosen.value.map((p) => p.start)) / 10) * 10
  const hi = Math.ceil(Math.max(...chosen.value.map((p) => p.end)) / 10) * 10
  return { lo, hi, ticks: [lo, Math.round((lo + hi) / 20) * 10, hi] }
})
const pct = (year: number) => ((year - domain.value.lo) / (domain.value.hi - domain.value.lo)) * 100

const shared = computed(() => {
  const { a, b } = props
  if (!a || !b) return null
  return {
    overlap: Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start)),
    apart: Math.abs(a.start - b.start),
    lived: `${a.end - a.start} · ${b.end - b.start}`,
  }
})

function pick(e: Event) {
  const select = e.target as HTMLSelectElement
  if (select.value) emit('pick', select.value)
  select.value = '' // back to the "Change people" label
}
</script>

<template>
  <section class="tlx-workspace tlx-compare" data-testid="explorer-compare" :aria-label="t('explorer.compare.label')">
    <p class="tlx-label">{{ t('explorer.compare.label') }}&nbsp;&nbsp;/&nbsp;&nbsp;{{ t('explorer.people') }}</p>
    <h2 class="tlx-serif">{{ title }}</h2>
    <p class="tlx-hint">{{ t(a && b ? 'explorer.compare.subtitle' : a ? 'explorer.compare.needSecond' : people.length ? 'explorer.compare.choose' : 'explorer.compare.needPerson') }}</p>

    <div class="tlx-pills">
      <button
        v-for="(p, i) in chosen"
        :key="p.slug"
        type="button"
        class="tlx-pill"
        aria-pressed="true"
        :aria-label="t('explorer.compare.remove', { name: l(p.title) })"
        :title="t('explorer.compare.remove', { name: l(p.title) })"
        @click="emit('remove', p === a ? 'a' : 'b')"
      >
        {{ l(p.title) }}&nbsp;&nbsp;×
      </button>
      <template v-if="!a">
        <button v-for="p in people" :key="p.slug" type="button" class="tlx-pill" :data-slug="p.slug" @click="emit('pick', p.slug)">
          {{ l(p.title) }} · {{ range(p) }}
        </button>
      </template>
      <select v-if="a && others.length" class="tlx-pill" :aria-label="t('explorer.compare.change')" data-testid="explorer-compare-pick" @change="pick">
        <option value="">{{ t('explorer.compare.change') }}</option>
        <option v-for="p in others" :key="p.slug" :value="p.slug">{{ l(p.title) }} · {{ range(p) }}</option>
      </select>
    </div>

    <div v-if="chosen.length" class="tlx-card tlx-compare-chart">
      <p class="tlx-label">{{ t('explorer.compare.chart') }}</p>
      <div class="tlx-compare-axis" aria-hidden="true">
        <span v-for="year in domain.ticks" :key="year" :style="{ left: pct(year) + '%' }">{{ formatYear(year, labels) }}</span>
      </div>
      <div v-for="p in chosen" :key="p.slug" class="tlx-compare-row" :class="{ 'is-second': p === b }">
        <strong :title="l(p.title)">{{ l(p.title) }}</strong>
        <div><span :style="{ left: pct(p.start) + '%', width: pct(p.end) - pct(p.start) + '%' }">{{ range(p) }}</span></div>
      </div>
      <p class="tlx-hint">{{ t('explorer.compare.note') }}</p>
    </div>

    <div v-if="shared" class="tlx-card">
      <p class="tlx-label">{{ t('explorer.compare.shared') }}</p>
      <div class="tlx-aggregates">
        <div>
          <strong data-testid="explorer-compare-overlap">{{ t('explorer.compare.years', shared.overlap) }}</strong>
          {{ t('explorer.compare.overlap') }}
        </div>
        <div>
          <strong>{{ t('explorer.compare.years', shared.apart) }}</strong>
          {{ t('explorer.compare.apart') }}
        </div>
        <div>
          <strong>{{ shared.lived }}</strong>
          {{ t('explorer.compare.lived') }}
        </div>
      </div>
    </div>
  </section>
</template>
