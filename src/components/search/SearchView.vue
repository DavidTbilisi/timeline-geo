<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import type { TimelineEvent } from '@/types/event'
import { useEventsStore } from '@/stores/events'
import { useTimelineStore } from '@/stores/timeline'
import { usePeriodCopy } from '@/composables/usePeriodCopy'
import { htmlToPlainText } from '@/utils/htmlText'

/** Figma 36:507 "Search and source details" — main column. */
const props = defineProps<{ q: string }>()
const { t, locale } = useI18n()
const router = useRouter()
const eventsStore = useEventsStore()
const tl = useTimelineStore()
const { name: periodName } = usePeriodCopy()

const draft = ref(props.q)
const type = ref<'all' | 'person' | 'event'>('all')
const results = ref<TimelineEvent[]>([])
const focused = ref<string | null>(null)

watch(() => props.q, async (q) => {
  draft.value = q
  focused.value = null
  if (q.trim().length < 2) { results.value = []; return }
  await eventsStore.loadAll()
  results.value = eventsStore.search(q)
  focused.value = results.value[0]?.slug ?? null
}, { immediate: true })
watch(focused, (slug) => { tl.searchFocus = slug })

const shown = computed(() =>
  type.value === 'all' ? results.value
    : results.value.filter(r => (type.value === 'person') === (r.kind === 'person')))
const counts = computed(() => ({
  all: results.value.length,
  person: results.value.filter(r => r.kind === 'person').length,
  event: results.value.filter(r => r.kind !== 'person').length,
}))

const nm = (e: TimelineEvent) => (locale.value === 'ka' && e.titleKa ? e.titleKa : e.titleEn)
const dates = (e: TimelineEvent) => {
  let s = htmlToPlainText(locale.value === 'ka' && e.datesKa ? e.datesKa : e.datesEn).replace(/\s*\([^)]*\)\s*$/, '')
  if (locale.value === 'ka' && !e.datesKa) s = s.replace(/\bBC\b/g, t('timeline.bc')).replace(/\bAD\b/g, t('timeline.ad'))
  return s
}

function submit() {
  router.replace({ path: '/search', query: { q: draft.value.trim() } })
}
function view(e: TimelineEvent) {
  tl.selectEvent(e.slug)
  router.push(`/event/${e.slug}`)
}
</script>

<template>
  <section class="sv" data-testid="search-view">
    <p class="sv-eb">{{ t('explorer.search.label') }}</p>
    <h2 class="sv-title">{{ q ? t('explorer.search.resultsFor', { q }) : t('explorer.search.submit') }}</h2>

    <form class="sv-form" role="search" @submit.prevent="submit">
      <input v-model="draft" class="sv-input" :placeholder="t('explorer.search.placeholder')" :aria-label="t('nav.search')" data-testid="search-input" />
      <button type="submit" class="sv-btn">{{ t('explorer.search.submit') }}</button>
    </form>

    <div class="sv-types" role="group">
      <button type="button" :class="{ on: type === 'all' }" :aria-pressed="type === 'all'" @click="type = 'all'">{{ t('explorer.search.all') }} <small>{{ counts.all }}</small></button>
      <button type="button" :class="{ on: type === 'person' }" :aria-pressed="type === 'person'" @click="type = 'person'">{{ t('explorer.people') }} <small>{{ counts.person }}</small></button>
      <button type="button" :class="{ on: type === 'event' }" :aria-pressed="type === 'event'" @click="type = 'event'">{{ t('explorer.events') }} <small>{{ counts.event }}</small></button>
      <button type="button" disabled :title="t('explorer.filter.locationsSoon')">{{ t('explorer.places') }}</button>
      <button type="button" disabled>{{ t('explorer.search.passages') }}</button>
    </div>

    <p v-if="q.trim().length < 2" class="sv-empty">{{ t('explorer.search.prompt') }}</p>
    <p v-else-if="!shown.length" class="sv-empty">{{ t('explorer.search.none') }}</p>

    <ul class="sv-list">
      <li v-for="r in shown.slice(0, 60)" :key="r.slug">
        <div
          class="sv-card"
          :class="{ focus: focused === r.slug }"
          tabindex="0"
          :data-slug="r.slug"
          @click="focused = r.slug"
          @focus="focused = r.slug"
          @keydown.enter="view(r)"
        >
          <p class="sv-kind">{{ t(`explorer.kind.${r.kind}`) }}</p>
          <p class="sv-name">{{ nm(r) }}</p>
          <p class="sv-meta">{{ dates(r) }} &nbsp;·&nbsp; {{ periodName(r.period) }}</p>
          <button type="button" class="sv-view" @click.stop="view(r)">{{ t('explorer.search.view') }} →</button>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.sv { flex: 1; min-height: 0; overflow-y: auto; padding: 23px 20px 28px; border: 1px solid var(--tl-color-border-default); border-radius: 12px; background: #f6eee2; box-shadow: 0 3px 12px #45301f14; }
.sv-eb { margin: 0; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.sv-title { margin: 22px 0 0; font: 700 24px/32px var(--tl-font-display); color: var(--tl-color-text-primary); }
.sv-form { display: flex; gap: 12px; margin-top: 18px; }
.sv-input { flex: 1; max-width: 566px; height: 38px; padding: 0 10px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 400 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sv-btn { width: 145px; height: 38px; border: 0; border-radius: 6px; background: var(--tl-color-surface-accent); color: #fff; font: 600 11px/14px var(--tl-font-body); cursor: pointer; }
.sv-btn:hover { background: var(--tl-color-surface-accent-hover); }
.sv-types { display: flex; gap: 6px; margin-top: 14px; }
.sv-types button { height: 28px; padding: 0 16px; border: 1px solid var(--tl-color-border-default); border-radius: 6px; background: var(--tl-color-surface-card); font: 500 11px/14px var(--tl-font-body); color: var(--tl-color-text-primary); cursor: pointer; }
.sv-types button small { color: var(--tl-color-text-secondary); font-size: 10px; margin-left: 2px; }
.sv-types button.on { border-color: var(--tl-color-border-accent); background: var(--tl-color-surface-selected); color: var(--tl-color-text-accent); }
.sv-types button:disabled { opacity: 0.5; cursor: not-allowed; }
.sv-empty { margin: 24px 0 0; font: 400 12px/18px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sv-list { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.sv-card { position: relative; padding: 11px 12px 12px; border: 1px solid var(--tl-color-border-default); border-radius: 8px; background: var(--tl-color-surface-card); box-shadow: 0 2px 8px #45301f10; cursor: pointer; }
.sv-card.focus { border-color: var(--tl-color-border-accent); }
.sv-card:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
.sv-kind { margin: 0; font: 700 9px/12px var(--tl-font-body); color: var(--tl-color-text-accent); text-transform: uppercase; }
.sv-name { margin: 6px 0 0; font: 700 14px/18px var(--tl-font-body); color: var(--tl-color-text-primary); }
.sv-meta { margin: 6px 0 0; font: 400 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.sv-view { position: absolute; right: 26px; top: 50%; transform: translateY(-50%); border: 0; background: none; cursor: pointer; font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
button:focus-visible, input:focus-visible { outline: 2px solid var(--tl-color-border-accent); outline-offset: 2px; }
</style>
