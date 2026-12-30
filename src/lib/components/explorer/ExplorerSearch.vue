<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { useEventsStore } from '../../stores/events'
import { useEventDates } from '../../composables/useEventDates'
import { htmlToPlainText } from '../../utils/htmlText'

/**
 * Search results as a page (Figma "Timeline / Search and source details").
 * `picked` is the highlighted result, shown in the details panel beside it;
 * `periodId` is the period on screen, whose matches are listed first.
 */
const props = defineProps<{ query: string; picked: LaidOutEvent | null; periodId: number }>()
const emit = defineEmits<{ search: [query: string]; pick: [event: LaidOutEvent | null]; view: [slug: string, periodId: number] }>()

const { t } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const eventsStore = useEventsStore()
const dateLabel = useEventDates()

// shortcut: the best 100 matches on one page, add paging when a dataset needs more.
const LIMIT = 100
const KINDS = ['all', 'people', 'events'] as const
const kind = ref<(typeof KINDS)[number]>('all')
const draft = ref('')
const results = ref<LaidOutEvent[]>([])

watch(() => props.query, async (q) => {
  draft.value = q
  await eventsStore.loadAll()
  if (q === props.query) results.value = eventsStore.search(q, LIMIT, props.periodId)
}, { immediate: true })

const shown = computed(() =>
  results.value.filter((e) => kind.value === 'all' || (e.kind === 'person') === (kind.value === 'people')),
)
// The panel always shows a result that is still listed.
watch(shown, (list) => { if (!props.picked || !list.includes(props.picked)) emit('pick', list[0] ?? null) })

const count = computed(() => {
  const n = shown.value.length
  if (results.value.length === LIMIT) return t('explorer.search.capped', { count: n })
  return n === 0 ? t('nav.searchResults.zero') : n === 1 ? t('nav.searchResults.one') : t('nav.searchResults.many', { count: n })
})
function submit() {
  const q = draft.value.trim()
  if (q.length >= 2) emit('search', q)
}
</script>

<template>
  <section class="tlx-workspace tlx-found" data-testid="explorer-search-view" :aria-label="t('explorer.search.label')">
    <p class="tlx-label">{{ t('explorer.search.label') }}&nbsp;&nbsp;/&nbsp;&nbsp;{{ t(`explorer.${kind}`) }}</p>
    <h2 class="tlx-serif">{{ t('explorer.search.title', { query }) }}</h2>
    <form class="tlx-field" role="search" @submit.prevent="submit">
      <input v-model="draft" type="text" :aria-label="t('explorer.searchPlaceholder')" data-testid="explorer-search-again" />
      <button type="submit" class="tlx-button" :disabled="draft.trim().length < 2">{{ t('explorer.search.submit') }}</button>
    </form>
    <div class="tlx-pills">
      <button v-for="k in KINDS" :key="k" type="button" class="tlx-pill" :aria-pressed="kind === k" :data-testid="`explorer-search-${k}`" @click="kind = k">
        {{ t(`explorer.${k}`) }}
      </button>
    </div>
    <p class="tlx-hint" role="status" data-testid="explorer-search-count">{{ count }}</p>

    <ul class="tlx-results">
      <li v-for="r in shown" :key="r.slug" :class="{ 'is-picked': r === picked }">
        <button type="button" class="tlx-result" :aria-pressed="r === picked" @click="emit('pick', r)">
          <span class="tlx-label">{{ t(r.kind === 'person' ? 'explorer.person' : 'explorer.event') }}</span>
          <strong>{{ l(r.title) }}</strong>
          {{ htmlToPlainText(dateLabel(r)) }}&nbsp;&nbsp;·&nbsp;&nbsp;{{ l(config.byId[r.period]?.name) }}
        </button>
        <button type="button" class="tlx-result-view" :aria-label="`${t('explorer.search.view')}: ${l(r.title)}`" @click="emit('view', r.slug, r.period)">
          {{ t('explorer.search.view') }}&nbsp;&nbsp;→
        </button>
      </li>
    </ul>
  </section>
</template>
