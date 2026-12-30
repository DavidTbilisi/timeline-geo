<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { useEventsStore } from '../../stores/events'
import { useTimelineNav } from '../../router/useTimelineNav'
import { useEventDates } from '../../composables/useEventDates'
import { htmlToPlainText } from '../../utils/htmlText'
import FaqModal from '../layout/FaqModal.vue'
import iconSearch from '../../assets/explorer/icon-search-inverse.svg'
import iconSaved from '../../assets/explorer/icon-saved-inverse.svg'

/** `periodId` is the period on screen: its matches are listed first. */
const props = defineProps<{ menuOpen: boolean; periodId: number }>()
const emit = defineEmits<{ select: [slug: string, periodId: number]; locale: [code: string]; search: [query: string]; saved: []; menu: [] }>()

const { t, locale } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const nav = useTimelineNav()
const eventsStore = useEventsStore()
const dateLabel = useEventDates()

const query = ref('')
const results = ref<LaidOutEvent[]>([])
const open = ref(false)
const showFaq = ref(false)
let timer = 0

// Same debounce and two-character minimum as AppMenu.
function onInput(e: Event) {
  query.value = (e.target as HTMLInputElement).value
  open.value = true
  clearTimeout(timer)
  timer = window.setTimeout(async () => {
    const q = query.value.trim()
    if (q.length < 2) { results.value = []; return }
    await eventsStore.loadAll()
    if (q === query.value.trim()) results.value = eventsStore.search(q, undefined, props.periodId)
  }, 200)
}
const showResults = computed(() => open.value && query.value.trim().length >= 2)
const resultCount = computed(() => {
  const n = results.value.length
  return n === 0 ? t('nav.searchResults.zero') : n === 1 ? t('nav.searchResults.one') : t('nav.searchResults.many', { count: n })
})

function reset() {
  clearTimeout(timer)
  query.value = ''
  results.value = []
  open.value = false
}
function pick(event: LaidOutEvent) {
  reset()
  emit('select', event.slug, event.period)
}
// Enter opens the results as a page.
function submit() {
  const q = query.value.trim()
  if (q.length < 2) return
  reset()
  emit('search', q)
}
</script>

<template>
  <header class="tlx-header">
    <div class="tlx-brand">
      <button type="button" @click="nav.toHome()">{{ t('explorer.brand') }}</button>
      <span>/&nbsp;&nbsp;{{ l(config.title) }}</span>
    </div>

    <div class="tlx-search">
      <img :src="iconSearch" width="16" height="16" alt="" />
      <input
        type="text"
        :value="query"
        :placeholder="t('explorer.searchPlaceholder')"
        :aria-label="t('explorer.searchPlaceholder')"
        data-testid="explorer-search"
        @input="onInput"
        @focus="open = true"
        @keydown.esc="open = false"
        @keydown.enter="submit"
      />
      <div v-if="showResults" class="tlx-menu">
        <p>{{ resultCount }}</p>
        <button v-for="r in results" :key="r.slug" type="button" @click="pick(r)">
          {{ l(r.title) }}
          <span>{{ htmlToPlainText(dateLabel(r)) }}</span>
        </button>
      </div>
    </div>

    <div class="tlx-header-actions">
      <div class="tlx-saved">
        <button type="button" :aria-label="t('nav.favorites')" :title="t('nav.favorites')" data-testid="explorer-saved-open" @click="emit('saved')">
          <img :src="iconSaved" width="18" height="18" alt="" />
        </button>
      </div>
      <button type="button" class="tlx-faq" @click="showFaq = true">{{ t('nav.faq') }}</button>
      <div class="tlx-locales">
        <template v-for="(code, i) in config.locales.available" :key="code">
          <span v-if="i" aria-hidden="true">/</span>
          <button
            type="button"
            :lang="code"
            :title="config.locales.names[code] ?? code"
            :aria-pressed="code === locale"
            @click="emit('locale', code)"
          >
            {{ config.locales.labels[code] ?? code.toUpperCase() }}
          </button>
        </template>
      </div>
      <!-- phones only: the period navigation is a drawer there -->
      <button type="button" class="tlx-menu-open" aria-controls="tlx-sidebar" :aria-expanded="menuOpen" data-testid="explorer-menu" @click="emit('menu')">
        {{ t('explorer.menu') }}
      </button>
    </div>

    <div v-if="showResults" class="tlx-backdrop" @click="open = false" />
    <FaqModal v-if="showFaq" @close="showFaq = false" />
  </header>
</template>
