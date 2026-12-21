<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { persistLocale } from '@/i18n'
import { useEventsStore } from '@/stores/events'
import { useFavoritesStore } from '@/stores/favorites'
import { useTimelineStore } from '@/stores/timeline'
import { htmlToPlainText } from '@/utils/htmlText'
import type { TimelineEvent } from '@/types/event'
import FaqModal from './FaqModal.vue'
import SignInModal from './SignInModal.vue'
import { log } from '@/utils/log'
import searchIcon from '@/assets/icons/search-inverse.svg'
import savedIcon from '@/assets/icons/saved-inverse.svg'

withDefaults(defineProps<{ breadcrumb?: string; hideSearch?: boolean }>(), { breadcrumb: '', hideSearch: false })

const { t, locale } = useI18n()
const router = useRouter()
const eventsStore = useEventsStore()
const favStore = useFavoritesStore()
const tlStore = useTimelineStore()

const searchQuery = ref('')
const searchResults = ref<TimelineEvent[]>([])
const showFavorites = ref(false)
const showFaq = ref(false)
const showSignIn = ref(false)
const searchFocused = ref(false)
const highlightedIndex = ref(-1)
const allLoadedOnce = ref(false)
const mobileMenuOpen = ref(false)

let searchTimer = 0
let blurTimer = 0
let searchSeq = 0

onUnmounted(() => {
  clearTimeout(searchTimer)
  clearTimeout(blurTimer)
})

function onSearchFocus() {
  searchFocused.value = true
}

function onSearchBlur() {
  clearTimeout(blurTimer)
  blurTimer = window.setTimeout(() => {
    searchFocused.value = false
    highlightedIndex.value = -1
  }, 200)
}

function onSearch(q: string) {
  searchQuery.value = q
  highlightedIndex.value = -1
  clearTimeout(searchTimer)
  const seq = ++searchSeq
  const trimmed = q.trim()
  if (trimmed.length < 2) { searchResults.value = []; return }
  log.search('input', { q })
  searchTimer = window.setTimeout(async () => {
    if (!allLoadedOnce.value) {
      await eventsStore.loadAll()
      allLoadedOnce.value = true
    }
    if (seq !== searchSeq) return
    searchResults.value = eventsStore.search(q)
  }, 200)
}

function onSearchKeydown(e: KeyboardEvent) {
  if (!showDropdown.value && e.key !== 'Escape' && e.key !== 'Enter') return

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
    } else if (searchQuery.value.trim().length >= 2) {
      // Figma 36:507 — Enter opens the full results view.
      const q = searchQuery.value.trim()
      searchQuery.value = ''
      searchResults.value = []
      ;(e.target as HTMLInputElement).blur()
      router.push({ path: '/search', query: { q } })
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
  tlStore.selectEvent(slug)
  router.push(`/event/${slug}`)
}

function goHome() {
  log.nav('goHome')
  router.push('/')
}

function toggleLocale() {
  const next = locale.value === 'ka' ? 'en' : 'ka'
  log.i18n('toggleLocale', { from: locale.value, to: next })
  locale.value = next
  persistLocale(next)
}

function plainResultDates(r: TimelineEvent): string {
  return htmlToPlainText(locale.value === 'ka' && r.datesKa ? r.datesKa : r.datesEn)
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
  <header class="app-header" data-testid="app-header">
    <!-- Brand (Figma 62:775 "Header") -->
    <button type="button" class="hdr-brand" @click="goHome">{{ t('nav.title') }}</button>
    <span v-if="breadcrumb" class="hdr-crumb">/&nbsp; {{ breadcrumb }}</span>

    <!-- Search -->
    <div v-if="!hideSearch" class="hdr-search hidden md:block">
      <img :src="searchIcon" class="search-icon" width="16" height="16" alt="" />
      <input
        :value="searchQuery"
        :placeholder="t('nav.searchPlaceholder')"
        :aria-label="t('nav.search')"
        class="search-input"
        @input="onSearch(($event.target as HTMLInputElement).value)"
        @focus="onSearchFocus"
        @blur="onSearchBlur"
        @keydown="onSearchKeydown"
      />
      <div v-if="showDropdown" class="menu-pop search-pop" role="listbox">
        <p class="pop-count">{{ searchCountLabel }}</p>
        <!-- Empty state is conveyed by `searchCountLabel`; see issue #54. -->
        <button
          v-for="(r, i) in searchResults"
          :key="r.slug"
          class="pop-item"
          :class="{ hl: i === highlightedIndex }"
          role="option"
          :aria-selected="i === highlightedIndex"
          @mousedown="goToEvent(r.slug)"
          @mouseover="highlightedIndex = i"
        >
          <span class="pop-title">{{ locale === 'ka' && r.titleKa ? r.titleKa : r.titleEn }}</span>
          <span class="pop-sub">{{ plainResultDates(r) }}</span>
        </button>
      </div>
    </div>

    <div class="hdr-right hidden md:flex">
      <slot name="right">
        <!-- Saved (favorites) -->
        <div class="relative">
          <button
            type="button"
            class="icon-btn"
            :aria-label="t('nav.favorites')"
            :title="t('nav.favorites')"
            :aria-expanded="showFavorites"
            @click="showFavorites = !showFavorites"
          >
            <img :src="savedIcon" width="18" height="18" alt="" />
          </button>
          <div v-if="showFavorites" class="menu-pop fav-pop">
            <p v-if="!favList.length" class="pop-empty">{{ t('nav.noFavorites') }}</p>
            <button
              v-for="ev in favList"
              :key="ev.slug"
              class="pop-item"
              @click="goToEvent(ev.slug); showFavorites = false"
            >
              <span class="pop-title">{{ locale === 'ka' && ev.titleKa ? ev.titleKa : ev.titleEn }}</span>
            </button>
            <button type="button" class="pop-all" data-testid="saved-all" @click="showFavorites = false; router.push('/saved')">
              {{ t('explorer.collections.viewAll') }} &nbsp;→
            </button>
          </div>
        </div>

        <button type="button" class="text-btn" @click="showFaq = true">{{ t('nav.faq') }}</button>

        <!-- Language: EN / KA with the active one emphasised -->
        <button
          type="button"
          class="hdr-lang"
          :title="locale === 'ka' ? t('nav.toggleLocale.toEn') : t('nav.toggleLocale.toKa')"
          @click="toggleLocale"
        >
          <span :class="{ on: locale === 'en' }">EN</span>&nbsp; / &nbsp;<span :class="{ on: locale === 'ka' }">KA</span>
        </button>
      </slot>
    </div>

    <!-- Hamburger (mobile only) -->
    <button
      class="md:hidden ml-auto flex items-center justify-center w-10 h-10 rounded text-white/80 hover:text-white hover:bg-white/10 transition-colors"
      :aria-expanded="mobileMenuOpen ? 'true' : 'false'"
      aria-controls="mobile-menu"
      :aria-label="t('nav.menu')"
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
    class="md:hidden fixed top-[72px] left-0 right-0 z-50 bg-[#2a211c] border-b border-white/10 p-4 flex flex-col gap-3 max-h-[calc(100vh-72px)] overflow-y-auto"
    data-testid="mobile-menu"
  >
    <!-- Mobile search -->
    <div class="relative">
      <input
        :value="searchQuery"
        :placeholder="t('nav.searchPlaceholder')"
        class="w-full bg-white/10 border border-white/20 rounded px-3 py-2 text-white text-sm placeholder-white/40 focus:outline-none focus:border-white/50"
        @input="onSearch(($event.target as HTMLInputElement).value)"
        @focus="onSearchFocus"
        @blur="onSearchBlur"
        @keydown="onSearchKeydown"
      />
      <!-- Mobile search results -->
      <div
        v-if="showDropdown"
        class="mt-2 bg-stone-900 border border-white/10 rounded shadow-xl overflow-hidden max-h-72 overflow-y-auto"
      >
        <p class="text-xs text-white/40 px-3 py-1.5 border-b border-white/10">{{ searchCountLabel }}</p>
        <!-- Empty state is conveyed by `searchCountLabel` above; see issue #54. -->
        <button
          v-for="(r, i) in searchResults"
          :key="r.slug"
          class="w-full text-left px-3 py-2 text-sm text-white transition-colors block"
          :class="i === highlightedIndex ? 'bg-white/20' : 'hover:bg-white/10'"
          @mousedown="goToEvent(r.slug)"
          @mouseover="highlightedIndex = i"
        >
          <span class="block font-medium leading-tight">{{ locale === 'ka' && r.titleKa ? r.titleKa : r.titleEn }}</span>
          <span class="block text-xs text-white/50 mt-0.5">{{ plainResultDates(r) }}</span>
        </button>
      </div>
    </div>

    <!-- Mobile favorites (inline expansion) -->
    <button
      class="text-left text-white/80 hover:text-white text-sm px-3 py-2 rounded bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-between"
      @click="showFavorites = !showFavorites"
    >
      <span>★ {{ t('nav.favorites') }}</span>
      <span class="text-white/40 text-xs">{{ showFavorites ? '▲' : '▼' }}</span>
    </button>
    <div v-if="showFavorites" class="bg-stone-900 border border-white/10 rounded p-2 max-h-48 overflow-y-auto">
      <p v-if="!favList.length" class="text-white/40 text-xs italic px-2 py-1">{{ t('nav.noFavorites') }}</p>
      <button
        v-for="ev in favList"
        :key="ev.slug"
        class="w-full text-left px-2 py-1.5 text-sm text-white hover:bg-white/10 rounded transition-colors block"
        @click="goToEvent(ev.slug)"
      >
        {{ locale === 'ka' && ev.titleKa ? ev.titleKa : ev.titleEn }}
      </button>
    </div>

    <!-- Mobile FAQ -->
    <button
      class="text-left text-white/80 hover:text-white text-sm px-3 py-2 rounded bg-white/5 hover:bg-white/10 transition-colors"
      @click="showFaq = true; mobileMenuOpen = false"
    >
      {{ t('nav.faq') }}
    </button>

    <!-- Mobile Sign In -->
    <button
      class="text-left text-white/80 hover:text-white text-sm px-3 py-2 rounded bg-white/5 hover:bg-white/10 transition-colors"
      @click="showSignIn = true; mobileMenuOpen = false"
    >
      {{ t('nav.signIn') }}
    </button>

    <!-- Mobile language toggle -->
    <button
      class="text-left text-white/60 hover:text-white text-sm px-3 py-2 rounded border border-white/20 hover:bg-white/10 transition-colors"
      :title="locale === 'ka' ? t('nav.toggleLocale.toEn') : t('nav.toggleLocale.toKa')"
      @click="toggleLocale"
    >
      {{ locale === 'ka' ? t('nav.toggleLocale.toEn') : t('nav.toggleLocale.toKa') }}
    </button>
  </div>

  <!-- Modals -->
  <FaqModal v-if="showFaq" @close="showFaq = false" />
  <SignInModal v-if="showSignIn" @close="showSignIn = false" />
</template>

<style scoped>
/* Figma 62:775 "Header" — dark chrome bar */
.app-header {
  position: relative; z-index: 50; flex: none;
  height: 72px; padding: 0 28px;
  display: flex; align-items: center; gap: 0;
  background: var(--tl-color-surface-chrome);
}
.hdr-brand {
  border: 0; background: none; padding: 0; cursor: pointer;
  font: 700 16px/20px var(--tl-font-body); color: #fff; text-transform: uppercase; white-space: nowrap;
}
.hdr-crumb { margin-left: 18px; font: 500 10px/14px var(--tl-font-body); color: #b5a8c3; text-transform: uppercase; white-space: nowrap; }
.hdr-search { position: relative; width: 408px; margin-left: 48px; }
.search-icon { position: absolute; left: 16px; top: 11px; pointer-events: none; }
.search-input {
  width: 100%; height: 38px; padding: 0 14px 0 38px;
  border: 1px solid #76604f; border-radius: 8px; background: #41352d;
  font: 400 12px/16px var(--tl-font-body); color: #f2e9da;
}
.search-input::placeholder { color: #c5b39b; }
.search-input:focus { outline: none; border-color: #bce1d6; }
.hdr-right { margin-left: auto; align-items: center; gap: 22px; }
.icon-btn { width: 36px; height: 36px; display: grid; place-items: center; border: 0; border-radius: 8px; background: none; cursor: pointer; }
.icon-btn:hover { background: #41352d; }
.text-btn { border: 0; background: none; cursor: pointer; font: 600 11px/14px var(--tl-font-body); color: #e6d9c7; }
.text-btn:hover { color: #fff; }
.hdr-lang {
  height: 36px; width: 104px; border: 1px solid #76604f; border-radius: 8px; background: #4b392f;
  font: 600 11px/14px var(--tl-font-body); color: #b5a38d; cursor: pointer;
}
.hdr-lang .on { color: #f2e9da; }
.app-header :focus-visible { outline: 2px solid #bce1d6; outline-offset: 2px; }

.menu-pop {
  position: absolute; top: calc(100% + 6px); z-index: 60;
  background: var(--tl-color-surface-card); border: 1px solid var(--tl-color-border-default);
  border-radius: 12px; box-shadow: 0 8px 24px #2a211c33; overflow: hidden;
}
.search-pop { left: 0; right: 0; max-height: 320px; overflow-y: auto; }
.fav-pop { right: 0; width: 260px; max-height: 300px; overflow-y: auto; padding: 6px 0; }
.pop-count { margin: 0; padding: 8px 14px; font: 700 10px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); text-transform: uppercase; border-bottom: 1px solid var(--tl-color-border-default); }
.pop-all { display: block; width: 100%; margin-top: 4px; padding: 10px 14px; border: 0; border-top: 1px solid var(--tl-color-border-default); background: none; text-align: left; cursor: pointer; font: 600 11px/14px var(--tl-font-body); color: var(--tl-color-text-accent); }
.pop-empty { margin: 0; padding: 10px 14px; font: 400 12px/16px var(--tl-font-body); color: var(--tl-color-text-secondary); }
.pop-item { display: block; width: 100%; text-align: left; padding: 9px 14px; border: 0; background: none; cursor: pointer; }
.pop-item:hover, .pop-item.hl { background: var(--tl-color-surface-selected); }
.pop-title { display: block; font: 600 12px/16px var(--tl-font-body); color: var(--tl-color-text-primary); }
.pop-sub { display: block; margin-top: 2px; font: 400 11px/14px var(--tl-font-body); color: var(--tl-color-text-secondary); }
</style>
