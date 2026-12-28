<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { LaidOutEvent } from '../../types'
import { useTimelineConfig } from '../../config'
import { useLocalized } from '../../i18n'
import { useEventsStore } from '../../stores/events'
import { useFavoritesStore } from '../../stores/favorites'
import { useTimelineNav } from '../../router/useTimelineNav'
import { useEventDates } from '../../composables/useEventDates'
import { htmlToPlainText } from '../../utils/htmlText'
import FaqModal from '../layout/FaqModal.vue'
import iconSearch from '../../assets/explorer/icon-search-inverse.svg'
import iconSaved from '../../assets/explorer/icon-saved-inverse.svg'

const emit = defineEmits<{ select: [slug: string, periodId: number]; locale: [code: string] }>()

const { t, locale } = useI18n()
const { l } = useLocalized()
const config = useTimelineConfig()
const nav = useTimelineNav()
const eventsStore = useEventsStore()
const favStore = useFavoritesStore()
const dateLabel = useEventDates()

const query = ref('')
const results = ref<LaidOutEvent[]>([])
const open = ref<'search' | 'saved' | null>(null)
const showFaq = ref(false)
let timer = 0

// Same debounce and two-character minimum as AppMenu.
function onInput(e: Event) {
  query.value = (e.target as HTMLInputElement).value
  open.value = 'search'
  clearTimeout(timer)
  timer = window.setTimeout(async () => {
    const q = query.value.trim()
    if (q.length < 2) { results.value = []; return }
    await eventsStore.loadAll()
    if (q === query.value.trim()) results.value = eventsStore.search(q)
  }, 200)
}
const showResults = computed(() => open.value === 'search' && query.value.trim().length >= 2)
const resultCount = computed(() => {
  const n = results.value.length
  return n === 0 ? t('nav.searchResults.zero') : n === 1 ? t('nav.searchResults.one') : t('nav.searchResults.many', { count: n })
})

// Saved slugs survive reloads but their titles do not, so resolve them from the loaded events.
const saved = computed(() =>
  favStore.slugs.map((slug) => eventsStore.allEvents.find((e) => e.slug === slug)).filter((e): e is LaidOutEvent => !!e),
)
function toggleSaved() {
  open.value = open.value === 'saved' ? null : 'saved'
  if (open.value) void eventsStore.loadAll()
}

function pick(event: LaidOutEvent) {
  query.value = ''
  results.value = []
  open.value = null
  emit('select', event.slug, event.period)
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
        @focus="open = 'search'"
        @keydown.esc="open = null"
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
        <button type="button" :aria-label="t('nav.favorites')" :aria-expanded="open === 'saved'" @click="toggleSaved">
          <img :src="iconSaved" width="18" height="18" alt="" />
        </button>
        <div v-if="open === 'saved'" class="tlx-menu">
          <p v-if="!saved.length">{{ favStore.slugs.length ? t('detail.loading') : t('nav.noFavorites') }}</p>
          <button v-for="e in saved" :key="e.slug" type="button" @click="pick(e)">{{ l(e.title) }}</button>
        </div>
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
    </div>

    <div v-if="showResults || open === 'saved'" class="tlx-backdrop" @click="open = null" />
    <FaqModal v-if="showFaq" @close="showFaq = false" />
  </header>
</template>
