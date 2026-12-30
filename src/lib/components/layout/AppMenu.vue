<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useTimelineNav } from '../../router/useTimelineNav'
import { useI18n } from 'vue-i18n'
import { useTimelineConfig } from '../../config'
import { persistLocale, useLocalized } from '../../i18n'
import { useEventsStore } from '../../stores/events'
import { useFavoritesStore } from '../../stores/favorites'
import { useTimelineStore } from '../../stores/timeline'
import type { LaidOutEvent } from '../../types'
import FaqModal from './FaqModal.vue'
import { TlButton, TlIcon, TlMenuItem, TlMenuPanel, TlSearchField } from '../ui'
import { log } from '../../utils/log'
import { htmlToPlainText } from '../../utils/htmlText'
import { useEventDates } from '../../composables/useEventDates'

const { t, locale } = useI18n()
const { l } = useLocalized()
const dateLabel = useEventDates()
const config = useTimelineConfig()
const nav = useTimelineNav()
const eventsStore = useEventsStore()
const favStore = useFavoritesStore()
const tlStore = useTimelineStore()

const searchQuery = ref('')
const searchResults = ref<LaidOutEvent[]>([])
const showFavorites = ref(false)
const showFaq = ref(false)
const searchFocused = ref(false)
const highlightedIndex = ref(-1)
const allLoadedOnce = ref(false)
const mobileMenuOpen = ref(false)

let searchTimer = 0
let blurTimer = 0

function onSearchFocus() {
  searchFocused.value = true
}

function onSearchBlur() {
  blurTimer = window.setTimeout(() => {
    searchFocused.value = false
    highlightedIndex.value = -1
  }, 200)
}

async function onSearch(q: string) {
  searchQuery.value = q
  highlightedIndex.value = -1
  clearTimeout(searchTimer)
  if (!q.trim() || q.trim().length < 2) { searchResults.value = []; return }
  log.search('input', { q })
  if (!allLoadedOnce.value) {
    allLoadedOnce.value = true
    await eventsStore.loadAll()
  }
  searchTimer = window.setTimeout(async () => {
    if (!allLoadedOnce.value) {
      allLoadedOnce.value = true
      await eventsStore.loadAll()
    }
    searchResults.value = eventsStore.search(q)
  }, 200)
}

function onSearchKeydown(e: KeyboardEvent) {
  if (!showDropdown.value && e.key !== 'Escape') return

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    const max = searchResults.value.length - 1
    highlightedIndex.value = highlightedIndex.value < max ? highlightedIndex.value + 1 : 0
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    const max = searchResults.value.length - 1
    highlightedIndex.value = highlightedIndex.value > 0 ? highlightedIndex.value - 1 : max
  } else if (e.key === 'Enter') {
    e.preventDefault()
    if (highlightedIndex.value >= 0 && searchResults.value[highlightedIndex.value]) {
      goToEvent(searchResults.value[highlightedIndex.value].slug)
    }
  } else if (e.key === 'Escape') {
    e.preventDefault()
    searchQuery.value = ''
    searchResults.value = []
    searchFocused.value = false
    highlightedIndex.value = -1
    ;(e.target as HTMLInputElement).blur()
  }
}

function goToEvent(slug: string) {
  log.nav('goToEvent', { slug })
  searchQuery.value = ''
  searchResults.value = []
  searchFocused.value = false
  highlightedIndex.value = -1
  mobileMenuOpen.value = false
  tlStore.openEvent(slug)
  nav.toEvent(slug)
}

function goHome() {
  log.nav('goHome')
  nav.toHome()
}

/** The locale the switcher offers next: cycles through `locales.available`. */
const nextLocale = computed(() => {
  const avail = config.locales.available
  const i = avail.indexOf(locale.value)
  return avail[(i + 1) % avail.length] ?? avail[0]
})
const localeLabel = (code: string) => config.locales.labels[code] ?? code.toUpperCase()
const localeName = (code: string) => config.locales.names[code] ?? code

function switchLocale(next: string = nextLocale.value) {
  if (next === locale.value) return
  log.i18n('switchLocale', { from: locale.value, to: next })
  locale.value = next
  persistLocale(config, next)
}

watch(locale, (v) => { document.documentElement.lang = v })
document.documentElement.lang = locale.value

/** Period name and colour for a menu row's meta line and accent stripe. */
function periodOf(id: number) {
  const p = config.byId[id]
  return p ? { name: l(p.name), color: p.color } : { name: '', color: undefined }
}

const favList = computed(() =>
  favStore.slugs.map(s => favStore.eventCache[s]).filter(Boolean)
)

const searchCountLabel = computed(() => {
  const n = searchResults.value.length
  if (n === 0) return t('nav.searchResults.zero')
  if (n === 1) return t('nav.searchResults.one')
  return t('nav.searchResults.many', { count: n })
})

/** Show the dropdown when focused, query >= 2 chars, and either there are results or query is long enough to show "no results" */
const showDropdown = computed(() =>
  searchFocused.value && searchQuery.value.trim().length >= 2
)
</script>

<template>
  <header class="absolute top-0 left-0 right-0 h-[50px] z-50 flex items-center gap-3 px-4 bg-black/80 backdrop-blur-sm border-b border-white/10">
    <!-- Logo / Home -->
    <button
      class="text-white font-bold text-sm whitespace-nowrap hover:opacity-80 transition-opacity mr-2"
      @click="goHome"
    >
      ✦ {{ l(config.title) }}
    </button>

    <!-- Search (desktop only — mobile uses the drawer copy) -->
    <div class="relative flex-1 max-w-xs hidden md:block">
      <TlSearchField
        :model-value="searchQuery"
        :placeholder="t('nav.searchPlaceholder')"
        @update:model-value="onSearch"
        @focus="onSearchFocus"
        @blur="onSearchBlur"
        @keydown="onSearchKeydown"
      />

      <!-- Search dropdown -->
      <TlMenuPanel
        v-if="showDropdown"
        data-testid="search-results"
        class="absolute top-full left-0 right-0 mt-[6px] z-50"
        :heading="searchCountLabel"
      >

        <!--
          Result items. The empty/zero state is already conveyed by the
          `searchCountLabel` header above ("No Results" / "შედეგი არ არის");
          we intentionally don't render a second "no results" paragraph
          here. See issue #54.
        -->
        <TlMenuItem
          v-for="(r, i) in searchResults"
          :key="r.slug"
          :title="l(r.title)"
          :meta="htmlToPlainText(dateLabel(r))"
          :accent="periodOf(r.period).color"
          :active="i === highlightedIndex"
          @mousedown="goToEvent(r.slug)"
          @mouseover="highlightedIndex = i"
        />
      </TlMenuPanel>
    </div>

    <div class="hidden md:flex items-center gap-2 ml-auto">
      <!-- Favorites -->
      <div class="relative">
        <TlButton
          variant="secondary"
          :aria-expanded="showFavorites ? 'true' : 'false'"
          @click="showFavorites = !showFavorites"
        >
          <TlIcon name="saved" :size="16" />
          {{ t('nav.favorites') }}
        </TlButton>
        <TlMenuPanel
          v-if="showFavorites"
          data-testid="favorites-panel"
          class="absolute top-full right-0 mt-[6px] w-[288px] z-50"
        >
          <p
            v-if="!favList.length"
            class="flex items-center gap-[8px] px-[10px] py-[10px] text-[12px] leading-[16px] text-[color:var(--tl-color-text-secondary,#6f5d50)]"
          >
            <TlIcon name="saved" :size="16" class="shrink-0 text-[color:var(--tl-color-text-muted,#786657)]" />
            {{ t('nav.noFavorites') }}
          </p>
          <TlMenuItem
            v-for="ev in favList"
            :key="ev.slug"
            :title="l(ev.title)"
            :meta="periodOf(ev.period).name"
            :accent="periodOf(ev.period).color"
            @click="goToEvent(ev.slug); showFavorites = false"
          />
        </TlMenuPanel>
      </div>

      <!-- The Explorer view of the period on screen, when the app mounts one -->
      <TlButton v-if="nav.hasExplorer" variant="secondary" data-testid="explorer-link" @click="nav.toExplorer(tlStore.activePeriodData.slug)">
        {{ t('nav.explorer') }}
      </TlButton>

      <!-- FAQ -->
      <TlButton variant="secondary" @click="showFaq = true">
        {{ t('nav.faq') }}
      </TlButton>

      <!-- Language switcher: a toggle for two locales, a select for more -->
      <TlButton
        v-if="config.locales.available.length <= 2"
        variant="secondary"
        :title="localeName(nextLocale)"
        data-testid="locale-toggle"
        @click="switchLocale()"
      >
        {{ localeLabel(nextLocale) }}
      </TlButton>
      <select
        v-else
        class="bg-transparent text-white/70 text-xs px-2 py-1 border border-white/20 rounded"
        :value="locale"
        data-testid="locale-toggle"
        @change="switchLocale(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="code in config.locales.available" :key="code" :value="code" class="text-black">
          {{ localeName(code) }}
        </option>
      </select>
    </div>

    <!-- Hamburger (mobile only) -->
    <button
      class="md:hidden ml-auto flex items-center justify-center w-10 h-10 rounded text-white/80 hover:text-white hover:bg-white/10 transition-colors"
      :aria-expanded="mobileMenuOpen ? 'true' : 'false'"
      aria-controls="mobile-menu"
      aria-label="Menu"
      data-testid="mobile-menu-toggle"
      @click="mobileMenuOpen = !mobileMenuOpen"
    >
      <svg v-if="!mobileMenuOpen" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <line x1="4" y1="7"  x2="20" y2="7" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="17" x2="20" y2="17" />
      </svg>
      <svg v-else width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <line x1="6" y1="6"  x2="18" y2="18" />
        <line x1="18" y1="6" x2="6"  y2="18" />
      </svg>
    </button>
  </header>

  <!-- Backdrop for favorites dropdown -->
  <div
    v-if="showFavorites"
    class="fixed inset-0 z-40"
    @click="showFavorites = false"
  />

  <!-- Mobile drawer (visible only when hamburger is open and < md) -->
  <div
    v-if="mobileMenuOpen"
    class="md:hidden fixed inset-0 z-40 bg-black/60"
    @click="mobileMenuOpen = false"
  />
  <div
    v-if="mobileMenuOpen"
    id="mobile-menu"
    class="md:hidden fixed top-[50px] left-0 right-0 z-50 bg-stone-950/95 backdrop-blur-sm border-b border-white/10 p-4 flex flex-col gap-3 max-h-[calc(100vh-50px)] overflow-y-auto"
    data-testid="mobile-menu"
  >
    <!-- Mobile search -->
    <div class="relative">
      <TlSearchField
        :model-value="searchQuery"
        :placeholder="t('nav.searchPlaceholder')"
        @update:model-value="onSearch"
        @focus="onSearchFocus"
        @blur="onSearchBlur"
        @keydown="onSearchKeydown"
      />
      <!-- Mobile search results -->
      <!-- Empty state is conveyed by the panel heading; see issue #54. -->
      <TlMenuPanel
        v-if="showDropdown"
        data-testid="search-results-mobile"
        class="mt-[8px]"
        :heading="searchCountLabel"
      >
        <TlMenuItem
          v-for="(r, i) in searchResults"
          :key="r.slug"
          :title="l(r.title)"
          :meta="htmlToPlainText(dateLabel(r))"
          :accent="periodOf(r.period).color"
          :active="i === highlightedIndex"
          @mousedown="goToEvent(r.slug)"
          @mouseover="highlightedIndex = i"
        />
      </TlMenuPanel>
    </div>

    <!-- Mobile favorites (inline expansion) -->
    <TlButton
      variant="secondary"
      class="w-full !justify-between"
      :aria-expanded="showFavorites ? 'true' : 'false'"
      @click="showFavorites = !showFavorites"
    >
      <span class="inline-flex items-center gap-[8px]"><TlIcon name="saved" :size="16" />{{ t('nav.favorites') }}</span>
      <span aria-hidden="true">{{ showFavorites ? '▲' : '▼' }}</span>
    </TlButton>
    <TlMenuPanel v-if="showFavorites" data-testid="favorites-panel-mobile">
      <p
        v-if="!favList.length"
        class="flex items-center gap-[8px] px-[10px] py-[10px] text-[12px] leading-[16px] text-[color:var(--tl-color-text-secondary,#6f5d50)]"
      >
        <TlIcon name="saved" :size="16" class="shrink-0 text-[color:var(--tl-color-text-muted,#786657)]" />
        {{ t('nav.noFavorites') }}
      </p>
      <TlMenuItem
        v-for="ev in favList"
        :key="ev.slug"
        :title="l(ev.title)"
        :meta="periodOf(ev.period).name"
        :accent="periodOf(ev.period).color"
        @click="goToEvent(ev.slug)"
      />
    </TlMenuPanel>

    <TlButton v-if="nav.hasExplorer" variant="secondary" class="w-full !justify-start" @click="nav.toExplorer(tlStore.activePeriodData.slug)">
      {{ t('nav.explorer') }}
    </TlButton>

    <!-- Mobile FAQ -->
    <TlButton
      variant="secondary"
      class="w-full !justify-start"
      @click="showFaq = true; mobileMenuOpen = false"
    >
      {{ t('nav.faq') }}
    </TlButton>

    <!-- Mobile language switcher -->
    <TlButton
      v-if="config.locales.available.length <= 2"
      variant="secondary"
      class="w-full !justify-start"
      :title="localeName(nextLocale)"
      @click="switchLocale()"
    >
      {{ localeName(nextLocale) }}
    </TlButton>
    <select
      v-else
      class="bg-transparent text-white/70 text-sm px-3 py-2 border border-white/20 rounded"
      :value="locale"
      @change="switchLocale(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="code in config.locales.available" :key="code" :value="code" class="text-black">
        {{ localeName(code) }}
      </option>
    </select>
  </div>

  <!-- Modals -->
  <FaqModal v-if="showFaq" @close="showFaq = false" />
</template>
